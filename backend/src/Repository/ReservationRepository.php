<?php

namespace App\Repository;

use App\Entity\Chambre;
use App\Entity\Reservation;
use App\Enum\StatutReservation;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Reservation>
 */
class ReservationRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Reservation::class);
    }

    /**
     * Vrai si aucune réservation active (non annulée) ne chevauche la période.
     * $exclure permet d'ignorer la réservation qu'on est en train de modifier.
     */
    public function chambreEstLibre(
        Chambre $chambre,
        \DateTimeImmutable $arrivee,
        \DateTimeImmutable $depart,
        ?Reservation $exclure = null,
    ): bool {
        $qb = $this->createQueryBuilder('r')
            ->select('COUNT(r.id)')
            ->where('r.chambre = :chambre')
            ->andWhere('r.statut != :annulee')
            ->andWhere('r.dateArrivee < :depart')
            ->andWhere('r.dateDepart > :arrivee')
            ->setParameter('chambre', $chambre)
            ->setParameter('annulee', 'ANNULEE')
            ->setParameter('arrivee', $arrivee)
            ->setParameter('depart', $depart);

        if ($exclure && $exclure->getId()) {
            $qb->andWhere('r.id != :id')->setParameter('id', $exclure->getId());
        }

        return (int) $qb->getQuery()->getSingleScalarResult() === 0;
    }

    /**
     * Recherche pour le planning : par statut, par période (séjours qui chevauchent du..au),
     * par jour d'arrivée, ou par texte (référence, nom, prénom, e-mail du client).
     *
     * @return Reservation[]
     */
    public function rechercherPourPersonnel(
        ?StatutReservation $statut = null,
        ?\DateTimeImmutable $du = null,
        ?\DateTimeImmutable $au = null,
        ?\DateTimeImmutable $arriveeLe = null,
        ?string $q = null,
    ): array {
        $qb = $this->createQueryBuilder('r')
            ->join('r.client', 'cl')
            ->join('r.chambre', 'ch')
            ->addSelect('cl', 'ch')
            ->orderBy('r.dateArrivee', 'ASC')
            ->addOrderBy('r.id', 'ASC');

        if ($statut) {
            $qb->andWhere('r.statut = :statut')->setParameter('statut', $statut->value);
        }
        if ($du) {
            $qb->andWhere('r.dateDepart > :du')->setParameter('du', $du);
        }
        if ($au) {
            $qb->andWhere('r.dateArrivee < :au')->setParameter('au', $au);
        }
        if ($arriveeLe) {
            $qb->andWhere('r.dateArrivee = :jour')->setParameter('jour', $arriveeLe);
        }
        if ($q) {
            $qb->andWhere('r.reference LIKE :q OR cl.nom LIKE :q OR cl.prenom LIKE :q OR cl.email LIKE :q')
                ->setParameter('q', '%'.$q.'%');
        }

        return $qb->getQuery()->getResult();
    }
}