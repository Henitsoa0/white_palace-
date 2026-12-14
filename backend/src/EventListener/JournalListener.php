<?php

namespace App\EventListener;

use App\Entity\JournalAction;
use App\Entity\Personnel;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ResponseEvent;

/** Enregistre automatiquement chaque modification réussie faite par le personnel. */
#[AsEventListener(event: ResponseEvent::class)]
class JournalListener
{
    public function __construct(
        private EntityManagerInterface $em,
        private Security $security,
    ) {
    }

    public function __invoke(ResponseEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $request = $event->getRequest();
        $statut = $event->getResponse()->getStatusCode();
        $chemin = $request->getPathInfo();

        if ($request->isMethodSafe() || $statut >= 400
            || !(str_starts_with($chemin, '/api/admin') || str_starts_with($chemin, '/api/staff'))) {
            return;
        }

        $user = $this->security->getUser();
        if (!$user instanceof Personnel) {
            return;
        }

        try {
            $journal = new JournalAction();
            $journal->setAction(mb_substr($request->getMethod().' '.$chemin, 0, 100))
                ->setEntite($this->entiteDepuisChemin($chemin))
                ->setDateAction(new \DateTimeImmutable())
                ->setPersonnel($user);
            $this->em->persist($journal);
            $this->em->flush();
        } catch (\Throwable) {
            // Le journal ne doit jamais faire échouer la requête principale.
        }
    }

    /** /api/admin/chambres/12 => "chambres" ; /api/staff/reservations/5/confirmer => "reservations/confirmer" */
    private function entiteDepuisChemin(string $chemin): ?string
    {
        $segments = array_values(array_filter(explode('/', $chemin), fn (string $s) => $s !== ''));
        $segments = array_slice($segments, 2); // retire "api" et "admin"/"staff"
        $segments = array_filter($segments, fn (string $s) => !ctype_digit($s));
        $entite = mb_substr(implode('/', $segments), 0, 100);

        return $entite !== '' ? $entite : null;
    }
}