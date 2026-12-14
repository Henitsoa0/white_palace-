<?php

namespace App\Controller;

use App\Entity\Client;
use App\Entity\Facture;
use App\Entity\Paiement;
use App\Entity\Reservation;
use App\Enum\ModePaiement;
use App\Enum\StatutPaiement;
use App\Enum\TypePaiement;
use App\Payment\PaymentGatewayInterface;
use App\Payment\SimulatedGateway;
use App\Service\PaiementService;
use App\Service\ReservationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/client')]
class ClientPaiementController extends AbstractController
{
    public function __construct(
        private PaiementService $service,
        private PaymentGatewayInterface $gateway,
        private EntityManagerInterface $em,
    ) {
    }

    #[Route('/reservations/{id}/paiements', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function initier(int $id, Request $request): JsonResponse
    {
        $reservation = $this->reservationDuClient($id);
        if (!$reservation) {
            return $this->json(['erreur' => 'Reservation introuvable.'], 404);
        }

        $d = json_decode($request->getContent(), true) ?? [];
        $type = TypePaiement::tryFrom((string) ($d['type'] ?? ''));
        if (!$type) {
            return $this->json(['erreur' => 'Type invalide (ACOMPTE, SOLDE ou TOTAL).'], 422);
        }

        try {
            $paiement = $this->service->initier($reservation, $type, ModePaiement::CARTE_EN_LIGNE);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json([
            'paiement' => $this->versTableau($paiement),
            'urlPaiement' => $this->gateway->urlPaiement($paiement),
        ], 201);
    }

    #[Route('/reservations/{id}/paiements', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function liste(int $id): JsonResponse
    {
        $reservation = $this->reservationDuClient($id);
        if (!$reservation) {
            return $this->json(['erreur' => 'Reservation introuvable.'], 404);
        }

        $paiements = $this->em->getRepository(Paiement::class)->findBy(['reservation' => $reservation], ['id' => 'ASC']);

        return $this->json(array_map(fn (Paiement $p) => $this->versTableau($p), $paiements));
    }

    /** Page de paiement simulée : le client choisit « succès » ou « échec ». */
    #[Route('/paiements/{id}/simulation', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function simuler(int $id, Request $request): JsonResponse
    {
        $paiement = $this->paiementDuClient($id);
        if (!$paiement || !$this->gateway instanceof SimulatedGateway) {
            return $this->json(['erreur' => 'Paiement introuvable.'], 404);
        }

        $d = json_decode($request->getContent(), true) ?? [];
        $resultat = strtoupper((string) ($d['resultat'] ?? ''));

        if ($resultat === 'ECHEC') {
            return $this->json(['resultat' => 'ECHEC', 'message' => 'Paiement refuse.'], 402);
        }
        if ($resultat !== 'SUCCES') {
            return $this->json(['erreur' => 'Resultat invalide (SUCCES ou ECHEC).'], 422);
        }

        try {
            $this->service->confirmer($paiement);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        $facture = $this->em->getRepository(Facture::class)->findOneBy(['paiement' => $paiement]);

        return $this->json([
            'resultat' => 'SUCCES',
            'paiement' => $this->versTableau($paiement),
            'reservationStatut' => $paiement->getReservation()->getStatut()->value,
            'factureId' => $facture?->getId(),
        ]);
    }

    #[Route('/factures/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function facture(int $id): JsonResponse
    {
        $facture = $this->em->getRepository(Facture::class)->find($id);
        $paiement = $facture?->getPaiement();
        $reservation = $paiement?->getReservation();

        if (!$facture || !$reservation || $reservation->getClient()?->getId() !== $this->client()->getId()) {
            return $this->json(['erreur' => 'Facture introuvable.'], 404);
        }

        $client = $reservation->getClient();

        return $this->json([
            'id' => $facture->getId(),
            'numero' => $facture->getNumero(),
            'dateEmission' => $facture->getDateEmission()->format('Y-m-d H:i:s'),
            'montantTotal' => (float) $facture->getMontantTotal(),
            'paiement' => [
                'type' => $paiement->getType()?->value,
                'mode' => $paiement->getMode()?->value,
            ],
            'client' => [
                'nom' => $client->getNom(),
                'prenom' => $client->getPrenom(),
                'email' => $client->getEmail(),
            ],
            'reservation' => [
                'reference' => $reservation->getReference(),
                'dateArrivee' => $reservation->getDateArrivee()->format('Y-m-d'),
                'dateDepart' => $reservation->getDateDepart()->format('Y-m-d'),
                'nuits' => (int) $reservation->getDateArrivee()->diff($reservation->getDateDepart())->days,
                'chambre' => $reservation->getChambre()->getNom(),
                'taxes' => (float) $reservation->getTaxes(),
                'prixTotal' => (float) $reservation->getPrixTotal(),
            ],
        ]);
    }

    private function client(): Client
    {
        /** @var Client $client */
        $client = $this->getUser();

        return $client;
    }

    private function reservationDuClient(int $id): ?Reservation
    {
        $reservation = $this->em->getRepository(Reservation::class)->find($id);

        return ($reservation && $reservation->getClient()?->getId() === $this->client()->getId()) ? $reservation : null;
    }

    private function paiementDuClient(int $id): ?Paiement
    {
        $paiement = $this->em->getRepository(Paiement::class)->find($id);
        $reservation = $paiement?->getReservation();

        return ($reservation && $reservation->getClient()?->getId() === $this->client()->getId()) ? $paiement : null;
    }

        private function versTableau(Paiement $p): array
    {
        $facture = $this->em->getRepository(Facture::class)->findOneBy(['paiement' => $p]);

        return [
            'id' => $p->getId(),
            'montant' => (float) $p->getMontant(),
            'type' => $p->getType()?->value,
            'mode' => $p->getMode()?->value,
            'statut' => $p->getStatut()?->value,
            'referencePasserelle' => $p->getReferencePasserelle(),
            'datePaiement' => $p->getDatePaiement()?->format('Y-m-d H:i:s'),
            'reservationId' => $p->getReservation()?->getId(),
            'factureId' => $facture?->getId(),
        ];
    }
}