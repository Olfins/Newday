// Les tapis posés dans la pièce : lequel est au-dessus, où est le doigt, et la hauteur du sol sous une patte. Module pur, testé
// dans scripts/rugs.test.mjs.
//
// Données : s.lib.free.at['rug'] est le tapis principal (l'un des quatre premiers ; son motif est dans s.lib.set.rug) ; les autres
// y sont sous leur nom entier ('rug:dunes'). Une version plus ancienne de l'app ignore ces entrées, et garde l'achat.
// La dernière mesure d'un tapis (y) n'est pas une hauteur : c'est son rang dans la pile, 0 pour celui du dessous.
import { RUGS } from './home.js';
import { contour, isRug } from './rugForms.js';
import { distPoly, inPoly, localOf, worldOf } from './shapes.js';
export { isRug } from './rugForms.js';

export const MAX_RUGS = 4; // autant de tapis à la fois dans la pièce
// L'épaisseur de chaque matière, et la part qui porte un chat (de longs poils s'écrasent un peu sous ses pattes).
const PILE = { tisse: [0.045, 1], plat: [0.032, 1], jute: [0.045, 1], sisal: [0.036, 1], ras: [0.05, 1], sculpte: [0.07, 1], long: [0.13, 0.72] };
export const matOf = (kind) => (RUGS[kind] || RUGS.damier).mat;
export const thickOf = (kind) => PILE[matOf(kind)][0];
const bearsAt = (kind) => { const [h, k] = PILE[matOf(kind)]; return h * k; };

// Quel tapis est cet article ? main : le motif du tapis principal.
export const kindOf = (id, main = 'damier') => (id === 'rug' ? (RUGS[main] ? main : 'damier') : id.slice(4));
// Et l'inverse : sous quel nom ce tapis est dans la pièce.
export const rugIdOf = (kind, main) => (kind === main ? 'rug' : 'rug:' + kind);
export const labelOf = (id, main) => RUGS[kindOf(id, main)].label;
const outlines = new Map();
export function outlineOf(kind) {
  if (!outlines.has(kind)) { const r = RUGS[kind] || RUGS.damier; outlines.set(kind, contour(r.form, r.w, r.d)); }
  return outlines.get(kind);
}
export const laidPoly = (kind, p) => outlineOf(kind).map(([u, t]) => worldOf(p, u, t));

// ---- La pile ----
// at : les poses (free.js). Les tapis posés, de celui du dessous à celui du dessus : [{ id, kind, p }].
export function pileOf(at, main) {
  return Object.keys(at || {}).filter((id) => isRug(id) && (id === 'rug' || RUGS[id.slice(4)])).map((id, i) => ({ id, i, kind: kindOf(id, main), p: at[id] })).sort((a, b) => (a.p.y || 0) - (b.p.y || 0) || a.i - b.i);
}
// Les rangs, sans trou : 0, 1, 2…
export function ranked(at) { const out = { ...at }; pileOf(at).forEach(({ id, p }, i) => { if ((p.y || 0) !== i) out[id] = { ...p, y: i }; }); return out; }
export const countRugs = (at) => Object.keys(at || {}).filter(isRug).length;

// ---- Sous le doigt ----
// hits(poly) : ce contour (au sol, dans la pièce) est-il sous le doigt ? Celui du dessus d'abord. after : ce tapis est déjà choisi ;
// le toucher encore donne celui qu'il recouvre à cet endroit (sinon un petit tapis caché sous un grand serait perdu).
export function rugUnder(pile, hits, after = null) {
  const here = [...pile].reverse().filter(({ kind, p }) => hits(laidPoly(kind, p))), i = here.findIndex((r) => r.id === after);
  return here.length ? here[i < 0 ? 0 : (i + 1) % here.length].id : null;
}

// ---- Où il arrive ----
// Un grand tapis va au milieu de la pièce ; un plus petit, là où il recouvre le moins ceux qui y sont déjà.
const SPOTS = [[0, 1.35], [-3.6, 1.6], [3.6, 1.6], [0, 5.6], [-3.6, 4.4], [3.6, 4.4], [0, 2.775]];
export function rugSpot(at, kind, main) {
  const r = RUGS[kind], pile = pileOf(at, main); if (!pile.length || r.w * r.d > 15) return { x: 0, z: 2.775 };
  const covered = ([x, z]) => { const Q = outlineOf(kind); let n = 0; for (const [u, t] of Q) for (const k of [0.3, 0.65, 1]) for (const o of pile) { const [a, b] = localOf(o.p, x + u * k, z - t * k); if (inPoly(outlineOf(o.kind), a, b)) n++; } return n / (Q.length * 3); };
  const best = SPOTS.map((s, i) => ({ s, c: covered(s) + i * 0.02 })).sort((a, b) => a.c - b.c)[0].s;
  return { x: best[0], z: best[1] };
}
// Le tapis où le chat s'installe : le principal, sinon le plus grand.
export function restRug(at) {
  if (!at) return null; if (at.rug) return at.rug; const l = pileOf(at).sort((a, b) => RUGS[b.kind].w * RUGS[b.kind].d - RUGS[a.kind].w * RUGS[a.kind].d); return l.length ? l[0].p : null;
}

// ---- L'épaisseur du sol ----
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Combien un tapis soulève celui qui passe dessus, à la distance e de son bord (négative : dedans) : tout, puis plus rien un peu plus loin ;
// celui du dessus retombe en douceur au lieu de flotter. Le volume lit la même courbe (r3d/rugShape.js, cover).
export const DRAPE = [0.09, 0.32];
export const drapeAt = (e) => { const t = clamp01((e - DRAPE[0]) / (DRAPE[1] - DRAPE[0])); return 1 - t * t * (3 - 2 * t); };
const edgeAt = (poly, u, t) => {
  if (!inPoly(poly, u, t)) return distPoly(poly, u, t); let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, k = clamp01(((u - ax) * dx + (t - ay) * dy) / (dx * dx + dy * dy || 1)); best = Math.min(best, Math.hypot(u - ax - k * dx, t - ay - k * dy)); }
  return -best;
};
export const edgeOf = (kind, u, t) => edgeAt(outlineOf(kind), u, t);
// La hauteur du sol sous (x, z) : tous les tapis qui s'y trouvent, l'un sur l'autre. pile : pileOf.
export function floorAt(pile, x, z) {
  let h = 0, above = 0;
  for (let i = pile.length - 1; i >= 0; i--) {
    const { kind, p } = pile[i], r = RUGS[kind]; if (Math.hypot(x - p.x, z - p.z) > Math.hypot(r.w, r.d) / 2 + DRAPE[1]) continue;
    const [u, t] = localOf(p, x, z), e = edgeOf(kind, u, t), on = clamp01(-e / 0.12);
    h += bearsAt(kind) * on * (1 - above) + thickOf(kind) * drapeAt(e) * above; above = Math.max(above, on);
  }
  return h;
}
