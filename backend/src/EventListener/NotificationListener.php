<?php

namespace App\EventListener;

use App\Entity\Client;
use App\Entity\Remboursement;
use App\Entity\Reservation;
use App\Entity\ReservationTable;
use App\Enum\StatutReservation;
use App\Enum\StatutTable;
use App\Service\NotificationService;
use Doctrine\Bundle\DoctrineBundle\Attribute\AsDoctrineListener;
use Doctrine\ORM\Event\OnFlushEventArgs;
use Doctrine\ORM\Event\PostFlushEventArgs;
use Doctrine\ORM\Events;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Repère les changements de la base pendant l'enregistrement (onFlush)
 * et envoie les e-mails une fois l'enregistrement terminé (postFlush).
 */
#[AsDoctrineListener(event: Events::onFlush)]
#[AsDoctrineListener(event: Events::postFlush)]
class NotificationListener
{
    /** @var array<int, array{0: string, 1: object}> */
    private array $enAttente = [];

    public function __construct(
        #[Autowire(service: NotificationService::class, lazy: true)]
        private NotificationService $notifications,
    ) {
    }

    public function onFlush(OnFlushEventArgs $args): void
    {
        $uow = $args->getObjectManager()->getUnitOfWork();

        foreach ($uow->getScheduledEntityInsertions() as $entite) {
            if ($entite instanceof Client) {
                $this->enAttente[] = ['bienvenue', $entite];
            } elseif ($entite instanceof ReservationTable && $entite->getStatut() === StatutTable::CONFIRMEE) {
                $this->enAttente[] = ['tableConfirmee', $entite];
            } elseif ($entite instanceof Remboursement) {
                $this->enAttente[] = ['remboursement', $entite];
            }
        }

        foreach ($uow->getScheduledEntityUpdates() as $entite) {
            $changements = $uow->getEntityChangeSet($entite);
            if (!isset($changements['statut'])) {
                continue;
            }
            $nouveau = $changements['statut'][1];

            if ($entite instanceof Reservation && $nouveau === StatutReservation::ANNULEE) {
                $this->enAttente[] = ['reservationAnnulee', $entite];
            } elseif ($entite instanceof ReservationTable && $nouveau === StatutTable::ANNULEE) {
                $this->enAttente[] = ['tableAnnulee', $entite];
            }
        }
    }

    public function postFlush(PostFlushEventArgs $args): void
    {
        if (!$this->enAttente) {
            return;
        }

        $taches = $this->enAttente;
        $this->enAttente = []; // vidé avant l'envoi pour éviter toute boucle

        foreach ($taches as [$methode, $entite]) {
            $this->notifications->$methode($entite);
        }
    }
}