import React from 'react';
import { Bed, Tv, Wifi, GlassWater, Wind, Lock, Bath, Trees, Check, Coffee, Bell, ConciergeBell, ShieldCheck, CookingPot, Sofa, Accessibility } from 'lucide-react';

/** Icône correspondant au champ « icone » d'un équipement (voir la commande d'import des chambres). */
const ICONES = {
    bed: Bed,
    tv: Tv,
    wifi: Wifi,
    minibar: GlassWater,
    ac: Wind,
    safe: Lock,
    bath: Bath,
    view: Trees,
    breakfast: Coffee,
    reception: Bell,
    concierge: ConciergeBell,
    security: ShieldCheck,
    kitchen: CookingPot,
    salon: Sofa,
    pmr: Accessibility,
};

export const EquipementIcone = ({ icone, className = 'w-4 h-4 text-[#256079]' }) => {
    const Icone = ICONES[icone] ?? Check;
    return <Icone className={className}/>;
};