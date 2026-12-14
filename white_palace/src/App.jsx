import React, { useState } from 'react';
import { Routes, Route, useLocation, useNavigate, useParams, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ReservationModal } from './components/ReservationModal';
import { TableBookingModal } from './components/TableBookingModal';
import { VideoModal } from './components/VideoModal';
import { MenuPdfModal } from './components/MenuPdfModal';
import { HomePage } from './pages/HomePage';
import { RoomsPage } from './pages/RoomsPage';
import { RoomDetailPage } from './pages/RoomDetailPage';
import { FacturePage } from './pages/FacturePage';
import { RestaurantPage } from './pages/RestaurantPage';
import { GalleryPage } from './pages/GalleryPage';
import { ContactPage } from './pages/ContactPage';
import { ConnexionPage, InscriptionPage, MotDePasseOubliePage, ReinitialisationPage } from './pages/AuthPages';
import { useAuth } from './auth/AuthContext';
import { dateIso } from './utils/chambres';
import { EspaceClientPage } from './pages/EspaceClientPage';
import { RouteProtegee } from './auth/RouteProtegee';
import { AdminLayout, AdminAccueil } from './admin/AdminLayout';
import { AdminChambres } from './admin/AdminChambres';
import { AdminRestaurant } from './admin/AdminRestaurant';
import { AdminContenu } from './admin/AdminContenu';
import { AdminPersonnel } from './admin/AdminPersonnel';
import { AdminRemboursements } from './admin/AdminRemboursements';

import { AdminReservations } from './admin/AdminReservations';
import { AdminTables } from './admin/AdminTables';
import { AdminMessages } from './admin/AdminMessages';
import { AdminChat } from './admin/AdminChat';
import { ChatBulle } from './components/ChatBulle';

const CHEMINS = {
    home: '/',
    rooms: '/chambres',
    restaurant: '/restaurant',
    gallery: '/galerie',
    contact: '/contact',
};

function pageCourante(chemin) {
    if (chemin === '/') return 'home';
    if (chemin.startsWith('/chambres/')) return 'room-detail';
    const trouve = Object.entries(CHEMINS).find(([, c]) => c !== '/' && chemin.startsWith(c));
    return trouve ? trouve[0] : '';
}

// L'identifiant dans l'adresse est celui du type de chambre (table type_chambre).
function RoomDetailRoute({ onNavigate, onOpenRoomBooking, recherche, onRecherche }) {
    const { id } = useParams();
    return <RoomDetailPage key={id} roomId={id} onNavigate={onNavigate} onOpenRoomBooking={onOpenRoomBooking} recherche={recherche} onRecherche={onRecherche}/>;
}

// L'identifiant dans l'adresse est celui de la facture.
function FactureRoute() {
    const { id } = useParams();
    return <FacturePage key={id} factureId={id}/>;
}

