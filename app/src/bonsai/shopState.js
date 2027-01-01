// La vitrine de la boutique, sans dessin : ce que la pièce montre pendant un essai, et l'état
// du bouton de chaque carte. Module pur, testé dans scripts/shopState.test.mjs.
import { priceOf } from '../fetes.js';

// La pièce telle qu'on la voit pendant un essai : l'installation, avec l'objet essayé à sa place.
// trying : { cat, k } ou null. Rien n'est acheté ni installé.
export function lookOf(setup, trying) {
  return trying ? { ...setup, [trying.cat]: trying.k } : setup;
}

// L'état du bouton d'une carte.
// installed : déjà dans la pièce ; install : possédé ; locked : pas encore gagné (un défi, ou la dernière étape du chat) ;
// buy : achetable ; short : il manque `missing` pièces. T : le jour des prix (fetes.js).
export function cardState({ item, has, on, coins, T }) {
  if (has) return { kind: on ? 'installed' : 'install' };
  if (item.ch || item.stage) return { kind: 'locked' };
  const price = priceOf(item, T);
  if (coins < price) return { kind: 'short', missing: price - coins };
  return { kind: 'buy' };
}

// Ce qu'un article est pour toi, sur une carte d'essayage : « mine » (acheté, gagné, ou reçu en grandissant), « gift » (offert
// à tous), « free » (un tableau de tâches, gratuit), « locked » (un défi à gagner), « boss » (offert au Mini-boss), « price » (un prix).
export const tagOf = (item, has) => (has ? (item.price || item.ch || item.stage ? 'mine' : item.cat && item.cat.id === 'board' ? 'free' : 'gift') : item.ch ? 'locked' : item.stage ? 'boss' : 'price');

// Où tombe chaque case d'une bande d'essayage : { id: { x, y } }. cells : [{ id, head }], les cartes et les titres (head).
// Une rangée ; ou une grille (wide) large de inner, où un titre prend toute la ligne. card, head : [largeur, hauteur].
export function stripOf(cells, { wide, inner, gap, card, head }) {
  const out = {}; let x = 0, y = 0;
  for (const c of cells) {
    if (wide && x && (c.head || x + card[0] > inner)) { x = 0; y += card[1] + gap; }
    out[c.id] = { x, y };
    if (wide && c.head) y += head[1] + gap; else x += (c.head ? head : card)[0] + gap;
  }
  return out;
}

// Où faire défiler un rayon pour l'ouvrir sur l'article id (rien : au début) : avec un bout de ce qui le précède ; s'il suit un titre, le titre en entier.
export function openAt(cells, id, o) {
  const at = stripOf(cells, o)[id] || { x: 0, y: 0 }, lead = cells[cells.findIndex((c) => c.id === id) - 1];
  return o.wide ? { y: Math.max(0, at.y - o.head[1] - o.gap) } : { x: Math.max(0, at.x - (lead && lead.head ? o.head[0] + o.gap : 36)) };
}

// Les cases à montrer tout de suite quand un rayon s'ouvre sur l'article id (rien : au début) : lui et n voisins de chaque côté ;
// près d'un bord, autant de cases. Les autres peuvent attendre un instant.
export function aroundOf(cells, id, n) {
  const i = Math.max(0, cells.findIndex((c) => c.id === id)), from = Math.max(0, Math.min(i - n, cells.length - 2 * n - 1));
  return new Set(cells.slice(from, from + 2 * n + 1).map((c) => c.id));
}

// Ce que le lecteur d'écran annonce pour une carte : l'action (ou le nom), la phrase d'ambiance,
// puis les états (installé, offert, défi…). Les morceaux vides sont omis.
export function cardLabel({ action, desc, notes = [] }) {
  return [action, desc, ...notes].filter(Boolean).map((x) => String(x).replace(/\.$/, '')).join('. ');
}
