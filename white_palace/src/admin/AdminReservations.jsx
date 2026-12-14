import React, { useState } from 'react';
import { api } from '../api';
import { formatPrix } from '../utils/chambres';
import { Alerte, Statut, Titre, STATUTS_RESERVATION, boutonContour, boutonPlein, champ, formatDate, humaniser, requete, useListe } from './ui';
import { NouvelleReservation } from './NouvelleReservation';

function Encaisser({ r, onFini }) {
    const [type, setType] = useState('ACOMPTE');
    const [mode, setMode] = useState('ESPECES');
    const [msg, setMsg] = useState({ type: 'ok', texte: '' });
    const [enCours, setEnCours] = useState(false);

    const envoyer = async () => {
        setEnCours(true);
        setMsg({ type: 'ok', texte: '' });
        try {
            const rep = await api.post(`/api/staff/reservations/${r.id}/paiements`, { type, mode });
            setMsg({ type: 'ok', texte: `Paiement de ${formatPrix(rep.montant)} enregistré${rep.factureId ? ` (facture n° ${rep.factureId})` : ''}.` });
            onFini();
        }
        catch (e) { setMsg({ type: 'erreur', texte: e.message }); }
        finally { setEnCours(false); }
    };

    return (<div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <select value={type} onChange={(e) => setType(e.target.value)} className={`${champ} w-auto`}>
          <option value="ACOMPTE">Acompte</option><option value="SOLDE">Solde</option><option value="TOTAL">Total</option>
        </select>
        <select value={mode} onChange={(e) => setMode(e.target.value)} className={`${champ} w-auto`}>
          <option value="ESPECES">Espèces</option><option value="CARTE_COMPTOIR">Carte au comptoir</option>
        </select>
        <button disabled={enCours} onClick={envoyer} className={boutonPlein}>{enCours ? 'Enregistrement…' : 'Encaisser'}</button>
      </div>
      <Alerte type={msg.type}>{msg.texte}</Alerte>
    </div>);
}

function Modifier({ r, onFini }) {
    const [arrivee, setArrivee] = useState(r.dateArrivee);
    const [depart, setDepart] = useState(r.dateDepart);
    const [adultes, setAdultes] = useState(r.nbAdultes);
    const [enfants, setEnfants] = useState(r.nbEnfants);
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        setEnCours(true);
        try { await api.put(`/api/staff/reservations/${r.id}`, { arrivee, depart, adultes: Number(adultes), enfants: Number(enfants) }); onFini(); }
        catch (err) { setErreur(err.message); }
        finally { setEnCours(false); }
    };

    return (<form onSubmit={envoyer} className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="text-xs">Arrivée<input type="date" required value={arrivee} onChange={(e) => setArrivee(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Départ<input type="date" required value={depart} onChange={(e) => setDepart(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Adultes<input type="number" min="1" value={adultes} onChange={(e) => setAdultes(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Enfants<input type="number" min="0" value={enfants} onChange={(e) => setEnfants(e.target.value)} className={`${champ} mt-1`}/></label>
      </div>
      <Alerte>{erreur}</Alerte>
      <button type="submit" disabled={enCours} className={boutonPlein}>{enCours ? 'Enregistrement…' : 'Enregistrer'}</button>
    </form>);
}

function Ligne({ r, onChange }) {
    const [panneau, setPanneau] = useState(null);
    const [erreur, setErreur] = useState('');

    const changerStatut = async (statut) => {
        if (statut === r.statut) return;
        setErreur('');
        try { await api.put(`/api/staff/reservations/${r.id}/statut`, { statut }); onChange(); }
        catch (e) { setErreur(e.message); }
    };
    const basculer = (nom) => setPanneau(panneau === nom ? null : nom);

    return (<article className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{r.reference}</div>
          <h3 className="font-semibold">{r.client.prenom} {r.client.nom}</h3>
          <p className="text-xs text-[#536E7B]">{r.client.email}{r.client.telephone ? ` · ${r.client.telephone}` : ''}</p>
        </div>
        <Statut valeur={r.statut}/>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div><div className="text-[#536E7B]">Chambre</div><strong>{r.chambre.numero} · {r.chambre.nom}</strong></div>
        <div><div className="text-[#536E7B]">Séjour</div><strong>{formatDate(r.dateArrivee)} → {formatDate(r.dateDepart)}</strong></div>
        <div><div className="text-[#536E7B]">Voyageurs</div><strong>{r.nbAdultes} ad.{r.nbEnfants ? `, ${r.nbEnfants} enf.` : ''}</strong></div>
        <div><div className="text-[#536E7B]">Total</div><strong className="text-[#256079]">{formatPrix(r.prixTotal)}</strong></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select value={r.statut} onChange={(e) => changerStatut(e.target.value)} className={`${champ} w-auto py-1.5 text-xs`}>
          {[...new Set([r.statut, ...STATUTS_RESERVATION])].map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}
        </select>
        <button onClick={() => basculer('encaisser')} className={panneau === 'encaisser' ? boutonPlein : boutonContour}>Encaisser</button>
        <button onClick={() => basculer('modifier')} className={panneau === 'modifier' ? boutonPlein : boutonContour}>Modifier</button>
      </div>
      <Alerte>{erreur}</Alerte>
      {panneau === 'encaisser' && <div className="border-t border-[#EDF4F7] pt-3"><Encaisser r={r} onFini={onChange}/></div>}
      {panneau === 'modifier' && <div className="border-t border-[#EDF4F7] pt-3"><Modifier r={r} onFini={() => { setPanneau(null); onChange(); }}/></div>}
    </article>);
}

export const AdminReservations = () => {
    const [statut, setStatut] = useState('');
    const [q, setQ] = useState('');
    const [arriveeLe, setArriveeLe] = useState('');
    const [creation, setCreation] = useState(false);
    const { liste, chargement, erreur, recharger } = useListe(`/api/staff/reservations${requete({ statut, q, arriveeLe })}`);

    return (<div>       <Titre titre="Séjours" sous="Réservations de chambres : statut, encaissement et modification."/>
      <div className="mb-5">
        <button onClick={() => setCreation(!creation)} className={creation ? boutonPlein : boutonContour}>{creation ? 'Fermer' : '+ Nouvelle réservation'}</button>
      </div>
      {creation && <div className="bg-white border border-[#DCE8ED] rounded-2xl p-5 mb-5"><NouvelleReservation onFini={() => { setCreation(false); recharger(); }}/></div>}


      <div className="flex flex-wrap gap-3 mb-5">
        <input placeholder="Nom, e-mail, référence…" value={q} onChange={(e) => setQ(e.target.value)} className={`${champ} w-64`}/>
        <select value={statut} onChange={(e) => setStatut(e.target.value)} className={`${champ} w-auto`}>
          <option value="">Tous les statuts</option>
          {STATUTS_RESERVATION.map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}
        </select>
        <label className="flex items-center gap-2 text-xs text-[#536E7B]">Arrivée le
          <input type="date" value={arriveeLe} onChange={(e) => setArriveeLe(e.target.value)} className={`${champ} w-auto`}/>
        </label>
      </div>
      <Alerte>{erreur}</Alerte>
      {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      {!chargement && !erreur && liste.length === 0 && <p className="text-sm text-[#536E7B]">Aucune réservation.</p>}
      <div className="space-y-4">{liste.map((r) => (<Ligne key={r.id} r={r} onChange={recharger}/>))}</div>
    </div>);
};