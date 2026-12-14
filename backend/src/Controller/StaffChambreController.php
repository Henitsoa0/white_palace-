<?php

namespace App\Controller;

use App\Entity\Chambre;
use App\Enum\StatutChambre;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class StaffChambreController extends AbstractController
{
    #[Route('/api/staff/chambres/{id}/statut', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function changerStatut(Chambre $chambre, Request $request, EntityManagerInterface $em): JsonResponse
    {
        $d = json_decode($request->getContent(), true) ?? [];
        $statut = StatutChambre::tryFrom((string) ($d['statut'] ?? ''));
        if (!$statut) {
            return $this->json(['erreur' => 'Statut invalide (DISPONIBLE, MAINTENANCE ou NETTOYAGE).'], 422);
        }

        $chambre->setStatut($statut);
        $em->flush();

        return $this->json(['id' => $chambre->getId(), 'statut' => $chambre->getStatut()->value]);
    }
}