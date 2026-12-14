<?php

namespace App\Enum;

enum StatutConversationChat: string
{
    case AUTOMATIQUE = 'AUTOMATIQUE';
    case EN_ATTENTE = 'EN_ATTENTE';
    case REPONDU = 'REPONDU';
    case FERME = 'FERME';
}
