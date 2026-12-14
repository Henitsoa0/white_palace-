<?php

namespace App\Entity;

use App\Enum\RolePersonnel;
use App\Repository\PersonnelRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PersonnelRepository::class)]
class Personnel extends Utilisateur
{
    #[ORM\Column(enumType: RolePersonnel::class)]
    private ?RolePersonnel $role = null; 

    public function getRole(): ?RolePersonnel { return $this->role; }
    public function setRole(RolePersonnel $role): static { $this->role = $role; return $this; }

    public function getRoles(): array {
        return $this ->role ? [$this->role->roleSymfony()] : [];
    }
}
