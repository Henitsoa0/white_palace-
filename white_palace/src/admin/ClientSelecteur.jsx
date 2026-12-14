import React, { useState } from 'react';
import { api } from '../api';
import { Alerte, boutonContour, boutonPlein, champ, requete } from './ui';

// Recherche d'un client existant, ou création rapide. onChoisir({ id, nom }).
export function ClientSelecteur({ client, onChoisir }) {
    const [q, setQ] = useState('');
    const [resultats, setResultats] = useState([]);
    const [erreur, setErreur] = useState('');
    const [info, setInfo] = useState('');
    const [nouveau, setNouveau] = useState(false);
    const [f, setF] = useState({ nom: '', prenom: '', email: '', telephone: '' });

    const chercher = async () => {
        setErreur('');
        try { setResultats(await api.get(`/api/staff/clients${requete({ q: q.trim() })}`)); }
        catch (e) { setErreur(e.message); }
    };

    const creer = async (e) => {
        e.preventDefault();
        setErreur('');
        try {
            const r = await api.post('/api/staff/clients', f);
            onChoisir({ id: r.id, nom: `${f.prenom} ${f.nom}` });
            setInfo(`Client créé. Mot de passe temporaire à lui communiquer : ${r.motDePasseTemporaire}`);
            setNouveau(false);
        }
        catch (err) { setErreur(err.message); }
    };

    if (client) {
        return (<div className="space-y-2">
          <div className="flex items-center gap-3 text-sm"><span>Client : <strong>{client.nom}</strong></span>
            <button type="button" onClick={() => { onChoisir(null); setInfo(''); }} className={boutonContour}>Changer</button></div>
          <Alerte type="ok">{info}</Alerte>
        </div>);
    }

    return (<div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input placeholder="Nom, e-mail ou téléphone (2 caractères min.)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); chercher(); } }} className={`${champ} w-72`}/>
        <button type="button" onClick={chercher} className={boutonContour}>Chercher</button>
        <button type="button" onClick={() => setNouveau(!nouveau)} className={nouveau ? boutonPlein : boutonContour}>Nouveau client</button>
      </div>
      {resultats.length > 0 && (<ul className="border border-[#DCE8ED] rounded-lg divide-y divide-[#EDF4F7] bg-white">
          {resultats.map((c) => (<li key={c.id}><button type="button" onClick={() => onChoisir({ id: c.id, nom: `${c.prenom} ${c.nom}` })} className="w-full text-left px-3 py-2 text-xs hover:bg-[#EBF3F6] cursor-pointer">
              <strong>{c.prenom} {c.nom}</strong> · {c.email}{c.telephone ? ` · ${c.telephone}` : ''}</button></li>))}
        </ul>)}
      {nouveau && (<div className="grid grid-cols-2 gap-3 border border-[#DCE8ED] rounded-lg p-3 bg-[#F8FAFC]">
          <input required placeholder="Prénom" value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} className={champ}/>
          <input required placeholder="Nom" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} className={champ}/>
          <input required type="email" placeholder="E-mail" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={champ}/>
          <input placeholder="Téléphone" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} className={champ}/>
          <div className="col-span-2"><button type="button" onClick={creer} className={boutonPlein}>Créer le client</button></div>
        </div>)}
      <Alerte>{erreur}</Alerte>
    </div>);
}