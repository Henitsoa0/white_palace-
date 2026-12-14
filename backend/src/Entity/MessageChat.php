<?php

namespace App\Entity;

use App\Enum\AuteurMessageChat;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'message_chat')]
class MessageChat
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'messages')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private ?ConversationChat $conversation = null;

    #[ORM\Column(enumType: AuteurMessageChat::class, length: 20)]
    private AuteurMessageChat $auteur;

    #[ORM\Column(type: Types::TEXT)]
    private ?string $contenu = null;

    #[ORM\Column]
    private \DateTimeImmutable $dateEnvoi;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    private ?Personnel $reponduPar = null;

    public function __construct(AuteurMessageChat $auteur, string $contenu)
    {
        $this->auteur = $auteur;
        $this->contenu = $contenu;
        $this->dateEnvoi = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getConversation(): ?ConversationChat
    {
        return $this->conversation;
    }

    public function setConversation(ConversationChat $conversation): static
    {
        $this->conversation = $conversation;

        return $this;
    }

    public function getAuteur(): AuteurMessageChat
    {
        return $this->auteur;
    }

    public function getContenu(): ?string
    {
        return $this->contenu;
    }

    public function getDateEnvoi(): \DateTimeImmutable
    {
        return $this->dateEnvoi;
    }

    public function getReponduPar(): ?Personnel
    {
        return $this->reponduPar;
    }

    public function setReponduPar(?Personnel $reponduPar): static
    {
        $this->reponduPar = $reponduPar;

        return $this;
    }
}
