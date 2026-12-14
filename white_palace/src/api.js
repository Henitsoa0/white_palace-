const BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const CLE_JETON = 'wph_token';
const CLE_CHAT = 'wph_chat_token';

export const getToken = () => {
  try { return sessionStorage.getItem(CLE_JETON); } catch { return null; }
};

export const setToken = (jeton) => {
  try {
    if (jeton) sessionStorage.setItem(CLE_JETON, jeton);
    else sessionStorage.removeItem(CLE_JETON);
  } catch { /* stockage indisponible : on continue sans */ }
};

export const getChatToken = () => {
  try { return localStorage.getItem(CLE_CHAT); } catch { return null; }
};

export const setChatToken = (jeton) => {
  try {
    if (jeton) localStorage.setItem(CLE_CHAT, jeton);
    else localStorage.removeItem(CLE_CHAT);
    return true;
  } catch {
    return false;
  }
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details; // erreurs par champ, si le backend en fournit
  }
}

async function requete(methode, chemin, corps, headersSupplementaires = {}) {
  const headers = { Accept: 'application/json', ...headersSupplementaires };
  const jeton = getToken();
  if (jeton) headers.Authorization = `Bearer ${jeton}`;

  let body;
  if (corps instanceof FormData) {
    body = corps;
  } else if (corps !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(corps);
  }

  let reponse;
  try {
    reponse = await fetch(BASE + chemin, { method: methode, headers, body });
  } catch {
    throw new ApiError('Serveur injoignable. Verifiez que le backend est demarre.', 0);
  }

  if (reponse.status === 204) return null;
  const donnees = await reponse.json().catch(() => null);

  if (!reponse.ok) {
    if (reponse.status === 401 && jeton) {
      setToken(null);
      window.dispatchEvent(new Event('wph:deconnexion'));
    }
    const details = donnees?.erreurs;
    const message =
      donnees?.erreur ||
      donnees?.message ||
      (typeof details === 'string' ? details : details ? Object.values(details).join(' ') : null) ||
      `Erreur ${reponse.status}`;
    throw new ApiError(message, reponse.status, details);
  }
  return donnees;
}

export const api = {
  get: (chemin, options = {}) => requete('GET', chemin, undefined, options.headers),
  post: (chemin, corps, options = {}) => requete('POST', chemin, corps ?? {}, options.headers),
  put: (chemin, corps, options = {}) => requete('PUT', chemin, corps ?? {}, options.headers),
  del: (chemin) => requete('DELETE', chemin),
};

export async function urlPdf(chemin) {
  const reponse = await fetch(BASE + chemin, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!reponse.ok) throw new ApiError('Document introuvable.', reponse.status);
  return URL.createObjectURL(await reponse.blob());
}

export const urlPublique = (chemin) => (chemin?.startsWith('http') ? chemin : BASE + chemin);