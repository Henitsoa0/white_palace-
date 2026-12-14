import { useEffect, useState } from 'react';
import { api } from '../api';
import { periodeValide } from '../utils/chambres';

/** Construit « ?arrivee=…&depart=…&personnes=… » (les dates seulement si la période est valide). */
function construireRequete({ arrivee, depart, personnes } = {}) {
  const q = new URLSearchParams();
  if (periodeValide(arrivee, depart)) {
    q.set('arrivee', arrivee);
    q.set('depart', depart);
  }
  if (personnes > 0) q.set('personnes', String(personnes));
  const texte = q.toString();
  return texte ? `?${texte}` : '';
}

/** Appelle l'API ; un chemin null signifie « ne rien charger » (par exemple fenêtre fermée). */
function useAppel(chemin) {
  const [etat, setEtat] = useState({ donnees: null, chargement: Boolean(chemin), erreur: '' });

  useEffect(() => {
    if (!chemin) return undefined;
    let annule = false;
    setEtat((e) => ({ ...e, chargement: true }));
    api.get(chemin)
      .then((donnees) => { if (!annule) setEtat({ donnees, chargement: false, erreur: '' }); })
      .catch((err) => { if (!annule) setEtat({ donnees: null, chargement: false, erreur: err.message }); });
    return () => { annule = true; };
  }, [chemin]);

  return etat;
}

/** Tous les types de chambres, avec disponibilité si une période est donnée. */
export function useTypesChambres(recherche, actif = true) {
  const { donnees, chargement, erreur } = useAppel(
    actif ? `/api/chambres/types${construireRequete(recherche)}` : null,
  );
  return { types: donnees ?? [], chargement, erreur };
}

/** Un seul type de chambre. */
export function useTypeChambre(id, recherche) {
  const { donnees, chargement, erreur } = useAppel(`/api/chambres/types/${id}${construireRequete(recherche)}`);
  return { type: donnees, chargement, erreur };
}