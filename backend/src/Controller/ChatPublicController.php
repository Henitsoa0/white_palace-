<?php

namespace App\Controller;

use App\Entity\Client;
use App\Entity\ConversationChat;
use App\Entity\MessageChat;
use App\Entity\Personnel;
use App\Enum\AuteurMessageChat;
use App\Enum\ServiceConversationChat;
use App\Enum\StatutConversationChat;
use App\Service\NotificationService;
use App\Service\ReponseFaqChat;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/chat')]
class ChatPublicController extends AbstractController
{
    use LectureTrait;

    public function __construct(
        private EntityManagerInterface $em,
        private ReponseFaqChat $reponseFaq,
        private NotificationService $notifications,
    ) {
    }

    #[Route('/conversation', methods: ['GET'])]
    public function lireConversation(Request $request): JsonResponse
    {
        $resolution = $this->resoudreConversation($request, false);
        if ($resolution instanceof JsonResponse) {
            return $resolution;
        }

        if ($resolution === null) {
            return $this->json(['conversation' => null, 'messages' => []]);
        }

        [$conversation, $nouvelleCle] = $resolution;
        $this->em->flush();

        $reponse = $this->serialiserConversation($conversation);
        if ($nouvelleCle !== null) {
            $reponse['cleVisiteur'] = $nouvelleCle;
            $reponse['codeRecuperation'] = $this->formaterCode($nouvelleCle);
        }

        return $this->json($reponse);
    }

