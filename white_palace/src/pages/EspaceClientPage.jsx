import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CalendarDays, UtensilsCrossed, User, CreditCard, Pencil, XCircle, FileText } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { dateIso, formatPrix, libelleNuits } from '../utils/chambres';

// ---------- Outils d'affichage ----------

const humaniser = (code) => String(code ?? '').replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

const LIBELLES_STATUT = {
    EN_ATTENTE: 'En attente',
    CONFIRMEE: 'Confirmée',
    CONFIRME: 'Confirmé',
    ANNULEE: 'Annulée',
    TERMINEE: 'Terminée',
    EN_COURS: 'En cours',
    PAYE: 'Payé',
    ECHEC: 'Échec',
    REMBOURSE: 'Remboursé',
};
const COULEURS_STATUT = {
    CONFIRMEE: 'bg-[#EAF6EE] text-[#1E6B3A] border-[#BFE3CB]',
    CONFIRME: 'bg-[#EAF6EE] text-[#1E6B3A] border-[#BFE3CB]',
    PAYE: 'bg-[#EAF6EE] text-[#1E6B3A] border-[#BFE3CB]',
    ANNULEE: 'bg-[#FDF0EF] text-[#9B2C2C] border-[#F3CFCB]',
    ECHEC: 'bg-[#FDF0EF] text-[#9B2C2C] border-[#F3CFCB]',
};
const STATUTS_FINAUX = ['ANNULEE', 'TERMINEE'];

const TYPES_PAIEMENT = [
    { valeur: 'ACOMPTE', titre: 'Acompte', texte: 'Une partie du montant.' },
    { valeur: 'SOLDE', titre: 'Solde', texte: 'Le reste à payer après un acompte.' },
    { valeur: 'TOTAL', titre: 'Paiement total', texte: 'Tout le séjour en une fois.' },
];
const LIBELLES_TYPE = { ACOMPTE: 'Acompte', SOLDE: 'Solde', TOTAL: 'Paiement total' };
const LIBELLES_SERVICE = { DEJEUNER: 'Déjeuner', DINER: 'Dîner' };

