<?php

namespace App\Controller;

use App\Entity\Client;
use App\Entity\Personnel;
use App\Entity\Utilisateur;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class AuthController extends AbstractController
{
    #[Route('/api/inscription', methods: ['POST'])]
    public function inscription(
        Request $request,
        EntityManagerInterface $em,
        UserPasswordHasherInterface $hasher,
        ValidatorInterface $validator,
    ): JsonResponse{
        $data = json_decode($request->getContent(), true) ?? [];
        $motDePasse = (string) ($data['motDePasse'] ?? '');
        if (strlen($motDePasse) < 8) {
            return $this->json(['erreur' => 'Le mot de passe doit contenir au moins 8 caracteres'], 400);
        }

        $client = new Client();
        $client
            ->setNom(trim((string) ($data['nom'] ?? '')))
            ->setPrenom(trim((string) ($data['prenom'] ?? '')))
            ->setEmail(strtolower(trim((string) ($data['email'] ?? ''))))
            ->setTelephone($data['telephone'] ?? null)
            ->setActif(true);
        
        $erreurs = $validator->validate($client);
        if (count($erreurs) > 0) {
            $messages = [];
            foreach ($erreurs as $e) {
                $messages[$e->getPropertyPath()] = $e->getMessage();
            }
            return $this->json(['erreurs' => $messages], 422);
        }
        if ($em->getRepository(Utilisateur::class)->findOneBy(['email' => $client->getEmail()])) {
            return $this->json(['erreurs' => 'Cette email est deja utiliser'], 409);
        }
        $client->setMotDePasse($hasher->hashPassword($client, $motDePasse));
        $em->persist($client);
        $em->flush();
        return $this->json(['Message' => 'compte cree.', 'id' => $client->getId()], 201);
    }

    #[Route('/api/moi', methods: ['GET'])]
    public function moi(): JsonResponse
    {
        /** @var Utilisateur $u */
        $u = $this->getUser();

        return $this->json([
            'id' => $u->getId(),
            'nom' => $u->getNom(),
            'prenom' => $u->getPrenom(),
            'email' => $u->getEmail(),
            'roles' => $u->getRoles(),
            'type' => $u instanceof Personnel ? 'personnel' : 'client',
        ]);
    }
}