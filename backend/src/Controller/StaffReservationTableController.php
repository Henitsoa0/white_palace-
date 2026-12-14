<?php

namespace App\Controller;

use App\Entity\Client;
use App\Entity\ReservationTable;
use App\Enum\ServiceRestaurant;
use App\Enum\StatutTable;
use App\Repository\ReservationTableRepository;
use App\Service\ReservationException;
use App\Service\ReservationTableService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/staff/restaurant/reservations-tables')]
class StaffReservationTableController extends AbstractController
{
    use LectureTrait;

    public function __construct(
        private ReservationTableService $service,
        private EntityManagerInterface $em,
    ) {
    }

    #[Route('', methods: ['GET'])]
    public function liste(Request $request, ReservationTableRepository $repository): JsonResponse
    {
        $serviceBrut = $request->query->get('service');
        $statutBrut = $request->query->get('statut');
        $serviceResto = $serviceBrut ? ServiceRestaurant::tryFrom((string) $serviceBrut) : null;
        $statut = $statutBrut ? StatutTable::tryFrom((string) $statutBrut) : null;

        if (($serviceBrut && !$serviceResto) || ($statutBrut && !$statut)) {
            return $this->json(['erreur' => 'Service ou statut invalide.'], 422);
        }

        $tables = $repository->rechercherPourRestaurant(
            $this->lireDate($request->query->get('date')),
            $serviceResto,
            $statut,
            trim((string) $request->query->get('q', '')) ?: null,
        );

        return $this->json(array_map(fn (ReservationTable $t) => $this->versTableau($t), $tables));
    }

    /** Réservation prise par téléphone ou au comptoir pour un client existant. */
    #[Route('', methods: ['POST'])]
    public function creer(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);

        $client = $this->em->getRepository(Client::class)->find((int) ($d['clientId'] ?? 0));
        if (!$client) {
            return $this->json(['erreur' => 'Client inconnu.'], 422);
        }
        $date = $this->lireDate($d['date'] ?? null);
        $heure = $this->lireHeure($d['heure'] ?? null);
        $serviceResto = ServiceRestaurant::tryFrom((string) ($d['service'] ?? ''));
        if (!$date || !$heure || !$serviceResto) {
            return $this->json(['erreur' => 'Date, heure ou service invalide.'], 422);
        }

        try {
            $table = $this->service->creer(
                $client,
                $date,
                $heure,
                (int) ($d['couverts'] ?? 0),
                $serviceResto,
                $this->lireTexteOptionnel($d, 'emplacement'),
            );
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($table), 201);
    }

    #[Route('/{id}/statut', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function changerStatut(ReservationTable $table, Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $nouveau = StatutTable::tryFrom((string) ($d['statut'] ?? ''));
        if (!$nouveau) {
            return $this->json(['erreur' => 'Statut invalide.'], 422);
        }

        try {
            $this->service->changerStatut($table, $nouveau);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($table));
    }

    private function versTableau(ReservationTable $t): array
    {
        $client = $t->getClient();

        return [
            'id' => $t->getId(),
            'reference' => $t->getReference(),
            'date' => $t->getDate()->format('Y-m-d'),
            'heure' => $t->getHeure()->format('H:i'),
            'couverts' => $t->getNbCouverts(),
            'service' => $t->getService()?->value,
            'emplacement' => $t->getEmplacement(),
            'statut' => $t->getStatut()?->value,
            'client' => [
                'id' => $client->getId(),
                'nom' => $client->getNom(),
                'prenom' => $client->getPrenom(),
                'telephone' => $client->getTelephone(),
            ],
        ];
    }
}