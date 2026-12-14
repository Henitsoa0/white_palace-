import React, { useState } from 'react';
import { KeyRound, Mail, Pencil, Phone, Search, ShieldCheck, ShieldOff, SlidersHorizontal, Trash2, UserPlus, X } from 'lucide-react';
import { api } from '../api';
import { Alerte, Titre, boutonContour, boutonPlein, champ, humaniser, useListe } from './ui';

const ROLES = ['RECEPTIONNISTE', 'RESPONSABLE_RESTAURANT', 'ADMINISTRATEUR'];

function Formulaire({ membre, onFini, onAnnuler }) {
    const [f, setF] = useState({
        nom: membre?.nom ?? '', prenom: membre?.prenom ?? '', email: membre?.email ?? '', telephone: membre?.telephone ?? '',
        role: membre?.role ?? 'RECEPTIONNISTE', actif: membre?.actif ?? true, motDePasse: '',
    });
    const [erreur, setErreur] = useState('');
    const maj = (k, v) => setF((x) => ({ ...x, [k]: v }));

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        try {
            if (membre) await api.put(`/api/admin/personnel/${membre.id}`, { nom: f.nom, prenom: f.prenom, telephone: f.telephone, role: f.role, actif: f.actif });
            else await api.post('/api/admin/personnel', f);
            onFini();
        }
        catch (err) { setErreur(err.message); }
    };

    return (<form onSubmit={envoyer} className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3 mb-5">
      <h3 className="font-semibold">{membre ? `Modifier ${membre.prenom} ${membre.nom}` : 'Nouveau membre du personnel'}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <label className="text-xs">Prénom<input required value={f.prenom} onChange={(e) => maj('prenom', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Nom<input required value={f.nom} onChange={(e) => maj('nom', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Téléphone<input value={f.telephone} onChange={(e) => maj('telephone', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">E-mail<input required type="email" disabled={!!membre} value={f.email} onChange={(e) => maj('email', e.target.value)} className={`${champ} mt-1 disabled:opacity-60`}/></label>
        <label className="text-xs">Rôle<select value={f.role} onChange={(e) => maj('role', e.target.value)} className={`${champ} mt-1`}>{ROLES.map((r) => (<option key={r} value={r}>{humaniser(r)}</option>))}</select></label>
        {!membre && <label className="text-xs">Mot de passe (8 min.)<input required minLength={8} type="password" value={f.motDePasse} onChange={(e) => maj('motDePasse', e.target.value)} className={`${champ} mt-1`}/></label>}
      </div>
      {membre && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={f.actif} onChange={(e) => maj('actif', e.target.checked)}/> Compte actif</label>}
      <Alerte>{erreur}</Alerte>
      <div className="flex gap-2"><button type="submit" className={boutonPlein}>Enregistrer</button><button type="button" onClick={onAnnuler} className={boutonContour}>Annuler</button></div>
    </form>);
}

function ReinitMotDePasse({ membre }) {
    const [ouvert, setOuvert] = useState(false);
    const [mdp, setMdp] = useState('');
    const [msg, setMsg] = useState({ type: 'ok', texte: '' });
    const envoyer = async () => {
        setMsg({ type: 'ok', texte: '' });
        try { await api.put(`/api/admin/personnel/${membre.id}/mot-de-passe`, { motDePasse: mdp }); setMsg({ type: 'ok', texte: 'Modifié.' }); setMdp(''); setOuvert(false); }
        catch (e) { setMsg({ type: 'erreur', texte: e.message }); }
    };
    if (!ouvert) return (<span className="flex items-center gap-2"><button onClick={() => setOuvert(true)} className={boutonContour}><KeyRound className="w-3.5 h-3.5"/>Mot de passe</button>{msg.texte && <span className="text-xs text-[#1E6B3A]">{msg.texte}</span>}</span>);
    return (<span className="flex flex-wrap items-center gap-2">
      <input type="password" placeholder="Nouveau (8 min.)" value={mdp} onChange={(e) => setMdp(e.target.value)} className={`${champ} w-40 py-1`}/>
      <button onClick={envoyer} className={boutonPlein}>OK</button>
      <button onClick={() => setOuvert(false)} className={boutonContour}>×</button>
      {msg.type === 'erreur' && <span className="text-xs text-[#9B2C2C]">{msg.texte}</span>}
    </span>);
}

export const AdminPersonnel = () => {
    const { liste, chargement, erreur, recharger } = useListe('/api/admin/personnel');
    const [edition, setEdition] = useState(null);
    const [erreurAction, setErreurAction] = useState('');
    const [membreEnAction, setMembreEnAction] = useState(null);
    const [recherche, setRecherche] = useState('');
    const [roleFiltre, setRoleFiltre] = useState('');
    const [statutFiltre, setStatutFiltre] = useState('');

    const changerStatut = async (membre) => {
        setErreurAction('');
        setMembreEnAction(membre.id);
        try {
            await api.put(`/api/admin/personnel/${membre.id}`, { actif: !membre.actif });
            await recharger();
        } catch (err) {
            setErreurAction(err.message);
        } finally {
            setMembreEnAction(null);
        }
    };

    const supprimer = async (membre) => {
        if (!window.confirm(`Supprimer définitivement le compte de ${membre.prenom} ${membre.nom} ? Si des opérations sont liées à ce compte, la suppression sera refusée.`)) return;
        setErreurAction('');
        setMembreEnAction(membre.id);
        try {
            await api.del(`/api/admin/personnel/${membre.id}`);
            await recharger();
        } catch (err) {
            setErreurAction(err.message);
        } finally {
            setMembreEnAction(null);
        }
    };

    const nbActifs = liste.filter((m) => m.actif).length;
    const nbSuspendus = liste.length - nbActifs;
    const terme = recherche.trim().toLocaleLowerCase();
    const listeFiltree = liste.filter((m) => {
        const correspondRecherche = !terme || [m.prenom, m.nom, m.email, m.telephone]
            .filter(Boolean)
            .some((valeur) => valeur.toLocaleLowerCase().includes(terme));
        const correspondRole = !roleFiltre || m.role === roleFiltre;
        const correspondStatut = !statutFiltre || (statutFiltre === 'actif' ? m.actif : !m.actif);
        return correspondRecherche && correspondRole && correspondStatut;
    });
    const filtresActifs = Boolean(terme || roleFiltre || statutFiltre);
    const reinitialiserFiltres = () => {
        setRecherche('');
        setRoleFiltre('');
        setStatutFiltre('');
    };

    return (<div>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <Titre titre="Personnel" sous="Comptes du personnel, rôles et accès."/>
        {!edition && <button onClick={() => setEdition('nouveau')} className={boutonPlein}><UserPlus className="w-4 h-4"/>Nouveau membre</button>}
      </div>
      {edition && <Formulaire membre={edition === 'nouveau' ? null : edition} onAnnuler={() => setEdition(null)} onFini={() => { setEdition(null); recharger(); }}/>}
      <Alerte>{erreur}</Alerte>
      <Alerte>{erreurAction}</Alerte>
      {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      {!chargement && !erreur && <div className="mb-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-[#EBF3F6] px-3 py-1.5 text-[#256079] font-medium">{liste.length} compte{liste.length === 1 ? '' : 's'}</span>
        <span className="rounded-full bg-[#EAF6EE] px-3 py-1.5 text-[#1E6B3A] font-medium">{nbActifs} actif{nbActifs === 1 ? '' : 's'}</span>
        <span className="rounded-full bg-[#FDF0EF] px-3 py-1.5 text-[#9B2C2C] font-medium">{nbSuspendus} suspendu{nbSuspendus === 1 ? '' : 's'}</span>
      </div>}
      {!chargement && !erreur && liste.length > 0 && <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-[#DCE8ED] bg-white p-3 sm:grid-cols-[minmax(220px,1fr)_minmax(170px,220px)_minmax(150px,190px)_auto] sm:items-center sm:p-4">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78909C]"/>
          <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Nom, e-mail ou téléphone" aria-label="Rechercher un membre du personnel" className={`${champ} pl-9`}/>
        </label>
        <label className="relative flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#78909C]"/>
          <select value={roleFiltre} onChange={(e) => setRoleFiltre(e.target.value)} aria-label="Filtrer par rôle" className={champ}>
            <option value="">Tous les rôles</option>
            {ROLES.map((role) => <option key={role} value={role}>{humaniser(role)}</option>)}
          </select>
        </label>
        <select value={statutFiltre} onChange={(e) => setStatutFiltre(e.target.value)} aria-label="Filtrer par statut" className={champ}>
          <option value="">Tous les statuts</option>
          <option value="actif">Actifs</option>
          <option value="suspendu">Suspendus</option>
        </select>
        {filtresActifs && <button type="button" onClick={reinitialiserFiltres} className="inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[#536E7B] transition hover:bg-[#F2F7F9] hover:text-[#173C4D]"><X className="h-3.5 w-3.5"/>Effacer</button>}
      </div>}
      {!chargement && !erreur && liste.length === 0 && <div className="rounded-2xl border border-dashed border-[#B8D1DC] bg-white px-5 py-10 text-center text-sm text-[#536E7B]">Aucun membre du personnel pour le moment.</div>}
      {!chargement && !erreur && liste.length > 0 && listeFiltree.length === 0 && <div className="rounded-2xl border border-dashed border-[#B8D1DC] bg-white px-5 py-10 text-center text-sm text-[#536E7B]">
        <p>Aucun membre ne correspond aux filtres sélectionnés.</p>
        <button type="button" onClick={reinitialiserFiltres} className="mt-2 font-medium text-[#256079] hover:underline">Effacer les filtres</button>
      </div>}
      <div className="grid gap-3 md:grid-cols-2">
        {listeFiltree.map((m) => (<article key={m.id} className={`rounded-2xl border p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-sm ${m.actif ? 'border-[#DCE8ED] bg-white' : 'border-[#E8D9B5] bg-[#FDFBF6]'}`}>
          <div className="flex items-start gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${m.actif ? 'bg-[#EBF3F6] text-[#256079]' : 'bg-[#F3EBD9] text-[#8A6414]'}`}>
              <span className="text-sm font-semibold">{m.prenom?.charAt(0)}{m.nom?.charAt(0)}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-[#173C4D]">{m.prenom} {m.nom}</h3>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${m.actif ? 'bg-[#EAF6EE] text-[#1E6B3A]' : 'bg-[#FDF0EF] text-[#9B2C2C]'}`}>
                  {m.actif ? <ShieldCheck className="h-3 w-3"/> : <ShieldOff className="h-3 w-3"/>}
                  {m.actif ? 'Actif' : 'Suspendu'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#536E7B]">{humaniser(m.role)}</p>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-[#EDF4F7] pt-3 text-xs text-[#536E7B]">
            <p className="flex min-w-0 items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0 text-[#256079]"/><span className="truncate">{m.email}</span></p>
            {m.telephone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0 text-[#256079]"/>{m.telephone}</p>}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EDF4F7] pt-3">
            <button onClick={() => setEdition(m)} className={boutonContour}><Pencil className="h-3.5 w-3.5"/>Modifier</button>
            <button onClick={() => changerStatut(m)} disabled={membreEnAction === m.id} className={boutonContour}>{m.actif ? 'Suspendre' : 'Réactiver'}</button>
            <button onClick={() => supprimer(m)} disabled={membreEnAction === m.id} className="inline-flex items-center gap-1.5 rounded-full border border-[#F3CFCB] px-3.5 py-1.5 text-xs font-medium text-[#9B2C2C] transition-colors hover:bg-[#FDF0EF] disabled:opacity-50"><Trash2 className="h-3.5 w-3.5"/>Supprimer</button>
            <ReinitMotDePasse membre={m}/>
          </div>
        </article>))}
      </div>
    </div>);
};