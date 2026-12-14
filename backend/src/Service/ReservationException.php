<?php

namespace App\Service;

class ReservationException extends \RuntimeException
{
    public function __construct(string $message, private int $codeHttp = 422)
    {
        parent::__construct($message);
    }

    public function getCodeHttp(): int
    {
        return $this->codeHttp;
    }
}