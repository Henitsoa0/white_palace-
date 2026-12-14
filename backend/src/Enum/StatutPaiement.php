<?php

namespace App\Enum;

enum StatutPaiement:string
{
    case IMPAYE ='IMPAYE';
    case PARTIEL ='PARTIEL';
    case PAYE ='PAYE';
    case REMBOURSE ='REMBOURSE';
}