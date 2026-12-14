import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../api';

export const humaniser = (code) => String(code ?? '').replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

// À CORRIGER si un statut du backend est différent (valeurs des enums).
export const STATUTS_RESERVATION = ['EN_ATTENTE', 'CONFIRMEE', 'CHECK_IN', 'CHECK_OUT', 'ANNULEE'];
export const STATUTS_TABLE = ['EN_ATTENTE', 'CONFIRMEE', 'ARRIVES', 'TABLE_LIBEREE', 'ANNULEE'];
export const STATUTS_MESSAGE = ['NOUVEAU', 'LU', 'TRAITE'];
export const SERVICES = [{ valeur: 'DEJEUNER', libelle: 'Déjeuner' }, { valeur: 'DINER', libelle: 'Dîner' }];

export const formatDate = (texte) => {
    if (!texte) return '';
    const d = new Date(texte.length === 10 ? `${texte}T00:00:00` : texte.replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? texte : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const champ = 'w-full rounded-lg border border-[#DCE8ED] bg-white px-3 py-2 text-sm text-[#173C4D] focus:outline-none focus:border-[#256079] focus:ring-2 focus:ring-[#256079]/15';
export const boutonPlein = 'inline-flex items-center justify-center gap-2 bg-[#256079] hover:bg-[#1D4F64] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold px-4 py-2 rounded-full transition-colors cursor-pointer';
export const boutonContour = 'inline-flex items-center justify-center gap-1.5 border border-[#B8D1DC] hover:border-[#256079] text-[#256079] hover:bg-[#256079]/5 disabled:opacity-60 text-xs font-medium px-3.5 py-1.5 rounded-full transition-colors cursor-pointer';

export function Alerte({ type = 'erreur', children }) {
    if (!children) return null;
    const ok = type === 'ok';
    return (<div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${ok ? 'bg-[#EAF6EE] text-[#1E6B3A] border-[#BFE3CB]' : 'bg-[#FDF0EF] text-[#9B2C2C] border-[#F3CFCB]'}`}>
      {ok ? <CheckCircle2 className="w-4 h-4 shrink-0"/> : <AlertCircle className="w-4 h-4 shrink-0"/>}
      <span>{children}</span>
    </div>);
}

const COULEURS = {
    CONFIRMEE: 'bg-[#EAF6EE] text-[#1E6B3A] border-[#BFE3CB]',
    CHECK_IN: 'bg-[#E8F1FA] text-[#1F5A8C] border-[#C3D9EE]',
    NOUVEAU: 'bg-[#FFF6E0] text-[#8A6414] border-[#F0DDA6]',
    ANNULEE: 'bg-[#FDF0EF] text-[#9B2C2C] border-[#F3CFCB]',
};
export function Statut({ valeur }) {
    return (<span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${COULEURS[valeur] ?? 'bg-[#EBF3F6] text-[#256079] border-[#DCE8ED]'}`}>{humaniser(valeur)}</span>);
}

// Charge une liste ; se recharge quand le chemin (avec sa chaîne de filtres) change.
export function useListe(chemin) {
    const [etat, setEtat] = useState({ liste: [], chargement: true, erreur: '' });
    const [version, setVersion] = useState(0);
    useEffect(() => {
        let annule = false;
        setEtat((e) => ({ ...e, chargement: true, erreur: '' }));
        api.get(chemin)
            .then((liste) => { if (!annule) setEtat({ liste, chargement: false, erreur: '' }); })
            .catch((err) => { if (!annule) setEtat({ liste: [], chargement: false, erreur: err.message }); });
        return () => { annule = true; };
    }, [chemin, version]);
    return { ...etat, recharger: () => setVersion((v) => v + 1) };
}

// Construit « ?a=1&b=2 » en ignorant les valeurs vides.
export const requete = (params) => {
    const p = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
    const s = p.toString();
    return s ? `?${s}` : '';
};

export function Titre({ titre, sous }) {
    return (<div className="mb-5">
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#173C4D]">{titre}</h1>
      {sous && <p className="text-sm text-[#536E7B] mt-1">{sous}</p>}
    </div>);
}