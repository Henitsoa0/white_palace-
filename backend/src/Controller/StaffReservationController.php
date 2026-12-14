<?php

namespace App\Controller;

use App\Entity\Chambre;
use App\Entity\Client;
use App\Entity\Reservation;
use App\Enum\StatutReservation;
use App\Repository\ReservationRepository;
use App\Service\ReservationException;
use App\Service\ReservationService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/staff/reservations')]
class StaffReservationController extends AbstractController
{
    public function __construct(
        private ReservationService $service,
        private EntityManagerInterface $em,
    ) {
    }

    #[Route('', methods: ['GET'])]
    public function liste(Request $request, ReservationRepository $repository): JsonResponse
    {
        $statutBrut = $request->query->get('statut');
        $statut = $statutBrut ? StatutReservation::tryFrom((string) $statutBrut) : null;
        if ($statutBrut && !$statut) {
            return $this->json(['erreur' => 'Statut invalide.'], 422);
        }

        $reservations = $repository->rechercherPourPersonnel(
            $statut,
            $this->lireDate($request->query->get('du')),
            $this->lireDate($request->query->get('au')),
            $this->lireDate($request->query->get('arriveeLe')),
            trim((string) $request->query->get('q', '')) ?: null,
        );

        return $this->json(array_map(fn (Reservation $r) => $this->versTableau($r), $reservations));
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detail(Reservation $reservation): JsonResponse
    {
        return $this->json($this->versTableau($reservation));
    }

    #[Route('', methods: ['POST'])]
    public function creer(Request $request): JsonResponse
    {
        $d = json_decode($request->getContent(), true) ?? [];

        $client = $this->em->getRepository(Client::class)->find((int) ($d['clientId'] ?? 0));
        if (!$client) {
            return $this->json(['erreur' => 'Client inconnu.'], 422);
        }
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
                $client,
                $chambre,
                $arrivee,
                $depart,
                (int) ($d['adultes'] ?? 0),
                (int) ($d['enfants'] ?? 0),
                $this->getUser(), // le membre du personnel qui crée la réservation
            );
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($reservation), 201);
    }

    #[Route('/{id}/statut', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function changerStatut(Reservation $reservation, Request $request): JsonResponse
    {
        $d = json_decode($request->getContent(), true) ?? [];
        $nouveau = StatutReservation::tryFrom((string) ($d['statut'] ?? ''));
        if (!$nouveau) {
            return $this->json(['erreur' => 'Statut invalide.'], 422);
        }

        try {
            $this->service->changerStatut($reservation, $nouveau);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($reservation));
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
        $client = $r->getClient();
        $chambre = $r->getChambre();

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
            'client' => [
                'id' => $client->getId(),
                'nom' => $client->getNom(),
                'prenom' => $client->getPrenom(),
                'email' => $client->getEmail(),
                'telephone' => $client->getTelephone(),
            ],
            'chambre' => [
                'id' => $chambre->getId(),
                'numero' => $chambre->getNumero(),
                'nom' => $chambre->getNom(),
                'statut' => $chambre->getStatut()?->value,
            ],
            'creePar' => $r->getCreePar()?->getUserIdentifier(),
        ];
    }
}