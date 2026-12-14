<?php

namespace App\Entity;

use App\Repository\ClientRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ClientRepository::class)]
class Client extends Utilisateur
{
    #[ORM\Column]
    private bool $emailVerifie = false;

    /**
     * @var Collection<int, Reservation>
     */
    #[ORM\OneToMany(targetEntity: Reservation::class, mappedBy: 'client')]
    private Collection $reservations;

    /**
     * @var Collection<int, ReservationTable>
     */
    #[ORM\OneToMany(targetEntity: ReservationTable::class, mappedBy: 'client')]
    private Collection $reservationsTables;

    public function __construct()
    {
        $this->reservations = new ArrayCollection();
        $this->reservationsTables = new ArrayCollection();
    }

    public function isEmailVerifie(): bool
    {
        return $this->emailVerifie;
    }

    public function setEmailVerifie(bool $emailVerifie): static
    {
        $this->emailVerifie = $emailVerifie;

        return $this;
    }

    public function getRoles(): array
    {
        return ['ROLE_CLIENT'];
    }

    /**
     * @return Collection<int, Reservation>
     */
    public function getReservations(): Collection
    {
        return $this->reservations;
    }

    public function addReservation(Reservation $reservation): static
    {
        if (!$this->reservations->contains($reservation)) {
            $this->reservations->add($reservation);
            $reservation->setClient($this);
        }

        return $this;
    }

    public function removeReservation(Reservation $reservation): static
    {
        if ($this->reservations->removeElement($reservation)) {
            if ($reservation->getClient() === $this) {
                $reservation->setClient(null);
            }
        }

        return $this;
    }

    /**
     * @return Collection<int, ReservationTable>
     */
    public function getReservationsTables(): Collection
    {
        return $this->reservationsTables;
    }

    public function addReservationsTable(ReservationTable $reservationsTable): static
    {
        if (!$this->reservationsTables->contains($reservationsTable)) {
            $this->reservationsTables->add($reservationsTable);
            $reservationsTable->setClient($this);
        }

        return $this;
    }

    public function removeReservationsTable(ReservationTable $reservationsTable): static
    {
        if ($this->reservationsTables->removeElement($reservationsTable)) {
            if ($reservationsTable->getClient() === $this) {
                $reservationsTable->setClient(null);
            }
        }

        return $this;
    }
}