    #[Route('/messages', methods: ['POST'])]
    public function envoyerMessage(Request $request): JsonResponse
    {
        $donnees = $this->lireJson($request);
        $texte = trim((string) ($donnees['message'] ?? ''));
        if ($texte === '' || mb_strlen($texte) > 2000) {
            return $this->json(['erreur' => 'Le message doit contenir entre 1 et 2000 caractères.'], 422);
        }

        $nom = trim((string) ($donnees['nom'] ?? ''));
        $email = trim((string) ($donnees['email'] ?? ''));
        if (mb_strlen($nom) > 100) {
            return $this->json(['erreur' => 'Le nom ne peut pas dépasser 100 caractères.'], 422);
        }
        if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 180)) {
            return $this->json(['erreur' => 'Adresse e-mail invalide.'], 422);
        }

        $resolution = $this->resoudreConversation($request, true);
        if ($resolution instanceof JsonResponse) {
            return $resolution;
        }
        [$conversation, $nouvelleCle] = $resolution;

        $client = $conversation->getClient();
        if ($client instanceof Client) {
            $conversation->setNomContact(trim($client->getPrenom().' '.$client->getNom()));
            $conversation->setEmailContact($client->getEmail());
        } else {
            if ($nom !== '') {
                $conversation->setNomContact($nom);
            }
            if ($email !== '') {
                $conversation->setEmailContact($email);
            }
        }

        $conversation->ajouterMessage(new MessageChat(AuteurMessageChat::VISITEUR, $texte));

        $faq = $this->reponseFaq->trouver($texte);
        if ($faq) {
            if ($conversation->getStatut() !== StatutConversationChat::EN_ATTENTE) {
                $conversation->setStatut(StatutConversationChat::AUTOMATIQUE);
            }
            $conversation->ajouterMessage(new MessageChat(AuteurMessageChat::ROBOT, (string) $faq->getReponse()));
        } else {
            $conversation
                ->setStatut(StatutConversationChat::EN_ATTENTE)
                ->ajouterMessage(new MessageChat(
                    AuteurMessageChat::ROBOT,
                    'Merci pour votre message. Je ne trouve pas de réponse dans la FAQ ; un membre de notre équipe pourra vous répondre ici.',
                ));
        }

        $this->em->persist($conversation);
        $this->em->flush();

        $reponse = $this->serialiserConversation($conversation);
        if ($nouvelleCle !== null) {
            $reponse['cleVisiteur'] = $nouvelleCle;
            $reponse['codeRecuperation'] = $this->formaterCode($nouvelleCle);
        }

        return $this->json($reponse, 201);
    }

    #[Route('/service', methods: ['POST'])]
    public function choisirService(Request $request): JsonResponse
    {
        $service = ServiceConversationChat::tryFrom((string) ($this->lireJson($request)['service'] ?? ''));
        if (!$service) {
            return $this->json(['erreur' => 'Service invalide. Choisissez RECEPTION, RESTAURANT ou GENERAL.'], 422);
        }

        $resolution = $this->resoudreConversation($request, false);
        if ($resolution instanceof JsonResponse) {
            return $resolution;
        }
        if ($resolution === null) {
            return $this->json(['erreur' => 'Conversation introuvable.'], 404);
        }

        [$conversation, $nouvelleCle] = $resolution;
        if ($conversation->getStatut() !== StatutConversationChat::EN_ATTENTE) {
            return $this->json(['erreur' => 'Seule une demande en attente peut être orientée vers un service.'], 409);
        }

        $serviceActuel = $conversation->getService();
        if ($serviceActuel !== null) {
            if ($serviceActuel !== $service) {
                return $this->json(['erreur' => 'Cette demande a déjà été transmise à un service.'], 409);
            }

            return $this->json($this->serialiserConversation($conversation));
        }

        $conversation->setService($service)->ajouterMessage(new MessageChat(
            AuteurMessageChat::ROBOT,
            match ($service) {
                ServiceConversationChat::RECEPTION => 'Votre demande est transmise au service Réception.',
                ServiceConversationChat::RESTAURANT => 'Votre demande est transmise au service Restaurant.',
                ServiceConversationChat::GENERAL => 'Votre demande est transmise à l’équipe générale.',
            },
        ));
        $this->em->flush();
        $this->notifications->nouvelleConversationChat($conversation);

        $reponse = $this->serialiserConversation($conversation);
        if ($nouvelleCle !== null) {
            $reponse['cleVisiteur'] = $nouvelleCle;
            $reponse['codeRecuperation'] = $this->formaterCode($nouvelleCle);
        }

        return $this->json($reponse);
    }

    /**
     * @return array{ConversationChat, ?string}|null|JsonResponse
     */
    private function resoudreConversation(Request $request, bool $creer): array|null|JsonResponse
    {
        $utilisateur = $this->getUser();
        if ($utilisateur !== null && !$utilisateur instanceof Client && !$utilisateur instanceof Personnel) {
            return $this->json(['erreur' => 'Accès refusé.'], 403);
        }
        $client = $utilisateur instanceof Client ? $utilisateur : null;

        $cle = $request->headers->get('X-Chat-Token');
        if ($cle !== null) {
            $cle = strtoupper(str_replace(['-', ' '], '', trim($cle)));
            if (!preg_match('/^(?:[A-F0-9]{64}|[0-9A-HJKMNP-TV-Z]{20})$/D', $cle)) {
                return $this->json(['erreur' => 'Code de récupération invalide.'], 422);
            }
            if (strlen($cle) === 64) {
                $cle = strtolower($cle);
            }
        }

        $conversation = null;
        if ($cle !== null) {
            $conversation = $this->em->getRepository(ConversationChat::class)
                ->findOneBy(['cleVisiteurHash' => hash('sha256', $cle)]);
            if (!$conversation) {
                return $this->json(['erreur' => 'Conversation introuvable.'], 404);
            }
            if (!$client && $conversation->getClient()) {
                return $this->json(['erreur' => 'Connectez-vous pour consulter cette conversation.'], 403);
            }
            if ($client && $conversation->getClient() && $conversation->getClient()->getId() !== $client->getId()) {
                return $this->json(['erreur' => 'Cette conversation appartient à un autre compte.'], 403);
            }
            if ($client && !$conversation->getClient()) {
                $conversation->setClient($client);
            }
            if (!$client && strlen($cle) === 64) {
                $cle = $this->genererCodeRecuperation();
                $conversation->setCleVisiteurHash(hash('sha256', $cle));
            } else {
                $cle = null;
            }
        } elseif ($client) {
            $conversation = $this->em->getRepository(ConversationChat::class)
                ->findOneBy(['client' => $client], ['misAJourLe' => 'DESC']);
            if ($conversation?->getStatut() === StatutConversationChat::FERME) {
                $conversation = null;
            }
        }

        if ($conversation) {
            return [$conversation, $cle];
        }
        if (!$creer) {
            return null;
        }

        $nouvelleCle = $client ? null : $this->genererCodeRecuperation();
        $conversation = (new ConversationChat())
            ->setCleVisiteurHash($nouvelleCle === null ? null : hash('sha256', $nouvelleCle))
            ->setClient($client);

        return [$conversation, $nouvelleCle];
    }

    private function genererCodeRecuperation(): string
    {
        $alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
        $aleatoire = random_bytes(13);
        $code = '';

        for ($index = 0; $index < 20; ++$index) {
            $positionBit = $index * 5;
            $positionOctet = intdiv($positionBit, 8);
            $decalage = $positionBit % 8;
            $bloc = ord($aleatoire[$positionOctet]) << 8;
            if (isset($aleatoire[$positionOctet + 1])) {
                $bloc |= ord($aleatoire[$positionOctet + 1]);
            }
            $code .= $alphabet[($bloc >> (11 - $decalage)) & 31];
        }

        return $code;
    }

    private function formaterCode(string $code): string
    {
        return implode('-', str_split($code, 4));
    }

    private function serialiserConversation(ConversationChat $conversation): array
    {
        $client = $conversation->getClient();
        $nom = $conversation->getNomContact();
        $email = $conversation->getEmailContact();
        if ($client) {
            $nom = trim($client->getPrenom().' '.$client->getNom());
            $email = $client->getEmail();
        }

        return [
            'conversation' => [
                'id' => $conversation->getId(),
                'nom' => $nom,
                'email' => $email,
                'statut' => $conversation->getStatut()->value,
                'service' => $conversation->getService()?->value,
                'miseAJour' => $conversation->getMisAJourLe()->format(DATE_ATOM),
            ],
            'messages' => array_map(static fn (MessageChat $message) => [
                'id' => $message->getId(),
                'auteur' => $message->getAuteur()->value,
                'contenu' => $message->getContenu(),
                'date' => $message->getDateEnvoi()->format(DATE_ATOM),
            ], $conversation->getMessages()->toArray()),
        ];
    }
}
