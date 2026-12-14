import React, { useState } from 'react';
import { X, Calendar, Users, CheckCircle2, Maximize2, ArrowRight, CreditCard, ShieldCheck, AlertCircle } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { HOTEL_INFO } from '../data/hotelData';
import { useTypesChambres } from '../hooks/useTypesChambres';
import { dateIso, formatPrix, libelleNuits, nombreNuits, ouvrirCalendrier, periodeValide } from '../utils/chambres';

const TYPES_PAIEMENT = [
    { valeur: 'ACOMPTE', titre: 'Acompte', texte: 'Vous réglez une partie maintenant, le solde plus tard.' },
    { valeur: 'TOTAL', titre: 'Paiement total', texte: 'Vous réglez tout le séjour maintenant.' },
];

const ETAPES = ['Séjour', 'Paiement', 'Confirmation'];

export const ReservationModal = ({ isOpen, onClose, onVoirFacture, selectedRoomId = null, initialCheckIn = dateIso(14), initialCheckOut = dateIso(17), initialAdults = 2, initialChildren = 0, }) => {
    const { utilisateur } = useAuth();
    const [roomId, setRoomId] = useState(selectedRoomId);
    const [checkIn, setCheckIn] = useState(initialCheckIn);
    const [checkOut, setCheckOut] = useState(initialCheckOut);
    const [adults, setAdults] = useState(initialAdults);
    const [children, setChildren] = useState(initialChildren);

    // Déroulement : formulaire -> paiement -> simulation -> succes
    const [etape, setEtape] = useState('formulaire');
    const [reservation, setReservation] = useState(null);
    const [typePaiement, setTypePaiement] = useState('ACOMPTE');
    const [paiement, setPaiement] = useState(null);
    const [factureId, setFactureId] = useState(null);
    const [enCours, setEnCours] = useState(false);
    const [erreurAction, setErreurAction] = useState('');

    // À chaque ouverture, on reprend la chambre et la recherche en cours, et on repart de zéro.
    React.useEffect(() => {
        if (isOpen) {
            setRoomId(selectedRoomId);
            setCheckIn(initialCheckIn);
            setCheckOut(initialCheckOut);
            setAdults(initialAdults);
            setChildren(initialChildren);
            setEtape('formulaire');
            setReservation(null);
            setTypePaiement('ACOMPTE');
            setPaiement(null);
            setFactureId(null);
            setEnCours(false);
            setErreurAction('');
        }
    }, [isOpen]);

    // Les chambres ne sont chargées que lorsque la fenêtre est ouverte.
    const { types, chargement, erreur } = useTypesChambres({ arrivee: checkIn, depart: checkOut, personnes: adults + children }, isOpen);
    if (!isOpen)
        return null;

    const periode = periodeValide(checkIn, checkOut);
    const currentRoom = types.find((r) => r.id === roomId) ?? types[0] ?? null;
    const nights = Math.max(1, nombreNuits(checkIn, checkOut));
    const totalPrice = currentRoom ? currentRoom.prixNuit * nights : 0;
    const indisponible = Boolean(currentRoom) && periode && currentRoom.disponibles === 0;
    const capaciteInsuffisante = indisponible && currentRoom.chambresLibresPourDates > 0;
    const numeroEtape = { formulaire: 0, paiement: 1, simulation: 1, succes: 2 }[etape];

    // Appel à l'API avec gestion commune du chargement et des erreurs.
    const executer = async (action) => {
        setErreurAction('');
        setEnCours(true);
        try {
            await action();
        } catch (err) {
            setErreurAction(err.message || 'Une erreur est survenue.');
        } finally {
            setEnCours(false);
        }
    };

    // Étape 1 : création réelle de la réservation.
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!currentRoom || !periode) return;
        executer(async () => {
            const creee = await api.post('/api/client/reservations', {
                chambreId: currentRoom.chambreId,
                arrivee: checkIn,
                depart: checkOut,
                adultes: adults,
                enfants: children,
            });
            setReservation(creee);
            setEtape('paiement');
        });
    };

    // Étape 2 : le paiement est créé, puis on passe à la page de paiement simulée.
    const handleInitierPaiement = () => {
        executer(async () => {
            const reponse = await api.post(`/api/client/reservations/${reservation.id}/paiements`, { type: typePaiement });
            setPaiement(reponse.paiement);
            setEtape('simulation');
        });
    };

    // Étape 3 : le client choisit « succès » ou « échec » (passerelle simulée).
    const handleSimuler = (resultat) => {
        executer(async () => {
            const reponse = await api.post(`/api/client/paiements/${paiement.id}/simulation`, { resultat });
            setFactureId(reponse.factureId);
            setEtape('succes');
        });
    };

    const handleVoirFacture = () => {
        onClose();
        onVoirFacture?.(factureId);
    };

    const messageErreur = erreurAction && (<div className="flex items-start gap-2 rounded-xl border border-[#F3CFCB] bg-[#FDF0EF] px-3.5 py-2.5 text-xs text-[#9B2C2C]">
        <AlertCircle className="w-4 h-4 shrink-0 mt-px"/>
        <span>{erreurAction}</span>
      </div>);

    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-[#DCE8ED]">
        {/* Header */}
        <div className="bg-[#173C4D] text-white px-6 py-5 flex items-center justify-between border-b border-[#256079]/50">
          <div>
            <span className="text-[10px] tracking-widest uppercase text-[#DFC27D] font-semibold">
              Réservation directe en ligne
            </span>
            <h3 className="font-serif text-xl font-bold">White Palace Hôtel</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer" aria-label="Fermer">
            <X className="w-4 h-4"/>
          </button>
        </div>

        {/* Indicateur d'étapes */}
        <div className="grid grid-cols-3 border-b border-[#DCE8ED] bg-[#F8FAFC] text-center text-[11px] font-semibold uppercase tracking-wider">
          {ETAPES.map((nom, i) => (<div key={nom} className={`py-2.5 ${i === numeroEtape ? 'text-[#256079] border-b-2 border-[#256079]' : i < numeroEtape ? 'text-[#256079]/70' : 'text-gray-400'}`}>
              {i + 1}. {nom}
            </div>))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">

          {/* ÉTAPE 3 : confirmation */}
          {etape === 'succes' && reservation && (<div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-[#EBF3F6] text-[#256079] rounded-full flex items-center justify-center mx-auto border border-[#DCE8ED]">
                <CheckCircle2 className="w-10 h-10"/>
              </div>
              <h4 className="font-serif text-2xl font-bold text-[#173C4D]">
                Paiement confirmé !
              </h4>
              <p className="text-sm text-[#536E7B] max-w-md mx-auto">
                Merci {utilisateur?.prenom || 'cher client'}, votre réservation{' '}
                <span className="font-bold text-[#256079]">{reservation.reference}</span> pour la{' '}
                <span className="font-semibold text-[#173C4D]">{reservation.chambre.nom}</span> est enregistrée.
              </p>
              <div className="p-4 bg-[#F8FAFC] rounded-xl text-left max-w-md mx-auto text-xs space-y-1.5 border border-[#DCE8ED]">
                <div><strong>Séjour :</strong> du {reservation.dateArrivee} au {reservation.dateDepart} ({libelleNuits(reservation.nuits)})</div>
                <div><strong>Voyageurs :</strong> {reservation.nbAdultes} adulte(s), {reservation.nbEnfants} enfant(s)</div>
                <div><strong>Montant payé :</strong> {formatPrix(paiement?.montant)}</div>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                {factureId && (<button onClick={handleVoirFacture} className="px-8 py-3 rounded-full bg-[#256079] text-white font-semibold text-sm hover:bg-[#1D4F64] transition shadow-xs cursor-pointer">
                    Voir ma facture
                  </button>)}
                <button onClick={onClose} className="px-8 py-3 rounded-full border border-[#B8D1DC] text-[#256079] font-semibold text-sm hover:bg-[#256079]/10 transition cursor-pointer">
                  Fermer
                </button>
              </div>
            </div>)}

          {/* ÉTAPE 2b : page de paiement simulée */}
          {etape === 'simulation' && paiement && (<div className="space-y-5">
              <div className="rounded-xl bg-[#EBF3F6] border border-[#DCE8ED] p-5 text-center space-y-1">
                <span className="text-[10px] uppercase tracking-widest font-semibold text-[#C59A3D]">Montant à payer</span>
                <div className="font-serif text-3xl font-bold text-[#256079]">{formatPrix(paiement.montant)}</div>
                <div className="text-xs text-[#536E7B]">Réservation {reservation.reference} · {paiement.type === 'ACOMPTE' ? 'Acompte' : paiement.type === 'SOLDE' ? 'Solde' : 'Paiement total'}</div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#DCE8ED] bg-[#F8FAFC] p-4 text-xs text-[#536E7B]">
                <ShieldCheck className="w-5 h-5 text-[#256079] shrink-0"/>
                <p>
                  Page de paiement de démonstration. Aucune donnée bancaire n’est demandée ni enregistrée :
                  choisissez simplement le résultat du paiement à simuler.
                </p>
              </div>

              {messageErreur}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button disabled={enCours} onClick={() => handleSimuler('SUCCES')} className="px-6 py-3 rounded-full bg-[#256079] hover:bg-[#1D4F64] disabled:opacity-50 text-white font-semibold text-xs tracking-wider uppercase transition flex items-center justify-center gap-2 cursor-pointer">
                  <CreditCard className="w-4 h-4 text-[#DFC27D]"/>
                  <span>{enCours ? 'Traitement…' : 'Simuler un paiement réussi'}</span>
                </button>
                <button disabled={enCours} onClick={() => handleSimuler('ECHEC')} className="px-6 py-3 rounded-full border border-[#E7B9B4] text-[#9B2C2C] hover:bg-[#FDF0EF] disabled:opacity-50 font-semibold text-xs tracking-wider uppercase transition cursor-pointer">
                  Simuler un échec
                </button>
              </div>
            </div>)}

          {/* ÉTAPE 2a : récapitulatif et choix du type de paiement */}
          {etape === 'paiement' && reservation && (<div className="space-y-5">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#DCE8ED] p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-base font-bold text-[#173C4D]">{reservation.chambre.nom}</span>
                  <span className="font-semibold text-[#256079]">{reservation.reference}</span>
                </div>
                <div><strong>Séjour :</strong> du {reservation.dateArrivee} au {reservation.dateDepart} ({libelleNuits(reservation.nuits)})</div>
                <div><strong>Voyageurs :</strong> {reservation.nbAdultes} adulte(s), {reservation.nbEnfants} enfant(s)</div>
                <div><strong>Taxes :</strong> {formatPrix(reservation.taxes)}</div>
                <div className="pt-1 text-sm"><strong>Prix total :</strong> <span className="font-bold text-[#256079]">{formatPrix(reservation.prixTotal)}</span></div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#C59A3D] mb-2">
                  Comment souhaitez-vous payer ?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {TYPES_PAIEMENT.map((t) => (<button type="button" key={t.valeur} onClick={() => setTypePaiement(t.valeur)} className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${typePaiement === t.valeur ? 'border-[#256079] bg-[#EBF3F6] ring-2 ring-[#256079]/20' : 'border-gray-200 hover:border-[#256079]/40 bg-white'}`}>
                      <span className="block font-semibold text-sm text-[#173C4D]">{t.titre}</span>
                      <span className="block text-[11px] text-[#536E7B] mt-1">{t.texte}</span>
                    </button>))}
                </div>
              </div>

              {messageErreur}

              <button disabled={enCours} onClick={handleInitierPaiement} className="w-full px-6 py-3 rounded-full bg-[#256079] hover:bg-[#1D4F64] disabled:opacity-50 text-white font-semibold text-xs tracking-wider uppercase transition flex items-center justify-center gap-2 shadow-xs cursor-pointer">
                <span>{enCours ? 'Préparation…' : 'Continuer vers le paiement'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#DFC27D]"/>
              </button>
              <p className="text-[11px] text-center text-gray-400">
                Votre réservation est déjà enregistrée : vous pouvez fermer cette fenêtre et payer plus tard.
              </p>
            </div>)}

          {/* ÉTAPE 1 : choix de la chambre et du séjour */}
          {etape === 'formulaire' && (!currentRoom ? (<p className="text-sm text-[#536E7B] py-8 text-center">{erreur || (chargement ? 'Chargement des chambres…' : 'Aucune chambre disponible.')}</p>) : (<form onSubmit={handleSubmit} className="space-y-5">
              {/* Room Selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#C59A3D] mb-2">
                  Choisir la catégorie de chambre
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {types.map((room) => {
                const isSelected = room.id === currentRoom.id;
                const complet = periode && room.disponibles === 0;
                const capaciteInadaptee = complet && room.chambresLibresPourDates > 0;
                const vraimentComplet = complet && !capaciteInadaptee;
                return (<button type="button" key={room.id} onClick={() => setRoomId(room.id)} className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${isSelected
                        ? 'border-[#256079] bg-[#EBF3F6] ring-2 ring-[#256079]/20'
                        : 'border-gray-200 hover:border-[#256079]/40 bg-white'} ${vraimentComplet ? 'opacity-50' : ''}`}>
                        <span className="font-medium text-xs text-[#173C4D] truncate">
                          {room.libelle}
                        </span>
                        <span className={`text-[11px] font-bold mt-1 ${capaciteInadaptee ? 'text-[#8A6414]' : vraimentComplet ? 'text-[#9B2C2C]' : 'text-[#256079]'}`}>
                          {vraimentComplet ? 'Complet' : capaciteInadaptee ? 'Capacité insuffisante' : formatPrix(room.prixNuit)}
                        </span>
                      </button>);
            })}
                </div>
              </div>

              {/* Selected Room Details Preview */}
              <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE8ED]">
                <img src={currentRoom.photos[0]} alt={currentRoom.libelle} className="w-16 h-16 rounded-lg object-cover"/>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-sm text-[#173C4D]">{currentRoom.libelle}</h5>
                    <span className="text-xs font-bold text-[#256079]">{formatPrix(currentRoom.prixNuit)} / nuit</span>
                  </div>
                  <p className="text-[11px] text-[#536E7B] flex items-center gap-2 mt-0.5">
                    <Maximize2 className="w-3.5 h-3.5"/>
                    <span>{currentRoom.superficie} m²</span>
                    <span>•</span>
                    <span>{currentRoom.capacite} pers.</span>
                    <span>•</span>
                    <span>{currentRoom.vue}</span>
                  </p>
                </div>
              </div>

              {/* Dates & Guests */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#173C4D] mb-1">
                    Date d'arrivée
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none"/>
                    <input type="date" required min={dateIso(0)} value={checkIn} onClick={ouvrirCalendrier} onChange={(e) => setCheckIn(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#256079] focus:ring-1 focus:ring-[#256079]"/>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#173C4D] mb-1">
                    Date de départ
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none"/>
                    <input type="date" required min={checkIn || dateIso(0)} value={checkOut} onClick={ouvrirCalendrier} onChange={(e) => setCheckOut(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#256079] focus:ring-1 focus:ring-[#256079]"/>
                  </div>
                </div>
              </div>

              {/* Guests Counters */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#173C4D] mb-1">
                    Adultes
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none"/>
                    <select value={adults} onChange={(e) => setAdults(Number(e.target.value))} className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#256079] focus:ring-1 focus:ring-[#256079] bg-white">
                      <option value={1}>1 Adulte</option>
                      <option value={2}>2 Adultes</option>
                      <option value={3}>3 Adultes</option>
                      <option value={4}>4 Adultes</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#173C4D] mb-1">
                    Enfants
                  </label>
                  <select value={children} onChange={(e) => setChildren(Number(e.target.value))} className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#256079] focus:ring-1 focus:ring-[#256079] bg-white">
                    <option value={0}>0 Enfant</option>
                    <option value={1}>1 Enfant</option>
                    <option value={2}>2 Enfants</option>
                    <option value={3}>3 Enfants</option>
                  </select>
                </div>
              </div>

              {/* Compte du client : la réservation est faite à son nom */}
              <div className="rounded-xl border border-[#DCE8ED] bg-[#F8FAFC] px-4 py-3 text-xs text-[#536E7B]">
                Réservation au nom de{' '}
                <strong className="text-[#173C4D]">{[utilisateur?.prenom, utilisateur?.nom].filter(Boolean).join(' ') || 'votre compte'}</strong>
                {utilisateur?.email ? ` (${utilisateur.email})` : ''}.
              </div>

              {!periode && (<p className="text-xs text-[#9B2C2C]">Choisissez une période valide : arrivée à partir d’aujourd’hui, départ après l’arrivée.</p>)}
              {indisponible && (<p className={`text-xs ${capaciteInsuffisante ? 'text-[#8A6414]' : 'text-[#9B2C2C]'}`}>
                {capaciteInsuffisante
                  ? `Des chambres sont libres, mais leur capacité ne convient pas à ${adults + children} personne${adults + children > 1 ? 's' : ''}.`
                  : 'Aucune chambre de cette catégorie n’est disponible sur ces dates.'}
              </p>)}
              {messageErreur}

              {/* Price Calculation Summary */}
              <div className="p-4 rounded-xl bg-[#EBF3F6] border border-[#DCE8ED] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-[#536E7B]">
                    Total ({libelleNuits(nights)}), hors taxes
                  </span>
                  <div className="font-serif text-lg font-bold text-[#256079]">
                    {formatPrix(totalPrice)}
                  </div>
                </div>
                <button type="submit" disabled={indisponible || !periode || enCours} className="disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2.5 rounded-full bg-[#256079] hover:bg-[#1D4F64] text-white font-semibold text-xs tracking-wider uppercase transition flex items-center gap-2 shadow-xs cursor-pointer">
                  <span>{enCours ? 'Réservation…' : 'Réserver et payer'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#DFC27D]"/>
                </button>
              </div>

              <p className="text-[10px] text-center text-gray-400">
                {HOTEL_INFO.name} • {HOTEL_INFO.phone} • {HOTEL_INFO.address}
              </p>
            </form>))}
        </div>
      </div>
    </div>);
};