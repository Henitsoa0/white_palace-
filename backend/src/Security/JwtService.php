<?php

namespace App\Security;

use App\Entity\Utilisateur;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

class JwtService
{
    private const DUREE = 3600;

    public function __construct(
        #[Autowire('%env(JWT_SECRET)%')]
        private string $secret,
    ) {}

    public function creer(Utilisateur $utilisateur): string
    {
        $maintenant = time();

        return JWT::encode([
            'iat' => $maintenant,
            'exp' => $maintenant + self::DUREE,
            'sub' => $utilisateur->getUserIdentifier(),
        ], $this->secret, 'HS256');
    }

    public function lireEmail(string $jeton): ?string
    {
        try {
            $donnees = JWT::decode($jeton, new Key($this->secret, 'HS256'));
            return $donnees->sub ?? null;
        } catch (\Throwable) {
            return null;
        }
    }
}