<?php

namespace App\Enum;

enum RolePersonnel: string
{
    case RECEPTIONNISTE = 'RECEPTIONNISTE';
    case RESPONSABLE_RESTAURANT = 'RESPONSABLE_RESTAURANT';
    case ADMINISTRATEUR = 'ADMINISTRATEUR';

    public function roleSymfony(): string
    {
        return match ($this) {
            self::RECEPTIONNISTE => 'ROLE_RECEPTIONNISTE',
            self::RESPONSABLE_RESTAURANT => 'ROLE_RESPONSABLE',
            self::ADMINISTRATEUR => 'ROLE_ADMIN',
        };
    }
}