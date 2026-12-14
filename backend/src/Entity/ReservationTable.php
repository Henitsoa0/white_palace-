<?php

namespace App\Entity;

use App\Enum\ServiceRestaurant;
use App\Enum\StatutTable;
use App\Repository\ReservationTableRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ReservationTableRepository::class)]
class ReservationTable
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 20, unique: true)]
    private ?string $reference = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private ?\DateTimeImmutable $date = null;

    #[ORM\Column(type: Types::TIME_IMMUTABLE)]
    private ?\DateTimeImmutable $heure = null;

    #[ORM\Column]
    private ?int $nbCouverts = null;

    #[ORM\Column(enumType: ServiceRestaurant::class)]
    private ?ServiceRestaurant $service = null;

    #[ORM\Column(length: 50, nullable: true)]
    private ?string $emplacement = null;

    #[ORM\Column(enumType: StatutTable::class)]
    private ?StatutTable $statut = StatutTable::EN_ATTENTE;

    #[ORM\ManyToOne(inversedBy: 'reservationsTables')]
    #[ORM\JoinColumn(nullable: false)]
    private ?Client $client = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    private ?CreneauService $creneau = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getReference(): ?string
    {
        return $this->reference;
    }

    public function setReference(string $reference): static
    {
        $this->reference = $reference;

        return $this;
    }

    public function getDate(): ?\DateTimeImmutable
    {
        return $this->date;
    }

    public function setDate(\DateTimeImmutable $date): static
    {
        $this->date = $date;

        return $this;
    }

    public function getHeure(): ?\DateTimeImmutable
    {
        return $this->heure;
    }

    public function setHeure(\DateTimeImmutable $heure): static
    {
        $this->heure = $heure;

        return $this;
    }

    public function getNbCouverts(): ?int
    {
        return $this->nbCouverts;
    }

    public function setNbCouverts(int $nbCouverts): static
    {
        $this->nbCouverts = $nbCouverts;

        return $this;
    }

    public function getService(): ?ServiceRestaurant
    {
        return $this->service;
    }

    public function setService(ServiceRestaurant $service): static
    {
        $this->service = $service;

        return $this;
    }

    public function getEmplacement(): ?string
    {
        return $this->emplacement;
    }

    public function setEmplacement(?string $emplacement): static
    {
        $this->emplacement = $emplacement;

        return $this;
    }

    public function getStatut(): ?StatutTable
    {
        return $this->statut;
    }

    public function setStatut(StatutTable $statut): static
    {
        $this->statut = $statut;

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

    public function getCreneau(): ?CreneauService
    {
        return $this->creneau;
    }

    public function setCreneau(?CreneauService $creneau): static
    {
        $this->creneau = $creneau;

        return $this;
    }
}