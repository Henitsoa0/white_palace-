<?php

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
class JetonReinitialisation
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Utilisateur $utilisateur;

    #[ORM\Column(length: 64, unique: true)]
    private string $jetonHash;

    #[ORM\Column]
    private \DateTimeImmutable $expireLe;

    #[ORM\Column]
    private bool $utilise = false;

    public function __construct(Utilisateur $utilisateur, string $jetonHash, \DateTimeImmutable $expireLe)
    {
        $this->utilisateur = $utilisateur;
        $this->jetonHash = $jetonHash;
        $this->expireLe = $expireLe;
    }

    public function getId(): ?int { return $this->id; }
    public function getUtilisateur(): Utilisateur { return $this->utilisateur; }
    public function getExpireLe(): \DateTimeImmutable { return $this->expireLe; }
    public function isUtilise(): bool { return $this->utilise; }
    public function marquerUtilise(): void { $this->utilise = true; }
    public function estValide(): bool { return !$this->utilise && $this->expireLe > new \DateTimeImmutable(); }
}