const formatDate = (texte) => {
    if (!texte) return '';
    // « 2026-11-20 » ou « 2026-11-20 14:05:00 »
    const d = new Date(texte.length === 10 ? `${texte}T00:00:00` : texte.replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? texte : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

const champ = 'w-full rounded-xl border border-[#DCE8ED] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#173C4D] focus:outline-none focus:border-[#256079] focus:ring-2 focus:ring-[#256079]/15';
const boutonPlein = 'inline-flex items-center justify-center gap-2 bg-[#256079] hover:bg-[#1D4F64] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold px-5 py-2.5 rounded-full transition-colors cursor-pointer';
const boutonContour = 'inline-flex items-center justify-center gap-1.5 border border-[#B8D1DC] hover:border-[#256079] text-[#256079] hover:bg-[#256079]/5 disabled:opacity-60 text-xs font-medium px-4 py-2 rounded-full transition-colors cursor-pointer';

function Alerte({ type = 'erreur', children }) {
    if (!children) return null;
    const ok = type === 'ok';
    return (<div className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${ok ? 'bg-[#EAF6EE] text-[#1E6B3A] border-[#BFE3CB]' : 'bg-[#FDF0EF] text-[#9B2C2C] border-[#F3CFCB]'}`}>
      {ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-px"/> : <AlertCircle className="w-4 h-4 shrink-0 mt-px"/>}
      <span>{children}</span>
    </div>);
}

function Statut({ valeur }) {
    return (<span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${COULEURS_STATUT[valeur] ?? 'bg-[#EBF3F6] text-[#256079] border-[#DCE8ED]'}`}>
      {LIBELLES_STATUT[valeur] ?? humaniser(valeur)}
    </span>);
}

// Charge une liste du backend ; recharger() la relit après une action.
function useListe(chemin) {
    const [etat, setEtat] = useState({ liste: [], chargement: true, erreur: '' });
    const [version, setVersion] = useState(0);
    useEffect(() => {
        let annule = false;
        api.get(chemin)
            .then((liste) => { if (!annule) setEtat({ liste, chargement: false, erreur: '' }); })
            .catch((err) => { if (!annule) setEtat({ liste: [], chargement: false, erreur: err.message }); });
        return () => { annule = true; };
    }, [chemin, version]);
    return { ...etat, recharger: () => setVersion((v) => v + 1) };
}

function Vide({ texte, lien, libelleLien }) {
    return (<div className="text-center py-12 bg-white border border-dashed border-[#DCE8ED] rounded-2xl space-y-3">
      <p className="text-sm text-[#536E7B]">{texte}</p>
      <Link to={lien} className="inline-block text-sm font-medium text-[#256079] hover:underline">{libelleLien}</Link>
    </div>);
}

// ---------- Séjours (réservations de chambres) ----------

function PanneauPaiement({ reservation, onFini }) {
    const [type, setType] = useState('ACOMPTE');
    const [paiement, setPaiement] = useState(null);
    const [factureId, setFactureId] = useState(null);
    const [termine, setTermine] = useState(false);
    const [enCours, setEnCours] = useState(false);
    const [erreur, setErreur] = useState('');

    const executer = async (action) => {
        setErreur('');
        setEnCours(true);
        try { await action(); }
        catch (err) { setErreur(err.message || 'Une erreur est survenue.'); }
        finally { setEnCours(false); }
    };

    const initier = () => executer(async () => {
        const reponse = await api.post(`/api/client/reservations/${reservation.id}/paiements`, { type });
        setPaiement(reponse.paiement);
    });

    const simuler = (resultat) => executer(async () => {
        const reponse = await api.post(`/api/client/paiements/${paiement.id}/simulation`, { resultat });
        setFactureId(reponse.factureId);
        setTermine(true);
        onFini();
    });

    if (termine) {
        return (<div className="space-y-3">
          <Alerte type="ok">Paiement confirmé.</Alerte>
          {factureId && (<Link to={`/factures/${factureId}`} className={boutonPlein}><FileText className="w-4 h-4 text-[#DFC27D]"/> Voir la facture</Link>)}
        </div>);
    }

    if (paiement) {
        return (<div className="space-y-3">
          <div className="rounded-xl bg-[#EBF3F6] border border-[#DCE8ED] p-4 text-center">
            <div className="text-[10px] uppercase tracking-widest font-semibold text-[#C59A3D]">Montant à payer</div>
            <div className="font-serif text-2xl font-bold text-[#256079]">{formatPrix(paiement.montant)}</div>
            <div className="text-[11px] text-[#536E7B]">{LIBELLES_TYPE[paiement.type] ?? paiement.type}</div>
          </div>
          <p className="text-[11px] text-[#536E7B]">Page de paiement de démonstration : aucune donnée bancaire n’est demandée. Choisissez le résultat à simuler.</p>
          <Alerte>{erreur}</Alerte>
          <div className="flex flex-wrap gap-2">
            <button disabled={enCours} onClick={() => simuler('SUCCES')} className={boutonPlein}><CreditCard className="w-4 h-4 text-[#DFC27D]"/> {enCours ? 'Traitement…' : 'Simuler un paiement réussi'}</button>
            <button disabled={enCours} onClick={() => simuler('ECHEC')} className="inline-flex items-center border border-[#E7B9B4] text-[#9B2C2C] hover:bg-[#FDF0EF] disabled:opacity-60 text-xs font-semibold px-5 py-2.5 rounded-full cursor-pointer">Simuler un échec</button>
          </div>
        </div>);
    }

    return (<div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {TYPES_PAIEMENT.map((t) => (<button type="button" key={t.valeur} onClick={() => setType(t.valeur)} className={`p-3 rounded-xl border text-left transition cursor-pointer ${type === t.valeur ? 'border-[#256079] bg-[#EBF3F6] ring-2 ring-[#256079]/20' : 'border-[#DCE8ED] bg-white hover:border-[#256079]/40'}`}>
            <span className="block text-sm font-semibold text-[#173C4D]">{t.titre}</span>
            <span className="block text-[11px] text-[#536E7B] mt-0.5">{t.texte}</span>
          </button>))}
      </div>
      <Alerte>{erreur}</Alerte>
      <button disabled={enCours} onClick={initier} className={boutonPlein}>{enCours ? 'Préparation…' : 'Continuer vers le paiement'}</button>
    </div>);
}

function PanneauModification({ reservation, onFini }) {
    const [arrivee, setArrivee] = useState(reservation.dateArrivee);
    const [depart, setDepart] = useState(reservation.dateDepart);
    const [adultes, setAdultes] = useState(reservation.nbAdultes);
    const [enfants, setEnfants] = useState(reservation.nbEnfants);
    const [enCours, setEnCours] = useState(false);
    const [erreur, setErreur] = useState('');

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        setEnCours(true);
        try {
            await api.put(`/api/client/reservations/${reservation.id}`, { arrivee, depart, adultes, enfants });
            onFini();
        }
        catch (err) { setErreur(err.message || 'La modification a échoué.'); }
        finally { setEnCours(false); }
    };

    return (<form onSubmit={envoyer} className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="block text-xs font-medium text-[#173C4D]">Arrivée
          <input type="date" required min={dateIso(0)} value={arrivee} onChange={(e) => setArrivee(e.target.value)} className={`${champ} mt-1`}/>
        </label>
        <label className="block text-xs font-medium text-[#173C4D]">Départ
          <input type="date" required min={arrivee || dateIso(0)} value={depart} onChange={(e) => setDepart(e.target.value)} className={`${champ} mt-1`}/>
        </label>
        <label className="block text-xs font-medium text-[#173C4D]">Adultes
          <select value={adultes} onChange={(e) => setAdultes(Number(e.target.value))} className={`${champ} mt-1`}>
            {[1, 2, 3, 4].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
        <label className="block text-xs font-medium text-[#173C4D]">Enfants
          <select value={enfants} onChange={(e) => setEnfants(Number(e.target.value))} className={`${champ} mt-1`}>
            {[0, 1, 2, 3].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
      </div>
      <Alerte>{erreur}</Alerte>
      <button type="submit" disabled={enCours} className={boutonPlein}>{enCours ? 'Enregistrement…' : 'Enregistrer les modifications'}</button>
    </form>);
}

function CarteSejour({ r, onChange }) {
    const [panneau, setPanneau] = useState(null); // 'payer' | 'modifier' | null
    const [paiements, setPaiements] = useState(null);
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);
    const finale = STATUTS_FINAUX.includes(r.statut);

    const chargerPaiements = useCallback(() => {
        api.get(`/api/client/reservations/${r.id}/paiements`)
            .then(setPaiements)
            .catch(() => setPaiements([]));
    }, [r.id]);
    useEffect(() => { chargerPaiements(); }, [chargerPaiements]);

    const basculer = (nom) => { setErreur(''); setPanneau(panneau === nom ? null : nom); };

    const annuler = async () => {
        if (!window.confirm(`Annuler la réservation ${r.reference} ?`)) return;
        setErreur('');
        setEnCours(true);
        try {
            await api.put(`/api/client/reservations/${r.id}/annulation`);
            onChange();
        }
        catch (err) { setErreur(err.message || 'L’annulation a échoué.'); }
        finally { setEnCours(false); }
    };

    const apresPaiement = () => { chargerPaiements(); onChange(false); };
    const apresModification = () => { setPanneau(null); onChange(); };

    return (<article className="bg-white border border-[#DCE8ED] rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{r.reference}</div>
          <h3 className="font-serif text-lg font-bold text-[#173C4D]">{r.chambre?.nom}</h3>
          <p className="text-xs text-[#536E7B]">Chambre {r.chambre?.numero}</p>
        </div>
        <Statut valeur={r.statut}/>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div><div className="text-[#536E7B]">Arrivée</div><div className="font-semibold text-[#173C4D]">{formatDate(r.dateArrivee)}</div></div>
        <div><div className="text-[#536E7B]">Départ</div><div className="font-semibold text-[#173C4D]">{formatDate(r.dateDepart)}</div></div>
        <div><div className="text-[#536E7B]">Séjour</div><div className="font-semibold text-[#173C4D]">{libelleNuits(r.nuits)} · {r.nbAdultes} adulte(s){r.nbEnfants ? `, ${r.nbEnfants} enfant(s)` : ''}</div></div>
        <div><div className="text-[#536E7B]">Prix total</div><div className="font-semibold text-[#256079]">{formatPrix(r.prixTotal)}</div><div className="text-[11px] text-[#536E7B]">Taxes : {formatPrix(r.taxes)}</div></div>
      </div>

      {/* Paiements de la réservation */}
      <div className="rounded-xl bg-[#F8FAFC] border border-[#EDF4F7] p-3 text-xs">
        <div className="font-semibold text-[#173C4D] mb-1.5">Paiements</div>
        {paiements === null && (<p className="text-[#536E7B]">Chargement…</p>)}
        {paiements?.length === 0 && (<p className="text-[#536E7B]">Aucun paiement pour le moment.</p>)}
        {paiements?.length > 0 && (<ul className="divide-y divide-[#EDF4F7]">
            {paiements.map((p) => (<li key={p.id} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#173C4D]">{LIBELLES_TYPE[p.type] ?? humaniser(p.type)} · <strong>{formatPrix(p.montant)}</strong>{p.datePaiement ? ` · ${formatDate(p.datePaiement)}` : ''}</span>
                <span className="flex items-center gap-3">
                  <Statut valeur={p.statut}/>
                  {p.factureId && (<Link to={`/factures/${p.factureId}`} className="inline-flex items-center gap-1 text-[#256079] font-medium hover:underline"><FileText className="w-3.5 h-3.5"/> Facture</Link>)}
                </span>
              </li>))}
          </ul>)}
      </div>

      {!finale && (<div className="flex flex-wrap gap-2">
          <button onClick={() => basculer('payer')} className={panneau === 'payer' ? boutonPlein : boutonContour}><CreditCard className="w-3.5 h-3.5"/> Régler</button>
          <button onClick={() => basculer('modifier')} className={panneau === 'modifier' ? boutonPlein : boutonContour}><Pencil className="w-3.5 h-3.5"/> Modifier</button>
          <button disabled={enCours} onClick={annuler} className="inline-flex items-center gap-1.5 border border-[#E7B9B4] text-[#9B2C2C] hover:bg-[#FDF0EF] disabled:opacity-60 text-xs font-medium px-4 py-2 rounded-full cursor-pointer"><XCircle className="w-3.5 h-3.5"/> Annuler</button>
        </div>)}

      <Alerte>{erreur}</Alerte>
      {panneau === 'payer' && (<div className="border-t border-[#EDF4F7] pt-4"><PanneauPaiement reservation={r} onFini={apresPaiement}/></div>)}
      {panneau === 'modifier' && (<div className="border-t border-[#EDF4F7] pt-4"><PanneauModification reservation={r} onFini={apresModification}/></div>)}
    </article>);
}

function MesSejours() {
    const { liste, chargement, erreur, recharger } = useListe('/api/client/reservations');
    if (chargement) return <p className="text-sm text-[#536E7B]">Chargement de vos séjours…</p>;
    if (erreur) return <Alerte>{erreur}</Alerte>;
    if (liste.length === 0) return <Vide texte="Vous n’avez pas encore réservé de chambre." lien="/chambres" libelleLien="Découvrir nos chambres"/>;
    return (<div className="space-y-4">
      {liste.map((r) => (<CarteSejour key={r.id} r={r} onChange={recharger}/>))}
    </div>);
}

// ---------- Tables du restaurant ----------

function CarteTable({ t, onChange }) {
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);
    const finale = STATUTS_FINAUX.includes(t.statut);

    const annuler = async () => {
        if (!window.confirm(`Annuler la réservation ${t.reference} ?`)) return;
        setErreur('');
        setEnCours(true);
        try {
            await api.put(`/api/client/reservations-tables/${t.id}/annulation`);
            onChange();
        }
        catch (err) { setErreur(err.message || 'L’annulation a échoué.'); }
        finally { setEnCours(false); }
    };

    return (<article className="bg-white border border-[#DCE8ED] rounded-2xl shadow-xs p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{t.reference}</div>
          <h3 className="font-serif text-lg font-bold text-[#173C4D]">{formatDate(t.date)} à {t.heure}</h3>
        </div>
        <Statut valeur={t.statut}/>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div><div className="text-[#536E7B]">Service</div><div className="font-semibold text-[#173C4D]">{LIBELLES_SERVICE[t.service] ?? humaniser(t.service)}</div></div>
        <div><div className="text-[#536E7B]">Couverts</div><div className="font-semibold text-[#173C4D]">{t.couverts} personne(s)</div></div>
        {t.emplacement && (<div><div className="text-[#536E7B]">Emplacement</div><div className="font-semibold text-[#173C4D]">{t.emplacement}</div></div>)}
      </div>
      <Alerte>{erreur}</Alerte>
      {!finale && (<button disabled={enCours} onClick={annuler} className="inline-flex items-center gap-1.5 border border-[#E7B9B4] text-[#9B2C2C] hover:bg-[#FDF0EF] disabled:opacity-60 text-xs font-medium px-4 py-2 rounded-full cursor-pointer"><XCircle className="w-3.5 h-3.5"/> Annuler</button>)}
    </article>);
}

