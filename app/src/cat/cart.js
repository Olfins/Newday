// L'essayage de la boutique : le panier, puis le paiement en une seule fois.
//
// La pièce essayée (d, le brouillon) : { L : la pièce telle qu'on l'a disposée (free.js, celle du moteur),
// set : le décor essayé ({ wall, rug, duvet, land } : une clé par catégorie), tint : { id: clé de couleur } }.
// Rien n'est enregistré pendant l'essai : la vraie pièce et les pièces de monnaie ne changent qu'en payant.
//
// Le panier : ce qui, dans la pièce essayée, n'est pas encore à toi. Déplacer, ranger ou ressortir ce qu'on a
// déjà ne coûte rien. purse(S) : ce qu'on peut dépenser (bonsai/coins.js wallet, passé par l'appelant).
// T : le jour des prix (fetes.js) ; sans lui, ce sont les prix de base.
import { priceOf, wasOf } from '../fetes.js';
import { catById, hasItem, itemOf, TINTS } from './home.js';
import { isGift, isPic, placeable, serialize } from './free.js';

// Le décor : il ne se pose pas, il change l'aspect de la pièce (un seul de chaque à la fois). Pour les tapis, c'est le motif du
// principal ; ceux qu'on ajoute se posent, et se paient, comme un meuble (rugs.js).
export const DECOR = ['wall', 'rug', 'duvet', 'land'];
// Ce qui s'achète : un prix, et pas un défi à gagner.
export const buyable = (it) => !!it && it.price > 0 && !it.ch;
// Une ligne du panier : ce qu'il faut payer ce jour-là et, si le prix a baissé, celui d'avant (was).
export function lineOf(it, T) {
  const line = { id: it.id, price: priceOf(it, T) }, was = wasOf(it, T);
  return was ? { ...line, was } : line;
}

// Les articles à payer, dans l'ordre de la pièce puis du décor : [{ id, price, was }].
export function cartOf(S, d, T) {
  const out = [], seen = new Set();
  const add = (id) => {
    const it = itemOf(id);
    if (seen.has(id) || !buyable(it) || hasItem(S, id)) return;
    seen.add(id);
    out.push(lineOf(it, T));
  };
  const L = (d && d.L) || {}; // (au sol, sur un meuble, et aux murs)
  [...Object.keys(L.at || {}), ...Object.keys(L.wall || {})].forEach((id) => { if (id !== 'rug' && placeable(id)) add(id); });
  DECOR.forEach((c) => { const k = d && d.set && d.set[c]; if (k) add(c + ':' + k); });
  return out;
}
export const totalOf = (lines) => lines.reduce((n, l) => n + l.price, 0);

// L'addition : { lines, total, coins (le solde), left (ce qui restera ; négatif : ce qui manque), saved (ce qu'on économise) }.
export function sumUp(lines, coins) {
  const total = totalOf(lines);
  return { lines, total, coins, left: coins - total, saved: lines.reduce((n, l) => n + (l.was ? l.was - l.price : 0), 0) };
}
export const billOf = (S, d, purse, T) => sumUp(cartOf(S, d, T), purse(S));
// Les articles deviennent à toi, et les pièces sont dépensées (dans update, une fois le solde vérifié).
export function buyAll(s, T, lines) {
  const total = totalOf(lines);
  s.lib = s.lib || {}; s.lib.own = s.lib.own || {};
  lines.forEach((l) => { s.lib.own[l.id] = T; });
  if (total) { s.coins = s.coins || { past: 0, spent: 0, thru: null }; s.coins.spent = (s.coins.spent || 0) + total; }
}

// Le brouillon de départ : la pièce enregistrée, son décor et ses couleurs (home : homeOf(S)).
export function draftOf(home, L) {
  return { L, set: Object.fromEntries(DECOR.map((c) => [c, home[c]])), tint: { ...(home.tint || {}) } };
}
// Ce qui a changé depuis le départ (d0) : un meuble à l'essai, un meuble déplacé, rangé, ressorti, une couleur, un décor.
// (à 2 cm près : en s'éveillant, la physique peut tasser un objet d'un rien, ce n'est pas un changement)
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const samePose = (p, q) => !!p && !!q && Math.abs(p.x - q.x) < 0.02 && Math.abs(p.z - q.z) < 0.02 && Math.abs(wrapA((p.a || 0) - (q.a || 0))) < 0.02 && Math.abs((p.y || 0) - (q.y || 0)) < 0.05;
const sameSpot = (p, q) => !!p && !!q && p.w === q.w && Math.abs(p.u - q.u) < 0.02 && Math.abs(p.v - q.v) < 0.02;
export function changed(d0, d) {
  const A = d0.L, B = d.L, wa = A.wall || {}, wb = B.wall || {};
  if (Object.keys(A.at).length !== Object.keys(B.at).length || Object.keys(A.at).some((id) => !samePose(A.at[id], B.at[id]))) return true;
  if (Object.keys(wa).length !== Object.keys(wb).length || Object.keys(wa).some((id) => !sameSpot(wa[id], wb[id]))) return true;
  if (Math.abs(A.win.u - B.win.u) > 0.02 || Math.abs(A.win.v - B.win.v) > 0.02) return true;
  if (DECOR.some((c) => (d0.set || {})[c] !== (d.set || {})[c])) return true;
  const ta = d0.tint || {}, tb = d.tint || {};
  return [...new Set([...Object.keys(ta), ...Object.keys(tb)])].some((id) => ta[id] !== tb[id]);
}

// Payer (dans update, sur la copie reçue) : tout est vérifié avant le moindre changement, puis tout est fait d'un coup :
// les articles deviennent à toi, les pièces sont dépensées, et la pièce essayée devient ta pièce, exactement comme
// tu l'as disposée (ce que tu en as retiré reste à toi, rangé). Renvoie ce qui a été payé, ou -1 si rien n'a changé.
// Ce qui est déjà à toi ne se paie jamais : un second appui (ou un second passage) ne trouve plus rien à payer.
// day : le jour des prix affichés, celui où l'essayage s'est ouvert ; T, lui, est le jour de l'achat (minuit a pu passer entre les deux).
export function pay(s, T, d, purse, day = T) {
  if (!s || !d || !d.L || !d.L.at) return -1;
  const lines = cartOf(s, d, day), total = totalOf(lines);
  if (!(purse(s) >= total)) return -1;
  buyAll(s, T, lines);
  for (const k of ['set', 'tint']) s.lib[k] = s.lib[k] || {};
  // le décor choisi (s'il est à toi maintenant) ; le décor de base ne s'enregistre pas
  DECOR.forEach((c) => {
    const k = d.set && d.set[c], cat = catById(c);
    if (!k || !hasItem(s, c + ':' + k)) return;
    if (k === cat.base) delete s.lib.set[c]; else s.lib.set[c] = k;
  });
  // les couleurs des meubles à toi
  Object.entries(d.tint || {}).forEach(([id, k]) => { const it = itemOf(id); if (it && it.tints && TINTS[it.tints][k] && hasItem(s, id)) s.lib.tint[id] = k; });
  // la pièce : seulement ce qui est à toi (un article qui ne l'est pas ne s'y glisse jamais)
  const at = {}, wall = {};
  Object.entries(d.L.at).forEach(([id, p]) => { if (id === 'rug' || hasItem(s, id)) at[id] = p; });
  Object.entries(d.L.wall || {}).forEach(([id, p]) => { if (isGift(id) || (isPic(id) && hasItem(s, id))) wall[id] = p; });
  s.lib.free = serialize({ at, wall, win: d.L.win, mute: !!d.L.mute });
  return total;
}
