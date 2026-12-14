<?php

namespace App\Controller;

use App\Entity\JetonReinitialisation;
use App\Entity\Utilisateur;
use App\Service\NotificationService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/mot-de-passe')]
class MotDePasseController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('/oublie', methods: ['POST'])]
    public function oublie(Request $request, NotificationService $notifications): JsonResponse
    {
        $email = trim((string) ($this->lireJson($request)['email'] ?? ''));
        $utilisateur = $email !== '' ? $this->em->getRepository(Utilisateur::class)->findOneBy(['email' => $email]) : null;

        if ($utilisateur && $utilisateur->isActif()) {
            // Les anciens jetons non utilisés sont invalidés.
            foreach ($this->em->getRepository(JetonReinitialisation::class)->findBy(['utilisateur' => $utilisateur, 'utilise' => false]) as $ancien) {
                $ancien->marquerUtilise();
            }

            $jeton = bin2hex(random_bytes(32));
            $this->em->persist(new JetonReinitialisation(
                $utilisateur,
                hash('sha256', $jeton),
                new \DateTimeImmutable('+1 hour'),
            ));
            $this->em->flush();

            $notifications->reinitialisation($utilisateur, $jeton);
        }

        // Même réponse dans tous les cas : on ne révèle pas quels comptes existent.
        return $this->json(['message' => 'Si cette adresse existe, un e-mail vient d\'etre envoye.']);
    }

    #[Route('/reinitialisation', methods: ['POST'])]
    public function reinitialisation(Request $request, UserPasswordHasherInterface $hasher): JsonResponse
    {
        $d = $this->lireJson($request);
        $jeton = (string) ($d['token'] ?? '');
        $nouveau = (string) ($d['motDePasse'] ?? '');

        if (mb_strlen($nouveau) < 8) {
            return $this->json(['erreur' => 'Le mot de passe doit contenir au moins 8 caracteres.'], 422);
        }

        $enregistrement = $this->em->getRepository(JetonReinitialisation::class)->findOneBy(['jetonHash' => hash('sha256', $jeton)]);
        if (!$enregistrement || !$enregistrement->estValide()) {
            return $this->json(['erreur' => 'Lien invalide ou expire.'], 400);
        }

        $utilisateur = $enregistrement->getUtilisateur();
        $utilisateur->setMotDePasse($hasher->hashPassword($utilisateur, $nouveau));
        $enregistrement->marquerUtilise();
        $this->em->flush();

        return $this->json(['message' => 'Mot de passe modifie. Vous pouvez vous connecter.']);
    }
}