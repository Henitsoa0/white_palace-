import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, ApiError, getToken, setToken } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(() => !!getToken());

  // Au chargement de la page : si un jeton existe, on retrouve l'utilisateur.
  useEffect(() => {
    if (!getToken()) return;
    api.get('/api/moi')
      .then(setUtilisateur)
      .catch(() => setToken(null))
      .finally(() => setChargement(false));
  }, []);

  // Jeton expiré : api.js envoie cet évènement.
  useEffect(() => {
    const surDeconnexion = () => setUtilisateur(null);
    window.addEventListener('wph:deconnexion', surDeconnexion);
    return () => window.removeEventListener('wph:deconnexion', surDeconnexion);
  }, []);

  const connecter = useCallback(async (email, motDePasse) => {
    try {
      const r = await api.post('/api/connexion', {
        email, username: email, motDePasse, password: motDePasse,
      });
      setToken(r.token);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        throw new ApiError('E-mail ou mot de passe incorrect, ou compte desactive.', 401);
      }
      throw e;
    }
    const u = await api.get('/api/moi');
    setUtilisateur(u);
    return u;
  }, []);

  const deconnecter = useCallback(() => {
    setToken(null);
    setUtilisateur(null);
  }, []);

  const valeur = {
    utilisateur,
    chargement,
    connecter,
    deconnecter,
    // Met à jour l'utilisateur affiché (par exemple après la modification du profil).
    mettreAJour: setUtilisateur,
    estPersonnel: utilisateur?.type === 'personnel',
  };
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}