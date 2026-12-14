import React, { useState } from 'react';
import { X, UtensilsCrossed, Calendar, Clock, Users, CheckCircle2, Sparkles, Printer, AlertCircle } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { dateIso } from '../utils/chambres';

// Créneaux de secours, utilisés seulement si le backend ne répond pas.
const SECOURS_DEJEUNER = ['12:00', '12:30', '13:00', '13:30', '14:00'];
const SECOURS_DINER = ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30'];
const EMPLACEMENTS = ['Terrasse panoramique', 'Vue dégagée sur la ville', 'Salle intérieure climatisée'];
const COUVERTS = [1, 2, 3, 4, 5, 6, 8, 10, 12];

const SERVICES = { DEJEUNER: 'Déjeuner', DINER: 'Dîner' };
const STATUTS = { EN_ATTENTE: 'En attente de confirmation', CONFIRMEE: 'Confirmée', ANNULEE: 'Annulée' };

const versMinutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const versHeure = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Heures proposées pour un service : toutes les 30 minutes, de l'ouverture jusqu'à
// 30 minutes avant la fermeture (valeurs lues dans GET /api/restaurant/creneaux).
function heuresDuService(creneaux, service, secours) {
    const c = creneaux?.find((x) => x.service === service);
    if (!c)
        return secours;
    const liste = [];
    for (let m = versMinutes(c.heureOuverture); m <= versMinutes(c.heureFermeture) - 30; m += 30)
        liste.push(versHeure(m));
    return liste.length ? liste : secours;
}

const formatDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const champ = 'w-full bg-[#173C4D] border border-[#256079] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#DFC27D]';
const etiquette = 'text-[10px] font-bold text-[#DFC27D] uppercase tracking-widest flex items-center gap-1.5';

