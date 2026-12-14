<?php

namespace App\Service;

use App\Entity\Client;
use App\Entity\ConversationChat;
use App\Entity\Facture;
use App\Entity\MessageChat;
use App\Entity\Paiement;
use App\Entity\Personnel;
use App\Entity\Remboursement;
use App\Entity\Reservation;
use App\Entity\ReservationTable;
use App\Entity\Utilisateur;
use App\Enum\AuteurMessageChat;
use App\Enum\RolePersonnel;
use App\Enum\ServiceConversationChat;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Email;

class NotificationService
{
    public function __construct(
        private MailerInterface $mailer,
        private LoggerInterface $logger,
        private EntityManagerInterface $em,
        private FacturePdfService $pdf,
        #[Autowire('%env(MAIL_FROM)%')] private string $expediteur,
        #[Autowire('%env(FRONT_URL)%')] private string $urlFront,
        #[Autowire('%kernel.debug%')] private bool $debug,
    ) {
    }

    public function bienvenue(Client $client): void
    {
        $this->envoyer(
            $client->getEmail(),
            'White Palace Hotel - Bienvenue',
            '<p>Bonjour '.$this->e($client->getPrenom()).',</p>
             <p>Votre compte White Palace Hotel est cree. Vous pouvez maintenant reserver une chambre ou une table en ligne.</p>
             <p>A bientot !</p>'
        );
    }

    public function nouvelleConversationChat(ConversationChat $conversation): void
    {
        $service = $conversation->getService();
        if ($service === null) {
            return;
        }

        $roles = match ($service) {
            ServiceConversationChat::RECEPTION => [RolePersonnel::RECEPTIONNISTE, RolePersonnel::ADMINISTRATEUR],
            ServiceConversationChat::RESTAURANT => [RolePersonnel::RESPONSABLE_RESTAURANT, RolePersonnel::ADMINISTRATEUR],
            ServiceConversationChat::GENERAL => [RolePersonnel::ADMINISTRATEUR],
        };

        $destinataires = [];
        foreach ($roles as $role) {
            foreach ($this->em->getRepository(Personnel::class)->findBy(['role' => $role, 'actif' => true]) as $personnel) {
                $destinataires[$personnel->getEmail()] = $personnel;
            }
        }

        $serviceLibelle = match ($service) {
            ServiceConversationChat::RECEPTION => 'Réception',
            ServiceConversationChat::RESTAURANT => 'Restaurant',
            ServiceConversationChat::GENERAL => 'Équipe générale',
        };
        $extrait = '';
        foreach ($conversation->getMessages() as $message) {
            if ($message instanceof MessageChat && $message->getAuteur() === AuteurMessageChat::VISITEUR) {
                $extrait = $message->getContenu();
            }
        }
        $client = $conversation->getClient();
        $nom = $conversation->getNomContact() ?? ($client ? trim($client->getPrenom().' '.$client->getNom()) : 'Visiteur');
        $emailContact = $conversation->getEmailContact() ?? $client?->getEmail();
        $lien = rtrim($this->urlFront, '/').'/admin/chat';
        $html = '<p>Une nouvelle demande de chat est attribuée au service <strong>'.$serviceLibelle.'</strong>.</p>'
            .'<p>Conversation n° '.$conversation->getId().'.</p>'
            .'<p>Visiteur : '.$this->e($nom).($emailContact ? ' ('.$this->e($emailContact).')' : '').'</p>'
            .'<p>Message : '.nl2br($this->e($extrait)).'</p>'
            .'<p><a href="'.htmlspecialchars($lien, ENT_QUOTES, 'UTF-8').'">Ouvrir le chat d’assistance</a></p>';

        foreach ($destinataires as $personnel) {
            $this->envoyer(
                (string) $personnel->getEmail(),
                'White Palace Hotel - Nouvelle demande de chat ('.$serviceLibelle.')',
                $html,
            );
        }

        if ($destinataires === []) {
            $this->logger->warning('Aucun destinataire actif pour la nouvelle conversation de chat, service '.$service->value.'.');
        }
    }

    public function paiementConfirme(Paiement $paiement): void
    {
        $reservation = $paiement->getReservation();
        $client = $reservation?->getClient();
        if (!$client) {
            return;
        }

        $email = $this->creer(
            $client->getEmail(),
            'White Palace Hotel - Paiement recu ('.$reservation->getReference().')',
            '<p>Bonjour '.$this->e($client->getPrenom()).',</p>
             <p>Nous avons bien recu votre paiement de <strong>'.$this->ar($paiement->getMontant()).'</strong>
             pour la reservation <strong>'.$this->e($reservation->getReference()).'</strong>.</p>
             <p>Statut de la reservation : '.$this->e($reservation->getStatut()?->value).'.<br>Votre facture est jointe a ce message.</p>
             <p>A bientot au White Palace Hotel.</p>'
        );

        $facture = $this->em->getRepository(Facture::class)->findOneBy(['paiement' => $paiement]);
        if ($facture) {
            $email->attach($this->pdf->obtenir($facture), $facture->getNumero().'.pdf', 'application/pdf');
        }

        $this->expedier($email, $this->debug ? null : null);
    }

