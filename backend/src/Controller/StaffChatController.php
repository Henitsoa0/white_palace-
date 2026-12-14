<?php

namespace App\Controller;

use App\Entity\ConversationChat;
use App\Entity\MessageChat;
use App\Entity\Personnel;
use App\Enum\AuteurMessageChat;
use App\Enum\ServiceConversationChat;
use App\Enum\StatutConversationChat;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/staff/chat')]
class StaffChatController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('', methods: ['GET'])]
    public function liste(Request $request): JsonResponse
    {
        $repository = $this->em->getRepository(ConversationChat::class);
        $requete = $repository->createQueryBuilder('conversation');
        $servicesAutorises = $this->servicesAutorises();
        if (!$this->isGranted('ROLE_ADMIN')) {
            $requete
                ->andWhere('conversation.service IN (:services)')
                ->setParameter('services', array_map(static fn (ServiceConversationChat $service) => $service->value, $servicesAutorises));
        }

        $brut = $request->query->get('statut');
        if ($brut) {
            $statut = StatutConversationChat::tryFrom((string) $brut);
            if (!$statut) {
                return $this->json(['erreur' => 'Statut de conversation invalide.'], 422);
            }
            $requete->andWhere('conversation.statut = :statut')->setParameter('statut', $statut->value);
        }

        $serviceBrut = $request->query->get('service');
        if ($serviceBrut) {
            if ($serviceBrut === 'NON_AFFECTE') {
                if (!$this->isGranted('ROLE_ADMIN')) {
                    return $this->json(['erreur' => 'Seul un administrateur peut consulter les demandes non orientées.'], 403);
                }
                $requete->andWhere('conversation.service IS NULL');
            } else {
                $service = ServiceConversationChat::tryFrom((string) $serviceBrut);
                if (!$service) {
                    return $this->json(['erreur' => 'Service invalide.'], 422);
                }
                if (!$this->isGranted('ROLE_ADMIN') && !in_array($service, $servicesAutorises, true)) {
                    return $this->json(['erreur' => 'Vous ne pouvez pas consulter la file de ce service.'], 403);
                }
                $requete->andWhere('conversation.service = :service')->setParameter('service', $service->value);
            }
        }

        $conversations = $requete
            ->orderBy('conversation.misAJourLe', 'DESC')
            ->setMaxResults(200)
            ->getQuery()
            ->getResult();

        return $this->json(array_map(fn (ConversationChat $conversation) => $this->resume($conversation), $conversations));
    }

    #[Route('/nombre-en-attente', methods: ['GET'])]
    public function nombreEnAttente(): JsonResponse
    {
        $requete = $this->em->getRepository(ConversationChat::class)
            ->createQueryBuilder('conversation')
            ->leftJoin('conversation.messages', 'message')
            ->select('COUNT(DISTINCT conversation.id) AS nombre', 'COALESCE(MAX(message.id), 0) AS dernierMessageId')
            ->andWhere('conversation.statut = :statut')
            ->setParameter('statut', StatutConversationChat::EN_ATTENTE->value);

        if (!$this->isGranted('ROLE_ADMIN')) {
            $services = $this->servicesAutorises();
            $requete
                ->andWhere('conversation.service IN (:services)')
                ->setParameter('services', array_map(static fn (ServiceConversationChat $service) => $service->value, $services));
        }

        $compteurs = $requete->getQuery()->getSingleResult();

        return $this->json([
            'nombre' => (int) $compteurs['nombre'],
            'dernierMessageId' => (int) $compteurs['dernierMessageId'],
        ]);
    }

    #[Route('/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detail(ConversationChat $conversation): JsonResponse
    {
        if ($erreur = $this->verifierAccesService($conversation)) {
            return $erreur;
        }

        return $this->json($this->serialiserConversation($conversation));
    }

    #[Route('/{id}/messages', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function repondre(ConversationChat $conversation, Request $request): JsonResponse
    {
        if ($erreur = $this->verifierAccesService($conversation)) {
            return $erreur;
        }

        $texte = trim((string) ($this->lireJson($request)['message'] ?? ''));
        if ($texte === '' || mb_strlen($texte) > 2000) {
            return $this->json(['erreur' => 'La réponse doit contenir entre 1 et 2000 caractères.'], 422);
        }

        $personnel = $this->getUser();
        if (!$personnel instanceof Personnel) {
            return $this->json(['erreur' => 'Un membre du personnel doit être connecté.'], 403);
        }

        $message = (new MessageChat(AuteurMessageChat::ADMIN, $texte))->setReponduPar($personnel);
        $conversation
            ->ajouterMessage($message)
            ->setStatut(StatutConversationChat::REPONDU);
        $this->em->flush();

        return $this->json($this->serialiserConversation($conversation), 201);
    }

    #[Route('/{id}/fermer', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function fermer(ConversationChat $conversation): JsonResponse
    {
        if ($erreur = $this->verifierAccesService($conversation)) {
            return $erreur;
        }

        $conversation->setStatut(StatutConversationChat::FERME);
        $this->em->flush();

        return $this->json($this->resume($conversation));
    }

    private function resume(ConversationChat $conversation): array
    {
        $dernier = $conversation->getMessages()->last();
        $client = $conversation->getClient();
        $nom = $conversation->getNomContact();
        if ($nom === null && $client) {
            $nom = trim($client->getPrenom().' '.$client->getNom());
        }

        return [
            'id' => $conversation->getId(),
            'nom' => $nom,
            'email' => $conversation->getEmailContact() ?? $client?->getEmail(),
            'statut' => $conversation->getStatut()->value,
            'service' => $conversation->getService()?->value,
            'miseAJour' => $conversation->getMisAJourLe()->format(DATE_ATOM),
            'dernierMessage' => $dernier instanceof MessageChat ? $dernier->getContenu() : '',
        ];
    }

    /**
     * @return list<ServiceConversationChat>
     */
    private function servicesAutorises(): array
    {
        $services = [];
        if ($this->isGranted('ROLE_RECEPTIONNISTE')) {
            $services[] = ServiceConversationChat::RECEPTION;
        }
        if ($this->isGranted('ROLE_RESPONSABLE')) {
            $services[] = ServiceConversationChat::RESTAURANT;
        }

        return $services;
    }

    private function verifierAccesService(ConversationChat $conversation): ?JsonResponse
    {
        if ($this->isGranted('ROLE_ADMIN')) {
            return null;
        }

        $service = $conversation->getService();
        if ($service !== null && in_array($service, $this->servicesAutorises(), true)) {
            return null;
        }

        return $this->json(['erreur' => 'Cette conversation appartient à un autre service.'], 403);
    }

    private function serialiserConversation(ConversationChat $conversation): array
    {
        return [
            ...$this->resume($conversation),
            'messages' => array_map(static fn (MessageChat $message) => [
                'id' => $message->getId(),
                'auteur' => $message->getAuteur()->value,
                'contenu' => $message->getContenu(),
                'date' => $message->getDateEnvoi()->format(DATE_ATOM),
                'reponduPar' => $message->getReponduPar()
                    ? trim($message->getReponduPar()->getPrenom().' '.$message->getReponduPar()->getNom())
                    : null,
            ], $conversation->getMessages()->toArray()),
        ];
    }
}
