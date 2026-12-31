// La laine de chaque nouveau tapis : son dessin (rugDesigns.js) peint sur une toile, puis tissé point par point selon sa matière.
// Rend une image de nombres { data, width, height } : la couleur, et dans la quatrième case la hauteur du fil, que la lumière suit
// (matter.js, makeRug). Sans Three.js : elle se peint à part, sans faire attendre la page (forge.js).
import { RUGS } from '../home.js';
import { designOf, hasDesign } from '../rugDesigns.js';
import { edgeOf, matOf } from '../rugs.js';
import { rugVolume } from './rugShape.js';

const sheet = (w, h) => { const c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, fr = (v) => v - Math.floor(v);
// Un hasard fixe par case, et le même adouci.
const h2 = (i, j) => { let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };

// Chaque matière : (x, y : la place en unités ; q : le relief du dessin) → [la clarté du fil, sa hauteur].
const WEAVE = {
  // la laine rase : un velours dense, à peine moucheté
  ras: (x, y, q) => { const n = h2(x * 62, y * 62), m = soft(x * 9, y * 9), v = soft(x * 1.7 + 5, y * 1.7); return [(0.9 + 0.13 * n) * (0.95 + 0.1 * m) * (0.95 + 0.1 * v) * (0.72 + 0.28 * q), q * (0.62 + 0.3 * n)]; },
  // le relief sculpté : le même velours, creusé
  sculpte: (x, y, q) => { const n = h2(x * 58, y * 58), m = soft(x * 8, y * 8); return [(0.92 + 0.1 * n) * (0.96 + 0.08 * m) * (0.64 + 0.36 * ss(0, 0.75, q)), 0.08 + 0.8 * q + 0.1 * n]; },
  // le tissage plat : des côtes serrées, un fil parfois plus épais
  plat: (x, y) => { const r = y * 21, j = Math.floor(r), c = Math.sin(fr(r) * Math.PI), k = fr(x * 13 + (j % 2) * 0.5), s = Math.sin(k * Math.PI), n = soft(x * 5, j * 7.3); return [(0.8 + 0.22 * c) * (0.93 + 0.1 * s) * (0.92 + 0.14 * n), 0.25 + 0.5 * c * (0.55 + 0.45 * s)]; },
  // le jute tressé en chevrons : des nattes côte à côte, chacune ses brins
  jute: (x, y) => { const W = 0.3, a = y / W, j = Math.floor(a), f = fr(a), side = f < 0.5 ? 1 : -1, g = Math.abs(f - 0.5) * 2, s = x / 0.2 + g * 0.85 + (j % 2) * 0.5, i = Math.floor(s), k = fr(s), body = Math.sin(k * Math.PI) ** 0.7 * Math.sqrt(Math.max(0, 1 - Math.max(0, g - 0.45) ** 2 * 2.6)), hair = h2(x * 90 + side * y * 40, y * 90), n = h2(i + j * 17, j * 3 + side); return [(0.42 + 0.62 * body) * (0.84 + 0.26 * n) * (0.93 + 0.12 * hair), 0.1 + 0.85 * body]; },
  // le sisal : de petites côtes en biais, sèches et nettes
  sisal: (x, y) => { const a = (x + y) * 11, b = (x - y) * 11, c = Math.sin(fr(a) * Math.PI), e = Math.sin(fr(b) * Math.PI), over = (Math.floor(a) + Math.floor(b)) & 1, k = over ? c : e, n = h2(Math.floor(a) + 40 * over, Math.floor(b) * 3), m = soft(x * 2.4, y * 2.4); return [(0.7 + 0.34 * k) * (0.88 + 0.2 * n) * (0.94 + 0.1 * m), 0.15 + 0.75 * k]; },
  // les longs poils : des mèches au hasard, chacune sa hauteur (la quatrième case dit jusqu'où monte ce poil)
  long: (x, y) => { const G = 27, X = x * G, Y = y * G, i0 = Math.floor(X), j0 = Math.floor(Y); let top = 0, id = 0; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const a = h2(i, j), b = h2(i + 91, j + 17), dx = X - i - 0.15 - 0.7 * a, dy = Y - j - 0.15 - 0.7 * b, e = 1 - Math.hypot(dx, dy) / 0.92, v = e * (0.62 + 0.55 * h2(i + 7, j + 53)); if (v > top) { top = v; id = h2(i + 31, j + 11); } } const clump = soft(x * 4.2, y * 4.2); return [(0.86 + 0.22 * id) * (0.86 + 0.24 * clump), Math.min(1, top * 1.35) * (0.72 + 0.34 * clump)]; },
};
const path = (g, P, shut) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (shut) g.closePath(); };
export function paintRug(kind) {
  const r = RUGS[kind], D = designOf(kind, r.w, r.d), K = r.w > 4.5 ? 104 : 128, W = Math.round(r.w * K), H = Math.round(r.d * K), weave = WEAVE[r.mat];
  const paint = (relief) => {
    const c = sheet(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = relief ? '#FFF' : D.base; g.fillRect(0, 0, W, H); g.setTransform(W / r.w, 0, 0, H / r.d, W / 2, H / 2); g.lineJoin = 'miter'; g.lineCap = 'round';
    for (const o of D.over) { if (o.flat || (relief && o.h == null)) continue; const c2 = relief ? `rgb(${o.h * 255},${o.h * 255},${o.h * 255})` : o.c; g.globalAlpha = o.o ?? 1; if (o.p) { path(g, o.p, true); g.fillStyle = c2; g.fill(); } else { path(g, o.l, o.shut); g.strokeStyle = c2; g.lineWidth = o.w; g.stroke(); } }
    return g.getImageData(0, 0, W, H).data;
  };
  const warm = r.tints ? [0.95, 1, 1.12] : [0.8, 1.05, 1.4], col = paint(false), rel = D.over.some((o) => o.h != null) ? paint(true) : null, out = new Uint8Array(W * H * 4);
  // la première ligne de l'image est celle du bord vers nous
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (y * W + x) * 4, b = ((H - 1 - y) * W + x) * 4, u = (x + 0.5) / K, t = (y + 0.5) / K, q = D.relief ? D.relief(u - r.w / 2, t - r.d / 2) : rel ? rel[a] / 255 : 1, [m, h] = weave(u, t, q);
    // (au bord, les longs poils se couchent : il n'a pas l'air coupé aux ciseaux)
    const edge = r.mat === 'long' ? ss(0, 0.2, -edgeOf(kind, u - r.w / 2, t - r.d / 2) + 0.05) : 1;
    for (let k = 0; k < 3; k++) out[b + k] = Math.min(255, col[a + k] * (m < 1 ? m ** warm[k] : m)); // (un creux est chaud, jamais gris)
     out[b + 3] = Math.max(0, Math.min(255, h * edge * 255));
  }
  return { data: out, width: W, height: H };
}
// Tout ce qui se calcule pour un tapis, d'un coup : son volume et sa laine (les quatre premiers gardent leur peinture d'avant, paper.js).
export const weaveRug = (kind) => ({ volume: rugVolume(kind), paint: hasDesign(kind) ? paintRug(kind) : null, mat: matOf(kind) });
