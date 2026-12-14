import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api } from '../api';
import { formatPrix } from '../utils/chambres';
import { Alerte, Titre, boutonPlein, champ, formatDate, humaniser, useListe } from './ui';

function LignePaiement({ p, onFini }) {
    const [montant, setMontant] = useState(p.remboursable);
    const [motif, setMotif] = useState('Annulation de la réservation');
    const [msg, setMsg] = useState({ type: 'ok', texte: '' });
    const [enCours, setEnCours] = useState(false);
    const [confirmationOuverte, setConfirmationOuverte] = useState(false);

    const envoyer = async () => {
        const montantNumerique = Number(montant);
        if (!Number.isFinite(montantNumerique) || montantNumerique <= 0 || montantNumerique > p.remboursable) {
            setMsg({ type: 'erreur', texte: 'Saisissez un montant valide, inférieur ou égal au reste remboursable.' });
            return;
        }
        if (!motif.trim()) {
            setMsg({ type: 'erreur', texte: 'Veuillez indiquer le motif du remboursement.' });
            return;
        }
        setMsg({ type: 'ok', texte: '' });
        setConfirmationOuverte(true);
    };

    const confirmer = async () => {
        setEnCours(true);
        setMsg({ type: 'ok', texte: '' });
        try {
            await api.post(`/api/admin/paiements/${p.id}/remboursements`, { montant: Number(montant), motif });
            setConfirmationOuverte(false);
            onFini();
        }
        catch (e) { setMsg({ type: 'erreur', texte: e.message }); }
        finally { setEnCours(false); }
    };

    useEffect(() => {
        if (!confirmationOuverte) return undefined;
        const fermerAvecEchap = (event) => {
            if (event.key === 'Escape' && !enCours) setConfirmationOuverte(false);
        };
        window.addEventListener('keydown', fermerAvecEchap);
        return () => window.removeEventListener('keydown', fermerAvecEchap);
    }, [confirmationOuverte, enCours]);

    return (<>
      <li className="py-3 space-y-2">
      <div className="text-xs"><strong>{humaniser(p.type)}</strong> · payé {formatPrix(p.montant)} · déjà remboursé {formatPrix(p.dejaRembourse)} · <span className="text-[#256079] font-semibold">reste {formatPrix(p.remboursable)}</span></div>
      <div className="flex flex-wrap gap-2 items-center">
        <input type="number" min="0.01" step="0.01" max={p.remboursable} value={montant} onChange={(e) => setMontant(e.target.value)} className={`${champ} w-36`}/>
        <input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Motif" className={`${champ} flex-1 min-w-48`}/>
        <button disabled={enCours} onClick={envoyer} className={boutonPlein}>{enCours ? 'Envoi…' : 'Rembourser'}</button>
      </div>
      {!confirmationOuverte && <Alerte type={msg.type}>{msg.texte}</Alerte>}
      </li>
      {confirmationOuverte && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#112A36]/65 backdrop-blur-sm p-4"
          onMouseDown={(event) => {
              if (event.target === event.currentTarget && !enCours) setConfirmationOuverte(false);
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby={`confirmation-remboursement-${p.id}`} className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#DCE8ED] bg-white shadow-2xl">
            <div className="flex items-start justify-between bg-[#173C4D] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#DFC27D]">
                  <AlertCircle className="h-5 w-5"/>
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[#DFC27D]">Confirmation</p>
                  <h2 id={`confirmation-remboursement-${p.id}`} className="font-serif text-lg font-bold">Confirmer le remboursement</h2>
                </div>
              </div>
              <button type="button" onClick={() => setConfirmationOuverte(false)} disabled={enCours} aria-label="Fermer" className="rounded-full p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50">
                <X className="h-4 w-4"/>
              </button>
            </div>
            <div className="space-y-4 p-5">
              <p className="text-sm text-[#536E7B]">Vérifiez les détails avant de confirmer cette opération.</p>
              <div className="rounded-xl border border-[#DCE8ED] bg-[#F8FAFC] p-4">
                <div className="text-xs text-[#536E7B]">Montant à rembourser</div>
                <div className="mt-1 font-serif text-2xl font-bold text-[#256079]">{formatPrix(Number(montant))}</div>
                <div className="mt-3 border-t border-[#DCE8ED] pt-3 text-xs text-[#536E7B]">
                  <span className="font-semibold text-[#173C4D]">Motif :</span> {motif.trim()}
                </div>
              </div>
              <div className="rounded-xl border border-[#F0DDA6] bg-[#FFF9E9] px-3.5 py-3 text-xs leading-relaxed text-[#795D1D]">
                La passerelle de paiement est actuellement simulée : cette action sera enregistrée dans l’historique, mais aucun argent ne sera réellement transféré.
              </div>
              <Alerte type={msg.type}>{msg.texte}</Alerte>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" disabled={enCours} onClick={() => setConfirmationOuverte(false)} className="rounded-full border border-[#B8D1DC] px-4 py-2.5 text-xs font-semibold text-[#256079] transition hover:bg-[#EBF3F6] disabled:opacity-50">
                  Annuler
                </button>
                <button type="button" disabled={enCours} onClick={confirmer} className={`${boutonPlein} px-5 py-2.5`}>
                  {enCours ? 'Enregistrement…' : 'Confirmer le remboursement'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>);
}

export const AdminRemboursements = () => {
    const { liste, chargement, erreur, recharger } = useListe('/api/admin/annulations');
    const { liste: historique, chargement: chargementHistorique, erreur: erreurHistorique, recharger: rechargerHistorique } = useListe('/api/admin/remboursements');
    const rechargerTout = () => { recharger(); rechargerHistorique(); };
    return (<div>
      <Titre titre="Remboursements" sous="Suivez les remboursements à traiter et ceux déjà enregistrés."/>
      <h2 className="font-semibold text-[#173C4D] mb-3">À traiter</h2>
      <Alerte>{erreur}</Alerte>
      {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      {!chargement && !erreur && liste.length === 0 && <p className="text-sm text-[#536E7B]">Aucun remboursement en attente.</p>}
      <div className="space-y-4">
        {liste.map((r) => (<article key={r.reservationId} className="bg-white border border-[#DCE8ED] rounded-2xl p-5">
            <div className="flex justify-between flex-wrap gap-2"><div><div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{r.reference}</div><h3 className="font-semibold">{r.client}</h3></div><div className="text-xs text-[#536E7B]">Total réservation : {formatPrix(r.prixTotal)}</div></div>
            <ul className="divide-y divide-[#EDF4F7] mt-2">{r.paiements.map((p) => (<LignePaiement key={p.id} p={p} onFini={rechargerTout}/>))}</ul>
          </article>))}
      </div>
      <section className="mt-8">
        <h2 className="font-semibold text-[#173C4D] mb-3">Historique des remboursements</h2>
        <Alerte>{erreurHistorique}</Alerte>
        {chargementHistorique && <p className="text-sm text-[#536E7B]">Chargement de l’historique…</p>}
        {!chargementHistorique && !erreurHistorique && historique.length === 0 && <p className="text-sm text-[#536E7B]">Aucun remboursement n’a encore été enregistré.</p>}
        <div className="space-y-3">
          {historique.map((r) => (<article key={r.id} className="bg-white border border-[#DCE8ED] rounded-2xl p-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D]">{r.reference} · {r.client}</div>
              <p className="text-xs text-[#536E7B] mt-1">{humaniser(r.typePaiement)} · {formatDate(r.date)} {r.date?.slice(11, 16)}</p>
              <p className="text-sm text-[#173C4D] mt-1">{r.motif}</p>
              {r.decideur && <p className="text-[11px] text-[#536E7B] mt-1">Enregistré par {r.decideur}</p>}
            </div>
            <strong className="text-sm text-[#256079]">{formatPrix(r.montant)}</strong>
          </article>))}
        </div>
      </section>
    </div>);
};