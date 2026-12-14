import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Alerte, Statut, Titre, boutonContour, champ, humaniser } from './ui';
import { useDroits } from './droits';

const STATUTS = ['AUTOMATIQUE', 'EN_ATTENTE', 'REPONDU', 'FERME'];
const SERVICE_LIBELLES = {
  NON_AFFECTE: 'À orienter',
  RECEPTION: 'Réception',
  RESTAURANT: 'Restaurant',
  GENERAL: 'Autre service',
};

export function AdminChat() {
  const droits = useDroits();
  const [statut, setStatut] = useState('');
  const [service, setService] = useState('');
  const [conversations, setConversations] = useState([]);
  const [selection, setSelection] = useState(null);
  const [detail, setDetail] = useState(null);
  const [reponse, setReponse] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);

  const chargerListe = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statut) params.set('statut', statut);
      if (service) params.set('service', service);
      const suffixe = params.toString() ? `?${params}` : '';
      setConversations(await api.get(`/api/staff/chat${suffixe}`));
      setErreur('');
    } catch (e) {
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  }, [statut, service]);

  const chargerDetail = useCallback(async () => {
    if (!selection) {
      setDetail(null);
      return;
    }
    try {
      setDetail(await api.get(`/api/staff/chat/${selection}`));
      setErreur('');
    } catch (e) {
      setErreur(e.message);
    }
  }, [selection]);

  useEffect(() => {
    chargerListe();
    const intervalle = window.setInterval(chargerListe, 8000);
    return () => window.clearInterval(intervalle);
  }, [chargerListe]);

  useEffect(() => {
    chargerDetail();
    if (!selection) return undefined;
    const intervalle = window.setInterval(chargerDetail, 5000);
    return () => window.clearInterval(intervalle);
  }, [chargerDetail, selection]);

  const envoyerReponse = async (e) => {
    e.preventDefault();
    if (!reponse.trim() || envoi) return;
    setEnvoi(true);
    setErreur('');
    try {
      const resultat = await api.post(`/api/staff/chat/${selection}/messages`, { message: reponse.trim() });
      setDetail(resultat);
      setReponse('');
      await chargerListe();
    } catch (e2) {
      setErreur(e2.message);
    } finally {
      setEnvoi(false);
    }
  };

  const fermer = async () => {
    try {
      await api.put(`/api/staff/chat/${selection}/fermer`, {});
      await chargerDetail();
      await chargerListe();
    } catch (e) {
      setErreur(e.message);
    }
  };

  return (<div>
    <Titre titre="Chat d’assistance" sous="Consultez les demandes qui n’ont pas trouvé de réponse automatique et répondez dans la conversation."/>
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <select value={statut} onChange={(e) => setStatut(e.target.value)} className={`${champ} w-auto`}>
        <option value="">Tous les statuts</option>
        {STATUTS.map((s) => <option key={s} value={s}>{humaniser(s)}</option>)}
      </select>
      <select value={service} onChange={(e) => setService(e.target.value)} className={`${champ} w-auto`}>
        <option value="">{droits.admin ? 'Tous les services' : 'Mon service'}</option>
        {droits.admin && <option value="NON_AFFECTE">À orienter</option>}
        {droits.reception && <option value="RECEPTION">Réception</option>}
        {droits.restaurant && <option value="RESTAURANT">Restaurant</option>}
        {droits.admin && <option value="GENERAL">Autre service</option>}
      </select>
      <button type="button" onClick={chargerListe} className={boutonContour}>Actualiser</button>
    </div>
    <Alerte>{erreur}</Alerte>

    <div className="grid min-h-[480px] gap-4 lg:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.4fr)]">
      <section className="space-y-2">
        {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
        {!chargement && conversations.length === 0 && <p className="rounded-xl border border-[#DCE8ED] bg-white p-4 text-sm text-[#536E7B]">Aucune conversation.</p>}
        {conversations.map((c) => (<button
          type="button"
          key={c.id}
          onClick={() => setSelection(c.id)}
          className={`w-full rounded-xl border p-4 text-left transition ${selection === c.id ? 'border-[#256079] bg-[#EBF3F6]' : 'border-[#DCE8ED] bg-white hover:bg-[#F8FAFC]'}`}
        >
          <span className="flex items-center justify-between gap-2">
            <strong className="truncate text-sm">{c.nom || 'Visiteur'}</strong>
            <Statut valeur={c.statut}/>
          </span>
          <span className="mt-1 inline-block rounded-full bg-[#EBF3F6] px-2 py-0.5 text-[10px] font-medium text-[#256079]">{SERVICE_LIBELLES[c.service] ?? SERVICE_LIBELLES.NON_AFFECTE}</span>
          {c.email && <span className="mt-1 block truncate text-xs text-[#536E7B]">{c.email}</span>}
          <span className="mt-2 block truncate text-xs text-[#536E7B]">{c.dernierMessage}</span>
          <time className="mt-2 block text-[10px] text-[#78909C]" dateTime={c.miseAJour}>{new Date(c.miseAJour).toLocaleString('fr-FR')}</time>
        </button>))}
      </section>

      <section className="flex min-h-[480px] flex-col overflow-hidden rounded-2xl border border-[#DCE8ED] bg-white">
        {!detail && <p className="m-auto p-6 text-center text-sm text-[#536E7B]">Sélectionnez une conversation pour lire et répondre aux messages.</p>}
        {detail && <>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE8ED] p-4">
            <div>
              <h2 className="font-semibold">{detail.nom || 'Visiteur'}</h2>
              {detail.email && <a className="text-xs text-[#256079] hover:underline" href={`mailto:${detail.email}`}>{detail.email}</a>}
              <p className="mt-1 text-[11px] text-[#536E7B]">Service : {SERVICE_LIBELLES[detail.service] ?? SERVICE_LIBELLES.NON_AFFECTE}</p>
            </div>
            <div className="flex items-center gap-2">
              <Statut valeur={detail.statut}/>
              {detail.statut !== 'FERME' && <button type="button" onClick={fermer} className={boutonContour}>Clore</button>}
            </div>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-4">
            {detail.messages?.map((m) => (<article key={m.id} className={`max-w-[90%] rounded-xl p-3 text-sm ${m.auteur === 'VISITEUR' ? 'ml-auto bg-[#EBF3F6]' : m.auteur === 'ADMIN' ? 'bg-[#256079] text-white' : 'bg-white shadow-sm'}`}>
              <p className="whitespace-pre-wrap">{m.contenu}</p>
              <time className={`mt-1 block text-[10px] ${m.auteur === 'ADMIN' ? 'text-white/70' : 'text-[#78909C]'}`} dateTime={m.date}>
                {m.auteur === 'ROBOT' ? 'Réponse automatique · ' : m.auteur === 'ADMIN' ? `${m.reponduPar || 'Équipe'} · ` : 'Visiteur · '}
                {new Date(m.date).toLocaleString('fr-FR')}
              </time>
            </article>))}
          </div>
          {detail.statut !== 'FERME' && <form onSubmit={envoyerReponse} className="flex items-end gap-2 border-t border-[#DCE8ED] p-3">
            <textarea required maxLength={2000} rows={2} value={reponse} onChange={(e) => setReponse(e.target.value)} placeholder="Écrire une réponse…" className={`${champ} resize-none`}/>
            <button type="submit" disabled={envoi || !reponse.trim()} className="rounded-full bg-[#256079] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4F64] disabled:opacity-50">Répondre</button>
          </form>}
        </>}
      </section>
    </div>
  </div>);
}
