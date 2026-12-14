import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { dateIso, formatPrix } from '../utils/chambres';
import { ClientSelecteur } from './ClientSelecteur';
import { Alerte, boutonPlein, champ, requete } from './ui';

export function NouvelleReservation({ onFini }) {
    const [client, setClient] = useState(null);
    const [arrivee, setArrivee] = useState(dateIso(0));
    const [depart, setDepart] = useState(dateIso(1));
    const [adultes, setAdultes] = useState(2);
    const [enfants, setEnfants] = useState(0);
    const [chambres, setChambres] = useState([]);
    const [chambreId, setChambreId] = useState('');
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);

    
    useEffect(() => {
        if (!arrivee || !depart || depart <= arrivee) { setChambres([]); return; }
        let annule = false;
        api.get(`/api/chambres${requete({ arrivee, depart, personnes: Number(adultes) + Number(enfants) })}`)
            .then((l) => { if (!annule) { setChambres(l); setChambreId(l[0]?.id ?? ''); } })
            .catch(() => { if (!annule) setChambres([]); });
        return () => { annule = true; };
    }, [arrivee, depart, adultes, enfants]);

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        if (!client) { setErreur('Choisissez un client.'); return; }
        if (!chambreId) { setErreur('Aucune chambre disponible sur cette période.'); return; }
        setEnCours(true);
        try {
            await api.post('/api/staff/reservations', { clientId: client.id, chambreId: Number(chambreId), arrivee, depart, adultes: Number(adultes),
               enfants: Number(enfants) });
            onFini();
        }
        catch (err) { setErreur(err.message); }
        finally { setEnCours(false); }
    };

    return (<form onSubmit={envoyer} className="space-y-4">
      <ClientSelecteur client={client} onChoisir={setClient}/>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="text-xs">Arrivée<input type="date" required value={arrivee} onChange={(e) => setArrivee(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Départ<input type="date" required value={depart} onChange={(e) => setDepart(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Adultes<input type="number" min="1" value={adultes} onChange={(e) => setAdultes(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Enfants<input type="number" min="0" value={enfants} onChange={(e) => setEnfants(e.target.value)} className={`${champ} mt-1`}/></label>
      </div>
      <label className="block text-xs">Chambre disponible
        <select value={chambreId} onChange={(e) => setChambreId(e.target.value)} className={`${champ} mt-1`}>
          {chambres.length === 0 && <option value="">Aucune chambre libre</option>}
          {chambres.map((c) => (<option key={c.id} value={c.id}>{c.numero} · {c.nom} · {formatPrix(c.prixNuit)}/nuit</option>))}
        </select>
      </label>
      <Alerte>{erreur}</Alerte>
      <button type="submit" disabled={enCours} className={boutonPlein}>{enCours ? 'Création…' : 'Créer la réservation'}</button>
    </form>);
}