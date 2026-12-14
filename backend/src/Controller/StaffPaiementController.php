<?php

namespace App\Controller;

use App\Entity\Facture;
use App\Entity\Reservation;
use App\Enum\ModePaiement;
use App\Enum\TypePaiement;
use App\Service\PaiementService;
use App\Service\ReservationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class StaffPaiementController extends AbstractController
{
    #[Route('/api/staff/reservations/{id}/paiements', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function encaisser(
        Reservation $reservation,
        Request $request,
        PaiementService $service,
        EntityManagerInterface $em,
    ): JsonResponse {
        $d = json_decode($request->getContent(), true) ?? [];

        $type = TypePaiement::tryFrom((string) ($d['type'] ?? ''));
        if (!$type) {
            return $this->json(['erreur' => 'Type invalide (ACOMPTE, SOLDE ou TOTAL).'], 422);
        }
        $mode = ModePaiement::tryFrom((string) ($d['mode'] ?? ''));
        if (!$mode || $mode === ModePaiement::CARTE_EN_LIGNE) {
            return $this->json(['erreur' => 'Mode invalide (ESPECES ou CARTE_COMPTOIR).'], 422);
        }

        try {
            $paiement = $service->initier($reservation, $type, $mode);
            $service->confirmer($paiement);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        $facture = $em->getRepository(Facture::class)->findOneBy(['paiement' => $paiement]);

        return $this->json([
            'paiementId' => $paiement->getId(),
            'montant' => (float) $paiement->getMontant(),
            'statut' => $paiement->getStatut()->value,
            'reservationStatut' => $reservation->getStatut()->value,
            'factureId' => $facture?->getId(),
        ], 201);
    }
}