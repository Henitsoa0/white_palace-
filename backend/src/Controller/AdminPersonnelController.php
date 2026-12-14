<?php

namespace App\Controller;

use App\Entity\Personnel;
use App\Entity\Utilisateur;
use App\Entity\JournalAction;
use App\Entity\MessageContact;
use App\Entity\Remboursement;
use App\Entity\Reservation;
use App\Enum\RolePersonnel;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin/personnel')]
class AdminPersonnelController extends AbstractController
{
    use LectureTrait;

    public function __construct(
        private EntityManagerInterface $em,
        private UserPasswordHasherInterface $hasher,
    ) {
    }

    #[Route('', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $membres = $this->em->getRepository(Personnel::class)->findBy([], ['nom' => 'ASC', 'prenom' => 'ASC']);

        return $this->json(array_map(fn (Personnel $p) => $this->versTableau($p), $membres));
    }

    #[Route('', methods: ['POST'])]
    public function creer(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $nom = trim((string) ($d['nom'] ?? ''));
        $prenom = trim((string) ($d['prenom'] ?? ''));
        $email = strtolower(trim((string) ($d['email'] ?? '')));
        $role = RolePersonnel::tryFrom((string) ($d['role'] ?? ''));
        $motDePasse = (string) ($d['motDePasse'] ?? '');

        if ($nom === '' || mb_strlen($nom) > 100 || $prenom === '' || mb_strlen($prenom) > 100) {
            return $this->json(['erreur' => 'Nom et prenom obligatoires (100 caracteres maximum).'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 180) {
            return $this->json(['erreur' => 'Adresse e-mail invalide.'], 422);
        }
        if (!$role) {
            return $this->json(['erreur' => 'Role invalide (RECEPTIONNISTE, RESPONSABLE_RESTAURANT ou ADMINISTRATEUR).'], 422);
        }
        if (mb_strlen($motDePasse) < 8) {
            return $this->json(['erreur' => 'Le mot de passe doit contenir au moins 8 caracteres.'], 422);
        }
        if ($this->em->getRepository(Utilisateur::class)->findOneBy(['email' => $email])) {
            return $this->json(['erreur' => 'Cet e-mail est deja utilise.'], 409);
        }

        $membre = new Personnel();
        $membre->setNom($nom)
            ->setPrenom($prenom)
            ->setEmail($email)
            ->setTelephone($this->lireTexteOptionnel($d, 'telephone'))
            ->setRole($role);
        $membre->setMotDePasse($this->hasher->hashPassword($membre, $motDePasse));

        $this->em->persist($membre);
        $this->em->flush();

        return $this->json($this->versTableau($membre), 201);
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifier(Personnel $membre, Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $nom = trim((string) ($d['nom'] ?? $membre->getNom()));
        $prenom = trim((string) ($d['prenom'] ?? $membre->getPrenom()));
        $role = array_key_exists('role', $d) ? RolePersonnel::tryFrom((string) $d['role']) : $membre->getRole();
        $actif = array_key_exists('actif', $d) ? (bool) $d['actif'] : $membre->isActif();

        if ($nom === '' || $prenom === '') {
            return $this->json(['erreur' => 'Nom et prenom obligatoires.'], 422);
        }
        if (!$role) {
            return $this->json(['erreur' => 'Role invalide.'], 422);
        }

        // On ne peut pas se couper soi-même l'accès à l'administration.
        $moi = $this->getUser();
        if ($moi instanceof Personnel && $moi->getId() === $membre->getId()
            && (!$actif || $role !== RolePersonnel::ADMINISTRATEUR)) {
            return $this->json(['erreur' => 'Vous ne pouvez pas desactiver votre compte ni retirer votre role administrateur.'], 409);
        }

        $membre->setNom($nom)->setPrenom($prenom)->setRole($role)->setActif($actif);
        if (array_key_exists('telephone', $d)) {
            $membre->setTelephone($this->lireTexteOptionnel($d, 'telephone'));
        }
        $this->em->flush();

        return $this->json($this->versTableau($membre));
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimer(Personnel $membre): JsonResponse
    {
        $moi = $this->getUser();
        if ($moi instanceof Personnel && $moi->getId() === $membre->getId()) {
            return $this->json(['erreur' => 'Vous ne pouvez pas supprimer votre propre compte.'], 409);
        }

        $references = [
            $this->em->getRepository(JournalAction::class)->count(['personnel' => $membre]),
            $this->em->getRepository(Reservation::class)->count(['creePar' => $membre]),
            $this->em->getRepository(Remboursement::class)->count(['decidePar' => $membre]),
            $this->em->getRepository(MessageContact::class)->count(['traitePar' => $membre]),
        ];
        if (array_sum($references) > 0) {
            return $this->json([
                'erreur' => 'Ce compte est lié à des journaux ou à des données historiques. Suspendez-le plutôt que de le supprimer.',
            ], 409);
        }

        $this->em->remove($membre);
        $this->em->flush();

        return $this->json(['message' => 'Compte du personnel supprimé.']);
    }

    /** Réinitialisation du mot de passe d'un membre par l'administrateur. */
    #[Route('/{id}/mot-de-passe', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function motDePasse(Personnel $membre, Request $request): JsonResponse
    {
        $nouveau = (string) ($this->lireJson($request)['motDePasse'] ?? '');
        if (mb_strlen($nouveau) < 8) {
            return $this->json(['erreur' => 'Le mot de passe doit contenir au moins 8 caracteres.'], 422);
        }

        $membre->setMotDePasse($this->hasher->hashPassword($membre, $nouveau));
        $this->em->flush();

        return $this->json(['message' => 'Mot de passe modifie.']);
    }

    private function versTableau(Personnel $p): array
    {
        return [
            'id' => $p->getId(),
            'nom' => $p->getNom(),
            'prenom' => $p->getPrenom(),
            'email' => $p->getEmail(),
            'telephone' => $p->getTelephone(),
            'role' => $p->getRole()?->value,
            'actif' => $p->isActif(),
        ];
    }
}