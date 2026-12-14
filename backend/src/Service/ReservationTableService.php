<?php

namespace App\Service;

use App\Entity\Client;
use App\Entity\CreneauService;
use App\Entity\ReservationTable;
use App\Enum\ServiceRestaurant;
use App\Enum\StatutTable;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

class ReservationTableService
{
    private const TRANSITIONS = [
        'EN_ATTENTE' => ['CONFIRMEE', 'ANNULEE'],
        'CONFIRMEE' => ['ARRIVES', 'ANNULEE'],
        'ARRIVES' => ['TABLE_LIBEREE'],
        'TABLE_LIBEREE' => [],
        'ANNULEE' => [],
    ];

    public function __construct(
        private EntityManagerInterface $em,
        private ParametreService $parametres,
    ) {
    }

    public function creneauPour(ServiceRestaurant $service): ?CreneauService
    {
        return $this->em->getRepository(CreneauService::class)->findOneBy(['service' => $service->value]);
    }

    /** Places encore libres pour un service un jour donné (règle de capacité). */
    public function placesRestantes(CreneauService $creneau, \DateTimeImmutable $date, ?ReservationTable $exclure = null): int
    {
        $qb = $this->em->createQueryBuilder()
            ->select('COALESCE(SUM(t.nbCouverts), 0)')
            ->from(ReservationTable::class, 't')
            ->where('t.creneau = :creneau')
            ->andWhere('t.date = :jour')
            ->andWhere('t.statut NOT IN (:inactifs)')
            ->setParameter('creneau', $creneau)
            ->setParameter('jour', $date)
            ->setParameter('inactifs', [StatutTable::ANNULEE->value, StatutTable::TABLE_LIBEREE->value]);

        if ($exclure && $exclure->getId()) {
            $qb->andWhere('t.id != :id')->setParameter('id', $exclure->getId());
        }

        $pris = (int) $qb->getQuery()->getSingleScalarResult();

        return max(0, $creneau->getCapaciteMax() - $pris);
    }

    public function creer(
        Client $client,
        \DateTimeImmutable $date,
        \DateTimeImmutable $heure,
        int $nbCouverts,
        ServiceRestaurant $service,
        ?string $emplacement,
    ): ReservationTable {
        $creneau = $this->creneauOuErreur($service);

        return $this->em->wrapInTransaction(function () use ($client, $creneau, $date, $heure, $nbCouverts, $service, $emplacement) {
            // Verrou : deux demandes simultanées sur le même service passent l'une après l'autre.
            $this->em->lock($creneau, LockMode::PESSIMISTIC_WRITE);
            $this->verifier($creneau, $date, $heure, $nbCouverts, null);

            $table = new ReservationTable();
            $table->setReference(sprintf('TAB-%s-%s', date('Y'), strtoupper(bin2hex(random_bytes(3)))))
                ->setClient($client)
                ->setStatut(StatutTable::CONFIRMEE);
            $this->appliquer($table, $creneau, $date, $heure, $nbCouverts, $service, $emplacement);

            $this->em->persist($table);

            return $table;
        });
    }

    public function modifier(
        ReservationTable $table,
        \DateTimeImmutable $date,
        \DateTimeImmutable $heure,
        int $nbCouverts,
        ServiceRestaurant $service,
        ?string $emplacement,
    ): ReservationTable {
        if (!in_array($table->getStatut(), [StatutTable::EN_ATTENTE, StatutTable::CONFIRMEE], true)) {
            throw new ReservationException('Cette reservation ne peut plus etre modifiee.', 409);
        }
        $creneau = $this->creneauOuErreur($service);

        return $this->em->wrapInTransaction(function () use ($table, $creneau, $date, $heure, $nbCouverts, $service, $emplacement) {
            $this->em->lock($creneau, LockMode::PESSIMISTIC_WRITE);
            $this->verifier($creneau, $date, $heure, $nbCouverts, $table);
            $this->appliquer($table, $creneau, $date, $heure, $nbCouverts, $service, $emplacement);

            return $table;
        });
    }

    public function changerStatut(ReservationTable $table, StatutTable $nouveau): ReservationTable
    {
        $actuel = $table->getStatut();

        if (!in_array($nouveau->value, self::TRANSITIONS[$actuel->value] ?? [], true)) {
            throw new ReservationException(
                sprintf('Passage de %s a %s impossible.', $actuel->value, $nouveau->value),
                409
            );
        }

        $table->setStatut($nouveau);
        $this->em->flush();

        return $table;
    }

    private function creneauOuErreur(ServiceRestaurant $service): CreneauService
    {
        $creneau = $this->creneauPour($service);
        if (!$creneau) {
            throw new ReservationException('Ce service n\'est pas propose.', 409);
        }

        return $creneau;
    }

    private function verifier(
        CreneauService $creneau,
        \DateTimeImmutable $date,
        \DateTimeImmutable $heure,
        int $nbCouverts,
        ?ReservationTable $exclure,
    ): void {
        if ($date < new \DateTimeImmutable('today')) {
            throw new ReservationException('La date ne peut pas etre dans le passe.');
        }
        if ($date->format('Y-m-d') === date('Y-m-d')
            && new \DateTimeImmutable('today '.$heure->format('H:i')) <= new \DateTimeImmutable('now')) {
            throw new ReservationException('Cette heure est deja passee.');
        }

        $ouverture = $creneau->getHeureOuverture()->format('H:i');
        $fermeture = $creneau->getHeureFermeture()->format('H:i');
        if ($heure->format('H:i') < $ouverture || $heure->format('H:i') > $fermeture) {
            throw new ReservationException(sprintf('Ce service est ouvert de %s a %s.', $ouverture, $fermeture));
        }

        $max = (int) $this->parametres->get('table_couverts_max', '10');
        if ($nbCouverts < 1 || $nbCouverts > $max) {
            throw new ReservationException(sprintf('Le nombre de couverts doit etre compris entre 1 et %d.', $max));
        }

        $restantes = $this->placesRestantes($creneau, $date, $exclure);
        if ($nbCouverts > $restantes) {
            throw new ReservationException(
                $restantes > 0
                    ? sprintf('Il ne reste que %d places pour ce service.', $restantes)
                    : 'Ce service est complet.',
                409
            );
        }
    }

    private function appliquer(
        ReservationTable $table,
        CreneauService $creneau,
        \DateTimeImmutable $date,
        \DateTimeImmutable $heure,
        int $nbCouverts,
        ServiceRestaurant $service,
        ?string $emplacement,
    ): void {
        $table->setDate($date)
            ->setHeure($heure)
            ->setNbCouverts($nbCouverts)
            ->setService($service)
            ->setEmplacement($emplacement)
            ->setCreneau($creneau);
    }
}