import React, { useState } from 'react';
import { api } from '../api';
import { dateIso } from '../utils/chambres';
import { ClientSelecteur } from './ClientSelecteur';
import { Alerte, SERVICES, boutonPlein, champ } from './ui';

export function NouvelleTable({ onFini }) {
    const [client, setClient] = useState(null);
    const [date, setDate] = useState(dateIso(0));
    const [heure, setHeure] = useState('12:30');
    const [service, setService] = useState('DEJEUNER');
    const [couverts, setCouverts] = useState(2);
    const [emplacement, setEmplacement] = useState('');
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);

    const envoyer = async (e) => {
        e.preventDefault();
        setErreur('');
        if (!client) { setErreur('Choisissez un client.'); return; }
        setEnCours(true);
        try {
            await api.post('/api/staff/restaurant/reservations-tables', { clientId: client.id, date, heure, service, couverts: Number(couverts), emplacement: emplacement.trim() || null });
            onFini();
        }
        catch (err) { setErreur(err.message); }
        finally { setEnCours(false); }
    };

    return (<form onSubmit={envoyer} className="space-y-4">
      <ClientSelecteur client={client} onChoisir={setClient}/>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <label className="text-xs">Date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Heure<input type="time" required value={heure} onChange={(e) => setHeure(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Service
          <select value={service} onChange={(e) => setService(e.target.value)} className={`${champ} mt-1`}>{SERVICES.map((s) => (<option key={s.valeur} value={s.valeur}>{s.libelle}</option>))}</select></label>
        <label className="text-xs">Couverts<input type="number" min="1" value={couverts} onChange={(e) => setCouverts(e.target.value)} className={`${champ} mt-1`}/></label>
        <label className="text-xs">Emplacement<input value={emplacement} onChange={(e) => setEmplacement(e.target.value)} placeholder="Terrasse…" className={`${champ} mt-1`}/></label>
      </div>
      <Alerte>{erreur}</Alerte>
      <button type="submit" disabled={enCours} className={boutonPlein}>{enCours ? 'Création…' : 'Créer la réservation'}</button>
    </form>);
}