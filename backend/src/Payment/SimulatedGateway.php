<?php

namespace App\Payment;

use App\Entity\Paiement;

/** Passerelle de démonstration : aucun argent réel, aucun appel externe. */
class SimulatedGateway implements PaymentGatewayInterface
{
    public function creerPaiement(Paiement $paiement): string
    {
        return 'SIM-'.strtoupper(bin2hex(random_bytes(6)));
    }

    public function urlPaiement(Paiement $paiement): ?string
    {
        return '/paiement-simule?reference='.$paiement->getReferencePasserelle();
    }

    public function rembourser(Paiement $paiement, string $montant): void
    {
        // Simulation : rien à appeler.
    }
}