export default function App() {
    const navigate = useNavigate();
    const lieu = useLocation();
    const { utilisateur, estPersonnel } = useAuth();
    const currentPage = pageCourante(lieu.pathname);

    // Identifiant du type de chambre choisi (null tant qu'aucun n'est choisi)
    const [selectedRoomId, setSelectedRoomId] = useState(null);

    // Modal States
    const [roomBookingOpen, setRoomBookingOpen] = useState(false);
    const [tableBookingOpen, setTableBookingOpen] = useState(false);
    const [videoModalOpen, setVideoModalOpen] = useState(false);
    const [menuPdfModalOpen, setMenuPdfModalOpen] = useState(false);

    // Recherche partagée par la page des chambres, la fiche détail et la fenêtre de réservation.
    // Dates par défaut : dans 14 jours, pour 3 nuits (le backend refuse les dates passées).
    const [searchParams, setSearchParams] = useState({
        checkIn: dateIso(14),
        checkOut: dateIso(17),
        adults: 2,
        children: 0,
    });

    const handleNavigate = (page) => {
        navigate(CHEMINS[page] ?? '/');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleOpenRoomDetail = (typeId) => {
        setSelectedRoomId(typeId);
        navigate(`/chambres/${typeId}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Réserver exige un compte : sinon connexion, puis retour sur la page.
    const exigerConnexion = (action) => {
        if (!utilisateur) {
            navigate('/connexion', { state: { retour: lieu.pathname } });
            return;
        }
        action();
    };

    const handleOpenRoomBooking = (typeId) => {
        exigerConnexion(() => {
            setSelectedRoomId(typeId ?? null);
            setRoomBookingOpen(true);
        });
    };

    const handleOpenTableBooking = () => exigerConnexion(() => setTableBookingOpen(true));

    return (<div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#173C4D] font-sans selection:bg-[#256079] selection:text-white">
      <Header currentView={currentPage} onNavigate={handleNavigate} onOpenRoomBooking={() => handleOpenRoomBooking()}/>

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onNavigate={handleNavigate} onOpenRoomDetail={handleOpenRoomDetail} onOpenVideoModal={() => setVideoModalOpen(true)} onOpenRoomBooking={() => handleOpenRoomBooking()} onOpenTableBooking={handleOpenTableBooking}/>}/>
          <Route path="/chambres" element={<RoomsPage onNavigate={handleNavigate} onOpenRoomDetail={handleOpenRoomDetail} onOpenRoomBooking={handleOpenRoomBooking} recherche={searchParams} onRecherche={setSearchParams}/>}/>
          <Route path="/chambres/:id" element={<RoomDetailRoute onNavigate={handleNavigate} onOpenRoomBooking={handleOpenRoomBooking} recherche={searchParams} onRecherche={setSearchParams}/>}/>
          <Route path="/restaurant" element={<RestaurantPage onNavigate={handleNavigate} onOpenTableBooking={handleOpenTableBooking} onOpenMenuPdf={() => setMenuPdfModalOpen(true)}/>}/>
          <Route path="/galerie" element={<GalleryPage onNavigate={handleNavigate} onOpenRoomBooking={() => handleOpenRoomBooking()}/>}/>
          <Route path="/contact" element={<ContactPage onNavigate={handleNavigate} onOpenRoomBooking={() => handleOpenRoomBooking()}/>}/>
          <Route path="/factures/:id" element={<RouteProtegee><FactureRoute/></RouteProtegee>}/>
          <Route path="/mon-espace" element={<RouteProtegee clientSeulement><EspaceClientPage/></RouteProtegee>}/>
                    <Route path="/admin" element={<RouteProtegee personnelSeulement><AdminLayout/></RouteProtegee>}>
            <Route index element={<AdminAccueil/>}/>
            <Route path="reservations" element={<RouteProtegee receptionSeulement><AdminReservations/></RouteProtegee>}/>
            <Route path="chambres" element={<RouteProtegee receptionSeulement><AdminChambres/></RouteProtegee>}/>
            <Route path="messages" element={<RouteProtegee receptionSeulement><AdminMessages/></RouteProtegee>}/>
            <Route path="chat" element={<RouteProtegee personnelSeulement><AdminChat/></RouteProtegee>}/>
            <Route path="restaurant" element={<RouteProtegee restaurantSeulement><AdminTables/></RouteProtegee>}/>
            <Route path="carte" element={<RouteProtegee restaurantSeulement><AdminRestaurant/></RouteProtegee>}/>
            <Route path="remboursements" element={<RouteProtegee adminSeulement><AdminRemboursements/></RouteProtegee>}/>
            <Route path="contenu" element={<RouteProtegee adminSeulement><AdminContenu/></RouteProtegee>}/>
            <Route path="personnel" element={<RouteProtegee adminSeulement><AdminPersonnel/></RouteProtegee>}/>
          </Route>
          <Route path="/connexion" element={<ConnexionPage/>}/>
          <Route path="/inscription" element={<InscriptionPage/>}/>
          <Route path="/mot-de-passe-oublie" element={<MotDePasseOubliePage/>}/>
          <Route path="/reinitialisation" element={<ReinitialisationPage/>}/>

          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
      </main>

      {/* HomePage affiche son propre pied de page */}
      {currentPage !== 'home' && <Footer onNavigate={handleNavigate}/>}

      <ReservationModal isOpen={roomBookingOpen} onClose={() => setRoomBookingOpen(false)} onVoirFacture={(id) => navigate(`/factures/${id}`)} selectedRoomId={selectedRoomId} initialCheckIn={searchParams.checkIn} initialCheckOut={searchParams.checkOut} initialAdults={searchParams.adults} initialChildren={searchParams.children}/>

      <TableBookingModal isOpen={tableBookingOpen} onClose={() => setTableBookingOpen(false)}/>

      <VideoModal isOpen={videoModalOpen} onClose={() => setVideoModalOpen(false)}/>

      <MenuPdfModal isOpen={menuPdfModalOpen} onClose={() => setMenuPdfModalOpen(false)}/>

      {!estPersonnel && <ChatBulle/>}
    </div>);
}