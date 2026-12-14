import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Alerte, Statut, Titre, formatDate, useListe } from './ui';

function Carte({ titre, valeur, sous }) {
    return (<div className="bg-white border border-[#DCE8ED] rounded-2xl p-5">
      <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{titre}</div>
      <div className="font-serif text-3xl font-bold text-[#256079] mt-1">{valeur}</div>
      {sous && <div className="text-xs text-[#536E7B] mt-1">{sous}</div>}
    </div>);
}

function Repartition({ titre, donnees }) {
    const entrees = Object.entries(donnees ?? {});
    return (<div className="bg-white border border-[#DCE8ED] rounded-2xl p-5">
      <h3 className="text-sm font-semibold mb-3">{titre}</h3>
      {entrees.length === 0 ? <p className="text-xs text-[#536E7B]">Aucune donnée.</p> : (
        <ul className="space-y-2">
          {entrees.map(([cle, n]) => (<li key={cle} className="flex items-center justify-between text-xs"><Statut valeur={cle}/><strong>{n}</strong></li>))}
        </ul>)}
    </div>);
}

export const AdminTableauBord = () => {
    const [d, setD] = useState(null);
    const [erreur, setErreur] = useState('');
    const journal = useListe('/api/admin/journal?limite=10');

    useEffect(() => {
        api.get('/api/admin/tableau-de-bord').then(setD).catch((e) => setErreur(e.message));
    }, []);

    return (<div>
      <Titre titre="Tableau de bord" sous={d ? `Situation du ${formatDate(d.date)}` : undefined}/>
      <Alerte>{erreur}</Alerte>
      {d && (<div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Carte titre="Arrivées du jour" valeur={d.hebergement.arriveesAujourdhui}/>
            <Carte titre="Départs du jour" valeur={d.hebergement.departsAujourdhui}/>
            <Carte titre="Taux d’occupation" valeur={`${d.hebergement.tauxOccupation} %`}/>
            <Carte titre="Messages nouveaux" valeur={d.messagesNouveaux}/>
            <Carte titre="Tables aujourd’hui" valeur={d.restaurant.reservationsAujourdhui} sous={`${d.restaurant.couvertsAujourdhui} couverts`}/>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Repartition titre="Chambres par statut" donnees={d.hebergement.chambresParStatut}/>
            <Repartition titre="Réservations par statut" donnees={d.hebergement.reservationsParStatut}/>
          </div>
        </div>)}

      <div className="bg-white border border-[#DCE8ED] rounded-2xl p-5 mt-6">
        <h3 className="text-sm font-semibold mb-3">Dernières actions</h3>
        {journal.erreur && <Alerte>{journal.erreur}</Alerte>}
        {journal.liste.length === 0 && !journal.erreur && <p className="text-xs text-[#536E7B]">Aucune action enregistrée.</p>}
        <ul className="divide-y divide-[#EDF4F7]">
          {journal.liste.map((j) => (<li key={j.id} className="py-2 text-xs flex flex-wrap justify-between gap-2">
              <span><strong>{j.action}</strong> · {j.entite}</span>
              <span className="text-[#536E7B]">{j.personnel} · {j.date}</span>
            </li>))}
        </ul>
      </div>
    </div>);
};