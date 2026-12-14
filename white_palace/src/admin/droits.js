import { useAuth } from '../auth/AuthContext';

// Rôles Symfony : ROLE_ADMIN, ROLE_RECEPTIONNISTE, ROLE_RESPONSABLE.
export function useDroits() {
    const { utilisateur } = useAuth();
    const roles = utilisateur?.roles ?? [];
    const admin = roles.includes('ROLE_ADMIN');
    return {
        admin,
        reception: admin || roles.includes('ROLE_RECEPTIONNISTE'),
        restaurant: admin || roles.includes('ROLE_RESPONSABLE'),
    };
}