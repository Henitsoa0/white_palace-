import React, { useMemo, useState } from 'react';
import { api } from '../api';
import { formatPrix } from '../utils/chambres';
import { useDroits } from './droits';
import { Alerte, Statut, Titre, boutonContour, boutonPlein, champ, humaniser, useListe } from './ui';

const STATUTS = ['DISPONIBLE', 'MAINTENANCE', 'NETTOYAGE'];

function Formulaire({ chambre, types, equipements, onFini, onAnnuler }) {
    const [f, setF] = useState({
        numero: chambre?.numero ?? '', nom: chambre?.nom ?? '', typeId: chambre?.type?.id ?? types[0]?.id ?? '',
        capacite: chambre?.capacite ?? 2, prixNuit: chambre?.prixNuit ?? '', superficie: chambre?.superficie ?? '',
        vue: chambre?.vue ?? '', statut: chambre?.statut ?? 'DISPONIBLE', equipements: (chambre?.equipements ?? []).map((e) => e.id),
    });
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);
    const maj = (k, v) => setF((x) => ({ ...x, [k]: v }));
    const basculer = (id) => maj('equipements', f.equipements.includes(id) ? f.equipements.filter((i) => i !== id) : [...f.equipements, id]);

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        setEnCours(true);
        const corps = { ...f, typeId: Number(f.typeId), capacite: Number(f.capacite), prixNuit: Number(f.prixNuit), superficie: f.superficie === '' ? null : Number(f.superficie) };
        try {
            if (chambre) await api.put(`/api/admin/chambres/${chambre.id}`, corps);
            else await api.post('/api/admin/chambres', corps);
            onFini();
        }
        catch (err) { setErreur(err.message); }
        finally { setEnCours(false); }
    };

    return (<form onSubmit={envoyer} className="bg-white border border-[#DCE8ED] rounded-2xl p-5 space-y-4 mb-5">
      <h3 className="font-semibold">{chambre ? `Modifier la chambre ${chambre.numero}` : 'Nouvelle chambre'}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="text-xs">Numéro<input required value={f.numero} onChange={(e) => maj('numero', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs sm:col-span-2">Nom<input required value={f.nom} onChange={(e) => maj('nom', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Type
          <select value={f.typeId} onChange={(e) => maj('typeId', e.target.value)} className={`${champ} mt-1`}>{types.map((t) => (<option key={t.id} value={t.id}>{t.libelle}</option>))}</select></label>
        <label className="text-xs">Capacité<input type="number" min="1" required value={f.capacite} onChange={(e) => maj('capacite', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Prix par nuit<input type="number" min="1" step="0.01" required value={f.prixNuit} onChange={(e) => maj('prixNuit', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Superficie (m²)<input type="number" min="0" step="0.1" value={f.superficie} onChange={(e) => maj('superficie', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Vue<input value={f.vue} onChange={(e) => maj('vue', e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Statut
          <select value={f.statut} onChange={(e) => maj('statut', e.target.value)} className={`${champ} mt-1`}>{STATUTS.map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}</select></label>
      </div>
      {equipements.length > 0 && (<div>
          <div className="text-xs mb-2">Équipements</div>
          <div className="flex flex-wrap gap-2">
            {equipements.map((eq) => (<label key={eq.id} className={`text-xs px-3 py-1.5 rounded-full border cursor-pointer ${f.equipements.includes(eq.id) ? 'bg-[#256079] text-white border-[#256079]' : 'bg-white border-[#DCE8ED]'}`}>
                <input type="checkbox" className="hidden" checked={f.equipements.includes(eq.id)} onChange={() => basculer(eq.id)}/>{eq.libelle}</label>))}
          </div>
        </div>)}
      <Alerte>{erreur}</Alerte>
      <div className="flex gap-2">
        <button type="submit" disabled={enCours} className={boutonPlein}>{enCours ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button type="button" onClick={onAnnuler} className={boutonContour}>Annuler</button>
      </div>
    </form>);
}

export const AdminChambres = () => {
    const { admin } = useDroits();
    const chambres = useListe('/api/chambres');
    const types = useListe('/api/chambres/types');
    const [edition, setEdition] = useState(null); // null | 'nouvelle' | chambre
    const [erreur, setErreur] = useState('');

    const equipements = useMemo(() => {
        const m = new Map();
        [...types.liste, ...chambres.liste].forEach((x) => (x.equipements ?? []).forEach((e) => m.set(e.id, e)));
        return [...m.values()];
    }, [types.liste, chambres.liste]);

    const changerStatut = async (c, statut) => {
        setErreur('');
        try { await api.put(`/api/staff/chambres/${c.id}/statut`, { statut }); chambres.recharger(); }
        catch (e) { setErreur(e.message); }
    };
    const supprimer = async (c) => {
        if (!window.confirm(`Supprimer la chambre ${c.numero} ?`)) return;
        setErreur('');
        try { await api.del(`/api/admin/chambres/${c.id}`); chambres.recharger(); }
        catch (e) { setErreur(e.message); }
    };

    return (<div>
      <Titre titre="Chambres" sous="Statut des chambres, et gestion du parc pour l’administrateur."/>
      {admin && !edition && <div className="mb-5"><button onClick={() => setEdition('nouvelle')} className={boutonContour}>+ Nouvelle chambre</button></div>}
      {edition && <Formulaire chambre={edition === 'nouvelle' ? null : edition} types={types.liste} equipements={equipements} onAnnuler={() => setEdition(null)} onFini={() => { setEdition(null); chambres.recharger(); types.recharger(); }}/>}
      <Alerte>{erreur || chambres.erreur}</Alerte>
      {chambres.chargement && <p className="text-sm text-[#536E7B]">Chargement…</p>}
      <div className="bg-white border border-[#DCE8ED] rounded-2xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="text-left text-[10px] uppercase tracking-widest text-[#536E7B] border-b border-[#DCE8ED]">
            <th className="p-3">N°</th><th className="p-3">Nom</th><th className="p-3">Type</th><th className="p-3">Capacité</th><th className="p-3">Prix/nuit</th><th className="p-3">Statut</th><th className="p-3"></th></tr></thead>
          <tbody>
            {chambres.liste.map((c) => (<tr key={c.id} className="border-b border-[#EDF4F7]">
                <td className="p-3 font-semibold">{c.numero}</td><td className="p-3">{c.nom}</td><td className="p-3">{c.type?.libelle}</td>
                <td className="p-3">{c.capacite}</td><td className="p-3">{formatPrix(c.prixNuit)}</td>
                <td className="p-3"><div className="flex items-center gap-2"><Statut valeur={c.statut}/>
                  <select value={c.statut} onChange={(e) => changerStatut(c, e.target.value)} className={`${champ} w-auto py-1 text-xs`}>{STATUTS.map((s) => (<option key={s} value={s}>{humaniser(s)}</option>))}</select></div></td>
                <td className="p-3">{admin && (<div className="flex gap-2"><button onClick={() => setEdition(c)} className={boutonContour}>Modifier</button><button onClick={() => supprimer(c)} className="text-[#9B2C2C] hover:underline cursor-pointer">Supprimer</button></div>)}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>);
};