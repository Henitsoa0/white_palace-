<?php

namespace App\Controller;

use App\Entity\Client;
use App\Entity\ReservationTable;
use App\Enum\ServiceRestaurant;
use App\Enum\StatutTable;
use App\Service\ReservationException;
use App\Service\ReservationTableService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/client/reservations-tables')]
class ReservationTableController extends AbstractController
{
    use LectureTrait;

    public function __construct(
        private ReservationTableService $service,
        private EntityManagerInterface $em,
    ) {
    }

    #[Route('', methods: ['POST'])]
    public function creer(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $date = $this->lireDate($d['date'] ?? null);
        $heure = $this->lireHeure($d['heure'] ?? null);
        $serviceResto = ServiceRestaurant::tryFrom((string) ($d['service'] ?? ''));

        if (!$date || !$heure) {
            return $this->json(['erreur' => 'Date (AAAA-MM-JJ) ou heure (HH:MM) invalide.'], 422);
        }
        if (!$serviceResto) {
            return $this->json(['erreur' => 'Service invalide (DEJEUNER ou DINER).'], 422);
        }

        try {
            $table = $this->service->creer(
                $this->client(),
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

    #[Route('', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $tables = $this->em->getRepository(ReservationTable::class)->findBy(
            ['client' => $this->client()],
            ['date' => 'DESC', 'heure' => 'DESC']
        );

        return $this->json(array_map(fn (ReservationTable $t) => $this->versTableau($t), $tables));
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detail(int $id): JsonResponse
    {
        $table = $this->trouverMienne($id);

        return $table
            ? $this->json($this->versTableau($table))
            : $this->json(['erreur' => 'Reservation introuvable.'], 404);
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifier(int $id, Request $request): JsonResponse
    {
        $table = $this->trouverMienne($id);
        if (!$table) {
            return $this->json(['erreur' => 'Reservation introuvable.'], 404);
        }

        $d = $this->lireJson($request);
        $date = $this->lireDate($d['date'] ?? null);
        $heure = $this->lireHeure($d['heure'] ?? null);
        $serviceResto = ServiceRestaurant::tryFrom((string) ($d['service'] ?? ''));
        if (!$date || !$heure || !$serviceResto) {
            return $this->json(['erreur' => 'Date, heure ou service invalide.'], 422);
        }

        try {
            $this->service->modifier(
                $table,
                $date,
                $heure,
                (int) ($d['couverts'] ?? 0),
                $serviceResto,
                $this->lireTexteOptionnel($d, 'emplacement'),
            );
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($table));
    }

    #[Route('/{id}/annulation', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function annuler(int $id): JsonResponse
    {
        $table = $this->trouverMienne($id);
        if (!$table) {
            return $this->json(['erreur' => 'Reservation introuvable.'], 404);
        }

        try {
            $this->service->changerStatut($table, StatutTable::ANNULEE);
        } catch (ReservationException $e) {
            return $this->json(['erreur' => $e->getMessage()], $e->getCodeHttp());
        }

        return $this->json($this->versTableau($table));
    }

    private function client(): Client
    {
        /** @var Client $client */
        $client = $this->getUser();

        return $client;
    }

    private function trouverMienne(int $id): ?ReservationTable
    {
        $table = $this->em->getRepository(ReservationTable::class)->find($id);

        return ($table && $table->getClient()?->getId() === $this->client()->getId()) ? $table : null;
    }

    private function versTableau(ReservationTable $t): array
    {
        return [
            'id' => $t->getId(),
            'reference' => $t->getReference(),
            'date' => $t->getDate()->format('Y-m-d'),
            'heure' => $t->getHeure()->format('H:i'),
            'couverts' => $t->getNbCouverts(),
            'service' => $t->getService()?->value,
            'emplacement' => $t->getEmplacement(),
            'statut' => $t->getStatut()?->value,
        ];
    }
}