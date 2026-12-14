import React, { useEffect, useMemo, useState } from 'react';
import { api, getToken, urlPublique } from '../api';
import { formatPrix } from '../utils/chambres';
import { Onglets } from './Onglets';
import { Alerte, Titre, boutonContour, boutonPlein, champ, formatDate, useListe } from './ui';

// ---------- Plats ----------
function FormPlat({ plat, categories, onFini, onAnnuler }) {
    const [f, setF] = useState({
        nom: plat?.nom ?? '', description: plat?.description ?? '', prix: plat?.prix ?? '', image: plat?.image ?? '',
        categorieId: plat?.categorie?.id ?? categories[0]?.id ?? '', recommande: plat?.recommande ?? false, actif: plat?.actif ?? true,
    });
    const [erreur, setErreur] = useState('');
    const maj = (k, v) => setF((x) => ({ ...x, [k]: v }));

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        const corps = { ...f, prix: Number(f.prix), categorieId: Number(f.categorieId) };
        try {
            if (plat) await api.put(`/api/staff/restaurant/plats/${plat.id}`, corps);
            else await api.post('/api/staff/restaurant/plats', corps);
            onFini();
        }
        catch (err) { setErreur(err.message); }
    };

    return (<form onSubmit={envoyer} className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3 mb-5">
      <h3 className="font-semibold">{plat ? 'Modifier le plat' : 'Nouveau plat'}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="text-xs sm:col-span-2">Nom<input required value={f.nom} onChange={(e) => maj('nom', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Prix<input required type="number" min="0" step="0.01" value={f.prix} onChange={(e) => maj('prix', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Catégorie
          <select value={f.categorieId} onChange={(e) => maj('categorieId', e.target.value)} className={`${champ} mt-1`}>{categories.map((c) => (<option key={c.id} value={c.id}>{c.nom}</option>))}</select></label>
        <label className="text-xs sm:col-span-2">Image (chemin)<input value={f.image} onChange={(e) => maj('image', e.target.value)} placeholder="/nouvelles_photos/plat.jpg" className={`${champ} mt-1`}/></label>
      </div>
      <label className="block text-xs">Description<textarea rows={2} value={f.description} onChange={(e) => maj('description', e.target.value)} className={`${champ} mt-1`}/></label>
      <div className="flex gap-5 text-xs">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.recommande} onChange={(e) => maj('recommande', e.target.checked)}/> Recommandé</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.actif} onChange={(e) => maj('actif', e.target.checked)}/> Visible sur la carte</label>
      </div>
      <Alerte>{erreur}</Alerte>
      <div className="flex gap-2"><button type="submit" className={boutonPlein}>Enregistrer</button><button type="button" onClick={onAnnuler} className={boutonContour}>Annuler</button></div>
    </form>);
}

function Plats({ plats, categories, recharger }) {
    const [edition, setEdition] = useState(null);
    const [erreur, setErreur] = useState('');
    const agir = async (action) => { setErreur(''); try { await action(); recharger(); } catch (e) { setErreur(e.message); } };

    return (<div>
      {!edition && <div className="mb-5"><button disabled={categories.length === 0} onClick={() => setEdition('nouveau')} className={boutonContour}>+ Nouveau plat</button>{categories.length === 0 && <span className="text-xs text-[#536E7B] ml-3">Créez d’abord une catégorie.</span>}</div>}
      {edition && <FormPlat plat={edition === 'nouveau' ? null : edition} categories={categories} onAnnuler={() => setEdition(null)} onFini={() => { setEdition(null); recharger(); }}/>}
      <Alerte>{erreur}</Alerte>
      <div className="bg-white border border-[#DCE8ED] rounded-2xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="text-left text-[10px] uppercase tracking-widest text-[#536E7B] border-b border-[#DCE8ED]"><th className="p-3">Plat</th><th className="p-3">Catégorie</th><th className="p-3">Prix</th><th className="p-3">Visible</th><th className="p-3"></th></tr></thead>
          <tbody>{plats.map((p) => (<tr key={p.id} className="border-b border-[#EDF4F7]">
              <td className="p-3"><strong>{p.nom}</strong>{p.recommande && <span className="ml-2 text-[#C59A3D]">★</span>}</td>
              <td className="p-3">{p.categorie.nom}</td><td className="p-3">{formatPrix(p.prix)}</td>
              <td className="p-3"><button onClick={() => agir(() => api.put(`/api/staff/restaurant/plats/${p.id}/actif`, { actif: !p.actif }))} className={boutonContour}>{p.actif ? 'Oui' : 'Non'}</button></td>
              <td className="p-3"><div className="flex gap-2"><button onClick={() => setEdition(p)} className={boutonContour}>Modifier</button>
                <button onClick={() => { if (window.confirm(`Supprimer « ${p.nom} » ?`)) agir(() => api.del(`/api/staff/restaurant/plats/${p.id}`)); }} className="text-[#9B2C2C] hover:underline cursor-pointer">Supprimer</button></div></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>);
}

// ---------- Catégories ----------
function Categories({ categories, recharger }) {
    const [nom, setNom] = useState('');
    const [erreur, setErreur] = useState('');
    const agir = async (action) => { setErreur(''); try { await action(); recharger(); } catch (e) { setErreur(e.message); } };

    return (<div className="space-y-4 max-w-xl">
      <form onSubmit={(e) => { e.preventDefault(); agir(async () => { await api.post('/api/staff/restaurant/categories', { nom: nom.trim(), ordre: categories.length + 1 }); setNom(''); }); }} className="flex gap-2">
        <input required value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nouvelle catégorie" className={champ}/>
        <button type="submit" className={boutonPlein}>Ajouter</button>
      </form>
      <Alerte>{erreur}</Alerte>
      <ul className="bg-white border border-[#DCE8ED] rounded-2xl divide-y divide-[#EDF4F7]">
        {categories.map((c, i) => (<li key={c.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span>{c.nom}</span>
            <span className="flex gap-2">
              <button onClick={() => { const n = window.prompt('Nouveau nom', c.nom); if (n && n.trim()) agir(() => api.put(`/api/staff/restaurant/categories/${c.id}`, { nom: n.trim(), ordre: i + 1 })); }} className={boutonContour}>Renommer</button>
              <button onClick={() => { if (window.confirm(`Supprimer « ${c.nom} » ?`)) agir(() => api.del(`/api/staff/restaurant/categories/${c.id}`)); }} className="text-xs text-[#9B2C2C] hover:underline cursor-pointer">Supprimer</button>
            </span>
          </li>))}
      </ul>
    </div>);
}

// ---------- Horaires ----------
function LigneCreneau({ c }) {
    const [ouverture, setOuverture] = useState(String(c.heureOuverture).slice(0, 5));
    const [fermeture, setFermeture] = useState(String(c.heureFermeture).slice(0, 5));
    const [capacite, setCapacite] = useState(c.capaciteMax);
    const [msg, setMsg] = useState({ type: 'ok', texte: '' });

    const enregistrer = async () => {
        setMsg({ type: 'ok', texte: '' });
        try { await api.put(`/api/staff/restaurant/creneaux/${c.id}`, { heureOuverture: ouverture, heureFermeture: fermeture, capaciteMax: Number(capacite) }); setMsg({ type: 'ok', texte: 'Enregistré.' }); }
        catch (e) { setMsg({ type: 'erreur', texte: e.message }); }
    };

    return (<div className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
      <h3 className="font-semibold">{c.service === 'DEJEUNER' ? 'Déjeuner' : c.service === 'DINER' ? 'Dîner' : c.service}</h3>
      {c.id == null && <Alerte>Le backend doit renvoyer l’id du créneau (voir l’ajout à faire dans RestaurantController).</Alerte>}
      <div className="grid grid-cols-3 gap-3">
        <label className="text-xs">Ouverture<input type="time" value={ouverture} onChange={(e) => setOuverture(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Fermeture<input type="time" value={fermeture} onChange={(e) => setFermeture(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Capacité (couverts)<input type="number" min="1" value={capacite} onChange={(e) => setCapacite(e.target.value)} className={`${champ} mt-1`}/></label>
      </div>
      <Alerte type={msg.type}>{msg.texte}</Alerte>
      <button disabled={c.id == null} onClick={enregistrer} className={boutonPlein}>Enregistrer</button>
    </div>);
}

function Horaires() {
    const { liste, chargement, erreur } = useListe('/api/restaurant/creneaux');
    return (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="md:col-span-2"><Alerte>{erreur}</Alerte>{chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}</div>
      {liste.map((c, i) => (<LigneCreneau key={c.id ?? i} c={c}/>))}
    </div>);
}

// ---------- Menu PDF ----------
function MenuPdf() {
    const [actuel, setActuel] = useState(null);
    const [titre, setTitre] = useState('');
    const [fichier, setFichier] = useState(null);
    const [msg, setMsg] = useState({ type: 'ok', texte: '' });
    const [enCours, setEnCours] = useState(false);

    const charger = () => { api.get('/api/restaurant/menu-pdf').then(setActuel).catch(() => setActuel(null)); };
    useEffect(charger, []);

    const envoyer = async (e) => {
        e.preventDefault();
        if (!fichier) return;
        setEnCours(true);
        setMsg({ type: 'ok', texte: '' });
        try {
            const fd = new FormData();
            fd.append('fichier', fichier);
            fd.append('titre', titre);
            const rep = await fetch(urlPublique('/api/staff/restaurant/menu-pdf'), { method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: fd });
            const data = await rep.json().catch(() => ({}));
            if (!rep.ok) throw new Error(data.erreur || data.message || 'Le téléversement a échoué.');
            setMsg({ type: 'ok', texte: 'Menu publié.' });
            setFichier(null); setTitre('');
            charger();
        }
        catch (err) { setMsg({ type: 'erreur', texte: err.message }); }
        finally { setEnCours(false); }
    };

    return (<div className="space-y-4 max-w-xl">
      <div className="bg-white border border-[#DCE8ED] rounded-2xl p-5 text-sm">
        <div className="text-[11px] uppercase tracking-widest font-semibold text-[#C59A3D] mb-1">Menu actuel</div>
        {actuel ? (<p><a href={urlPublique(actuel.url)} target="_blank" rel="noreferrer" className="text-[#256079] hover:underline font-medium">{actuel.titre}</a> <span className="text-xs text-[#536E7B]">· mis à jour le {formatDate(actuel.dateMiseAJour)}</span></p>) : <p className="text-[#536E7B]">Aucun menu PDF publié.</p>}
      </div>
      <form onSubmit={envoyer} className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-3">
        <h3 className="font-semibold">Remplacer le menu</h3>
        <input value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Titre (optionnel)" className={champ}/>
        <input required type="file" accept="application/pdf" onChange={(e) => setFichier(e.target.files?.[0] ?? null)} className="text-xs"/>
        <p className="text-[11px] text-[#536E7B]">PDF uniquement, 5 Mo maximum.</p>
        <Alerte type={msg.type}>{msg.texte}</Alerte>
        <button type="submit" disabled={enCours || !fichier} className={boutonPlein}>{enCours ? 'Envoi…' : 'Publier'}</button>
      </form>
    </div>);
}

// ---------- Page ----------
export const AdminRestaurant = () => {
    const [onglet, setOnglet] = useState('plats');
    const plats = useListe('/api/staff/restaurant/plats');
    const carte = useListe('/api/restaurant/carte');
    const recharger = () => { plats.recharger(); carte.recharger(); };

    // Catégories : celles de la carte publique + celles des plats (même vides ou masquées).
    const categories = useMemo(() => {
        const m = new Map();
        carte.liste.forEach((c) => m.set(c.id, { id: c.id, nom: c.nom }));
        plats.liste.forEach((p) => m.set(p.categorie.id, p.categorie));
        return [...m.values()].sort((a, b) => a.id - b.id);
    }, [carte.liste, plats.liste]);

    return (<div>
      <Titre titre="Carte et horaires" sous="Plats, catégories, horaires des services et menu PDF."/>
      <Onglets actif={onglet} onChoisir={setOnglet} onglets={[{ id: 'plats', libelle: 'Plats' }, { id: 'categories', libelle: 'Catégories' }, { id: 'horaires', libelle: 'Horaires' }, { id: 'pdf', libelle: 'Menu PDF' }]}/>
      <Alerte>{plats.erreur}</Alerte>
      {onglet === 'plats' && <Plats plats={plats.liste} categories={categories} recharger={recharger}/>}
      {onglet === 'categories' && <Categories categories={categories} recharger={recharger}/>}
      {onglet === 'horaires' && <Horaires/>}
      {onglet === 'pdf' && <MenuPdf/>}
    </div>);
};