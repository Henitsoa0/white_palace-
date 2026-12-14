import React, { useState } from 'react';
import { api } from '../api';
import { Alerte, Statut, Titre, STATUTS_MESSAGE, boutonContour, champ, humaniser, requete, useListe } from './ui';

function Ligne({ m, onChange }) {
    const [erreur, setErreur] = useState('');
    const changer = async (statut) => {
        setErreur('');
        try { await api.put(`/api/staff/messages/${m.id}/statut`, { statut }); onChange(); }
        catch (e) { setErreur(e.message); }
    };
    return (<article className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{m.sujet}</h3>
          <p className="text-xs text-[#536E7B]">{m.nom} · <a href={`mailto:${m.email}`} className="text-[#256079] hover:underline">{m.email}</a> · {m.date}</p>
        </div>
        <Statut valeur={m.statut}/>
      </div>
      <p className="text-sm whitespace-pre-wrap">{m.message}</p>
      {m.traitePar && <p className="text-[11px] text-[#536E7B]">Traité par {m.traitePar}</p>}
      <div className="flex flex-wrap gap-2">
        {STATUTS_MESSAGE.filter((s) => s !== m.statut).map((s) => (<button key={s} onClick={() => changer(s)} className={boutonContour}>Marquer « {humaniser(s)} »</button>))}
      </div>
      <Alerte>{erreur}</Alerte>
    </article>);
}

export const AdminMessages = () => {
    const [statut, setStatut] = useState('');
    const { liste, chargement, erreur, recharger } = useListe(`/api/staff/messages${requete({ statut })}`);
    return (<div>
      <Titre titre="Messages" sous="Messages reçus depuis le formulaire de contact."/>
      <select value={statut} onChange={(e) => setStatut(e.target.value)} className={`${champ} w-auto mb-5`}>
        <option value="">Tous</option>
        {STATUTS_MESSAGE.map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}
      </select>
      <Alerte>{erreur}</Alerte>
      {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      {!chargement && !erreur && liste.length === 0 && <p className="text-sm text-[#536E7B]">Aucun message.</p>}
      <div className="space-y-4">{liste.map((m) => (<Ligne key={m.id} m={m} onChange={recharger}/>))}</div>
    </div>);
};