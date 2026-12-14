import React from 'react';
import { Calendar, ChevronDown, Users } from 'lucide-react';
import { avecArrivee, dateIso, libelleNuits, nombreNuits, ouvrirCalendrier, periodeValide } from '../utils/chambres';

/** Barre de recherche : dates d'arrivée et de départ, adultes et enfants. */
export const BarreRecherche = ({ recherche, onChange }) => {
    const aujourdhui = dateIso(0);
    const { checkIn, checkOut, adults, children } = recherche;
    const valide = periodeValide(checkIn, checkOut);

    let message = '';
    if (checkIn && checkIn < aujourdhui) {
        message = 'La date d’arrivée est déjà passée.';
    } else if (checkIn && checkOut && checkOut <= checkIn) {
        message = 'Le départ doit être après l’arrivée.';
    } else if (valide) {
        message = libelleNuits(nombreNuits(checkIn, checkOut));
    }

    const champ = 'w-full min-w-0 bg-transparent text-sm font-semibold text-[#173C4D] focus:outline-none cursor-pointer';
    const etiquette = 'text-[10px] font-bold tracking-[0.16em] text-[#C59A3D] uppercase flex items-center gap-1.5 mb-1.5';
    const conteneurChamp = 'min-h-[82px] rounded-xl border border-[#DCE8ED] bg-[#F8FAFC] px-3.5 py-3 transition-colors hover:border-[#7EADC1] hover:bg-white focus-within:border-[#256079] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#256079]/15';

    return (<div className="bg-white rounded-2xl border border-[#DCE8ED] shadow-xs p-4 sm:p-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <label className={`${conteneurChamp} block cursor-pointer`}>
          <span className={etiquette}><Calendar className="w-3.5 h-3.5 text-[#256079]"/>Arrivée</span>
          <input type="date" min={aujourdhui} value={checkIn} onClick={ouvrirCalendrier} onChange={(e) => onChange(avecArrivee(recherche, e.target.value))} className={champ}/>
        </label>
        <label className={`${conteneurChamp} block cursor-pointer`}>
          <span className={etiquette}><Calendar className="w-3.5 h-3.5 text-[#256079]"/>Départ</span>
          <input type="date" min={checkIn || aujourdhui} value={checkOut} onClick={ouvrirCalendrier} onChange={(e) => onChange({ ...recherche, checkOut: e.target.value })} className={champ}/>
        </label>
        <label className={`${conteneurChamp} block cursor-pointer`}>
          <span className={etiquette}><Users className="w-3.5 h-3.5 text-[#256079]"/>Adultes</span>
          <div className="relative">
            <select value={adults} onChange={(e) => onChange({ ...recherche, adults: Number(e.target.value) })} className={`${champ} appearance-none pr-6`}>
              {[1, 2, 3, 4].map((n) => (<option key={n} value={n}>{n} adulte{n > 1 ? 's' : ''}</option>))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#536E7B]"/>
          </div>
        </label>
        <label className={`${conteneurChamp} block cursor-pointer`}>
          <span className={etiquette}><Users className="w-3.5 h-3.5 text-[#256079]"/>Enfants</span>
          <div className="relative">
            <select value={children} onChange={(e) => onChange({ ...recherche, children: Number(e.target.value) })} className={`${champ} appearance-none pr-6`}>
              {[0, 1, 2, 3].map((n) => (<option key={n} value={n}>{n} enfant{n > 1 ? 's' : ''}</option>))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#536E7B]"/>
          </div>
        </label>
      </div>
      {message && (<p className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-medium ${valide ? 'bg-[#EBF3F6] text-[#256079]' : 'bg-[#FDF0EF] text-[#9B2C2C]'}`}>{message}</p>)}
    </div>);
};