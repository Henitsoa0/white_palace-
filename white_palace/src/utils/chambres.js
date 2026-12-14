/** Fonctions utilitaires pour les chambres et les dates (format AAAA-MM-JJ). */

const versIso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Date locale d'aujourd'hui décalée de n jours (0 = aujourd'hui). */
export const dateIso = (decalage = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + decalage);
  return versIso(d);
};

export const ouvrirCalendrier = (event) => {
  const input = event.currentTarget;
  if (typeof input.showPicker === 'function') {
    input.showPicker();
  }
};

export const ajouterJours = (iso, n) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return versIso(d);
};

export const nombreNuits = (arrivee, depart) => {
  const n = Math.round((new Date(`${depart}T00:00:00`) - new Date(`${arrivee}T00:00:00`)) / 86400000);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Une période est valide si le départ suit l'arrivée et si l'arrivée n'est pas passée. */
export const periodeValide = (arrivee, depart) =>
  Boolean(arrivee && depart) && depart > arrivee && arrivee >= dateIso(0);

/** Changer l'arrivée repousse le départ si besoin, pour garder une période cohérente. */
export const avecArrivee = (recherche, arrivee) => ({
  ...recherche,
  checkIn: arrivee,
  checkOut: recherche.checkOut > arrivee ? recherche.checkOut : ajouterJours(arrivee, 1),
});

export const formatPrix = (montant) => `${Math.round(Number(montant) || 0).toLocaleString('fr-FR')} Ar`;

/** Première phrase d'un texte : sert de description courte. */
export const premierePhrase = (texte = '') => {
  const m = String(texte).match(/^.*?[.!?](?=\s|$)/);
  return (m ? m[0] : String(texte)).trim();
};

/** Le type de lit est stocké comme un équipement dont l'icône est « bed ». */
export const litDuType = (type) => type?.equipements?.find((e) => e.icone === 'bed')?.libelle ?? null;

export const equipementsSansLit = (type) => (type?.equipements ?? []).filter((e) => e.icone !== 'bed');

export const libelleNuits = (n) => `${n} nuit${n > 1 ? 's' : ''}`;
export const libellePersonnes = (n) => `${n} personne${n > 1 ? 's' : ''}`;