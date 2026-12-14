<?php

namespace App\Enum;

enum StatutTable : string
{
    case EN_ATTENTE = 'EN_ATTENTE';
    case CONFIRMEE = 'CONFIRMEE';
    case ARRIVES = 'ARRIVES';
    case TABLE_LIBEREE = 'TABLE_LIBEREE';
    case ANNULEE = 'ANNULEE';
    
}