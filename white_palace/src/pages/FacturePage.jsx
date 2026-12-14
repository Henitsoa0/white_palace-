import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { api } from '../api';
import { HOTEL_INFO } from '../data/hotelData';
import { formatPrix, libelleNuits } from '../utils/chambres';

const TYPES = { ACOMPTE: 'Acompte', SOLDE: 'Solde', TOTAL: 'Paiement total' };
const MODES = { CARTE_EN_LIGNE: 'Carte en ligne', ESPECES: 'Espèces', VIREMENT: 'Virement', MOBILE_MONEY: 'Mobile money' };

// « 2026-11-20 » ou « 2026-11-20 14:05:00 » -> « 20 novembre 2026 »
const formatDate = (texte) => {
    if (!texte) return '';
    const d = new Date(String(texte).replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? texte : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

// À l'impression, on ne garde que la facture (pas d'en-tête ni de pied de page du site).
const STYLE_IMPRESSION = `
@media print {
  header, nav, footer { display: none !important; }
  body { background: #fff !important; }
  .facture-page { padding: 0 !important; }
  .facture-document { box-shadow: none !important; border: 0 !important; }
}`;

export const FacturePage = ({ factureId }) => {
    const [facture, setFacture] = useState(null);
    const [erreur, setErreur] = useState('');

    useEffect(() => {
        let annule = false;
        setFacture(null);
        setErreur('');
        api.get(`/api/client/factures/${factureId}`)
            .then((f) => { if (!annule) setFacture(f); })
            .catch((err) => { if (!annule) setErreur(err.message); });
        return () => { annule = true; };
    }, [factureId]);

    if (!facture) {
        return (<div className="bg-[#F8FAFC] min-h-screen pt-32 pb-16 px-4 text-center space-y-4">
        <p className="text-sm text-[#536E7B]">{erreur || 'Chargement de la facture…'}</p>
        {erreur && (<Link to="/connexion" className="text-sm font-medium text-[#256079] hover:underline">Se connecter</Link>)}
      </div>);
    }

    const { reservation, client, paiement } = facture;

    return (<div className="facture-page bg-[#F8FAFC] text-[#173C4D] min-h-screen pt-24 sm:pt-28 pb-16 px-4">
      <style>{STYLE_IMPRESSION}</style>

      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Link to="/" className="text-xs text-[#256079] hover:underline">← Retour à l’accueil</Link>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 bg-[#256079] hover:bg-[#1D4F64] text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-xs transition cursor-pointer">
            <Printer className="w-4 h-4 text-[#DFC27D]"/>
            <span>Imprimer / Enregistrer en PDF</span>
          </button>
        </div>

        <article className="facture-document bg-white border border-[#DCE8ED] rounded-2xl shadow-sm p-8 sm:p-10 space-y-8">
          {/* En-tête */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-[#DCE8ED] pb-6">
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#173C4D]">{HOTEL_INFO.name}</h1>
              <p className="text-xs text-[#536E7B] mt-1">{HOTEL_INFO.address}</p>
              <p className="text-xs text-[#536E7B]">{HOTEL_INFO.phone}</p>
            </div>
            <div className="sm:text-right">
              <div className="text-[10px] uppercase tracking-widest font-semibold text-[#C59A3D]">Facture</div>
              <div className="font-serif text-xl font-bold text-[#256079]">{facture.numero}</div>
              <p className="text-xs text-[#536E7B] mt-1">Émise le {formatDate(facture.dateEmission)}</p>
            </div>
          </header>

          {/* Client et réservation */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-widest font-semibold text-[#C59A3D]">Facturé à</div>
              <div className="text-sm font-semibold">{client.prenom} {client.nom}</div>
              <div className="text-[#536E7B]">{client.email}</div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-widest font-semibold text-[#C59A3D]">Réservation</div>
              <div className="text-sm font-semibold">{reservation.reference}</div>
              <div className="text-[#536E7B]">
                Du {formatDate(reservation.dateArrivee)} au {formatDate(reservation.dateDepart)}
              </div>
            </div>
          </section>

          {/* Détail */}
          <section>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#DCE8ED] text-left text-[10px] uppercase tracking-widest text-[#536E7B]">
                  <th className="py-2 font-semibold">Description</th>
                  <th className="py-2 font-semibold text-right">Montant</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#EDF4F7]">
                  <td className="py-3">{reservation.chambre} · {libelleNuits(reservation.nuits)}</td>
                  <td className="py-3 text-right">{formatPrix(reservation.prixTotal)}</td>
                </tr>
                <tr className="border-b border-[#EDF4F7]">
                  <td className="py-3 text-[#536E7B]">Taxes</td>
                  <td className="py-3 text-right text-[#536E7B]">{formatPrix(reservation.taxes)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Paiement */}
          <section className="rounded-xl bg-[#EBF3F6] border border-[#DCE8ED] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#536E7B]">
              <div className="font-semibold text-[#173C4D]">{TYPES[paiement.type] ?? paiement.type}</div>
              <div>{MODES[paiement.mode] ?? paiement.mode}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-[10px] uppercase tracking-widest font-semibold text-[#C59A3D]">Montant réglé</div>
              <div className="font-serif text-2xl font-bold text-[#256079]">{formatPrix(facture.montantTotal)}</div>
            </div>
          </section>

          <p className="text-[11px] text-center text-gray-400">Merci de votre confiance. Au plaisir de vous accueillir au {HOTEL_INFO.name}.</p>
        </article>
      </div>
    </div>);
};