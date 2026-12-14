<?php

namespace App\Enum;

enum ModePaiement:string
{
    case CARTE_EN_LIGNE ='CARTE_EN_LIGNE';
    case ESPECES ='ESPECES';
    case CARTE_COMPTOIR ='CARTE_COMPTOIR';
}