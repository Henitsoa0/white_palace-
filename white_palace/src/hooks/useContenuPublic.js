import { useEffect, useState } from 'react';
import { api } from '../api';

/**
 * Charge une ressource publique : { donnees, chargement, erreur }.
 * - un chemin null signifie « ne rien charger » (par exemple fenêtre fermée) ;
 * - avec ignorer404, une réponse 404 n'est pas une erreur (la ressource n'existe simplement pas).
 */
function useDonnees(chemin, initial, { ignorer404 = false } = {}) {
  const [etat, setEtat] = useState({ donnees: initial, chargement: Boolean(chemin), erreur: '' });

  useEffect(() => {
    if (!chemin) return undefined;
    let annule = false;
    setEtat((e) => ({ ...e, chargement: true, erreur: '' }));
    api.get(chemin)
      .then((donnees) => { if (!annule) setEtat({ donnees, chargement: false, erreur: '' }); })
      .catch((err) => {
        if (annule) return;
        const absent = ignorer404 && err.status === 404;
        setEtat({ donnees: initial, chargement: false, erreur: absent ? '' : err.message });
      });
    return () => { annule = true; };
  }, [chemin]);

  return etat;
}

/** Questions fréquentes : [{ id, question, reponse }] */
export function useFaq() {
  const { donnees, chargement, erreur } = useDonnees('/api/faq', []);
  return { questions: donnees, chargement, erreur };
}

/** Photos de la galerie : [{ id, chemin, legende, categorie }] */
export function usePhotosGalerie() {
  const { donnees, chargement, erreur } = useDonnees('/api/galerie', []);
  return { photos: donnees, chargement, erreur };
}

/** Carte du restaurant : [{ id, nom, plats: [{ id, nom, description, prix, recommande, image }] }] */
export function useCarte(actif = true) {
  const { donnees, chargement, erreur } = useDonnees(actif ? '/api/restaurant/carte' : null, []);
  return { categories: donnees, chargement, erreur };
}

/** Menu PDF actif : { titre, url, dateMiseAJour }, ou null s'il n'y en a pas. */
export function useMenuPdf(actif = true) {
  const { donnees, chargement } = useDonnees(actif ? '/api/restaurant/menu-pdf' : null, null, { ignorer404: true });
  return { menu: donnees, chargement };
}