// L'ordre de la liste d'amis : par prénom, jamais par étape (ce n'est pas un classement). Module pur, testé dans scripts/amis.test.mjs.
const name = (a) => (a && typeof a.nom === 'string' ? a.nom : '');
export const byName = (list) => [...list].sort((a, b) => name(a).localeCompare(name(b), undefined, { sensitivity: 'base' }) || (a.uid < b.uid ? -1 : 1));
// Les demandes : la plus ancienne d'abord, elle attend depuis plus longtemps.
export const byDate = (list) => [...list].sort((a, b) => (a.le || 0) - (b.le || 0));
