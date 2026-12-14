<?php

namespace App\Controller;

use App\Entity\Paiement;
use App\Entity\Personnel;
use App\Entity\Remboursement;
use App\Entity\Reservation;
use App\Enum\StatutPaiement;
use App\Service\PaiementService;
use App\Service\ReservationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class AdminPaiementController extends AbstractController
{
    public function __construct(
        private PaiementService $service,
        private EntityManagerInterface $em,
    ) {
    }

    /** Réservations annulées dont un paiement reste (en partie) à rembourser. */
    #[Route('/api/admin/annulations', methods: ['GET'])]
    public function annulations(): JsonResponse
    {
        $reservations = $this->em->createQueryBuilder()
            ->select('r')
            ->from(Reservation::class, 'r')
            ->where('r.statut = :annulee')
            ->andWhere('EXISTS (SELECT p.id FROM App\Entity\Paiement p WHERE p.reservation = r AND p.statut IN (:payes))')
            ->setParameter('annulee', 'ANNULEE')
            ->setParameter('payes', [StatutPaiement::PAYE->value, StatutPaiement::PARTIEL->value])
            ->orderBy('r.id', 'DESC')
            ->getQuery()
            ->getResult();

        $resultat = [];
        foreach ($reservations as $reservation) {
            $paiements = [];
            foreach ($this->em->getRepository(Paiement::class)->findBy(['reservation' => $reservation], ['id' => 'ASC']) as $p) {
                if (!in_array($p->getStatut(), [StatutPaiement::PAYE, StatutPaiement::PARTIEL], true)) {
                    continue;
                }
                $deja = $this->service->montantRembourse($p);
                $reste = PaiementService::cents($p->getMontant()) - $deja;
                if ($reste <= 0) {
                    continue;
                }
                $paiements[] = [
                    'id' => $p->getId(),
                    'type' => $p->getType()?->value,
                    'montant' => (float) $p->getMontant(),
                    'dejaRembourse' => $deja / 100,
                    'remboursable' => $reste / 100,
                ];
            }

            if ($paiements) {
                $client = $reservation->getClient();
                $resultat[] = [
                    'reservationId' => $reservation->getId(),
                    'reference' => $reservation->getReference(),
                    'client' => $client->getPrenom().' '.$client->getNom(),
                    'prixTotal' => (float) $reservation->getPrixTotal(),
                    'paiements' => $paiements,
                ];
            }
        }

        return $this->json($resultat);
    }

    #[Route('/api/admin/remboursements', methods: ['GET'])]
    public function historique(): JsonResponse
    {
        $remboursements = $this->em->getRepository(Remboursement::class)->findBy([], ['date' => 'DESC', 'id' => 'DESC']);

        return $this->json(array_map(static function (Remboursement $remboursement): array {
            $paiement = $remboursement->getPaiement();
            $reservation = $paiement?->getReservation();
            $client = $reservation?->getClient();
            $decideur = $remboursement->getDecidePar();

            return [
                'id' => $remboursement->getId(),
                'reference' => $reservation?->getReference(),
                'client' => trim(($client?->getPrenom() ?? '').' '.($client?->getNom() ?? '')),
                'typePaiement' => $paiement?->getType()?->value,
                'montant' => (float) $remboursement->getMontant(),
                'motif' => $remboursement->getMotif(),
                'date' => $remboursement->getDate()?->format('Y-m-d H:i:s'),
                'decideur' => $decideur ? trim($decideur->getPrenom().' '.$decideur->getNom()) : null,
            ];
        }, $remboursements));
    }

    #[Route('/api/admin/paiements/{id}/remboursements', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function rembourser(Paiement $paiement, Request $request): JsonResponse
    {
        $d = json_decode($request->getContent(), true) ?? [];

        /** @var Personnel $admin */
        $admin = $this->getUser();

        try {
            $remboursement = $this->service->rembourser(
                $paiement,
                $d['montant'] ?? null,
                (string) ($d['motif'] ?? ''),
                $admin,
            );
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json([
            'id' => $remboursement->getId(),
            'montant' => (float) $remboursement->getMontant(),
            'motif' => $remboursement->getMotif(),
            'paiementStatut' => $paiement->getStatut()->value,
        ], 201);
    }
}