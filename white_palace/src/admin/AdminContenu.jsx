import React, { useState } from 'react';
import { api, urlPublique } from '../api';
import { Onglets } from './Onglets';
import { Alerte, Titre, boutonContour, boutonPlein, champ, useListe } from './ui';

const CATEGORIES = [
    { valeur: 'CHAMBRES_SUITES', libelle: 'Chambres et suites' },
    { valeur: 'RESTAURANT_BAR', libelle: 'Restaurant et bar' },
    { valeur: 'EXTERIEURS_PISCINE', libelle: 'Extérieurs et piscine' },
    { valeur: 'ESPAVES_COMMUNS', libelle: 'Espaces communs' }, // la valeur du backend contient une faute (ESPAVES)
];
const srcPhoto = (chemin) => (chemin.startsWith('/nouvelles_photos') ? chemin : urlPublique(chemin));

// ---------- FAQ ----------
function Faq() {
    const { liste, erreur, recharger } = useListe('/api/faq');
    const [edition, setEdition] = useState(null);
    const [f, setF] = useState({ question: '', reponse: '' });
    const [err, setErr] = useState('');

    const ouvrir = (item) => { setEdition(item); setF({ question: item?.question ?? '', reponse: item?.reponse ?? '' }); setErr(''); };
    const enregistrer = async (e) => {
        e.preventDefault();
        setErr('');
        try {
            if (edition?.id) {
                // L'ordre n'est pas renvoyé par l'API publique : on garde la position actuelle dans la liste.
                await api.put(`/api/admin/faq/${edition.id}`, { ...f, ordre: liste.findIndex((x) => x.id === edition.id) + 1 });
            } else {
                await api.post('/api/admin/faq', { ...f, ordre: liste.length + 1 });
            }
            setEdition(null);
            recharger();
        }
        catch (e2) { setErr(e2.message); }
    };
    const supprimer = async (item) => {
        if (!window.confirm('Supprimer cette question ?')) return;
        try { await api.del(`/api/admin/faq/${item.id}`); recharger(); } catch (e) { setErr(e.message); }
    };

    return (<div className="space-y-4">
      {!edition && <button onClick={() => ouvrir({})} className={boutonContour}>+ Nouvelle question</button>}
      {edition && (<form onSubmit={enregistrer} className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
          <input required maxLength={255} placeholder="Question" value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} className={champ}/>
          <textarea required rows={3} placeholder="Réponse" value={f.reponse} onChange={(e) => setF({ ...f, reponse: e.target.value })} className={champ}/>
          <div className="flex gap-2"><button type="submit" className={boutonPlein}>Enregistrer</button><button type="button" onClick={() => setEdition(null)} className={boutonContour}>Annuler</button></div>
        </form>)}
      <Alerte>{err || erreur}</Alerte>
      <ul className="bg-white border border-[#DCE8ED] rounded-2xl divide-y divide-[#EDF4F7]">
        {liste.map((q) => (<li key={q.id} className="p-4 flex flex-wrap justify-between gap-3">
            <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{q.question}</div><p className="text-xs text-[#536E7B] mt-1">{q.reponse}</p></div>
            <div className="flex gap-2 items-start"><button onClick={() => ouvrir(q)} className={boutonContour}>Modifier</button><button onClick={() => supprimer(q)} className="text-xs text-[#9B2C2C] hover:underline cursor-pointer">Supprimer</button></div>
          </li>))}
      </ul>
    </div>);
}