    public function reservationAnnulee(Reservation $reservation): void
    {
        $client = $reservation->getClient();
        $this->envoyer(
            $client->getEmail(),
            'White Palace Hotel - Reservation annulee ('.$reservation->getReference().')',
            '<p>Bonjour '.$this->e($client->getPrenom()).',</p>
             <p>Votre reservation <strong>'.$this->e($reservation->getReference()).'</strong>
             du '.$reservation->getDateArrivee()->format('d/m/Y').' au '.$reservation->getDateDepart()->format('d/m/Y').' est annulee.</p>
             <p>Si un paiement a ete effectue, l\'hotel etudiera un eventuel remboursement et vous en informera.</p>'
        );
    }

    public function remboursement(Remboursement $remboursement): void
    {
        $client = $remboursement->getPaiement()?->getReservation()?->getClient();
        if (!$client) {
            return;
        }

        $this->envoyer(
            $client->getEmail(),
            'White Palace Hotel - Remboursement effectue',
            '<p>Bonjour '.$this->e($client->getPrenom()).',</p>
             <p>Un remboursement de <strong>'.$this->ar($remboursement->getMontant()).'</strong> a ete effectue
             pour votre reservation <strong>'.$this->e($remboursement->getPaiement()->getReservation()->getReference()).'</strong>.</p>
             <p>Motif : '.$this->e($remboursement->getMotif()).'</p>'
        );
    }

    public function tableConfirmee(ReservationTable $table): void
    {
        $client = $table->getClient();
        $this->envoyer(
            $client->getEmail(),
            'White Palace Hotel - Table reservee ('.$table->getReference().')',
            '<p>Bonjour '.$this->e($client->getPrenom()).',</p>
             <p>Votre table au restaurant est confirmee :</p>
             <ul><li>Reference : <strong>'.$this->e($table->getReference()).'</strong></li>
             <li>Date : '.$table->getDate()->format('d/m/Y').' a '.$table->getHeure()->format('H:i').'</li>
             <li>Nombre de couverts : '.$table->getNbCouverts().'</li></ul>
             <p>A bientot !</p>'
        );
    }

    public function tableAnnulee(ReservationTable $table): void
    {
        $client = $table->getClient();
        $this->envoyer(
            $client->getEmail(),
            'White Palace Hotel - Reservation de table annulee ('.$table->getReference().')',
            '<p>Bonjour '.$this->e($client->getPrenom()).',</p>
             <p>Votre reservation de table <strong>'.$this->e($table->getReference()).'</strong>
             du '.$table->getDate()->format('d/m/Y').' est annulee.</p>'
        );
    }

    public function reinitialisation(Utilisateur $utilisateur, string $jeton): void
    {
        $lien = rtrim($this->urlFront, '/').'/reinitialiser-mot-de-passe?token='.$jeton;

        // En développement : le lien est aussi écrit dans var/log/dev.log pour tester sans serveur d'e-mail.
        $this->envoyer(
            $utilisateur->getEmail(),
            'White Palace Hotel - Reinitialisation du mot de passe',
            '<p>Bonjour,</p><p>Pour choisir un nouveau mot de passe, cliquez sur ce lien (valable 1 heure) :</p>
             <p><a href="'.htmlspecialchars($lien, ENT_QUOTES).'">Reinitialiser mon mot de passe</a></p>
             <p>Si vous n\'etes pas a l\'origine de cette demande, ignorez ce message.</p>',
            $this->debug ? $lien : null
        );
    }

    // ---------- Outils ----------

    private function e(?string $v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    private function ar(string|float|null $v): string
    {
        return number_format((float) $v, 0, ',', ' ').' Ar';
    }

    private function creer(string $destinataire, string $sujet, string $html): Email
    {
        return (new Email())->from($this->expediteur)->to($destinataire)->subject($sujet)->html($html);
    }

    private function envoyer(string $destinataire, string $sujet, string $html, ?string $lienDebug = null): void
    {
        $this->expedier($this->creer($destinataire, $sujet, $html), $lienDebug);
    }

    private function expedier(Email $email, ?string $lienDebug = null): void
    {
        if ($this->debug) {
            $this->logger->info(sprintf(
                'MAIL a %s | %s%s',
                $email->getTo()[0]->getAddress(),
                $email->getSubject(),
                $lienDebug ? ' | '.$lienDebug : ''
            ));
        }

        try {
            $this->mailer->send($email);
        } catch (\Throwable $e) {
            // Un e-mail qui échoue ne doit jamais annuler une réservation ou un paiement.
            $this->logger->error('Echec envoi e-mail : '.$e->getMessage());
        }
    }
}