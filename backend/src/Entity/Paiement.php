<?php

namespace App\Entity;

use App\Enum\ModePaiement;
use App\Enum\StatutPaiement;
use App\Enum\TypePaiement;
use App\Repository\PaiementRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PaiementRepository::class)]
class Paiement
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(type: Types::DECIMAL, precision: 10, scale: 2)]
    private ?string $montant = null;

    #[ORM\Column(enumType: TypePaiement::class)]
    private ?TypePaiement $type = null;

    #[ORM\Column(enumType: ModePaiement::class)]
    private ?ModePaiement $mode = null;

    #[ORM\Column(enumType: StatutPaiement::class)]
    private ?StatutPaiement $statut = statutPaiement::IMPAYE;

    #[ORM\Column(length: 100, nullable: true)]
    private ?string $referencePasserelle = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $datePaiement = null;

    #[ORM\ManyToOne(inversedBy: 'paiements')]
    private ?Reservation $reservation = null;

    #[ORM\ManyToOne]
    private ?ReservationTable $reservationTable = null;

    /**
     * @var Collection<int, Remboursement>
     */
    #[ORM\OneToMany(targetEntity: Remboursement::class, mappedBy: 'paiement')]
    private Collection $remboursements;

    public function __construct()
    {
        $this->remboursements = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getMontant(): ?string
    {
        return $this->montant;
    }

    public function setMontant(string $montant): static
    {
        $this->montant = $montant;

        return $this;
    }

    public function getType(): ?TypePaiement
    {
        return $this->type;
    }

    public function setType(TypePaiement $type): static
    {
        $this->type = $type;

        return $this;
    }

    public function getMode(): ?ModePaiement
    {
        return $this->mode;
    }

    public function setMode(ModePaiement $mode): static
    {
        $this->mode = $mode;

        return $this;
    }

    public function getStatut(): ?StatutPaiement
    {
        return $this->statut;
    }

    public function setStatut(StatutPaiement $statut): static
    {
        $this->statut = $statut;

        return $this;
    }

    public function getReferencePasserelle(): ?string
    {
        return $this->referencePasserelle;
    }

    public function setReferencePasserelle(?string $referencePasserelle): static
    {
        $this->referencePasserelle = $referencePasserelle;

        return $this;
    }

    public function getDatePaiement(): ?\DateTimeImmutable
    {
        return $this->datePaiement;
    }

    public function setDatePaiement(?\DateTimeImmutable $datePaiement): static
    {
        $this->datePaiement = $datePaiement;

        return $this;
    }

    public function getReservation(): ?Reservation
    {
        return $this->reservation;
    }

    public function setReservation(?Reservation $reservation): static
    {
        $this->reservation = $reservation;

        return $this;
    }

    public function getReservationTable(): ?ReservationTable
    {
        return $this->reservationTable;
    }

    public function setReservationTable(?ReservationTable $reservationTable): static
    {
        $this->reservationTable = $reservationTable;

        return $this;
    }

    /**
     * @return Collection<int, Remboursement>
     */
    public function getRemboursements(): Collection
    {
        return $this->remboursements;
    }

    public function addRemboursement(Remboursement $remboursement): static
    {
        if (!$this->remboursements->contains($remboursement)) {
            $this->remboursements->add($remboursement);
            $remboursement->setPaiement($this);
        }

        return $this;
    }

    public function removeRemboursement(Remboursement $remboursement): static
    {
        if ($this->remboursements->removeElement($remboursement)) {
            // set the owning side to null (unless already changed)
            if ($remboursement->getPaiement() === $this) {
                $remboursement->setPaiement(null);
            }
        }

        return $this;
    }
}