export const TableBookingModal = ({ isOpen, onClose }) => {
    const { utilisateur } = useAuth();
    const [date, setDate] = useState(dateIso(1));
    const [heure, setHeure] = useState('19:30');
    const [couverts, setCouverts] = useState(2);
    const [emplacement, setEmplacement] = useState(EMPLACEMENTS[0]);
    const [enCours, setEnCours] = useState(false);
    const [erreur, setErreur] = useState('');
    const [reservation, setReservation] = useState(null);
    const [creneaux, setCreneaux] = useState(null);
    const [dispo, setDispo] = useState(null);

    // Heures du déjeuner et du dîner, et service déduit de l'heure choisie.
    const heuresDejeuner = heuresDuService(creneaux, 'DEJEUNER', SECOURS_DEJEUNER);
    const heuresDiner = heuresDuService(creneaux, 'DINER', SECOURS_DINER);
    const heureEffective = [...heuresDejeuner, ...heuresDiner].includes(heure) ? heure : (heuresDiner[1] ?? heuresDiner[0] ?? heuresDejeuner[0]);
    const service = heuresDejeuner.includes(heureEffective) ? 'DEJEUNER' : 'DINER';

    // Créneaux d'ouverture réels du restaurant.
    React.useEffect(() => {
        if (!isOpen) return undefined;
        let annule = false;
        api.get('/api/restaurant/creneaux').then((c) => { if (!annule) setCreneaux(c); }).catch(() => { });
        return () => { annule = true; };
    }, [isOpen]);

    // Places restantes pour la date et le service choisis.
    React.useEffect(() => {
        if (!isOpen || !date || date < dateIso(0)) {
            setDispo(null);
            return undefined;
        }
        let annule = false;
        setDispo(null);
        api.get(`/api/restaurant/disponibilites?date=${date}&service=${service}`)
            .then((d) => { if (!annule) setDispo(d); })
            .catch(() => { if (!annule) setDispo(null); });
        return () => { annule = true; };
    }, [isOpen, date, service]);

    // À chaque ouverture, on repart d'un formulaire vierge.
    React.useEffect(() => {
        if (isOpen) {
            setDate(dateIso(1));
            setHeure('19:30');
            setCouverts(2);
            setEmplacement(EMPLACEMENTS[0]);
            setEnCours(false);
            setErreur('');
            setReservation(null);
        }
    }, [isOpen]);

    if (!isOpen)
        return null;

    // Réservation réelle : POST /api/client/reservations-tables
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');
        setEnCours(true);
        try {
            const creee = await api.post('/api/client/reservations-tables', {
                date,
                heure: heureEffective,
                service,
                couverts,
                emplacement,
            });
            setReservation(creee);
        }
        catch (err) {
            setErreur(err.message || 'La réservation n’a pas pu être enregistrée.');
        }
        finally {
            setEnCours(false);
        }
    };

    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn overflow-y-auto">
      <div className="bg-[#112A36] border border-[#256079]/50 rounded-3xl max-w-lg w-full text-white shadow-2xl overflow-hidden my-auto relative">
        
        {/* Header */}
        <div className="bg-[#173C4D] border-b border-[#256079]/40 px-6 py-5 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#DFC27D]/10 border border-[#DFC27D]/30 flex items-center justify-center text-[#DFC27D] shadow-inner">
              <UtensilsCrossed className="w-5 h-5"/>
            </div>
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-white tracking-wide">
                RÉSERVER UNE TABLE
              </h3>
              <p className="text-[11px] text-[#DFC27D] font-medium tracking-wider uppercase">
                Restaurant Rooftop White Palace
              </p>
            </div>
          </div>

          <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all flex items-center justify-center border border-white/10 cursor-pointer" aria-label="Fermer">
            <X className="w-5 h-5"/>
          </button>
        </div>

        <div className="p-6 sm:p-8 relative z-10">
          {!reservation ? (<form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Date */}
                <div className="space-y-1.5">
                  <label className={etiquette}>
                    <Calendar className="w-3.5 h-3.5 text-[#DFC27D]"/>
                    <span>Date du repas</span>
                  </label>
                  <input type="date" required min={dateIso(0)} value={date} onChange={(e) => setDate(e.target.value)} className={champ}/>
                </div>

                {/* Service Hour */}
                <div className="space-y-1.5">
                  <label className={etiquette}>
                    <Clock className="w-3.5 h-3.5 text-[#DFC27D]"/>
                    <span>Heure de service</span>
                  </label>
                  <select value={heureEffective} onChange={(e) => setHeure(e.target.value)} className={champ}>
                    <optgroup label="Déjeuner">
                      {heuresDejeuner.map((slot) => (<option key={slot} value={slot}>{slot}</option>))}
                    </optgroup>
                    <optgroup label="Dîner">
                      {heuresDiner.map((slot) => (<option key={slot} value={slot}>{slot}</option>))}
                    </optgroup>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Guests */}
                <div className="space-y-1.5">
                  <label className={etiquette}>
                    <Users className="w-3.5 h-3.5 text-[#DFC27D]"/>
                    <span>Nombre de couverts</span>
                  </label>
                  <select value={couverts} onChange={(e) => setCouverts(Number(e.target.value))} className={champ}>
                    {COUVERTS.map((num) => (<option key={num} value={num}>{num} Personne{num > 1 ? 's' : ''}</option>))}
                  </select>
                </div>

                {/* Seating preference */}
                <div className="space-y-1.5">
                  <label className={etiquette}>
                    <Sparkles className="w-3.5 h-3.5 text-[#DFC27D]"/>
                    <span>Emplacement</span>
                  </label>
                  <select value={emplacement} onChange={(e) => setEmplacement(e.target.value)} className={champ}>
                    {EMPLACEMENTS.map((lieu) => (<option key={lieu} value={lieu}>{lieu}</option>))}
                  </select>
                </div>
              </div>

              {/* Places restantes pour ce service */}
              {dispo && (<p className={`text-xs ${dispo.placesRestantes === 0 || couverts > dispo.placesRestantes ? 'text-[#FFD9D5]' : 'text-[#DFC27D]'}`}>
                  {dispo.placesRestantes === 0
                    ? 'Ce service est complet à cette date.'
                    : couverts > dispo.placesRestantes
                      ? `Il ne reste que ${dispo.placesRestantes} place${dispo.placesRestantes > 1 ? 's' : ''} pour ce service.`
                      : `${dispo.placesRestantes} place${dispo.placesRestantes > 1 ? 's' : ''} restante${dispo.placesRestantes > 1 ? 's' : ''} pour ce service.`}
                </p>)}

              {/* Compte du client : la réservation est faite à son nom */}
              <div className="rounded-xl border border-[#256079]/50 bg-[#173C4D]/60 px-4 py-3 text-xs text-white/80">
                Réservation au nom de{' '}
                <strong className="text-white">{[utilisateur?.prenom, utilisateur?.nom].filter(Boolean).join(' ') || 'votre compte'}</strong>
                {utilisateur?.email ? ` (${utilisateur.email})` : ''}.
              </div>

              {erreur && (<div className="flex items-start gap-2 rounded-xl border border-[#E7B9B4]/60 bg-[#9B2C2C]/25 px-3.5 py-2.5 text-xs text-[#FFD9D5]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-px"/>
                  <span>{erreur}</span>
                </div>)}

              <div className="pt-1">
                <button type="submit" disabled={enCours || Boolean(dispo && couverts > dispo.placesRestantes)} className="w-full bg-[#DFC27D] hover:bg-[#C59A3D] disabled:opacity-60 disabled:cursor-not-allowed text-[#112A36] font-bold text-xs py-4 rounded-full tracking-widest uppercase shadow-xl hover:scale-[1.01] transition-all cursor-pointer">
                  {enCours ? 'ENREGISTREMENT…' : 'RÉSERVER MA TABLE'}
                </button>
              </div>
            </form>) : (<div className="text-center space-y-5 py-4 animate-fadeIn">
              <div className="w-20 h-20 bg-[#DFC27D]/20 border-2 border-[#DFC27D] rounded-full flex items-center justify-center mx-auto text-[#DFC27D] shadow-2xl">
                <CheckCircle2 className="w-12 h-12"/>
              </div>

              <h4 className="font-serif text-2xl font-bold text-[#DFC27D] uppercase tracking-wider">
                TABLE RÉSERVÉE !
              </h4>

              <div className="bg-[#173C4D] border border-[#DFC27D]/40 rounded-3xl p-6 text-left text-xs space-y-3 shadow-2xl">
                <div className="flex justify-between border-b border-[#256079]/40 pb-3">
                  <span className="text-[#DFC27D] uppercase tracking-widest font-semibold">CODE RÉSERVATION</span>
                  <span className="font-mono font-bold text-[#DFC27D] text-sm">{reservation.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Nom:</span>
                  <span className="text-white font-medium">{[utilisateur?.prenom, utilisateur?.nom].filter(Boolean).join(' ')}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/70">Date &amp; Heure:</span>
                  <span className="text-white font-medium text-right">{formatDate(reservation.date)} à {reservation.heure}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Service:</span>
                  <span className="text-white font-medium">{SERVICES[reservation.service] ?? reservation.service}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Couverts:</span>
                  <span className="text-[#DFC27D] font-medium">{reservation.couverts} personne(s)</span>
                </div>
                {reservation.emplacement && (<div className="flex justify-between gap-4">
                    <span className="text-white/70">Emplacement:</span>
                    <span className="text-white font-medium text-right">{reservation.emplacement}</span>
                  </div>)}
                <div className="flex justify-between">
                  <span className="text-white/70">Statut:</span>
                  <span className="text-white font-medium">{STATUTS[reservation.statut] ?? reservation.statut}</span>
                </div>
              </div>

              <div className="flex justify-center gap-4 pt-2">
                <button onClick={() => window.print()} className="bg-[#173C4D] hover:bg-[#256079] text-[#DFC27D] border border-[#256079] text-xs px-5 py-3 rounded-full flex items-center gap-2 font-semibold cursor-pointer">
                  <Printer className="w-4 h-4"/>
                  <span>Imprimer</span>
                </button>
                <button onClick={onClose} className="bg-[#DFC27D] hover:bg-[#C59A3D] text-[#112A36] text-xs px-8 py-3 rounded-full font-bold uppercase tracking-wider shadow-xl cursor-pointer">
                  FERMER
                </button>
              </div>
            </div>)}
        </div>
      </div>
    </div>);
};