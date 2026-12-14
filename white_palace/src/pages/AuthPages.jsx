import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Eye, EyeOff } from 'lucide-react';

function Cadre({ titre, sousTitre, children, pied }) {
  return (
    <div className="pt-32 pb-20 px-4 min-h-[80vh] bg-[#F8FAFC]">
      <div className="max-w-md mx-auto bg-white border border-[#DCE8ED] rounded-2xl shadow-xs p-8">
        <h1 className="font-serif text-2xl font-bold text-[#256079] mb-1">{titre}</h1>
        {sousTitre && <p className="text-sm text-[#536E7B] mb-6">{sousTitre}</p>}
        {children}
        {pied && <div className="mt-6 pt-5 border-t border-[#DCE8ED] text-sm text-[#536E7B] text-center space-y-1">{pied}</div>}
      </div>
    </div>
  );
}

function Champ({ label, type = 'text', afficherControleMotDePasse = false, motDePasseVisible = false, basculerVisibilite, ...props }) {
  return (
    <label className="block mb-4">
      <span className="block text-xs font-medium text-[#173C4D] mb-1.5">{label}</span>
      <div className={afficherControleMotDePasse ? 'relative' : undefined}>
        <input
          {...props}
          type={afficherControleMotDePasse && motDePasseVisible ? 'text' : type}
          className={`w-full rounded-xl border border-[#DCE8ED] bg-[#F8FAFC] py-2.5 pl-4 text-sm text-[#173C4D] focus:outline-none focus:border-[#256079] focus:ring-2 focus:ring-[#256079]/15 ${afficherControleMotDePasse ? 'pr-11' : 'pr-4'}`}
        />
        {afficherControleMotDePasse && (
          <button
            type="button"
            onClick={basculerVisibilite}
            aria-label={motDePasseVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            aria-pressed={motDePasseVisible}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#536E7B] hover:text-[#173C4D] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#256079] rounded-r-xl"
          >
            {motDePasseVisible ? <EyeOff className="w-4 h-4" aria-hidden="true"/> : <Eye className="w-4 h-4" aria-hidden="true"/>}
          </button>
        )}
      </div>
    </label>
  );
}

const Bouton = ({ children, charge }) => (
  <button
    type="submit"
    disabled={charge}
    className="w-full bg-[#256079] hover:bg-[#1D4F64] disabled:opacity-60 text-white text-sm font-medium py-3 rounded-full transition-colors cursor-pointer"
  >
    {charge ? 'Veuillez patienter…' : children}
  </button>
);

const Alerte = ({ type = 'erreur', children }) =>
  children ? (
    <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${type === 'ok'
      ? 'bg-[#EAF6EE] text-[#1E6B3A] border border-[#BFE3CB]'
      : 'bg-[#FDF0EF] text-[#9B2C2C] border border-[#F3CFCB]'}`}>
      {children}
    </div>
  ) : null;

export function ConnexionPage() {
  const { connecter } = useAuth();
  const navigate = useNavigate();
  const lieu = useLocation();
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [mdpVisible, setMdpVisible] = useState(false);
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    setErreur('');
    setCharge(true);
    try {
      const u = await connecter(email.trim(), mdp);
      const retour = lieu.state?.retour;
      const destination = u.type === 'personnel'
        ? (typeof retour === 'string' && (retour === '/admin' || retour.startsWith('/admin/')) ? retour : '/admin')
        : (typeof retour === 'string' && !retour.startsWith('/admin') ? retour : '/');
      navigate(destination, { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setCharge(false);
    }
  };

  return (
    <Cadre
      titre="Connexion"
      sousTitre="Accedez a vos reservations et a vos factures."
      pied={<>
        <div><Link to="/mot-de-passe-oublie" className="text-[#256079] hover:underline">Mot de passe oublie ?</Link></div>
        <div>Pas encore de compte ? <Link to="/inscription" className="text-[#256079] font-medium hover:underline">Creer un compte</Link></div>
      </>}
    >
      <form onSubmit={envoyer}>
        <Alerte>{erreur}</Alerte>
        <Champ label="Adresse e-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Champ label="Mot de passe" type="password" afficherControleMotDePasse motDePasseVisible={mdpVisible} basculerVisibilite={() => setMdpVisible((visible) => !visible)} required autoComplete="current-password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
        <Bouton charge={charge}>Se connecter</Bouton>
      </form>
    </Cadre>
  );
}

export function InscriptionPage() {
  const { connecter } = useAuth();
  const navigate = useNavigate();
  const lieu = useLocation();
  const [f, setF] = useState({ prenom: '', nom: '', email: '', telephone: '', motDePasse: '', confirmation: '' });
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);
  const maj = (cle) => (e) => setF({ ...f, [cle]: e.target.value });

  const envoyer = async (e) => {
    e.preventDefault();
    setErreur('');
    if (f.motDePasse.length < 8) return setErreur('Le mot de passe doit contenir au moins 8 caracteres.');
    if (f.motDePasse !== f.confirmation) return setErreur('Les deux mots de passe ne sont pas identiques.');
    setCharge(true);
    try {
      await api.post('/api/inscription', {
        prenom: f.prenom.trim(),
        nom: f.nom.trim(),
        email: f.email.trim(),
        telephone: f.telephone.trim() || null,
        motDePasse: f.motDePasse,
      });
      await connecter(f.email.trim(), f.motDePasse); // connexion directe après l'inscription
      navigate(lieu.state?.retour || '/', { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setCharge(false);
    }
  };

  return (
    <Cadre
      titre="Creer un compte"
      sousTitre="Un compte est necessaire pour reserver et suivre vos sejours."
      pied={<div>Deja inscrit ? <Link to="/connexion" className="text-[#256079] font-medium hover:underline">Se connecter</Link></div>}
    >
      <form onSubmit={envoyer}>
        <Alerte>{erreur}</Alerte>
        <div className="grid grid-cols-2 gap-3">
          <Champ label="Prenom" required value={f.prenom} onChange={maj('prenom')} autoComplete="given-name" />
          <Champ label="Nom" required value={f.nom} onChange={maj('nom')} autoComplete="family-name" />
        </div>
        <Champ label="Adresse e-mail" type="email" required value={f.email} onChange={maj('email')} autoComplete="email" />
        <Champ label="Telephone (facultatif)" type="tel" value={f.telephone} onChange={maj('telephone')} autoComplete="tel" />
        <Champ label="Mot de passe (8 caracteres minimum)" type="password" required value={f.motDePasse} onChange={maj('motDePasse')} autoComplete="new-password" />
        <Champ label="Confirmer le mot de passe" type="password" required value={f.confirmation} onChange={maj('confirmation')} autoComplete="new-password" />
        <Bouton charge={charge}>Creer mon compte</Bouton>
      </form>
    </Cadre>
  );
}

export function MotDePasseOubliePage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    setErreur('');
    setMessage('');
    setCharge(true);
    try {
      const r = await api.post('/api/mot-de-passe/oublie', { email: email.trim() });
      setMessage(r.message);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setCharge(false);
    }
  };

  return (
    <Cadre
      titre="Mot de passe oublie"
      sousTitre="Entrez votre adresse e-mail : nous vous enverrons un lien valable 1 heure."
      pied={<Link to="/connexion" className="text-[#256079] hover:underline">Retour a la connexion</Link>}
    >
      <form onSubmit={envoyer}>
        <Alerte>{erreur}</Alerte>
        <Alerte type="ok">{message}</Alerte>
        <Champ label="Adresse e-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Bouton charge={charge}>Envoyer le lien</Bouton>
      </form>
    </Cadre>
  );
}

export function ReinitialisationPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [mdp, setMdp] = useState('');
  const [conf, setConf] = useState('');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    setErreur('');
    if (mdp !== conf) return setErreur('Les deux mots de passe ne sont pas identiques.');
    setCharge(true);
    try {
      const r = await api.post('/api/mot-de-passe/reinitialisation', { token, motDePasse: mdp });
      setMessage(r.message);
      setTimeout(() => navigate('/connexion'), 2000);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setCharge(false);
    }
  };

  return (
    <Cadre titre="Nouveau mot de passe" sousTitre="Choisissez un nouveau mot de passe (8 caracteres minimum).">
      <form onSubmit={envoyer}>
        {!token && <Alerte>Lien incomplet : ouvrez le lien exact recu par e-mail.</Alerte>}
        <Alerte>{erreur}</Alerte>
        <Alerte type="ok">{message}</Alerte>
        <Champ label="Nouveau mot de passe" type="password" required value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" />
        <Champ label="Confirmer" type="password" required value={conf} onChange={(e) => setConf(e.target.value)} autoComplete="new-password" />
        <Bouton charge={charge || !token}>Enregistrer</Bouton>
      </form>
    </Cadre>
  );
}