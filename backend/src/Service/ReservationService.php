<?php

namespace App\Service;

use App\Entity\Chambre;
use App\Entity\Client;
use App\Entity\Personnel;
use App\Entity\Reservation;
use App\Enum\StatutChambre;
use App\Enum\StatutReservation;
use App\Repository\ReservationRepository;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

class ReservationService
{
    private const TRANSITIONS = [
        'EN_ATTENTE' => ['CONFIRMEE', 'ANNULEE'],
        'CONFIRMEE' => ['CHECK_IN', 'ANNULEE'],
        'CHECK_IN' => ['CHECK_OUT'],
        'CHECK_OUT' => [],
        'ANNULEE' => [],
    ];

    public function __construct(
        private EntityManagerInterface $em,
        private ReservationRepository $reservations,
        private ParametreService $parametres,
    ) {
    }

    /** Nuits x tarif, puis taxes. */
    public function calculerPrix(Chambre $chambre, \DateTimeImmutable $arrivee, \DateTimeImmutable $depart): array
    {
        $nuits = (int) $arrivee->diff($depart)->days;
        $sousTotal = round($nuits * (float) $chambre->getPrixNuit(), 2);
        $taux = (float) $this->parametres->get('taux_taxe', '10');
        $taxes = round($sousTotal * $taux / 100, 2);

        return [
            'nuits' => $nuits,
            'sousTotal' => $sousTotal,
            'taxes' => $taxes,
            'total' => round($sousTotal + $taxes, 2),
        ];
    }

    public function creer(
        Client $client,
        Chambre $chambre,
        \DateTimeImmutable $arrivee,
        \DateTimeImmutable $depart,
        int $adultes,
        int $enfants,
        ?Personnel $creePar = null,
    ): Reservation {
        return $this->em->wrapInTransaction(function () use ($client, $chambre, $arrivee, $depart, $adultes, $enfants, $creePar) {
            // Verrou : deux demandes simultanées sur la même chambre passent l'une après l'autre.
            $this->em->lock($chambre, LockMode::PESSIMISTIC_WRITE);
            $this->verifier($chambre, $arrivee, $depart, $adultes, $enfants, null);

            $reservation = new Reservation();
            $reservation->setReference($this->genererReference())
                ->setClient($client)
                ->setChambre($chambre)
                ->setCreePar($creePar);
            $this->appliquer($reservation, $chambre, $arrivee, $depart, $adultes, $enfants);

            $this->em->persist($reservation);

            return $reservation;
        });
    }

    public function modifier(
        Reservation $reservation,
        \DateTimeImmutable $arrivee,
        \DateTimeImmutable $depart,
        int $adultes,
        int $enfants,
    ): Reservation {
        if ($reservation->getStatut() !== StatutReservation::EN_ATTENTE) {
            throw new ReservationException(
                'Seule une reservation en attente peut etre modifiee. Contactez l\'hotel pour toute autre modification.',
                409
            );
        }

        return $this->em->wrapInTransaction(function () use ($reservation, $arrivee, $depart, $adultes, $enfants) {
            $chambre = $reservation->getChambre();
            $this->em->lock($chambre, LockMode::PESSIMISTIC_WRITE);
            $this->verifier($chambre, $arrivee, $depart, $adultes, $enfants, $reservation);
            $this->appliquer($reservation, $chambre, $arrivee, $depart, $adultes, $enfants);

            return $reservation;
        });
    }

    public function annuler(Reservation $reservation): Reservation
    {
        if (!in_array($reservation->getStatut(), [StatutReservation::EN_ATTENTE, StatutReservation::CONFIRMEE], true)) {
            throw new ReservationException('Cette reservation ne peut plus etre annulee.', 409);
        }

        $reservation->setStatut(StatutReservation::ANNULEE);
        $this->em->flush();

        return $reservation;
    }

    private function verifier(
        Chambre $chambre,
        \DateTimeImmutable $arrivee,
        \DateTimeImmutable $depart,
        int $adultes,
        int $enfants,
        ?Reservation $exclure,
    ): void {
        if ($depart <= $arrivee) {
            throw new ReservationException('La date de depart doit etre apres la date d\'arrivee.');
        }
        if ($arrivee < new \DateTimeImmutable('today')) {
            throw new ReservationException('La date d\'arrivee ne peut pas etre dans le passe.');
        }

        $nuits = (int) $arrivee->diff($depart)->days;
        $min = (int) $this->parametres->get('sejour_min_nuits', '1');
        $max = (int) $this->parametres->get('sejour_max_nuits', '30');
        if ($nuits < $min || $nuits > $max) {
            throw new ReservationException(sprintf('Le sejour doit durer entre %d et %d nuits.', $min, $max));
        }

        if ($adultes < 1) {
            throw new ReservationException('Au moins un adulte est requis.');
        }
        if ($enfants < 0) {
            throw new ReservationException('Le nombre d\'enfants est invalide.');
        }
        if ($adultes + $enfants > $chambre->getCapacite()) {
            throw new ReservationException(sprintf('Capacite depassee : %d personnes maximum.', $chambre->getCapacite()));
        }

        if ($chambre->getStatut() === StatutChambre::MAINTENANCE) {
            throw new ReservationException('Cette chambre n\'est pas reservable actuellement.', 409);
        }
        if (!$this->reservations->chambreEstLibre($chambre, $arrivee, $depart, $exclure)) {
            throw new ReservationException('Cette chambre n\'est pas disponible sur ces dates.', 409);
        }
    }

    private function appliquer(
        Reservation $reservation,
        Chambre $chambre,
        \DateTimeImmutable $arrivee,
        \DateTimeImmutable $depart,
        int $adultes,
        int $enfants,
    ): void {
        $prix = $this->calculerPrix($chambre, $arrivee, $depart);

        $reservation->setDateArrivee($arrivee)
            ->setDateDepart($depart)
            ->setNbAdultes($adultes)
            ->setNbEnfants($enfants)
            ->setTaxes(number_format($prix['taxes'], 2, '.', ''))
            ->setPrixTotal(number_format($prix['total'], 2, '.', ''));
    }

    private function genererReference(): string
    {
        return sprintf('WPH-%s-%s', date('Y'), strtoupper(bin2hex(random_bytes(3))));
    }

    public function changerStatut(Reservation $reservation, StatutReservation $nouveau): Reservation
    {
        $actuel = $reservation->getStatut();

        if (!in_array($nouveau->value, self::TRANSITIONS[$actuel->value] ?? [], true)) {
            throw new ReservationException(
                sprintf('Passage de %s a %s impossible.', $actuel->value, $nouveau->value),
                409
            );
        }

        if ($nouveau === StatutReservation::CHECK_IN && new \DateTimeImmutable('today') < $reservation->getDateArrivee()) {
            throw new ReservationException('Le check-in est impossible avant la date d\'arrivee.', 409);
        }

        $reservation->setStatut($nouveau);

        if ($nouveau === StatutReservation::CHECK_OUT) {
            $reservation->getChambre()->setStatut(StatutChambre::NETTOYAGE);
        }

        $this->em->flush();

        return $reservation;
    }
}