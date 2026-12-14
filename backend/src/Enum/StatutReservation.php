<?php

namespace App\Enum;

enum StatutReservation : string
{
    case EN_ATTENTE = 'EN_ATTENTE';
    case CONFIRMEE = 'CONFIRMEE';
    case CHECK_IN = 'CHECK_IN';
    case CHECK_OUT = 'CHECK_OUT';
    case ANNULEE = 'ANNULEE';
}
