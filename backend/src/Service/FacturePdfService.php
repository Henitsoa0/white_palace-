<?php

namespace App\Service;

use App\Entity\Facture;
use Dompdf\Dompdf;
use Dompdf\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

class FacturePdfService
{
    public function __construct(
        private EntityManagerInterface $em,
        #[Autowire('%kernel.project_dir%/var/factures')] private string $dossier,
    ) {
    }

    /** Renvoie le PDF : le fichier enregistré s'il existe, sinon il est créé puis enregistré. */
    public function obtenir(Facture $facture): string
    {
        $nom = $facture->getFichierPdf();
        if ($nom) {
            $chemin = $this->dossier.'/'.basename($nom);
            if (is_file($chemin)) {
                return (string) file_get_contents($chemin);
            }
        }

        $contenu = $this->generer($facture);

        if (!is_dir($this->dossier)) {
            mkdir($this->dossier, 0775, true);
        }
        $nom = $facture->getNumero().'.pdf';
        file_put_contents($this->dossier.'/'.$nom, $contenu);
        $facture->setFichierPdf($nom);
        $this->em->flush();

        return $contenu;
    }

    private function generer(Facture $facture): string
    {
        $paiement = $facture->getPaiement();
        $reservation = $paiement->getReservation();
        $client = $reservation->getClient();
        $nuits = (int) $reservation->getDateArrivee()->diff($reservation->getDateDepart())->days;

        $e = fn ($v) => htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
        $f = fn ($v) => number_format((float) $v, 0, ',', ' ').' Ar';

        $html = '<html><head><meta charset="UTF-8"><style>
            body { font-family: "DejaVu Sans", sans-serif; font-size: 12px; color: #222; }
            h1 { font-size: 22px; margin: 0; } .muted { color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 18px; }
            th, td { border-bottom: 1px solid #ccc; padding: 8px; text-align: left; }
            th { background: #f3f3f3; } .droite { text-align: right; }
            .total td { font-weight: bold; border-top: 2px solid #222; }
        </style></head><body>
        <h1>White Palace Hotel</h1>
        <p class="muted">Facture '.$e($facture->getNumero()).' &middot; emise le '.$e($facture->getDateEmission()->format('d/m/Y')).'</p>
        <p><strong>Client</strong><br>'.$e($client->getPrenom().' '.$client->getNom()).'<br>'.$e($client->getEmail()).'</p>
        <p><strong>Reservation</strong> '.$e($reservation->getReference()).'<br>
        Chambre : '.$e($reservation->getChambre()->getNom()).'<br>
        Du '.$e($reservation->getDateArrivee()->format('d/m/Y')).' au '.$e($reservation->getDateDepart()->format('d/m/Y')).' ('.$nuits.' nuit(s))</p>
        <table>
            <tr><th>Description</th><th class="droite">Montant</th></tr>
            <tr><td>Sejour (taxes incluses)</td><td class="droite">'.$f($reservation->getPrixTotal()).'</td></tr>
            <tr><td class="muted">dont taxes</td><td class="droite muted">'.$f($reservation->getTaxes()).'</td></tr>
            <tr class="total"><td>Montant regle ('.$e($paiement->getType()?->value).' - '.$e($paiement->getMode()?->value).')</td>
                <td class="droite">'.$f($facture->getMontantTotal()).'</td></tr>
        </table>
        <p class="muted" style="margin-top:30px">Merci de votre confiance.</p>
        </body></html>';

        $options = new Options();
        $options->set('isRemoteEnabled', false);
        $options->set('defaultFont', 'DejaVu Sans');

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->setPaper('A4');
        $dompdf->render();

        return $dompdf->output();
    }
}