<?php

namespace App\Controller;

use App\Entity\Chambre;
use App\Entity\Equipement;
use App\Entity\TypeChambre;
use App\Enum\StatutChambre;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin/chambres')]
class AdminChambreController extends AbstractController
{
    #[Route('', methods: ['POST'])]
    public function creer(Request $request, EntityManagerInterface $em): JsonResponse
    {
        $chambre = new Chambre();
        $erreur = $this->remplir($chambre, $this->lireJson($request), $em);
        if ($erreur) {
            return $erreur;
        }

        $em->persist($chambre);
        $em->flush();

        return $this->json(['message' => 'Chambre creee.', 'id' => $chambre->getId()], 201);
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifier(Chambre $chambre, Request $request, EntityManagerInterface $em): JsonResponse
    {
        $erreur = $this->remplir($chambre, $this->lireJson($request), $em);
        if ($erreur) {
            return $erreur;
        }

        $em->flush();

        return $this->json(['message' => 'Chambre modifiee.', 'id' => $chambre->getId()]);
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimer(Chambre $chambre, EntityManagerInterface $em): JsonResponse
    {
        if ($chambre->getReservations()->count() > 0) {
            return $this->json([
                'erreur' => 'Cette chambre a des reservations : mettez-la en maintenance plutot que de la supprimer.',
            ], 409);
        }

        $em->remove($chambre);
        $em->flush();

        return $this->json(null, 204);
    }

    private function lireJson(Request $request): array
    {
        return json_decode($request->getContent(), true) ?? [];
    }

    /** Remplit la chambre avec les données reçues. Renvoie une réponse d'erreur, ou null si tout va bien. */
    private function remplir(Chambre $c, array $d, EntityManagerInterface $em): ?JsonResponse
    {
        $numero = trim((string) ($d['numero'] ?? ''));
        $nom = trim((string) ($d['nom'] ?? ''));
        $capacite = (int) ($d['capacite'] ?? 0);
        $prix = $d['prixNuit'] ?? null;

        if ($numero === '' || $nom === '') {
            return $this->json(['erreur' => 'Le numero et le nom sont obligatoires.'], 422);
        }
        if ($capacite < 1) {
            return $this->json(['erreur' => 'La capacite doit etre superieure a 0.'], 422);
        }
        if (!is_numeric($prix) || (float) $prix <= 0) {
            return $this->json(['erreur' => 'Le prix par nuit doit etre superieur a 0.'], 422);
        }

        $type = $em->getRepository(TypeChambre::class)->find((int) ($d['typeId'] ?? 0));
        if (!$type) {
            return $this->json(['erreur' => 'Type de chambre inconnu.'], 422);
        }

        $statut = isset($d['statut']) ? StatutChambre::tryFrom((string) $d['statut']) : StatutChambre::DISPONIBLE;
        if (!$statut) {
            return $this->json(['erreur' => 'Statut invalide (DISPONIBLE, MAINTENANCE ou NETTOYAGE).'], 422);
        }

        $existante = $em->getRepository(Chambre::class)->findOneBy(['numero' => $numero]);
        if ($existante && $existante->getId() !== $c->getId()) {
            return $this->json(['erreur' => 'Ce numero de chambre existe deja.'], 409);
        }

        $c->setNumero($numero)
            ->setNom($nom)
            ->setCapacite($capacite)
            ->setPrixNuit(number_format((float) $prix, 2, '.', ''))
            ->setSuperficie(isset($d['superficie']) && is_numeric($d['superficie']) ? (string) $d['superficie'] : null)
            ->setVue(isset($d['vue']) && $d['vue'] !== '' ? (string) $d['vue'] : null)
            ->setTypeChambre($type)
            ->setStatut($statut);

        foreach ($c->getEquipements()->toArray() as $ancien) {
            $c->removeEquipement($ancien);
        }
        foreach ((array) ($d['equipements'] ?? []) as $idEquipement) {
            $equipement = $em->getRepository(Equipement::class)->find((int) $idEquipement);
            if ($equipement) {
                $c->addEquipement($equipement);
            }
        }

        return null;
    }
}