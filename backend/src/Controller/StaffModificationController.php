<?php

namespace App\Controller;

use App\Entity\Reservation;
use App\Entity\ReservationTable;
use App\Enum\ServiceRestaurant;
use App\Service\ReservationException;
use App\Service\ReservationService;
use App\Service\ReservationTableService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class StaffModificationController extends AbstractController
{
    use LectureTrait;

    /** Réception : modifier les dates ou les voyageurs d'une réservation de séjour. */
    #[Route('/api/staff/reservations/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierSejour(Reservation $reservation, Request $request, ReservationService $service): JsonResponse
    {
        $d = $this->lireJson($request);
        $arrivee = $this->lireDate($d['arrivee'] ?? null);
        $depart = $this->lireDate($d['depart'] ?? null);
        if (!$arrivee || !$depart) {
            return $this->json(['erreur' => 'Dates invalides. Format attendu : AAAA-MM-JJ.'], 422);
        }

        try {
            $service->modifier($reservation, $arrivee, $depart, (int) ($d['adultes'] ?? 0), (int) ($d['enfants'] ?? 0));
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json([
            'id' => $reservation->getId(),
            'reference' => $reservation->getReference(),
            'dateArrivee' => $reservation->getDateArrivee()->format('Y-m-d'),
            'dateDepart' => $reservation->getDateDepart()->format('Y-m-d'),
            'nbAdultes' => $reservation->getNbAdultes(),
            'nbEnfants' => $reservation->getNbEnfants(),
            'prixTotal' => (float) $reservation->getPrixTotal(),
            'statut' => $reservation->getStatut()?->value,
        ]);
    }

    /** Responsable restaurant : modifier une réservation de table. */
    #[Route('/api/staff/restaurant/reservations-tables/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierTable(ReservationTable $table, Request $request, ReservationTableService $service): JsonResponse
    {
        $d = $this->lireJson($request);
        $date = $this->lireDate($d['date'] ?? null);
        $heure = $this->lireHeure($d['heure'] ?? null);
        $serviceResto = ServiceRestaurant::tryFrom((string) ($d['service'] ?? ''));
        if (!$date || !$heure || !$serviceResto) {
            return $this->json(['erreur' => 'Date, heure ou service invalide.'], 422);
        }

        try {
            $service->modifier($table, $date, $heure, (int) ($d['couverts'] ?? 0), $serviceResto, $this->lireTexteOptionnel($d, 'emplacement'));
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json([
            'id' => $table->getId(),
            'reference' => $table->getReference(),
            'date' => $table->getDate()->format('Y-m-d'),
            'heure' => $table->getHeure()->format('H:i'),
            'couverts' => $table->getNbCouverts(),
            'service' => $table->getService()?->value,
            'statut' => $table->getStatut()?->value,
        ]);
    }
}