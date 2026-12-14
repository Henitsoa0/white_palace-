<?php

namespace App\Controller;

use App\Entity\Client;
use App\Entity\Utilisateur;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/staff/clients')]
class StaffClientController extends AbstractController
{
    #[Route('', methods: ['GET'])]
    public function chercher(Request $request, EntityManagerInterface $em): JsonResponse
    {
        $q = trim((string) $request->query->get('q', ''));
        if (strlen($q) < 2) {
            return $this->json(['erreur' => 'Saisissez au moins 2 caracteres.'], 422);
        }

        $clients = $em->createQueryBuilder()
            ->select('c')
            ->from(Client::class, 'c')
            ->where('c.nom LIKE :q OR c.prenom LIKE :q OR c.email LIKE :q OR c.telephone LIKE :q')
            ->setParameter('q', '%'.$q.'%')
            ->orderBy('c.nom', 'ASC')
            ->setMaxResults(20)
            ->getQuery()
            ->getResult();

        return $this->json(array_map(fn (Client $c) => [
            'id' => $c->getId(),
            'nom' => $c->getNom(),
            'prenom' => $c->getPrenom(),
            'email' => $c->getEmail(),
            'telephone' => $c->getTelephone(),
        ], $clients));
    }

    #[Route('', methods: ['POST'])]
    public function creer(
        Request $request,
        EntityManagerInterface $em,
        UserPasswordHasherInterface $hasher,
        ValidatorInterface $validator,
    ): JsonResponse {
        $d = json_decode($request->getContent(), true) ?? [];

        $client = new Client();
        $client->setNom(trim((string) ($d['nom'] ?? '')))
            ->setPrenom(trim((string) ($d['prenom'] ?? '')))
            ->setEmail(strtolower(trim((string) ($d['email'] ?? ''))))
            ->setTelephone($d['telephone'] ?? null);

        $erreurs = $validator->validate($client);
        if (count($erreurs) > 0) {
            $messages = [];
            foreach ($erreurs as $e) {
                $messages[$e->getPropertyPath()] = $e->getMessage();
            }

            return $this->json(['erreurs' => $messages], 422);
        }
        if ($em->getRepository(Utilisateur::class)->findOneBy(['email' => $client->getEmail()])) {
            return $this->json(['erreur' => 'Cet e-mail est deja utilise.'], 409);
        }

        $motDePasseTemporaire = bin2hex(random_bytes(5));
        $client->setMotDePasse($hasher->hashPassword($client, $motDePasseTemporaire));
        $em->persist($client);
        $em->flush();

        return $this->json([
            'id' => $client->getId(),
            'motDePasseTemporaire' => $motDePasseTemporaire,
        ], 201);
    }
}