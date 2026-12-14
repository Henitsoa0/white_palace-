import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { LayoutDashboard, BedDouble, UtensilsCrossed, Mail, DoorOpen, ChefHat, Undo2, FileText, Users, MessagesSquare } from 'lucide-react';
import { api } from '../api';
import { useDroits } from './droits';
import { AdminTableauBord } from './AdminTableauBord';

// Page d'accueil de /admin : tableau de bord pour l'administrateur, sinon le premier écran utile.
export const AdminAccueil = () => {
    const d = useDroits();
    if (d.admin) return <AdminTableauBord/>;
    return <Navigate to={d.reception ? '/admin/reservations' : '/admin/restaurant'} replace/>;
};

export const AdminLayout = () => {
    const d = useDroits();
    const [demandesEnAttente, setDemandesEnAttente] = useState(0);
    const [alerteChat, setAlerteChat] = useState('');
    const [erreurChat, setErreurChat] = useState('');
    const dernierMessagePrecedent = useRef(null);

    useEffect(() => {
        let actif = true;
        let expirationAlerte;
        const actualiserDemandes = async () => {
            try {
                const resultat = await api.get('/api/staff/chat/nombre-en-attente');
                if (!actif) return;

                const nombre = Number(resultat.nombre) || 0;
                const dernierMessageId = Number(resultat.dernierMessageId) || 0;
                const precedent = dernierMessagePrecedent.current;
                dernierMessagePrecedent.current = dernierMessageId;
                setDemandesEnAttente(nombre);
                setErreurChat('');

                if (precedent !== null && dernierMessageId > precedent) {
                    setAlerteChat('Nouvelle activité dans une demande de chat en attente.');
                    window.clearTimeout(expirationAlerte);
                    expirationAlerte = window.setTimeout(() => setAlerteChat(''), 7000);
                }
            } catch (e) {
                if (actif) setErreurChat(e.message);
            }
        };

        actualiserDemandes();
        const intervalle = window.setInterval(actualiserDemandes, 8000);
        return () => {
            actif = false;
            window.clearInterval(intervalle);
            window.clearTimeout(expirationAlerte);
        };
    }, []);

    const liens = [
        { to: '/admin', libelle: 'Tableau de bord', icone: LayoutDashboard, fin: true, visible: d.admin },
        { to: '/admin/reservations', libelle: 'Séjours', icone: BedDouble, visible: d.reception },
        { to: '/admin/chambres', libelle: 'Chambres', icone: DoorOpen, visible: d.reception },
        { to: '/admin/messages', libelle: 'Messages', icone: Mail, visible: d.reception },
        { to: '/admin/restaurant', libelle: 'Tables', icone: UtensilsCrossed, visible: d.restaurant },
        { to: '/admin/carte', libelle: 'Carte et horaires', icone: ChefHat, visible: d.restaurant },
        { to: '/admin/chat', libelle: 'Chat', icone: MessagesSquare, visible: d.admin || d.reception || d.restaurant },
        { to: '/admin/remboursements', libelle: 'Remboursements', icone: Undo2, visible: d.admin },
        { to: '/admin/contenu', libelle: 'Contenu du site', icone: FileText, visible: d.admin },
        { to: '/admin/personnel', libelle: 'Personnel', icone: Users, visible: d.admin },
    ].filter((l) => l.visible);

    return (<div className="bg-[#F8FAFC] min-h-screen pt-24 sm:pt-28 pb-16 px-4 text-[#173C4D]">
      {alerteChat && <div role="status" aria-live="polite" className="fixed right-4 top-24 z-[60] rounded-xl border border-[#B8D1DC] bg-white px-4 py-3 text-sm text-[#173C4D] shadow-lg">{alerteChat}</div>}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-6">
        <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible bg-white border border-[#DCE8ED] rounded-2xl p-3 h-fit">
          {erreurChat && <p role="status" className="px-3 py-2 text-xs text-[#9B2C2C]">Notifications du chat indisponibles : {erreurChat}</p>}
          {liens.map((l) => {
            const Icone = l.icone;
            return (<NavLink key={l.to} to={l.to} end={l.fin} className={({ isActive }) => `flex items-center justify-between gap-2.5 whitespace-nowrap px-4 py-2.5 rounded-xl text-sm transition ${isActive ? 'bg-[#256079] text-white font-medium' : 'text-[#536E7B] hover:bg-[#EBF3F6]'}`}>
                <span className="flex items-center gap-2.5"><Icone className="w-4 h-4"/>{l.libelle}</span>
                {l.to === '/admin/chat' && demandesEnAttente > 0 && <span aria-label={`${demandesEnAttente} demandes en attente`} className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#C59A3D] px-1.5 py-0.5 text-[10px] font-bold text-white">{demandesEnAttente > 99 ? '99+' : demandesEnAttente}</span>}
              </NavLink>);
          })}
        </nav>
        <main className="min-w-0"><Outlet/></main>
      </div>
    </div>);
};