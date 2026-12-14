<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\Request;

trait LectureTrait
{
    private function lireJson(Request $request): array
    {
        return json_decode($request->getContent(), true) ?? [];
    }

    private function lireDate(mixed $valeur): ?\DateTimeImmutable
    {
        if (!is_string($valeur) || $valeur === '') {
            return null;
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $valeur);

        return ($date && $date->format('Y-m-d') === $valeur) ? $date : null;
    }

    private function lireHeure(mixed $valeur): ?\DateTimeImmutable
    {
        if (!is_string($valeur) || $valeur === '') {
            return null;
        }
        $heure = \DateTimeImmutable::createFromFormat('!H:i', $valeur);

        return ($heure && $heure->format('H:i') === $valeur) ? $heure : null;
    }

    private function lireTexteOptionnel(array $donnees, string $cle): ?string
    {
        return isset($donnees[$cle]) && $donnees[$cle] !== '' ? (string) $donnees[$cle] : null;
    }
}