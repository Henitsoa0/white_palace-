import React from 'react';

export function Onglets({ onglets, actif, onChoisir }) {
    return (<div className="flex flex-wrap gap-2 mb-5">
      {onglets.map((o) => (<button key={o.id} onClick={() => onChoisir(o.id)} className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${actif === o.id ? 'bg-[#256079] text-white' : 'bg-[#EBF3F6] text-[#536E7B] hover:bg-[#DCEAF0]'}`}>{o.libelle}</button>))}
    </div>);
}