// ---------- Galerie ----------
function Galerie() {
    const { liste, erreur, recharger } = useListe('/api/galerie');
    const [edition, setEdition] = useState(null);
    const [f, setF] = useState({ chemin: '', legende: '', categorie: 'CHAMBRES_SUITES' });
    const [err, setErr] = useState('');

    const ouvrir = (item) => { setEdition(item); setF({ chemin: item.chemin ?? '', legende: item.legende ?? '', categorie: item.categorie ?? 'CHAMBRES_SUITES' }); setErr(''); };
    const enregistrer = async (e) => {
        e.preventDefault();
        setErr('');
        try {
            if (edition?.id) await api.put(`/api/admin/galerie/${edition.id}`, { ...f, ordre: liste.findIndex((x) => x.id === edition.id) + 1 });
            else await api.post('/api/admin/galerie', { ...f, ordre: liste.length + 1 });
            setEdition(null);
            recharger();
        }
        catch (e2) { setErr(e2.message); }
    };
    const supprimer = async (p) => {
        if (!window.confirm('Retirer cette photo de la galerie ?')) return;
        try { await api.del(`/api/admin/galerie/${p.id}`); recharger(); } catch (e) { setErr(e.message); }
    };

    return (<div className="space-y-4">
      {!edition && <button onClick={() => ouvrir({})} className={boutonContour}>+ Nouvelle photo</button>}
      {edition && (<form onSubmit={enregistrer} className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
          <input required placeholder="Chemin de l’image (ex. /nouvelles_photos/piscine.jpg)" value={f.chemin} onChange={(e) => setF({ ...f, chemin: e.target.value })} className={champ}/>
          <input placeholder="Légende" maxLength={150} value={f.legende} onChange={(e) => setF({ ...f, legende: e.target.value })} className={champ}/>
          <select value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value })} className={champ}>{CATEGORIES.map((c) => (<option key={c.valeur} value={c.valeur}>{c.libelle}</option>))}</select>
          <div className="flex gap-2"><button type="submit" className={boutonPlein}>Enregistrer</button><button type="button" onClick={() => setEdition(null)} className={boutonContour}>Annuler</button></div>
        </form>)}
      <Alerte>{err || erreur}</Alerte>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {liste.map((p) => (<div key={p.id} className="bg-white border border-[#DCE8ED] rounded-xl overflow-hidden">
            <img src={srcPhoto(p.chemin)} alt={p.legende ?? ''} className="w-full h-28 object-cover bg-[#EBF3F6]"/>
            <div className="p-3 space-y-2"><div className="text-[11px] text-[#536E7B] truncate">{p.legende || p.chemin}</div>
              <div className="flex gap-2"><button onClick={() => ouvrir(p)} className={boutonContour}>Modifier</button><button onClick={() => supprimer(p)} className="text-xs text-[#9B2C2C] hover:underline cursor-pointer">Retirer</button></div></div>
          </div>))}
      </div>
    </div>);
}

// ---------- Paramètres ----------
function LigneParametre({ p }) {
    const [valeur, setValeur] = useState(p.valeur);
    const [msg, setMsg] = useState({ type: 'ok', texte: '' });
    const enregistrer = async () => {
        setMsg({ type: 'ok', texte: '' });
        try { await api.put(`/api/admin/parametres/${p.cle}`, { valeur }); setMsg({ type: 'ok', texte: 'Enregistré.' }); }
        catch (e) { setMsg({ type: 'erreur', texte: e.message }); }
    };
    return (<div className="flex flex-wrap items-center gap-3 p-3">
      <code className="text-xs w-56 text-[#536E7B]">{p.cle}</code>
      <input value={valeur} maxLength={255} onChange={(e) => setValeur(e.target.value)} className={`${champ} flex-1 min-w-48`}/>
      <button onClick={enregistrer} className={boutonContour}>Enregistrer</button>
      {msg.texte && <span className={`text-xs ${msg.type === 'ok' ? 'text-[#1E6B3A]' : 'text-[#9B2C2C]'}`}>{msg.texte}</span>}
    </div>);
}

function Parametres() {
    const { liste, erreur, chargement } = useListe('/api/admin/parametres');
    return (<div className="space-y-3">
      <Alerte>{erreur}</Alerte>
      {chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      <div className="bg-white border border-[#DCE8ED] rounded-2xl divide-y divide-[#EDF4F7]">{liste.map((p) => (<LigneParametre key={p.cle} p={p}/>))}</div>
    </div>);
}

export const AdminContenu = () => {
    const [onglet, setOnglet] = useState('faq');
    return (<div>
      <Titre titre="Contenu du site" sous="FAQ, galerie photo et paramètres généraux."/>
      <Onglets actif={onglet} onChoisir={setOnglet} onglets={[{ id: 'faq', libelle: 'FAQ' }, { id: 'galerie', libelle: 'Galerie' }, { id: 'parametres', libelle: 'Paramètres' }]}/>
      {onglet === 'faq' && <Faq/>}
      {onglet === 'galerie' && <Galerie/>}
      {onglet === 'parametres' && <Parametres/>}
    </div>);
};