<?php

namespace App\Entity;

use App\Enum\CategorieMedia;
use App\Repository\PhotoGalerieRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PhotoGalerieRepository::class)]
class PhotoGalerie
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private ?string $chemin = null;

    #[ORM\Column(length: 150, nullable: true)]
    private ?string $legende = null;

    #[ORM\Column(enumType: CategorieMedia::class)]
    private ?CategorieMedia $categorie = null;

    #[ORM\Column]
    private ?int $ordre = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getChemin(): ?string
    {
        return $this->chemin;
    }

    public function setChemin(string $chemin): static
    {
        $this->chemin = $chemin;

        return $this;
    }

    public function getLegende(): ?string
    {
        return $this->legende;
    }

    public function setLegende(?string $legende): static
    {
        $this->legende = $legende;

        return $this;
    }

    public function getCategorie(): ?CategorieMedia
    {
        return $this->categorie;
    }

    public function setCategorie(CategorieMedia $categorie): static
    {
        $this->categorie = $categorie;

        return $this;
    }

    public function getOrdre(): ?int
    {
        return $this->ordre;
    }

    public function setOrdre(int $ordre): static
    {
        $this->ordre = $ordre;

        return $this;
    }
}
