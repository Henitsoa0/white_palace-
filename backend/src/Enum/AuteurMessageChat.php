<?php

namespace App\Enum;

enum AuteurMessageChat: string
{
    case VISITEUR = 'VISITEUR';
    case ROBOT = 'ROBOT';
    case ADMIN = 'ADMIN';
}