function MesTables() {
    const { liste, chargement, erreur, recharger } = useListe('/api/client/reservations-tables');
    if (chargement) return <p className="text-sm text-[#536E7B]">Chargement de vos réservations…</p>;
    if (erreur) return <Alerte>{erreur}</Alerte>;
    if (liste.length === 0) return <Vide texte="Vous n’avez pas encore réservé de table." lien="/restaurant" libelleLien="Découvrir le restaurant"/>;
    return (<div className="space-y-4">
      {liste.map((t) => (<CarteTable key={t.id} t={t} onChange={recharger}/>))}
    </div>);
}

// ---------- Profil ----------

function MonProfil() {
    const { utilisateur, mettreAJour } = useAuth();
    const [nom, setNom] = useState(utilisateur.nom ?? '');
    const [prenom, setPrenom] = useState(utilisateur.prenom ?? '');
    const [telephone, setTelephone] = useState(utilisateur.telephone ?? '');
    const [infos, setInfos] = useState({ type: 'ok', texte: '' });
    const [enCours, setEnCours] = useState(false);

    const [ancien, setAncien] = useState('');
    const [nouveau, setNouveau] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [infosMdp, setInfosMdp] = useState({ type: 'ok', texte: '' });
    const [enCoursMdp, setEnCoursMdp] = useState(false);

    const enregistrer = async (e) => {
        e.preventDefault();
        setInfos({ type: 'ok', texte: '' });
        setEnCours(true);
        try {
            const u = await api.put('/api/moi', { nom: nom.trim(), prenom: prenom.trim(), telephone: telephone.trim() });
            mettreAJour(u);
            setInfos({ type: 'ok', texte: 'Profil mis à jour.' });
        }
        catch (err) { setInfos({ type: 'erreur', texte: err.message }); }
        finally { setEnCours(false); }
    };

    const changerMotDePasse = async (e) => {
        e.preventDefault();
        setInfosMdp({ type: 'ok', texte: '' });
        if (nouveau.length < 8) { setInfosMdp({ type: 'erreur', texte: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' }); return; }
        if (nouveau !== confirmation) { setInfosMdp({ type: 'erreur', texte: 'La confirmation ne correspond pas au nouveau mot de passe.' }); return; }
        setEnCoursMdp(true);
        try {
            await api.put('/api/moi/mot-de-passe', { ancienMotDePasse: ancien, nouveauMotDePasse: nouveau });
            setAncien(''); setNouveau(''); setConfirmation('');
            setInfosMdp({ type: 'ok', texte: 'Mot de passe modifié.' });
        }
        catch (err) { setInfosMdp({ type: 'erreur', texte: err.message }); }
        finally { setEnCoursMdp(false); }
    };

    return (<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={enregistrer} className="bg-white border border-[#DCE8ED] rounded-2xl shadow-xs p-6 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#173C4D]">Mes informations</h3>
        <label className="block text-xs font-medium text-[#173C4D]">Adresse e-mail
          <input type="email" value={utilisateur.email ?? ''} disabled className={`${champ} mt-1 opacity-70`}/>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-[#173C4D]">Prénom
            <input type="text" required maxLength={100} value={prenom} onChange={(e) => setPrenom(e.target.value)} className={`${champ} mt-1`}/>
          </label>
          <label className="block text-xs font-medium text-[#173C4D]">Nom
            <input type="text" required maxLength={100} value={nom} onChange={(e) => setNom(e.target.value)} className={`${champ} mt-1`}/>
          </label>
        </div>
        <label className="block text-xs font-medium text-[#173C4D]">Téléphone
          <input type="tel" maxLength={30} placeholder="+261 34 00 000 00" value={telephone} onChange={(e) => setTelephone(e.target.value)} className={`${champ} mt-1`}/>
        </label>
        <Alerte type={infos.type}>{infos.texte}</Alerte>
        <button type="submit" disabled={enCours} className={boutonPlein}>{enCours ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>

      <form onSubmit={changerMotDePasse} className="bg-white border border-[#DCE8ED] rounded-2xl shadow-xs p-6 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#173C4D]">Changer le mot de passe</h3>
        <label className="block text-xs font-medium text-[#173C4D]">Ancien mot de passe
          <input type="password" required autoComplete="current-password" value={ancien} onChange={(e) => setAncien(e.target.value)} className={`${champ} mt-1`}/>
        </label>
        <label className="block text-xs font-medium text-[#173C4D]">Nouveau mot de passe (8 caractères minimum)
          <input type="password" required minLength={8} autoComplete="new-password" value={nouveau} onChange={(e) => setNouveau(e.target.value)} className={`${champ} mt-1`}/>
        </label>
        <label className="block text-xs font-medium text-[#173C4D]">Confirmer le nouveau mot de passe
          <input type="password" required minLength={8} autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className={`${champ} mt-1`}/>
        </label>
        <Alerte type={infosMdp.type}>{infosMdp.texte}</Alerte>
        <button type="submit" disabled={enCoursMdp} className={boutonPlein}>{enCoursMdp ? 'Modification…' : 'Modifier le mot de passe'}</button>
      </form>
    </div>);
}

// ---------- Page ----------

const ONGLETS = [
    { id: 'sejours', libelle: 'Mes séjours', icone: CalendarDays },
    { id: 'tables', libelle: 'Mes tables', icone: UtensilsCrossed },
    { id: 'profil', libelle: 'Mon profil', icone: User },
];

export const EspaceClientPage = () => {
    const { utilisateur, estPersonnel } = useAuth();
    const [onglet, setOnglet] = useState('sejours');

    if (estPersonnel) {
        return (<div className="pt-32 pb-20 px-4 text-center space-y-3 bg-[#F8FAFC] min-h-[70vh]">
        <p className="text-sm text-[#536E7B]">L’espace client est réservé aux clients de l’hôtel.</p>
        <Link to="/" className="text-sm font-medium text-[#256079] hover:underline">Retour à l’accueil</Link>
      </div>);
    }

    return (<div className="bg-[#F8FAFC] text-[#173C4D] min-h-screen pt-28 sm:pt-32 pb-20 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <div className="text-[11px] sm:text-xs font-semibold tracking-[0.2em] text-[#C59A3D] uppercase">MON ESPACE</div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#173C4D] mt-1">Bonjour {utilisateur.prenom}</h1>
          <p className="text-sm text-[#536E7B] mt-1">Retrouvez vos réservations, vos paiements et vos factures.</p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#DCE8ED] pb-3">
          {ONGLETS.map((o) => {
            const Icone = o.icone;
            const actif = onglet === o.id;
            return (<button key={o.id} onClick={() => setOnglet(o.id)} className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium tracking-wide transition cursor-pointer ${actif ? 'bg-[#256079] text-white shadow-xs' : 'bg-[#EBF3F6] text-[#536E7B] hover:bg-[#DCEAF0] hover:text-[#173C4D]'}`}>
                <Icone className="w-4 h-4"/>
                {o.libelle}
              </button>);
          })}
        </div>

        {onglet === 'sejours' && <MesSejours/>}
        {onglet === 'tables' && <MesTables/>}
        {onglet === 'profil' && <MonProfil/>}
      </div>
    </div>);
};