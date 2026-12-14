<?php

namespace App\Payment;

use App\Entity\Paiement;

interface PaymentGatewayInterface
{
    /** Démarre un paiement chez le prestataire et renvoie sa référence. */
    public function creerPaiement(Paiement $paiement): string;

    /** Adresse de la page de paiement à afficher au client (null si pas de page). */
    public function urlPaiement(Paiement $paiement): ?string;

    /** Demande le remboursement au prestataire. */
    public function rembourser(Paiement $paiement, string $montant): void;
}