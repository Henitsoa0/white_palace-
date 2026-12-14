import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight, User, LogOut, CalendarDays, LayoutDashboard, ChevronDown } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

function libelleTypePersonnel(roles = []) {
    if (roles.includes('ROLE_ADMIN')) return 'Administrateur';

    const types = [];
    if (roles.includes('ROLE_RECEPTIONNISTE')) types.push('Réceptionniste');
    if (roles.includes('ROLE_RESPONSABLE')) types.push('Responsable restaurant');

    return types.join(' · ') || 'Personnel';
}

export const Header = ({ currentView, onNavigate, onOpenRoomBooking, }) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [menuCompte, setMenuCompte] = useState(false);
    const { utilisateur, deconnecter, estPersonnel } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const navItems = [
        { id: 'home', label: 'Accueil' },
        { id: 'rooms', label: 'Chambres' },
        { id: 'restaurant', label: 'Restaurant' },
        { id: 'gallery', label: 'Galerie' },
        { id: 'contact', label: 'Contact' },
    ];

    const handleNavClick = (id) => {
        onNavigate(id);
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const aller = (chemin) => {
        setMenuCompte(false);
        setMobileMenuOpen(false);
        navigate(chemin);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const allerMonEspace = () => aller('/mon-espace');
    const allerAdmin = () => aller('/admin');

    const seDeconnecter = () => {
        deconnecter();
        setMenuCompte(false);
        setMobileMenuOpen(false);
        navigate('/');
    };

    return (<header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-xs py-3.5 border-b border-[#DCE8ED]'
            : 'bg-[#F8FAFC]/90 backdrop-blur-xs py-5'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between">
        {/* Logo White Palace */}
        <button onClick={() => handleNavClick('home')} className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer">
          <div className="w-11 h-11 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
            <img src="/nouvelles_photos/Logo white palace.jpeg" alt="White Palace Hôtel" className="w-11 h-11 object-contain rounded-full shadow-2xs"/>
          </div>
          <div>
            <div className="font-serif text-lg sm:text-xl font-bold tracking-[0.15em] text-[#256079] uppercase leading-tight">
              WHITE PALACE
            </div>
            <div className="font-serif italic text-[11px] text-[#C59A3D] font-medium leading-none tracking-wider pl-0.5">
              Hôtel
            </div>
          </div>
        </button>

        {/* Navigation Links in Center */}
        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-normal tracking-normal text-[#173C4D]">
          {navItems.map((item) => {
            const isActive = currentView === item.id ||
                (currentView === 'room-detail' && item.id === 'rooms');
            return (<button key={item.id} onClick={() => handleNavClick(item.id)} className={`relative py-1.5 transition-colors duration-200 cursor-pointer ${isActive
                    ? 'text-[#256079] font-semibold'
                    : 'text-[#536E7B] hover:text-[#256079]'}`}>
                {item.label}
                {isActive && (<span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-[#C59A3D] rounded-full"/>)}
              </button>);
        })}
        </nav>

        {/* Compte + Réserver à droite */}
        <div className="hidden lg:flex items-center gap-4">
          {utilisateur ? (
            <div className="relative">
              <button
                onClick={() => setMenuCompte(!menuCompte)}
                aria-label={estPersonnel ? 'Ouvrir le menu administration' : 'Ouvrir mon espace client'}
                aria-expanded={menuCompte}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-full border border-[#DCE8ED] bg-white/70 px-3 py-2 text-[#256079] transition-colors hover:border-[#7EADC1] hover:bg-white cursor-pointer"
              >
                {estPersonnel ? <User className="w-4 h-4"/> : <CalendarDays className="w-4 h-4"/>}
                <span className="text-left leading-tight">
                  <span className="block text-[12px] font-semibold">{estPersonnel ? 'Administration' : 'Mon espace client'}</span>
                  <span className="block text-[10px] text-[#536E7B]">{utilisateur.prenom}</span>
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menuCompte ? 'rotate-180' : ''}`}/>
              </button>
              {menuCompte && (
                <div role="menu" className="absolute right-0 mt-3 w-56 bg-white border border-[#DCE8ED] rounded-xl shadow-lg py-2 text-[13px]">
                  <div className="px-4 py-2 border-b border-[#DCE8ED]">
                    {estPersonnel && <span className="mb-1 inline-flex rounded-full bg-[#EBF3F6] px-2.5 py-1 text-[11px] font-medium text-[#256079]">{libelleTypePersonnel(utilisateur.roles)}</span>}
                    <div className="truncate text-xs text-[#536E7B]">{utilisateur.email}</div>
                  </div>
                  {!estPersonnel && (<button role="menuitem" onClick={allerMonEspace} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-[#173C4D] hover:bg-[#EBF3F6] cursor-pointer">
                      <CalendarDays className="w-4 h-4"/> Accéder à mon espace client
                    </button>)}
                  {estPersonnel && (<button role="menuitem" onClick={allerAdmin} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-[#173C4D] hover:bg-[#EBF3F6] cursor-pointer">
                      <LayoutDashboard className="w-4 h-4"/> Administration
                    </button>)}
                  <button role="menuitem" onClick={seDeconnecter} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-[#173C4D] hover:bg-[#EBF3F6] cursor-pointer">
                    <LogOut className="w-4 h-4"/> Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/connexion" className="text-[13px] text-[#256079] font-medium hover:underline">
              Connexion
            </Link>
          )}
          <button onClick={onOpenRoomBooking} className="group inline-flex items-center gap-2 bg-[#256079] hover:bg-[#1D4F64] text-white text-[13px] font-medium px-6 py-2.5 rounded-full shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer border border-[#256079]">
            <span>Réserver</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform text-[#DFC27D]"/>
          </button>
        </div>

        {/* Mobile menu hamburger */}
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 text-[#256079] hover:text-[#173C4D] focus:outline-none cursor-pointer" aria-label="Menu">
          {mobileMenuOpen ? <X className="w-6 h-6"/> : <Menu className="w-6 h-6"/>}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (<div className="lg:hidden bg-white border-b border-[#DCE8ED] px-6 py-6 space-y-4 shadow-xl">
          <div className="flex flex-col space-y-2">
            {navItems.map((item) => (<button key={item.id} onClick={() => handleNavClick(item.id)} className={`text-left py-2.5 px-3 text-sm rounded-xl transition-colors cursor-pointer ${currentView === item.id
                    ? 'bg-[#EBF3F6] text-[#256079] font-semibold'
                    : 'text-[#536E7B] hover:bg-[#EBF3F6]/50 hover:text-[#256079]'}`}>
                {item.label}
              </button>))}
          </div>

          {/* Compte (mobile) */}
          <div className="pt-3 border-t border-[#DCE8ED] flex flex-col space-y-2">
            {utilisateur ? (<>
                <div className="px-3 text-xs text-[#536E7B] truncate">{utilisateur.prenom} · {utilisateur.email}</div>
                {estPersonnel && <div className="px-3 text-[11px] text-[#256079]">{libelleTypePersonnel(utilisateur.roles)}</div>}
                {!estPersonnel && (<button onClick={allerMonEspace} className="flex items-center gap-2 text-left py-2.5 px-3 text-sm font-semibold rounded-xl text-[#256079] bg-[#EBF3F6]/70 hover:bg-[#EBF3F6] cursor-pointer"><CalendarDays className="w-4 h-4"/>Mon espace client</button>)}
                {estPersonnel && (<button onClick={allerAdmin} className="text-left py-2.5 px-3 text-sm rounded-xl text-[#256079] hover:bg-[#EBF3F6]/50 cursor-pointer">Administration</button>)}
                <button onClick={seDeconnecter} className="text-left py-2.5 px-3 text-sm rounded-xl text-[#536E7B] hover:bg-[#EBF3F6]/50 cursor-pointer">Se déconnecter</button>
              </>) : (<Link to="/connexion" onClick={() => setMobileMenuOpen(false)} className="py-2.5 px-3 text-sm rounded-xl text-[#256079] font-medium hover:bg-[#EBF3F6]/50">Connexion</Link>)}
          </div>

          <div className="pt-3 border-t border-[#DCE8ED]">
            <button onClick={() => {
                setMobileMenuOpen(false);
                onOpenRoomBooking();
            }} className="w-full inline-flex items-center justify-center gap-2 bg-[#256079] hover:bg-[#1D4F64] text-white text-sm font-medium py-3 rounded-full shadow-md cursor-pointer">
              <span>Réserver</span>
              <ArrowRight className="w-4 h-4 text-[#DFC27D]"/>
            </button>
          </div>
        </div>)}
    </header>);
};