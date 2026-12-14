<?php

namespace App\Service;

use App\Entity\Facture;
use App\Entity\Paiement;
use App\Entity\Personnel;
use App\Entity\Remboursement;
use App\Entity\Reservation;
use App\Enum\ModePaiement;
use App\Enum\StatutPaiement;
use App\Enum\StatutReservation;
use App\Enum\TypePaiement;
use App\Payment\PaymentGatewayInterface;
use Doctrine\ORM\EntityManagerInterface;

class PaiementService
{
    public function __construct(
        private EntityManagerInterface $em,
        private PaymentGatewayInterface $gateway,
        private ParametreService $parametres,
        private NotificationService $notifications,
    ) {
    }

    /** Montant en centimes (évite les erreurs d'arrondi des décimaux). */
    public static function cents(string|float|int $valeur): int
    {
        return (int) round(((float) $valeur) * 100);
    }

    public function initier(Reservation $reservation, TypePaiement $type, ModePaiement $mode): Paiement
    {
        if (!in_array($reservation->getStatut(), [StatutReservation::EN_ATTENTE, StatutReservation::CONFIRMEE], true)) {
            throw new ReservationException('Cette reservation n\'accepte plus de paiement.', 409);
        }

        // Les tentatives précédentes jamais abouties sont abandonnées.
        foreach ($this->em->getRepository(Paiement::class)->findBy([
            'reservation' => $reservation,
            'statut' => StatutPaiement::IMPAYE->value,
        ]) as $ancien) {
            $this->em->remove($ancien);
        }
        $this->em->flush();

        $totalCents = self::cents($reservation->getPrixTotal());
        $payeCents = $this->payeCents($reservation);
        $resteCents = $totalCents - $payeCents;

        if ($resteCents <= 0) {
            throw new ReservationException('Cette reservation est deja entierement payee.', 409);
        }

        if ($type === TypePaiement::ACOMPTE) {
            if ($payeCents > 0) {
                throw new ReservationException('Un paiement a deja ete effectue : payez le solde.', 409);
            }
            $pourcentage = (float) $this->parametres->get('acompte_pourcentage', '30');
            $montantCents = (int) round($totalCents * $pourcentage / 100);
        } elseif ($type === TypePaiement::SOLDE) {
            if ($payeCents === 0) {
                throw new ReservationException('Aucun acompte verse : choisissez ACOMPTE ou TOTAL.', 409);
            }
            $montantCents = $resteCents;
        } else { // TOTAL
            if ($payeCents > 0) {
                throw new ReservationException('Un paiement a deja ete effectue : payez le solde.', 409);
            }
            $montantCents = $totalCents;
        }

        $paiement = new Paiement();
        $paiement->setReservation($reservation)
            ->setMontant(number_format($montantCents / 100, 2, '.', ''))
            ->setType($type)
            ->setMode($mode)
            ->setStatut(StatutPaiement::IMPAYE);

        if ($mode === ModePaiement::CARTE_EN_LIGNE) {
            $paiement->setReferencePasserelle($this->gateway->creerPaiement($paiement));
        }

        $this->em->persist($paiement);
        $this->em->flush();

        return $paiement;
    }

    /** Paiement réussi : statut, confirmation de la réservation, facture et e-mail. */
    public function confirmer(Paiement $paiement): Paiement
    {
        if ($paiement->getStatut() !== StatutPaiement::IMPAYE) {
            throw new ReservationException('Ce paiement a deja ete traite.', 409);
        }

        $resultat = $this->em->wrapInTransaction(function () use ($paiement) {
            $paiement->setStatut($paiement->getType() === TypePaiement::ACOMPTE ? StatutPaiement::PARTIEL : StatutPaiement::PAYE)
                ->setDatePaiement(new \DateTimeImmutable());

            $reservation = $paiement->getReservation();
            if ($reservation && $reservation->getStatut() === StatutReservation::EN_ATTENTE) {
                $reservation->setStatut(StatutReservation::CONFIRMEE);
            }

            $facture = new Facture();
            $facture->setNumero('TMP-'.bin2hex(random_bytes(4)))
                ->setDateEmission(new \DateTimeImmutable())
                ->setMontantTotal($paiement->getMontant())
                ->setPaiement($paiement);
            $this->em->persist($facture);
            $this->em->flush();

            // Numéro définitif, séquentiel : FAC-2026-00001
            $facture->setNumero(sprintf('FAC-%s-%05d', date('Y'), $facture->getId()));

            return $paiement;
        });

        // Après la transaction : l'e-mail n'est envoyé que si tout a réussi.
        $this->notifications->paiementConfirme($resultat);

        return $resultat;
    }

    public function rembourser(Paiement $paiement, mixed $montant, string $motif, Personnel $decideur): Remboursement
    {
        $reservation = $paiement->getReservation();
        if (!$reservation || $reservation->getStatut() !== StatutReservation::ANNULEE) {
            throw new ReservationException('Un remboursement n\'est possible que pour une reservation annulee.', 409);
        }
        if (!in_array($paiement->getStatut(), [StatutPaiement::PAYE, StatutPaiement::PARTIEL], true)) {
            throw new ReservationException('Ce paiement n\'est pas remboursable.', 409);
        }
        if (!is_numeric($montant) || self::cents($montant) <= 0) {
            throw new ReservationException('Le montant doit etre superieur a 0.');
        }
        if (trim($motif) === '') {
            throw new ReservationException('Le motif est obligatoire.');
        }

        $aRembourser = self::cents($montant);
        $reste = self::cents($paiement->getMontant()) - $this->montantRembourse($paiement);
        if ($aRembourser > $reste) {
            throw new ReservationException(sprintf('Montant trop eleve : %s maximum.', number_format($reste / 100, 2, '.', '')));
        }

        $remboursement = new Remboursement();
        $remboursement->setPaiement($paiement)
            ->setMontant(number_format($aRembourser / 100, 2, '.', ''))
            ->setMotif(trim($motif))
            ->setDate(new \DateTimeImmutable())
            ->setDecidePar($decideur);
        $this->em->persist($remboursement);

        $this->gateway->rembourser($paiement, $remboursement->getMontant());

        if ($aRembourser === $reste) {
            $paiement->setStatut(StatutPaiement::REMBOURSE);
        }
        $this->em->flush();

        return $remboursement;
    }

    /** Somme déjà remboursée sur un paiement, en centimes. */
    public function montantRembourse(Paiement $paiement): int
    {
        $total = 0;
        foreach ($this->em->getRepository(Remboursement::class)->findBy(['paiement' => $paiement]) as $r) {
            $total += self::cents($r->getMontant());
        }

        return $total;
    }

    /** Somme réellement payée sur une réservation, en centimes. */
    private function payeCents(Reservation $reservation): int
    {
        $total = 0;
        foreach ($this->em->getRepository(Paiement::class)->findBy(['reservation' => $reservation]) as $p) {
            if (in_array($p->getStatut(), [StatutPaiement::PAYE, StatutPaiement::PARTIEL], true)) {
                $total += self::cents($p->getMontant());
            }
        }

        return $total;
    }
}