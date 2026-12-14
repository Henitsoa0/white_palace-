<?php

namespace App\Security;

use App\Entity\Utilisateur;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Http\Authentication\AuthenticationSuccessHandlerInterface;

class ConnexionSuccessHandler implements AuthenticationSuccessHandlerInterface
{
    public function __construct(private JwtService $jwt)
    {}

    public function onAuthenticationSuccess(Request $request, TokenInterface $token): ?Response
    {
        /** @var Utilisateur $utilisateur */
        $utilisateur = $token->getUser();

        return new JsonResponse(['token' => $this->jwt->creer($utilisateur)]);
    }
}