<?php

namespace App\Controller;

use App\Entity\Personnel;
use App\Entity\Utilisateur;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/moi')]
class ProfilController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('', methods: ['PUT'])]
    public function modifier(Request $request): JsonResponse
    {
        /** @var Utilisateur $u */
        $u = $this->getUser();
        $d = $this->lireJson($request);

        $nom = trim((string) ($d['nom'] ?? ''));
        $prenom = trim((string) ($d['prenom'] ?? ''));
        $telephone = trim((string) ($d['telephone'] ?? ''));

        if ($nom === '' || mb_strlen($nom) > 100 || $prenom === '' || mb_strlen($prenom) > 100) {
            return $this->json(['erreur' => 'Nom et prenom obligatoires (100 caracteres maximum).'], 422);
        }
        if (mb_strlen($telephone) > 30) {
            return $this->json(['erreur' => 'Telephone trop long (30 caracteres maximum).'], 422);
        }

        $u->setNom($nom)->setPrenom($prenom)->setTelephone($telephone !== '' ? $telephone : null);
        $this->em->flush();

        return $this->json([
            'id' => $u->getId(),
            'nom' => $u->getNom(),
            'prenom' => $u->getPrenom(),
            'email' => $u->getEmail(),
            'telephone' => $u->getTelephone(),
            'roles' => $u->getRoles(),
            'type' => $u instanceof Personnel ? 'personnel' : 'client',
        ]);
    }

    #[Route('/mot-de-passe', methods: ['PUT'])]
    public function changerMotDePasse(Request $request, UserPasswordHasherInterface $hasher): JsonResponse
    {
        /** @var Utilisateur $u */
        $u = $this->getUser();
        $d = $this->lireJson($request);

        if (!$hasher->isPasswordValid($u, (string) ($d['ancienMotDePasse'] ?? ''))) {
            return $this->json(['erreur' => 'Ancien mot de passe incorrect.'], 403);
        }
        $nouveau = (string) ($d['nouveauMotDePasse'] ?? '');
        if (mb_strlen($nouveau) < 8) {
            return $this->json(['erreur' => 'Le nouveau mot de passe doit contenir au moins 8 caracteres.'], 422);
        }

        $u->setMotDePasse($hasher->hashPassword($u, $nouveau));
        $this->em->flush();

        return $this->json(['message' => 'Mot de passe modifie.']);
    }
}