import React from 'react';
import { X, Download, Printer, UtensilsCrossed, Star } from 'lucide-react';
import { urlPublique } from '../api';
import { HOTEL_INFO } from '../data/hotelData';
import { useCarte, useMenuPdf } from '../hooks/useContenuPublic';
import { formatPrix } from '../utils/chambres';

// À l'impression, on ne garde que la carte (pas le site derrière la fenêtre).
const STYLE_IMPRESSION = `
@media print {
  body * { visibility: hidden !important; }
  .menu-imprimable, .menu-imprimable * { visibility: visible !important; }
  .menu-imprimable { position: absolute !important; left: 0; top: 0; width: 100% !important; box-shadow: none !important; border: 0 !important; }
  .menu-imprimable .print\\:hidden { display: none !important; }
}`;

export const MenuPdfModal = ({ isOpen, onClose }) => {
    // Les données ne sont chargées que lorsque la fenêtre est ouverte.
    const { categories, chargement, erreur } = useCarte(isOpen);
    const { menu } = useMenuPdf(isOpen);
    if (!isOpen)
        return null;
    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn overflow-y-auto">
      <style>{STYLE_IMPRESSION}</style>
      <div className="menu-imprimable bg-[#FAFBFD] text-[#173C4D] border-2 border-[#256079]/30 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto relative p-8 sm:p-12">
        
        {/* Close Button */}
        <button onClick={onClose} className="print:hidden absolute top-4 right-4 p-2 rounded-full bg-[#173C4D]/10 hover:bg-[#173C4D]/20 text-[#173C4D] transition-colors cursor-pointer" aria-label="Fermer">
          <X className="w-6 h-6"/>
        </button>

        {/* Action Header */}
        <div className="print:hidden flex justify-between items-center pb-6 border-b border-[#DCE8ED] mb-8 pr-10">
          <div className="flex items-center gap-2 text-[#173C4D]">
            <UtensilsCrossed className="w-5 h-5 text-[#256079]"/>
            <span className="text-xs uppercase tracking-widest font-semibold text-[#256079]">CARTE GASTRONOMIQUE COMPLÈTE</span>
          </div>

          <div className="flex gap-2">
            <button onClick={() => window.print()} className="px-3 py-1.5 rounded-full bg-[#173C4D] text-[#DFC27D] text-xs flex items-center gap-1.5 hover:bg-[#112A36] transition-colors shadow-xs cursor-pointer">
              <Printer className="w-3.5 h-3.5"/>
              <span>Imprimer</span>
            </button>
            {menu && (<a href={urlPublique(menu.url)} target="_blank" rel="noreferrer" download className="px-3.5 py-1.5 rounded-full bg-[#256079] text-white text-xs flex items-center gap-1.5 hover:bg-[#1D4F64] transition-colors shadow-xs cursor-pointer">
                <Download className="w-3.5 h-3.5 text-[#DFC27D]"/>
                <span>Télécharger le PDF</span>
              </a>)}
          </div>
        </div>

        {/* Menu Print Content */}
        <div className="text-center space-y-8 font-serif">
          <div>
            <span className="text-xs tracking-[0.3em] text-[#C59A3D] uppercase block mb-1 font-semibold">RESTAURANT ROOFTOP</span>
            <h2 className="text-3xl font-bold tracking-widest text-[#173C4D] uppercase">WHITE PALACE</h2>
            <p className="text-xs italic text-[#536E7B] mt-1 font-sans">
              Proposé par notre Chef &amp; mariant les trésors naturels de Madagascar
            </p>
          </div>

          {erreur && (<p className="text-sm text-[#9B2C2C] font-sans">{erreur}</p>)}
          {chargement && categories.length === 0 && !erreur && (<p className="text-sm text-[#536E7B] font-sans">Chargement de la carte…</p>)}
          {!chargement && !erreur && categories.length === 0 && (<p className="text-sm text-[#536E7B] font-sans">La carte n’est pas disponible pour le moment.</p>)}

          {categories.map((categorie) => (<div key={categorie.id} className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-[#C59A3D] border-b border-[#DCE8ED] pb-1 w-fit px-6 mx-auto">
                {categorie.nom}
              </h3>
              <div className="space-y-3 max-w-lg mx-auto">
                {categorie.plats.map((plat) => (<div key={plat.id} className="text-left font-sans">
                    <div className="flex justify-between gap-4 font-serif font-bold text-sm text-[#173C4D]">
                      <span className="flex items-center gap-1.5">
                        {plat.nom}
                        {plat.recommande && (<Star className="w-3.5 h-3.5 fill-[#DFC27D] text-[#DFC27D]" aria-label="Recommandé par le chef"/>)}
                      </span>
                      <span className="text-[#256079] font-sans font-bold whitespace-nowrap">{formatPrix(plat.prix)}</span>
                    </div>
                    {plat.description && (<p className="text-xs text-[#536E7B] font-light mt-0.5">{plat.description}</p>)}
                  </div>))}
              </div>
            </div>))}

          {/* Footer Note */}
          <div className="pt-6 border-t border-[#DCE8ED] text-xs font-sans text-[#536E7B] italic">
            Prix nets en Ariary, service et taxes inclus • Réservation : {HOTEL_INFO.phone}
          </div>
        </div>
      </div>
    </div>);
};