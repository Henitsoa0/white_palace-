<?php

namespace App\Controller;

use App\Entity\Chambre;
use App\Entity\Client;
use App\Entity\Reservation;
use App\Service\ReservationException;
use App\Service\ReservationService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/client/reservations')]
class ReservationController extends AbstractController
{
    public function __construct(
        private ReservationService $service,
        private EntityManagerInterface $em,
    ) {
    }

    #[Route('', methods: ['POST'])]
    public function creer(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);

        $chambre = $this->em->getRepository(Chambre::class)->find((int) ($d['chambreId'] ?? 0));
        if (!$chambre) {
            return $this->json(['erreur' => 'Chambre inconnue.'], 422);
        }

        $arrivee = $this->lireDate($d['arrivee'] ?? null);
        $depart = $this->lireDate($d['depart'] ?? null);
        if (!$arrivee || !$depart) {
            return $this->json(['erreur' => 'Dates invalides. Format attendu : AAAA-MM-JJ.'], 422);
        }

        try {
            $reservation = $this->service->creer(
                $this->client(),
                $chambre,
                $arrivee,
                $depart,
                (int) ($d['adultes'] ?? 0),
                (int) ($d['enfants'] ?? 0),
            );
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($reservation), 201);
    }

    #[Route('', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $liste = $this->client()->getReservations()->toArray();
        usort($liste, fn (Reservation $a, Reservation $b) => $b->getDateArrivee() <=> $a->getDateArrivee());

        return $this->json(array_map(fn (Reservation $r) => $this->versTableau($r), $liste));
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detail(int $id): JsonResponse
    {
        $reservation = $this->trouverMienne($id);

        return $reservation
            ? $this->json($this->versTableau($reservation))
            : $this->json(['erreur' => 'Reservation introuvable.'], 404);
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifier(int $id, Request $request): JsonResponse
    {
        $reservation = $this->trouverMienne($id);
        if (!$reservation) {
            return $this->json(['erreur' => 'Reservation introuvable.'], 404);
        }

        $d = $this->lireJson($request);
        $arrivee = $this->lireDate($d['arrivee'] ?? null);
        $depart = $this->lireDate($d['depart'] ?? null);
        if (!$arrivee || !$depart) {
            return $this->json(['erreur' => 'Dates invalides. Format attendu : AAAA-MM-JJ.'], 422);
        }

        try {
            $this->service->modifier(
                $reservation,
                $arrivee,
                $depart,
                (int) ($d['adultes'] ?? 0),
                (int) ($d['enfants'] ?? 0),
            );
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($reservation));
    }

    #[Route('/{id}/annulation', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function annuler(int $id): JsonResponse
    {
        $reservation = $this->trouverMienne($id);
        if (!$reservation) {
            return $this->json(['erreur' => 'Reservation introuvable.'], 404);
        }

        try {
            $this->service->annuler($reservation);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($reservation));
    }

    private function client(): Client
    {
        /** @var Client $client */
        $client = $this->getUser();

        return $client;
    }

    /** Une réservation n'est visible que par son propriétaire. */
    private function trouverMienne(int $id): ?Reservation
    {
        $reservation = $this->em->getRepository(Reservation::class)->find($id);
        if (!$reservation || $reservation->getClient()?->getId() !== $this->client()->getId()) {
            return null;
        }

        return $reservation;
    }

    private function lireJson(Request $request): array
    {
        return json_decode($request->getContent(), true) ?? [];
    }

    private function lireDate(mixed $valeur): ?\DateTimeImmutable
    {
        if (!is_string($valeur) || $valeur === '') {
            return null;
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $valeur);

        return ($date && $date->format('Y-m-d') === $valeur) ? $date : null;
    }

    private function versTableau(Reservation $r): array
    {
        return [
            'id' => $r->getId(),
            'reference' => $r->getReference(),
            'dateArrivee' => $r->getDateArrivee()->format('Y-m-d'),
            'dateDepart' => $r->getDateDepart()->format('Y-m-d'),
            'nuits' => (int) $r->getDateArrivee()->diff($r->getDateDepart())->days,
            'nbAdultes' => $r->getNbAdultes(),
            'nbEnfants' => $r->getNbEnfants(),
            'taxes' => (float) $r->getTaxes(),
            'prixTotal' => (float) $r->getPrixTotal(),
            'statut' => $r->getStatut()?->value,
            'chambre' => [
                'id' => $r->getChambre()->getId(),
                'numero' => $r->getChambre()->getNumero(),
                'nom' => $r->getChambre()->getNom(),
            ],
        ];
    }
}