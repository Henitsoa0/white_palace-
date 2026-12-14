import React, { useState } from 'react';
import { Reveal } from '../components/Reveal';
import { EquipementIcone } from '../components/EquipementIcone';
import { useTypeChambre } from '../hooks/useTypesChambres';
import { avecArrivee, dateIso, equipementsSansLit, formatPrix, libelleNuits, libellePersonnes, litDuType, nombreNuits, ouvrirCalendrier, periodeValide } from '../utils/chambres';
import { Users, Maximize2, Eye, Bed, Star, Check } from 'lucide-react';

export const RoomDetailPage = ({ roomId, onNavigate, onOpenRoomBooking, recherche, onRecherche }) => {
    const { type: room, chargement, erreur } = useTypeChambre(roomId, {
        arrivee: recherche.checkIn,
        depart: recherche.checkOut,
        personnes: recherche.adults + recherche.children,
    });
    const [indexPhoto, setIndexPhoto] = useState(0);

    if (!room) {
        return (<div className="bg-[#F8FAFC] text-[#173C4D] min-h-screen pt-32 pb-16 px-4 text-center space-y-4">
        <p className="text-sm text-[#536E7B]">
          {chargement ? 'Chargement de la chambre…' : (erreur || 'Chambre introuvable.')}
        </p>
        {!chargement && (<button onClick={() => onNavigate('rooms')} className="text-sm font-medium text-[#256079] hover:underline cursor-pointer">
            Retour aux chambres
          </button>)}
      </div>);
    }

    const periode = periodeValide(recherche.checkIn, recherche.checkOut);
    const nuits = periode ? nombreNuits(recherche.checkIn, recherche.checkOut) : 0;
    const photos = room.photos;
    const lit = litDuType(room);
    const autresEquipements = equipementsSansLit(room);
    const aujourdhui = dateIso(0);

    // Bandeau des caractéristiques : uniquement ce qui existe pour cette chambre.
    const caracteristiques = [
        { cle: 'capacite', icone: <Users className="w-4 h-4 text-[#256079]"/>, texte: libellePersonnes(room.capacite) },
        room.superficie ? { cle: 'surface', icone: <Maximize2 className="w-4 h-4 text-[#256079]"/>, texte: `${room.superficie} m²` } : null,
        room.vue ? { cle: 'vue', icone: <Eye className="w-4 h-4 text-[#256079]"/>, texte: room.vue } : null,
        lit ? { cle: 'lit', icone: <Bed className="w-4 h-4 text-[#256079]"/>, texte: lit } : null,
        ...autresEquipements.slice(0, 3).map((e) => ({ cle: `eq-${e.id}`, icone: <EquipementIcone icone={e.icone}/>, texte: e.libelle })),
    ].filter(Boolean).slice(0, 6);

    return (<div className="bg-[#F8FAFC] text-[#173C4D] min-h-screen pt-20 sm:pt-24 pb-16 space-y-6">

      {/* Breadcrumb Navigation Bar */}
      <div className="bg-transparent py-4 px-4 sm:px-8 text-xs text-[#536E7B]">
        <div className="max-w-6xl mx-auto flex items-center gap-2 font-light">
          <button onClick={() => onNavigate('home')} className="hover:text-[#256079] transition-colors cursor-pointer">Accueil</button>
          <span>&gt;</span>
          <button onClick={() => onNavigate('rooms')} className="hover:text-[#256079] transition-colors cursor-pointer">Chambres</button>
          <span>&gt;</span>
          <span className="text-[#173C4D] font-semibold">{room.libelle}</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-6">

        {/* Title Header */}
        <Reveal direction="down" delay={100}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DCE8ED] pb-4">
            <div>
              <h1 className="font-serif text-3xl font-bold tracking-wide text-[#173C4D] uppercase">
                {room.libelle}
              </h1>
              <span className="text-xs text-[#256079] font-medium block pt-0.5">À partir de {formatPrix(room.prixNuit)} / nuit</span>
            </div>

            <div className="flex text-[#DFC27D] gap-1">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-[#DFC27D] text-[#DFC27D]"/>)}
            </div>
          </div>
        </Reveal>

        {/* Gallery Section */}
        {photos.length > 0 && (<Reveal direction="up" delay={200} className="space-y-3">
          <div className="relative aspect-[16/9] md:aspect-[21/9] rounded-2xl overflow-hidden border border-[#DCE8ED] shadow-sm">
            <img src={photos[indexPhoto] || photos[0]} alt={room.libelle} className="w-full h-full object-cover transition-all duration-500" referrerPolicy="no-referrer"/>
          </div>

          {/* Thumbnail Strip */}
          <div className="grid grid-cols-4 gap-3">
            {photos.map((img, i) => (<button key={img + i} onClick={() => setIndexPhoto(i)} className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${indexPhoto === i ? 'border-[#256079] shadow-sm ring-1 ring-[#256079]' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                <img src={img} alt={`Miniature ${i + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer"/>
              </button>))}
          </div>
        </Reveal>)}

        {/* Key Features Badges Strip */}
        <Reveal direction="up" delay={300}>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 bg-white p-4 rounded-2xl border border-[#DCE8ED] text-xs text-center shadow-xs">
            {caracteristiques.map((c) => (<div key={c.cle} className="p-1 flex flex-col items-center gap-1">
                {c.icone}
                <span className="font-medium text-[#173C4D]">{c.texte}</span>
              </div>))}
          </div>
        </Reveal>

        {/* Details Content & Booking Card Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">

          {/* Main Content */}
          <div className="lg:col-span-8 space-y-6">
            {/* À propos */}
            <Reveal direction="up" delay={350}>
              <div className="space-y-2 bg-white p-6 rounded-2xl border border-[#DCE8ED] shadow-xs">
                <h3 className="font-serif text-lg font-bold text-[#173C4D]">
                  À propos de la chambre
                </h3>
                <p className="text-xs sm:text-sm text-[#536E7B] font-light leading-relaxed">
                  {room.description}
                </p>
              </div>
            </Reveal>

            {/* Équipements & Services */}
            <Reveal direction="up" delay={400}>
              <div className="space-y-3 bg-white p-6 rounded-2xl border border-[#DCE8ED] shadow-xs">
                <h3 className="font-serif text-lg font-bold text-[#173C4D]">
                  Équipements &amp; services
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {room.equipements.map((item) => (<div key={item.id} className="flex items-center gap-2 text-[#173C4D]">
                      <Check className="w-3.5 h-3.5 text-[#256079]"/>
                      <span>{item.libelle}</span>
                    </div>))}
                </div>
              </div>
            </Reveal>
          </div>

          {/* Sticky Booking Widget Sidebar */}
          <div className="lg:col-span-4 sticky top-28">
            <Reveal direction="up" delay={450}>
              <div className="bg-white border border-[#DCE8ED] rounded-2xl p-6 space-y-5 shadow-sm text-[#173C4D]">
                <div>
                  <h4 className="font-serif text-base font-bold text-[#173C4D] tracking-wider uppercase">
                    VÉRIFIER LA DISPONIBILITÉ
                  </h4>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#536E7B] font-bold uppercase block">ARRIVÉE</label>
                      <input type="date" min={aujourdhui} value={recherche.checkIn} onClick={ouvrirCalendrier} onChange={(e) => onRecherche(avecArrivee(recherche, e.target.value))} className="w-full bg-transparent border-b border-[#DCE8ED] py-1 text-xs font-medium text-[#173C4D]"/>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#536E7B] font-bold uppercase block">DÉPART</label>
                      <input type="date" min={recherche.checkIn || aujourdhui} value={recherche.checkOut} onClick={ouvrirCalendrier} onChange={(e) => onRecherche({ ...recherche, checkOut: e.target.value })} className="w-full bg-transparent border-b border-[#DCE8ED] py-1 text-xs font-medium text-[#173C4D]"/>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#536E7B] font-bold uppercase block">ADULTES</label>
                      <select value={recherche.adults} onChange={(e) => onRecherche({ ...recherche, adults: Number(e.target.value) })} className="w-full bg-transparent border-b border-[#DCE8ED] py-1 text-xs font-medium text-[#173C4D]">
                        {[1, 2, 3, 4].map((n) => (<option key={n} value={n}>{n}</option>))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#536E7B] font-bold uppercase block">ENFANTS</label>
                      <select value={recherche.children} onChange={(e) => onRecherche({ ...recherche, children: Number(e.target.value) })} className="w-full bg-transparent border-b border-[#DCE8ED] py-1 text-xs font-medium text-[#173C4D]">
                        {[0, 1, 2, 3].map((n) => (<option key={n} value={n}>{n}</option>))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Résultat de la recherche */}
                <div className="rounded-xl bg-[#F2F7F9] border border-[#DCE8ED] px-4 py-3 text-xs space-y-1">
                  {!periode && (<span className="text-[#9B2C2C]">Choisissez une période valide (arrivée à partir d’aujourd’hui).</span>)}
                  {periode && room.disponibles === 0 && (<span className="text-[#9B2C2C] font-medium">
                    {room.chambresLibresPourDates > 0
                      ? 'Des chambres sont libres, mais leur capacité ne convient pas au nombre de personnes.'
                      : 'Aucune chambre disponible sur ces dates.'}
                  </span>)}
                  {periode && room.disponibles > 0 && (<>
                      <div className="font-medium text-[#256079]">
                        {room.disponibles} chambre{room.disponibles > 1 ? 's' : ''} disponible{room.disponibles > 1 ? 's' : ''}
                      </div>
                      <div className="text-[#536E7B]">
                        {libelleNuits(nuits)} : <strong className="text-[#173C4D]">{formatPrix(room.totalSansTaxes)}</strong> hors taxes
                      </div>
                    </>)}
                </div>

                <button disabled={periode && room.disponibles === 0} onClick={() => onOpenRoomBooking(room.id)} className="w-full bg-[#256079] hover:bg-[#1D4F64] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs py-3.5 rounded-xl uppercase tracking-wider shadow-md transition-all text-center block cursor-pointer">
                  RÉSERVER CETTE CHAMBRE
                </button>
              </div>
            </Reveal>
          </div>

        </div>

      </div>

    </div>);
};