// Ma maison, telle qu'elle part chez mes amis, et la leur, telle que je la lis. Module pur, testé dans scripts/maison.test.mjs.
//
// Comme pour le chat (profil.js), ce qui part est choisi ici, un champ après l'autre : seulement ce qui est installé. Ce qui est
// rangé, les prix, les pièces de monnaie et le réglage du son restent sur l'appareil.
// Le texte envoyé : { v, m (mur), r (tapis principal), d (couette), l (paysage), t (les couleurs), at, wall, win (free.js, serialize),
// b (le tableau de tâches : son modèle et sa place, rien de ce qui est dessus) }.
import { countRugs, isRug, ranked } from '../cat/rugs.js';
import { boardOf, isBoard } from '../cat/board.js';
import { hang, isPic, keepIn, layoutOf, placePic, placeWindow, serialize, settle } from '../cat/free.js';
import { homeOf, itemOf, TINTS } from '../cat/home.js';
import { shapeOf } from '../cat/shapes.js';

export const VERSION_MAISON = 1;
export const LONG_MAISON = 12000; // (la limite des règles)
const SET = [['m', 'wall'], ['r', 'rug'], ['d', 'duvet'], ['l', 'land']];
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
// Une couleur qui existe pour cet article (sinon, rien : une clé inventée ferait planter le dessin).
const tintOk = (id, k) => { const it = itemOf(id), set = it && it.tints && TINTS[it.tints]; return !!set && typeof k === 'string' && Object.hasOwn(set, k); };

// Le texte à envoyer.
export function maisonDe(S) {
  const home = homeOf(S), L = serialize(layoutOf(S)), out = { v: VERSION_MAISON }, t = {}, b = boardOf(S);
  for (const [k, c] of SET) if (c !== 'rug' || L.at.rug) out[k] = home[c]; // (un tapis principal roulé est rangé : il ne part pas)
  for (const id of [...Object.keys(L.at), ...Object.keys(L.wall), ...(L.at.rug ? ['rug:' + home.rug] : [])]) if (tintOk(id === 'rug' ? 'rug:' + home.rug : id, home.tint[id])) t[id] = home.tint[id];
  if (b && b.at) out.b = [b.k, ...b.at];
  const s = JSON.stringify({ ...out, t, at: L.at, wall: L.wall, win: L.win });
  return s.length <= LONG_MAISON ? s : JSON.stringify({ ...out, t: {}, at: {}, wall: {}, win: L.win });
}

const fine = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
// La maison reçue d'un ami, prête à dessiner : { home, L }. Rien n'est cru sur parole : ce qui est inconnu, inventé ou hors de la
// pièce est écarté ou ramené dedans. Un texte cassé donne une pièce simple.
export function maisonVue(text) {
  let p = {}; try { p = obj(JSON.parse(text)); } catch (e) { /* une pièce simple */ }
  const set = {}, own = {}, tint = {}, at = {}, wall = {};
  for (const [k, c] of SET) if (typeof p[k] === 'string' && itemOf(c + ':' + p[k])) { set[c] = p[k]; own[c + ':' + p[k]] = 1; }
  for (const [id, q] of Object.entries(obj(p.at))) {
    if ((id !== 'rug' && !itemOf(id)) || !Array.isArray(q) || !fine(q[0], -20, 20) || !fine(q[1], -20, 20) || !fine(q[2] ?? 0, -100, 100) || !fine(q[3] ?? 0, 0, 20)) continue;
    at[id] = [q[0], q[1], q[2] ?? 0, q[3] ?? 0]; own[id] = 1;
  }
  for (const [id, q] of Object.entries(obj(p.wall))) if (isPic(id) && !isBoard(id) && Array.isArray(q) && ['l', 'b', 'r'].includes(q[0]) && fine(q[1], -20, 20) && fine(q[2], -20, 20)) { wall[id] = q; own[id] = 1; }
  for (const [id, k] of Object.entries(obj(p.t))) if (tintOk(id === 'rug' ? 'rug:' + set.rug : id, k)) tint[id] = k;
  const win = Array.isArray(p.win) && fine(p.win[0], -20, 20) && fine(p.win[1], -20, 20) ? p.win : [0, 2.75];
  const b = Array.isArray(p.b) && fine(p.b[2], -20, 20) && fine(p.b[3], -20, 20) ? { k: p.b[0], at: p.b.slice(1, 4) } : null;
  const S = { lib: { own, set, tint, free: { v: 1, at, wall, win }, ...(b ? { board: b } : {}) } }, home = homeOf(S), L = layoutOf(S);
  return { home, L: { at: standing(L.at), ...hung(L), mute: true } };
}
// Tout tient dans la pièce, et rien ne flotte : ce dont le meuble a disparu descend. Ce qui était déjà posé ne bouge pas d'un rien.
function standing(at0) {
  const at = {};
  for (const [id, p] of Object.entries(at0)) { const sh = shapeOf(id), q = sh ? keepIn(sh, p) : null; if (sh) at[id] = q ? { ...p, x: q.x, z: q.z } : p; }
  const low = settle(at); for (const [id, p] of Object.entries(low)) if (isRug(id) || Math.abs(p.y - at[id].y) < 0.02) low[id] = at[id];
  return countRugs(low) ? ranked(low) : low;
}
// La fenêtre dans son mur, puis chaque cadre dans le sien ; celui qui n'a pas de place reste décroché.
function hung(L) {
  const win = placeWindow({ wall: {} }, L.win.u, L.win.v) || { u: 0, v: 2.75 }, wall = {};
  for (const [id, q] of Object.entries(L.wall)) { const M = { wall, win }, r = placePic(M, id, q.w, q.u, q.v) || hang(M, id); if (r) wall[id] = r; }
  return { win, wall };
}

// ---- Quand l'envoyer ----
export const CALME = 60 * 1000; // une minute après le dernier changement
export const ECART = 10 * 60 * 1000; // et au plus une fois toutes les dix minutes par appareil
// Y a-t-il quelque chose à envoyer ? envoi : le dernier d'ici { texte, u (l'heure des données), le } ou rien ; pousse : le texte après un
// objet que le chat a poussé (ce n'est pas un changement de la personne : il attend le prochain).
export const aEnvoyer = ({ texte, u, envoi, pousse }) => !!texte && texte !== pousse && !(envoi && (envoi.texte === texte || envoi.u === u));
// Dans combien de temps (ms), si rien ne change d'ici là.
export const dansCombien = (envoi, now) => Math.max(CALME, envoi && envoi.le ? envoi.le + ECART - now : 0);

// ---- Les maisons déjà visitées, gardées sur l'appareil ----
export const FRAICHE = 5 * 60 * 1000, GARDEES = 6;
export const garder = (vues, uid, piece, le) => Object.fromEntries([[uid, { piece, le }], ...Object.entries(obj(vues)).filter(([k, x]) => k !== uid && x && typeof x.piece === 'string')].slice(0, GARDEES));
export const oublier = (vues, uid) => { const o = { ...obj(vues) }; delete o[uid]; return o; };
// Seulement celles de mes amis d'aujourd'hui.
export const deMesAmis = (vues, amis) => { const ok = new Set(amis.map((a) => a.uid)); return Object.fromEntries(Object.entries(obj(vues)).filter(([k]) => ok.has(k))); };
