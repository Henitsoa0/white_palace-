import React, { useState } from 'react';
import { api } from '../api';
import { Alerte, Statut, Titre, SERVICES, STATUTS_TABLE, champ, formatDate, humaniser, requete, useListe, boutonContour, boutonPlein} from './ui';
import { NouvelleTable } from './NouvelleTable';

function Ligne({ t, onChange }) {
    const [erreur, setErreur] = useState('');
    const changer = async (statut) => {
        if (statut === t.statut) return;
        setErreur('');
        try { await api.put(`/api/staff/restaurant/reservations-tables/${t.id}/statut`, { statut }); onChange(); }
        catch (e) { setErreur(e.message); }
    };
    return (<article className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{t.reference}</div>
          <h3 className="font-semibold">{formatDate(t.date)} à {t.heure}</h3>
          <p className="text-xs text-[#536E7B]">{t.client.prenom} {t.client.nom}{t.client.telephone ? ` · ${t.client.telephone}` : ''}</p>
        </div>
        <Statut valeur={t.statut}/>
      </div>
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div><div className="text-[#536E7B]">Service</div><strong>{humaniser(t.service)}</strong></div>
        <div><div className="text-[#536E7B]">Couverts</div><strong>{t.couverts}</strong></div>
        <div><div className="text-[#536E7B]">Emplacement</div><strong>{t.emplacement || '—'}</strong></div>
      </div>
      <select value={t.statut} onChange={(e) => changer(e.target.value)} className={`${champ} w-auto py-1.5 text-xs`}>
        {[...new Set([t.statut, ...STATUTS_TABLE])].map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}
      </select>
      <Alerte>{erreur}</Alerte>
    </article>);
}

export const AdminTables = () => {
    const [date, setDate] = useState('');
    const [service, setService] = useState('');
    const [statut, setStatut] = useState('');
    const [q, setQ] = useState('');
    const [creation, setCreation] = useState(false);
    const { liste, chargement, erreur, recharger } = useListe(`/api/staff/restaurant/reservations-tables${requete({ date, service, statut, q })}`);

    return (<div>
        
            <Titre titre="Tables du restaurant" sous="Réservations de table : suivi et changement de statut."/>
      <div className="mb-5">
        <button onClick={() => setCreation(!creation)} className={creation ? boutonPlein : boutonContour}>{creation ? 'Fermer' : '+ Nouvelle réservation'}</button>
      </div>
      {creation && <div className="bg-white border border-[#DCE8ED] rounded-2xl p-5 mb-5"><NouvelleTable onFini={() => { setCreation(false); recharger(); }}/></div>}  



      <div className="flex flex-wrap gap-3 mb-5">
        <input placeholder="Nom, téléphone, référence…" value={q} onChange={(e) => setQ(e.target.value)} className={`${champ} w-64`}/>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${champ} w-auto`}/>
        <select value={service} onChange={(e) => setService(e.target.value)} className={`${champ} w-auto`}>
          <option value="">Tous les services</option>
          {SERVICES.map((s) => (<option key={s.valeur} value={s.valeur}>{s.libelle}</option>))}
        </select>
        <select value={statut} onChange={(e) => setStatut(e.target.value)} className={`${champ} w-auto`}>
          <option value="">Tous les statuts</option>
          {STATUTS_TABLE.map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}
        </select>
      </div>
      <Alerte>{erreur}</Alerte>
      {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      {!chargement && !erreur && liste.length === 0 && <p className="text-sm text-[#536E7B]">Aucune réservation.</p>}
      <div className="space-y-4">{liste.map((t) => (<Ligne key={t.id} t={t} onChange={recharger}/>))}</div>
    </div>);
};