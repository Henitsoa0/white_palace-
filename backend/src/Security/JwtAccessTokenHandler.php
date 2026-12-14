<?php

namespace App\Security;

use Symfony\Component\Security\Core\Exception\BadCredentialsException;
use Symfony\Component\Security\Http\AccessToken\AccessTokenHandlerInterface;
use Symfony\Component\Security\Http\Authenticator\Passport\Badge\UserBadge;

class JwtAccessTokenHandler implements AccessTokenHandlerInterface
{
    public function __construct(private JwtService $jwt)
    {}
    public function getUserBadgeFrom(#[\SensitiveParameter] string $accessToken): UserBadge
    {
        $email = $this->jwt->lireEmail($accessToken);

        if(null === $email){
            throw new BadCredentialsException('jeton invalide ou expire.');
        }

        return new UserBadge($email);
    }
}