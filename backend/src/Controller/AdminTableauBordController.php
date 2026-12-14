<?php

namespace App\Controller;

use App\Entity\Chambre;
use App\Entity\JournalAction;
use App\Entity\MessageContact;
use App\Entity\Reservation;
use App\Entity\ReservationTable;
use App\Enum\StatutMessage;
use App\Enum\StatutReservation;
use App\Enum\StatutTable;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin')]
class AdminTableauBordController extends AbstractController
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('/tableau-de-bord', methods: ['GET'])]
    public function tableauDeBord(): JsonResponse
    {
        $aujourdhui = new \DateTimeImmutable('today');

        $chambres = $this->grouper('SELECT c.statut AS cle, COUNT(c.id) AS n FROM '.Chambre::class.' c GROUP BY c.statut');
        $reservations = $this->grouper('SELECT r.statut AS cle, COUNT(r.id) AS n FROM '.Reservation::class.' r GROUP BY r.statut');
        $totalChambres = array_sum($chambres);
        $occupees = $reservations[StatutReservation::CHECK_IN->value] ?? 0;

        $arrivees = (int) $this->em->createQuery(
            'SELECT COUNT(r.id) FROM '.Reservation::class.' r WHERE r.dateArrivee = :j AND r.statut = :s'
        )->setParameter('j', $aujourdhui)->setParameter('s', StatutReservation::CONFIRMEE->value)->getSingleScalarResult();

        $departs = (int) $this->em->createQuery(
            'SELECT COUNT(r.id) FROM '.Reservation::class.' r WHERE r.dateDepart = :j AND r.statut = :s'
        )->setParameter('j', $aujourdhui)->setParameter('s', StatutReservation::CHECK_IN->value)->getSingleScalarResult();

        $tables = $this->em->createQuery(
            'SELECT COUNT(t.id) AS n, COALESCE(SUM(t.nbCouverts), 0) AS couverts FROM '.ReservationTable::class.' t
             WHERE t.date = :j AND t.statut NOT IN (:inactifs)'
        )->setParameter('j', $aujourdhui)
            ->setParameter('inactifs', [StatutTable::ANNULEE->value, StatutTable::TABLE_LIBEREE->value])
            ->getSingleResult();

        $nouveaux = $this->em->getRepository(MessageContact::class)->count(['statut' => StatutMessage::NOUVEAU]);

        return $this->json([
            'date' => $aujourdhui->format('Y-m-d'),
            'hebergement' => [
                'chambresParStatut' => $chambres,
                'reservationsParStatut' => $reservations,
                'arriveesAujourdhui' => $arrivees,
                'departsAujourdhui' => $departs,
                'tauxOccupation' => $totalChambres > 0 ? round($occupees / $totalChambres * 100, 1) : 0,
            ],
            'restaurant' => [
                'reservationsAujourdhui' => (int) $tables['n'],
                'couvertsAujourdhui' => (int) $tables['couverts'],
            ],
            'messagesNouveaux' => $nouveaux,
        ]);
    }

    #[Route('/journal', methods: ['GET'])]
    public function journal(Request $request): JsonResponse
    {
        $limite = max(1, min(200, (int) $request->query->get('limite', 50)));
        $lignes = $this->em->getRepository(JournalAction::class)->findBy([], ['dateAction' => 'DESC', 'id' => 'DESC'], $limite);

        return $this->json(array_map(fn (JournalAction $j) => [
            'id' => $j->getId(),
            'date' => $j->getDateAction()->format('Y-m-d H:i:s'),
            'action' => $j->getAction(),
            'entite' => $j->getEntite(),
            'personnel' => $j->getPersonnel()->getEmail(),
        ], $lignes));
    }

    /** @return array<string,int> */
    private function grouper(string $dql): array
    {
        $resultat = [];
        foreach ($this->em->createQuery($dql)->getResult() as $ligne) {
            $cle = $ligne['cle'] instanceof \BackedEnum ? $ligne['cle']->value : (string) $ligne['cle'];
            $resultat[$cle] = (int) $ligne['n'];
        }

        return $resultat;
    }
}