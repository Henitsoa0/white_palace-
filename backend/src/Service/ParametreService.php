<?php

namespace App\Service;

use App\Entity\ParametreGeneral;
use Doctrine\ORM\EntityManagerInterface;

class ParametreService
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function get(string $cle, string $defaut): string
    {
        $parametre = $this->em->getRepository(ParametreGeneral::class)->findOneBy(['cle' => $cle]);

        return $parametre ? (string) $parametre->getValeur() : $defaut;
    }
}