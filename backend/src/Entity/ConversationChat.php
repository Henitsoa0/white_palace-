<?php

namespace App\Entity;

use App\Enum\StatutConversationChat;
use App\Enum\ServiceConversationChat;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'conversation_chat')]
#[ORM\Index(name: 'IDX_CHAT_ACTIVITY', fields: ['misAJourLe'])]
class ConversationChat
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 64, unique: true, nullable: true)]
    private ?string $cleVisiteurHash = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    private ?Client $client = null;

    #[ORM\Column(length: 100, nullable: true)]
    private ?string $nomContact = null;

    #[ORM\Column(length: 180, nullable: true)]
    private ?string $emailContact = null;

    #[ORM\Column(enumType: StatutConversationChat::class, length: 20)]
    private StatutConversationChat $statut = StatutConversationChat::AUTOMATIQUE;

    #[ORM\Column(enumType: ServiceConversationChat::class, length: 20, nullable: true)]
    private ?ServiceConversationChat $service = null;

    #[ORM\Column]
    private \DateTimeImmutable $creeLe;

    #[ORM\Column]
    private \DateTimeImmutable $misAJourLe;

    /**
     * @var Collection<int, MessageChat>
     */
    #[ORM\OneToMany(mappedBy: 'conversation', targetEntity: MessageChat::class, cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[ORM\OrderBy(['dateEnvoi' => 'ASC'])]
    private Collection $messages;

    public function __construct()
    {
        $this->creeLe = new \DateTimeImmutable();
        $this->misAJourLe = $this->creeLe;
        $this->messages = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCleVisiteurHash(): ?string
    {
        return $this->cleVisiteurHash;
    }

    public function setCleVisiteurHash(?string $cleVisiteurHash): static
    {
        $this->cleVisiteurHash = $cleVisiteurHash;

        return $this;
    }

    public function getClient(): ?Client
    {
        return $this->client;
    }

    public function setClient(?Client $client): static
    {
        $this->client = $client;

        return $this;
    }

    public function getNomContact(): ?string
    {
        return $this->nomContact;
    }

    public function setNomContact(?string $nomContact): static
    {
        $this->nomContact = $nomContact;

        return $this;
    }

    public function getEmailContact(): ?string
    {
        return $this->emailContact;
    }

    public function setEmailContact(?string $emailContact): static
    {
        $this->emailContact = $emailContact;

        return $this;
    }

    public function getStatut(): StatutConversationChat
    {
        return $this->statut;
    }

    public function setStatut(StatutConversationChat $statut): static
    {
        $this->statut = $statut;

        return $this;
    }

    public function getService(): ?ServiceConversationChat
    {
        return $this->service;
    }

    public function setService(?ServiceConversationChat $service): static
    {
        $this->service = $service;

        return $this;
    }

    public function getCreeLe(): \DateTimeImmutable
    {
        return $this->creeLe;
    }

    public function getMisAJourLe(): \DateTimeImmutable
    {
        return $this->misAJourLe;
    }

    public function actualiser(): static
    {
        $this->misAJourLe = new \DateTimeImmutable();

        return $this;
    }

    /**
     * @return Collection<int, MessageChat>
     */
    public function getMessages(): Collection
    {
        return $this->messages;
    }

    public function ajouterMessage(MessageChat $message): static
    {
        if (!$this->messages->contains($message)) {
            $this->messages->add($message);
            $message->setConversation($this);
        }

        $this->actualiser();

        return $this;
    }
}
