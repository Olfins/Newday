// Les vues des meubles peints (furn.js) : laquelle on voit selon la place du meuble et son quart de tour, et où le chat
// s'assoit sur un canapé pour aller avec elle. Module pur (testé dans scripts/scene.test.mjs).
import { shapeOf, footAt } from './shapes.js';
import { D } from './view.js';

// Les meubles peints en quatre vues (les clés de furn.js, sans ses images : un mégaoctet que la pièce en volume ne charge pas).
export const PAINTED = new Set(['bed:bois', 'bed:futon', 'bed:barreaux', 'bed:cabane', 'bed:baldaquin', 'bed:nuage', 'sofa:velours', 'sofa:angle', 'sofa:griffe', 'sofa:club', 'sofa:chesterfield', 'store:classique']);

// Une vue : d'où vient l'œil, vu du dessus (en degrés ; 0 : de face, 90 : du côté u = w, 180 : de dos) → [l'image,
// retournée ?, la part de la profondeur que l'image montre (1 : tout ; 0,2 : à peine plus que la face)].
const BED = { 0: [0, 0, 1], 90: [1, 0, 1], 180: [0, 1, 1], '-90': [2, 0, 1], 45: [3, 0, 1], 135: [3, 1, 1] };
const SOFA = { 0: [0, 0, 1], 90: [1, 0, 0.4], 180: [2, 0, 0.4], '-90': [1, 1, 0.4], 45: [3, 0, 1], '-45': [3, 1, 1] };
const VIEWS = {
  bed: BED, sofa: SOFA,
  'bed:bois': { ...BED, '-90': [2, 0, 0.1] }, 'bed:barreaux': { ...BED, '-90': [2, 0, 0.1] },
  'bed:cabane': { ...BED, '-90': [1, 1, 1] }, // sa vue de la tête n'est pas la bonne : celle du pied
  'sofa:angle': { 0: [0, 0, 1], 90: [1, 1, 0.4], 180: [2, 0, 0.4], '-90': [1, 0, 0.4], '-45': [3, 0, 1] },
  'sofa:griffe': { 0: [0, 1, 1], 90: [1, 0, 0.4], 180: [2, 1, 0.4], '-90': [1, 1, 0.4], '-45': [3, 1, 1] }, // le perchoir est à droite
  store: { 0: [0, 0, 0.5], 90: [1, 1, 0.5], 180: [2, 0, 0.5], '-90': [1, 0, 0.5], 45: [3, 1, 1], '-45': [3, 0, 1] },
};
// La vue de face, de côté ou de dos la plus proche ; de trois quarts seulement quand on est bien entre les deux.
function viewFor(id, phi) {
  const V = VIEWS[id] || VIEWS[id.split(':')[0]], d = (phi * 180) / Math.PI, q = Math.round(d / 90) * 90, key = (a) => (a === -180 ? 180 : a);
  const m = Math.floor(d / 90) * 90 + 45;
  return (Math.abs(d - q) > 35 && V[m]) || V[key(q)];
}
export function viewOf(id, pose) {
  const c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0), ex = -pose.x, ez = -D - pose.z;
  return viewFor(id, Math.atan2(ex * c + ez * s, ex * s - ez * c));
}
// Le chat assis sur un canapé peint : { z (sa profondeur à l'image), behind (le canapé passe devant lui) }.
// De côté et de dos, l'image ne montre qu'une part de la profondeur du meuble : le chat s'avance d'autant, sinon il
// flotterait derrière. L'accoudoir (de côté) ou le dossier (de dos) le cache alors en partie.
export function seatOn(id, pose, z) {
  if (!PAINTED.has(id) || !id.startsWith('sofa:')) return null;
  const [n, , deep] = viewOf(id, pose);
  if (n !== 1 && n !== 2) return null;
  const zn = Math.min(...footAt(shapeOf(id), pose).map((p) => p[1]));
  return { z: zn + (z - zn) * deep, behind: true };
}
