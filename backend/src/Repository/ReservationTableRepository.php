<?php

namespace App\Repository;

use App\Entity\ReservationTable;
use App\Enum\ServiceRestaurant;
use App\Enum\StatutTable;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<ReservationTable>
 */
class ReservationTableRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ReservationTable::class);
    }

    /** @return ReservationTable[] */
    public function rechercherPourRestaurant(
        ?\DateTimeImmutable $date = null,
        ?ServiceRestaurant $service = null,
        ?StatutTable $statut = null,
        ?string $q = null,
    ): array {
        $qb = $this->createQueryBuilder('t')
            ->join('t.client', 'cl')
            ->addSelect('cl')
            ->orderBy('t.date', 'ASC')
            ->addOrderBy('t.heure', 'ASC');

        if ($date) {
            $qb->andWhere('t.date = :jour')->setParameter('jour', $date);
        }
        if ($service) {
            $qb->andWhere('t.service = :service')->setParameter('service', $service->value);
        }
        if ($statut) {
            $qb->andWhere('t.statut = :statut')->setParameter('statut', $statut->value);
        }
        if ($q) {
            $qb->andWhere('t.reference LIKE :q OR cl.nom LIKE :q OR cl.prenom LIKE :q OR cl.email LIKE :q')
                ->setParameter('q', '%'.$q.'%');
        }

        return $qb->getQuery()->getResult();
    }
}