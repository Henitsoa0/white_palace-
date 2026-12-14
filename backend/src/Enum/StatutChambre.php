<?php

namespace App\Enum;

enum StatutChambre: string
{
    case DISPONIBLE = 'DISPONIBLE';
    case MAINTENANCE = 'MAINTENANCE';
    case NETTOYAGE = 'NETTOYAGE';
}

