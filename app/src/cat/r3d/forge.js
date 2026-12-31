// La forge : tout ce qui ne se calcule qu'une fois (la forme d'un meuble ; le corps du chat, son pelage, son visage, ses
// vêtements), en nombres seulement : des tableaux prêts pour la carte graphique. Elle peut donc travailler à part, sans que
// la page attende (mill.js). Module pur, testé dans scripts/r3d.test.mjs.
import { growOf } from '../grow.js';
import { brushStrokes } from './brush.js';
import { buildCat, coatOf, eyeOf } from './catBody.js';
import { paintCoat } from './coat.js';
import * as DECOR from './decor.js';
import { SHAPES } from './pieces.js';
import { weaveRug } from './rugPaint.js';
import { bareOf, clothes, outfit, wears } from './wear.js';

const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const floats = ({ idx, ...o }) => ({ ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new Float32Array(v)])), idx: new Uint16Array(idx) });

// ---------- Le visage ----------
// Une pastille posée sur le crâne : cx, cy (le centre), rx, ry (la taille), up (combien elle ressort au milieu).
function patch(body, cx, cy, rx, ry, up, rings, segs, kind, V) {
  const s0 = V.pos.length / 3, zAt = (x, y) => { const z = body.hit(x, y); return z == null ? 0 : z; };
  const put = (u, v) => {
    const x = cx + u * rx, y = cy + v * ry, e = 0.7, z = zAt(x, y), nx = zAt(x - e, y) - zAt(x + e, y), ny = zAt(x, y - e) - zAt(x, y + e), l = Math.hypot(nx, ny, 2 * e);
    const n = [nx / l, ny / l, (2 * e) / l], r2 = u * u + v * v, h = 0.28 + up * Math.max(0, 1 - r2);
    V.pos.push(x + n[0] * h, y + n[1] * h, z + n[2] * h);
    const m = [n[0] + (u * up * 1.6) / rx, n[1] + (v * up * 1.6) / ry, n[2]], q = Math.hypot(...m); V.nor.push(m[0] / q, m[1] / q, m[2] / q);
    V.uv.push(u, v); V.kind.push(kind);
  };
  put(0, 0);
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2, r = i / rings; put(r * Math.cos(a), r * Math.sin(a)); }
  for (let j = 0; j < segs; j++) V.idx.push(s0, s0 + 1 + j, s0 + 1 + ((j + 1) % segs));
  for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) { const a = s0 + 1 + (i - 1) * segs + j, b = s0 + 1 + (i - 1) * segs + ((j + 1) % segs), c = a + segs, d = b + segs; V.idx.push(a, c, b, b, c, d); }
}
// La truffe : un petit galet triangulaire.
function noseTip(body, V, kind) {
  const s0 = V.pos.length / 3, z0 = body.hit(0, 101.6), R = 8, S = 16;
  for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
    const t = (i / R) * Math.PI, a = (j / S) * Math.PI * 2, y = Math.cos(t), r = Math.sin(t), w = 3.0 + 1.6 * ss(-1, 0.75, y), x = r * Math.cos(a), z = r * Math.sin(a);
    V.pos.push(x * w, 101.9 + y * 2.9, z0 - 0.1 + z * 2.1); const l = Math.hypot(x / w, y / 2.9, z / 2.1); V.nor.push(x / w / l, y / 2.9 / l, z / 2.1 / l); V.uv.push(x, y); V.kind.push(kind);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = s0 + i * S + j, b = s0 + i * S + ((j + 1) % S), c = a + S, d = b + S; V.idx.push(a, b, c, b, d, c); }
}
function faceShape(body, look, G) {
  const V = { pos: [], nor: [], uv: [], kind: [], idx: [] }, e = eyeOf(look, G);
  for (const s of [-1, 1]) patch(body, s * e.x, e.y, e.rx, e.ry, 1.5, 6, 28, s < 0 ? 0 : 1, V);
  patch(body, 0, 96.6, 12, 7.4, 0.2, 5, 24, 2, V);
  noseTip(body, V, 3);
  return floats(V);
}
// Les moustaches : trois traits fins de chaque côté, qui retombent un peu. k : leur longueur (elles poussent avec l'âge).
function whiskerShape(body, k) {
  const pos = [], dir = [], t = [], idx = [], N = 9;
  for (const s of [-1, 1]) for (const [y0, y1, z1, l] of [[100.2, 103.5, 20, 48], [97.4, 97, 22, 49], [94.8, 90.6, 21, 46]]) {
    const x0 = s * 12.5, z0 = body.hit(x0, y0) + 0.2, P = (u) => [x0 + (s * l - x0) * u * k, y0 + ((y1 - y0) * u - 2.6 * u * u + 1.4 * Math.sin(u * 3)) * k, z0 + ((z1 - z0) * u + 5 * Math.sin(u * Math.PI * 0.75)) * k], n = pos.length / 3;
    for (let i = 0; i <= N; i++) { const a = P(i / N), b = P(i / N + 0.02), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; for (const q of [-1, 1]) { pos.push(...a); dir.push(...d); t.push(q, i / N); } }
    for (let i = 0; i < N; i++) { const a = n + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  return floats({ pos, nor: dir, uv: t, idx });
}

// La peau qui se voit encore sous les vêtements.
function bareSkin(idx, hide) { const out = new Uint32Array(idx.length); let n = 0; for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (hide[a] && hide[b] && hide[c]) continue; out[n++] = a; out[n++] = b; out[n++] = c; } return out.slice(0, n); }

// Les derniers résultats, gardés : dix vignettes du même chat ne coûtent pas dix corps. Ce qui est gardé ne sort jamais
// d'ici : on en rend une copie, que le fil peut céder à la page.
const memo = (max) => { const m = new Map(); return (key, make) => { const v = m.get(key) || make(); m.delete(key); m.set(key, v); if (m.size > max) m.delete(m.keys().next().value); return v; }; };
const bodies = memo(12), coats = memo(8);

// La hauteur de sa tête : cheveux et chapeau compris, avec ce qui s'y balance (pompon, antennes, plumet) ; ses oreilles, non :
// un chapeau les couche.
const TALL = ['head', 'x0', 'x1', 'x2'];
function topOf(bones, ...shapes) { const on = new Set(TALL.map((n) => bones.findIndex((b) => b[0] === n))); let y = 150; for (const g of shapes) if (g) for (let i = 0; i < g.pos.length / 3; i++) { const v = g.pos[i * 3 + 1]; if (v > y && v < 260 && on.has(g.skI[i * 4]) && g.skW[i * 4] > 153) y = v; } return y; }

// ---------- Un meuble, un décor, un chat ----------
export const forgePiece = (id) => SHAPES[id]();
export const forgeDecor = (name, ...args) => DECOR[name](...args); // les rideaux, la guirlande, les plantes suspendues… (decor.js)
export const forgeBrush = () => brushStrokes(); // (la touche de pinceau : une image ; il faut un canvas)
// look : son allure ; weight : son poids (0 à 3) ; wear : ce qu'il porte (wearOf, home.js). De quoi le dessiner (catMesh.js).
// h, g : la finesse du corps et du pelage (plus grands : plus simples, assez pour une vignette) ; stage : son étape (0 à 6, stages.js).
// Son corps est le même à toutes les étapes, joues du boss à part : ses os l'étirent (rig.js) ; ses yeux et ses moustaches changent.
export function forgeCat(look, weight = 0, wear = null, { h = 2, g = 1.5 } = {}, stage = null) {
  const G = growOf(stage), jaw = G.jaw, o = outfit(wear), on = wears(o), bare = bareOf(o), shape = JSON.stringify([look.hair, look.ears, look.tail, weight, h, bare, jaw]);
  const body = bodies(shape, () => buildCat(look, { weight, h, bare, jaw })), worn = on ? clothes(body, look, o, weight, G) : null, coat = coatOf(look, weight), head = body.bones.findIndex((b) => b[0] === 'head'), paint = coats(shape + g + JSON.stringify(look), () => paintCoat(body, coat, g));
  return {
    skin: { pos: body.pos.slice(), nor: body.nor.slice(), skI: body.skI.slice(), skW: body.skW.slice(), reg: body.reg.slice(), idx: worn ? bareSkin(body.idx, worn.hide) : body.idx.slice() }, head, top: topOf(body.bones, body, worn && worn.geo, worn && worn.geo.glass), coat: { ...paint, data: paint.data.slice() }, eyes: coat.eyes, nose: coat.nose,
    face: faceShape(body, look, G), whiskers: whiskerShape(body, G.whisk), worn: worn ? { geo: worn.geo, mount: worn.mount, skirt: worn.skirt, stance: worn.stance, toe: worn.toe, open: worn.open, fold: worn.fold, twist: worn.twist } : null,
  };
}
export const FORGE = { piece: forgePiece, decor: forgeDecor, brush: forgeBrush, cat: forgeCat, rug: weaveRug };
