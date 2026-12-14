<?php

namespace App\Repository;

use App\Entity\Chambre;
use App\Enum\StatutChambre;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Chambre>
 */
class ChambreRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Chambre::class);
    }

    /**
     * Chambres non en maintenance. Si des dates sont données, seules les chambres
     * sans réservation active (non annulée) qui chevauche la période sont renvoyées.
     *
     * @return Chambre[]
     */
    public function rechercher(
        ?\DateTimeImmutable $arrivee = null,
        ?\DateTimeImmutable $depart = null,
        ?int $capaciteMin = null,
        ?int $typeId = null,
    ): array {
        $qb = $this->createQueryBuilder('c')
            ->addSelect('t', 'e')
            ->join('c.typeChambre', 't')
            ->leftJoin('c.equipements', 'e')
            ->where('c.statut != :maintenance')
            ->setParameter('maintenance', StatutChambre::MAINTENANCE->value)
            ->orderBy('c.numero', 'ASC');

        if ($arrivee && $depart) {
            $qb->andWhere('NOT EXISTS (
                SELECT r.id FROM App\Entity\Reservation r
                WHERE r.chambre = c
                  AND r.statut != :annulee
                  AND r.dateArrivee < :depart
                  AND r.dateDepart > :arrivee
            )')
                ->setParameter('annulee', 'ANNULEE')
                ->setParameter('arrivee', $arrivee)
                ->setParameter('depart', $depart);
        }

        if ($capaciteMin) {
            $qb->andWhere('c.capacite >= :capacite')->setParameter('capacite', $capaciteMin);
        }

        if ($typeId) {
            $qb->andWhere('t.id = :type')->setParameter('type', $typeId);
        }

        return $qb->getQuery()->getResult();
    }
}