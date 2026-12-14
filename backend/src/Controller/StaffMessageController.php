<?php

namespace App\Controller;

use App\Entity\MessageContact;
use App\Entity\Personnel;
use App\Enum\StatutMessage;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/staff/messages')]
class StaffMessageController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('', methods: ['GET'])]
    public function liste(Request $request): JsonResponse
    {
        $criteres = [];
        $brut = $request->query->get('statut');
        if ($brut) {
            $statut = StatutMessage::tryFrom((string) $brut);
            if (!$statut) {
                return $this->json(['erreur' => 'Statut invalide.'], 422);
            }
            $criteres['statut'] = $statut;
        }

        $messages = $this->em->getRepository(MessageContact::class)->findBy($criteres, ['dateEnvoi' => 'DESC']);

        return $this->json(array_map(fn (MessageContact $m) => $this->versTableau($m), $messages));
    }

    #[Route('/{id}/statut', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function changerStatut(MessageContact $message, Request $request): JsonResponse
    {
        $statut = StatutMessage::tryFrom((string) ($this->lireJson($request)['statut'] ?? ''));
        if (!$statut) {
            return $this->json(['erreur' => 'Statut invalide (NOUVEAU, LU ou TRAITE).'], 422);
        }

        $message->setStatut($statut);
        $user = $this->getUser();
        if ($statut === StatutMessage::TRAITE && $user instanceof Personnel) {
            $message->setTraitePar($user);
        }
        $this->em->flush();

        return $this->json($this->versTableau($message));
    }

    private function versTableau(MessageContact $m): array
    {
        $par = $m->getTraitePar();

        return [
            'id' => $m->getId(),
            'nom' => $m->getNom(),
            'email' => $m->getEmail(),
            'sujet' => $m->getSujet(),
            'message' => $m->getMessage(),
            'date' => $m->getDateEnvoi()->format('Y-m-d H:i:s'),
            'statut' => $m->getStatut()?->value,
            'traitePar' => $par ? trim($par->getPrenom().' '.$par->getNom()) : null,
        ];
    }
}