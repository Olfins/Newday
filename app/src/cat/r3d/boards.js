// Les tableaux de tâches, en volume, et leurs post-it. Accrochés au mur : centrés sur leur place, le mur en z = 0. Leurs mesures
// sont celles de board.js (MODELS). Module pur, sauf ce qui se peint sur une toile (BOARD_ART, notePaint).
import { ball, BRASS, grid, lathe, rbox, slab, tube } from './geo.js';
import { COLS, MODELS, PAPERS, ROWS, SIDE, spotOf } from '../board.js';

const SATIN = { gloss: 0.3 }, LAQUE = { gloss: 0.52 }, METAL = { gloss: 0.75 }, FINE = 0.3; // (glow FINE : trop mince pour porter un trait)
const CHENE = '#D3AC76', HETRE = '#D9B98C', TOMATE = '#D9452F', BLEU = '#35597C', BEURRE = '#EFC75A', CREME = '#F4EAD6';
const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Le contour d'un rectangle aux coins ronds.
function soft(w, h, r, n = 6) { const P = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; P.push([sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)]); } return P; }
// Une surface plate et peinte, de w × h, à la distance z du mur.
function face(B, w, h, r, x, y, z, o) { const P = soft(w, h, r), n = P.length; B.add(grid(n, 3, (u, v) => { const [a, b] = P[Math.round(u * n) % n], q = Math.max(0.0001, 1 - v); return [a * q, b * q, 0]; }, { closeU: true }), { at: [x, y, z], pat: 'image', uv: ([a, b]) => [a / w + 0.5, b / h + 0.5], col: CREME, ...o }); }
// Un cadre d'une seule pièce : sa baguette (large de e, profonde de d) fait le tour d'un rectangle aux coins ronds, et le fil du bois avec elle.
function cadre(B, w, h, e, d, r, o) {
  const P = soft(w, h, r, 7), n = P.length, k = Math.min(e, d) * 0.2, Q = [[0, 0], [0, d - k], [k * 0.3, d - k * 0.3], [k, d], [e - k, d], [e - k * 0.3, d - k * 0.3], [e, d - k], [e, 0.02]], L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
  const q = (i, off) => { const [x, y] = P[i % n], cx = Math.sign(x) * (w / 2 - r), cy = Math.sign(y) * (h / 2 - r), l = Math.hypot(x - cx, y - cy) || 1; return [x - ((x - cx) / l) * off, y - ((y - cy) / l) * off]; };
  const m = Q.length - 1; B.add(grid(n, m, (u, v) => { const [off, z] = Q[Math.round(v * m)]; return [...q(Math.round(u * n), off), z]; }, { seamU: true }), { pat: 'bois', uv: (p, [u, v]) => [L[Math.round(u * n)], Q[Math.round(v * m)][0] + Q[Math.round(v * m)][1]], ...o });
}
// Ce qui tient un post-it, la pointe en (x, y, z).
function punaise(B, x, y, z, col, r = 0.042) { B.add(lathe([[0, 0], [0.35, 0.05], [0.42, 0.5], [0.8, 0.72], [1, 1.02], [0.86, 1.4], [0.5, 1.62], [0, 1.68]].map(([a, b]) => [a * r, b * r]), 12), { at: [x, y, z], rot: [90, 0, 0], col, m: { gloss: 0.5, glow: FINE } }); }
function aimant(B, x, y, z, col, r = 0.058) { B.add(lathe([[0, 0], [1, 0], [1, 0.42], [0.86, 0.62], [0.5, 0.74], [0, 0.78]].map(([a, b]) => [a * r, b * r]), 16), { at: [x, y, z], rot: [90, 0, 0], col, m: { gloss: 0.45, glow: FINE } }); }

// Liège du matin : un cadre de chêne profond, et une marqueterie de trois lièges : un soleil qui se lève.
function liege(B) {
  const { w, h } = MODELS.liege, e = 0.1, d = 0.18;
  B.add(slab(soft(w - 0.06, h - 0.06, 0.1), 0.1, 0.01), { at: [0, 0, 0.055], col: '#8A5F38' }); face(B, w - 2 * e + 0.03, h - 2 * e + 0.03, 0.06, 0, 0, 0.116, { m: { fuzz: 0.55 } });
  cadre(B, w, h, e, d, 0.12, { col: CHENE, m: SATIN });
  // trois punaises d'avance, piquées sur la baguette du bas
  [[0.94, BEURRE], [1.04, TOMATE], [1.14, BLEU]].forEach(([x, c], i) => punaise(B, x, -h / 2 + 0.05 + (i % 2) * 0.012, d - 0.004, c, 0.032));
}
// Page blanche : une tôle laquée aux coins ronds, qui flotte devant un cadre de hêtre ; la traverse du bas fait plumier.
function blanc(B) {
  const { w, h } = MODELS.blanc, e = 0.075, wood = { col: HETRE, pat: 'bois', m: SATIN }, yb = -h / 2 + 0.05;
  cadre(B, w, h, e, 0.13, 0.17, { col: HETRE, m: SATIN }); B.add(slab(soft(w - 0.06, h - 0.06, 0.15), 0.03, 0.006), { at: [0, 0, 0.018], col: '#B7996D', pat: 'bois' });
  B.add(rbox(w - 0.02, 0.1, 0.34, 0.03, [6, 1, 1], 3), { at: [0, yb, 0.17], ...wood }); B.add(rbox(w - 0.06, 0.07, 0.03, 0.012, [6, 1, 1], 2), { at: [0, yb + 0.07, 0.318], ...wood, shade: 0.97 }); // (son rebord retient les feutres)
  const W = w - 0.25, H = h - 0.34, y = 0.085; B.add(slab(soft(W, H, 0.13), 0.05, 0.016), { at: [0, y, 0.088], col: '#EFEDE6', m: LAQUE }); face(B, W - 0.03, H - 0.03, 0.115, 0, y, 0.1142, { m: LAQUE });
  // trois feutres, une brosse, deux aimants d'avance
  const pen = (x, c, r) => B.group({ at: [x, yb + 0.096, 0.2], rot: [0, r, 0] }, () => { B.add(tube([[-0.21, 0, 0], [0.1, 0, 0]], 0.036, 10), { col: '#F3F0E8', m: SATIN }); B.add(tube([[0.09, 0, 0], [0.22, 0, 0]], 0.041, 10), { col: c, m: SATIN }); B.add(tube([[-0.235, 0, 0], [-0.2, 0, 0]], 0.037, 10), { col: c, m: SATIN }); });
  pen(-1.08, BLEU, 4); pen(-0.56, TOMATE, -5); pen(-0.06, '#4F7D5B', 3);
  B.add(rbox(0.44, 0.09, 0.17, 0.03, [2, 1, 1], 3), { at: [0.98, yb + 0.15, 0.19], col: HETRE, pat: 'bois', m: SATIN }); B.add(rbox(0.42, 0.055, 0.155, 0.014, [2, 1, 1], 2), { at: [0.98, yb + 0.08, 0.19], col: '#4A4F58', m: { fuzz: 0.9 } });
  for (const [x, c] of [[0.42, BEURRE], [0.56, BLEU]]) B.add(lathe([[0, 0], [1, 0], [1, 0.42], [0.86, 0.62], [0.5, 0.74], [0, 0.78]].map(([a, b]) => [a * 0.062, b * 0.062]), 16), { at: [x, yb + 0.05, 0.2], col: c, m: { gloss: 0.45 } });
}
export const BOARDS = { liege, blanc };

// ---------- Ce qui se peint : [largeur, hauteur, dessin(g, w, h)] ----------
function lieges(g, w, h) {
  const r = rand(23), grain = (fn, base, dark, light, n, k) => { g.save(); g.beginPath(); fn(); g.clip(); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = (2 + r() * 6) * k; g.fillStyle = r() < 0.5 ? dark : light; g.globalAlpha = 0.16 + r() * 0.34; g.beginPath(); g.ellipse(x, y, a, a * (0.45 + r() * 0.4), r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore(); };
  grain(() => g.rect(0, 0, w, h), '#D6A464', '#A06F38', '#EBC78C', 1900, 1);
  // le soleil : trois demi-ronds de lièges plus ou moins grillés, posés sur le bord du bas
  const cx = w * 0.66, cy = h, arc = (q) => () => g.arc(cx, cy, q * h, 0, 7), line = (q) => { g.strokeStyle = 'rgba(74,44,20,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, q * h, 0, 7); g.stroke(); };
  grain(arc(0.74), '#C48A4C', '#8E5B2B', '#DDAE6E', 1500, 1); grain(arc(0.52), '#A96C38', '#744420', '#C78D55', 1500, 0.9); grain(arc(0.3), '#7C4B29', '#54301A', '#A06A40', 1400, 0.8); for (const q of [0.74, 0.52, 0.3]) line(q);
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(50,26,8,.34)'); s.addColorStop(0.05, 'rgba(50,26,8,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); // l'ombre du cadre
}
function page(g, w, h) { // presque bien effacé : des ronds, une flèche, trois mots fantômes
  g.fillStyle = '#F7F6F1'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; const ink = (c, l, fn) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); fn(); g.stroke(); };
  g.filter = 'blur(6px)'; for (const [x, y, a, b] of [[0.2, 0.3, 90, 24], [0.62, 0.66, 130, 30], [0.84, 0.24, 60, 20]]) { g.fillStyle = 'rgba(92,128,172,.10)'; g.beginPath(); g.ellipse(x * w, y * h, a, b, -0.2, 0, 7); g.fill(); } g.filter = 'none';
  ink('rgba(74,112,160,.20)', 4, () => { g.arc(w * 0.79, h * 0.62, 34, 0.4, 6.2); }); ink('rgba(74,112,160,.17)', 4, () => { g.moveTo(w * 0.5, h * 0.8); g.quadraticCurveTo(w * 0.6, h * 0.88, w * 0.7, h * 0.76); g.lineTo(w * 0.675, h * 0.78); g.moveTo(w * 0.7, h * 0.76); g.lineTo(w * 0.7, h * 0.82); });
  for (const [x, y, n] of [[0.1, 0.5, 5], [0.38, 0.28, 4], [0.1, 0.84, 6]]) ink('rgba(74,112,160,.15)', 3.4, () => { g.moveTo(w * x, h * y); for (let i = 0; i < n; i++) g.bezierCurveTo(w * x + i * 15 + 3, h * y - 18, w * x + i * 15 + 9, h * y + 12, w * x + i * 15 + 15, h * y - 1); });
  const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0.3, 'rgba(255,255,255,0)'); s.addColorStop(0.42, 'rgba(255,255,255,.55)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
}
export const BOARD_ART = { 'board:liege': [520, 360, lieges], 'board:blanc': [560, 360, page] };

// ---------- Les post-it ----------
// Un post-it, droit, son milieu en (0, 0) : collé en haut, il se soulève vers le bas, et un coin du bas encore plus.
const curl = (u, v, side) => { const d = 1 - v, c = (side ? u : 1 - u) * d; return 0.008 + 0.022 * d * d + 0.085 * c ** 2.6; };
const cell = (slot, u, v) => [((slot % COLS) + 0.02 + u * 0.96) / COLS, 1 - (Math.floor(slot / COLS) + 0.02 + (1 - v) * 0.96) / ROWS]; // sa case dans la peinture (notePaint)
function paper(B, n, z, o = {}) { const side = n.pen % 2; B.add(grid(5, 5, (u, v) => [(u - 0.5) * SIDE, (v - 0.5) * SIDE, z + curl(u, v, side)]), { pat: 'image', uv: (p, [u, v]) => (o.blank ? cell(n.slot, 0.04 + u * 0.92, 0.94) : cell(n.slot, u, v)), col: '#FFFFFF', m: { fuzz: 0.25, glow: o.line ? 0 : FINE }, shade: o.shade || 1, at: o.at, rot: o.rot }); }
const HOLD = { punaise: (B, n, z) => punaise(B, 0, SIDE * 0.4, z + 0.006, [TOMATE, BLEU, BEURRE, '#4F7D5B'][n.pen]), aimant: (B, n, z) => aimant(B, 0, SIDE * 0.39, z + 0.008, [BLEU, TOMATE, '#2E2927', BEURRE][n.pen]) };
// Un post-it et ce qui le tient ; more : un petit paquet.
export function note(B, k, n) {
  const M = MODELS[k], up = n.more ? 0.05 : 0;
  if (n.more) for (const [i, a, x] of [[0, 9, 0.02], [1, -7, -0.015], [2, 4, 0.01]]) paper(B, n, i * 0.014, { blank: true, shade: 0.86 + i * 0.04, rot: [0, 0, a], at: [x, -0.01, 0] });
  paper(B, n, up); HOLD[M.hold](B, n, up);
}
// Une patte toute simple, quand il n'y a plus rien à faire.
function patte(B, k) { const o = { col: k === 'blanc' ? '#8FAAC9' : '#7A4A28', m: { glow: FINE } }, M = MODELS[k], [x0, y] = M.paw || [0, M.notes.y]; const pad = (x, v, a, b, r = 0) => B.add(slab(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * TAU; return [a * cos(t), b * sin(t)]; }), 0.006, 0.002, 1), { at: [x0 + x, y + v, M.z - 0.004], rot: [0, 0, r], ...o }); pad(0, -0.1, 0.17, 0.13); pad(-0.2, 0.06, 0.06, 0.085, 22); pad(-0.075, 0.15, 0.062, 0.09, 6); pad(0.075, 0.15, 0.062, 0.09, -6); pad(0.2, 0.06, 0.06, 0.085, -22); }
// Tous les post-it posés, d'un seul morceau.
export function notes(B, k, list) { if (!list.length) { patte(B, k); return; } for (const n of list) { const [x, y] = spotOf(k, n); B.group({ at: [x, y, MODELS[k].z], rot: [0, 0, n.tilt] }, () => note(B, k, n)); } }
// Leur papier : une case par place ; de l'écriture qu'on devine (le texte se lit dans la vue en grand), ou « +4 ».
export const NOTE_ART = [384, 288];
export const notePaint = (list) => (g, w, h) => {
  const c = w / COLS;
  for (const n of list) {
    const x = (n.slot % COLS) * c, y = Math.floor(n.slot / COLS) * c, r = rand(77 + n.pen * 13 + n.paper); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, c, c); g.clip(); g.fillStyle = PAPERS[n.paper]; g.fillRect(0, 0, c, c);
    const s = g.createLinearGradient(0, 0, 0, c); s.addColorStop(0, 'rgba(70,45,20,.13)'); s.addColorStop(0.2, 'rgba(70,45,20,.02)'); s.addColorStop(0.75, 'rgba(255,255,255,.18)'); s.addColorStop(1, 'rgba(255,255,255,.34)'); g.fillStyle = s; g.fillRect(0, 0, c, c);
    if (n.more) { g.fillStyle = '#3B332E'; g.font = '700 ' + Math.round(c * (n.more > 9 ? 0.44 : 0.54)) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + Math.min(99, n.more), c / 2, c * 0.58); } else {
      g.strokeStyle = 'rgba(52,44,40,.74)'; g.lineWidth = c * 0.046; g.lineCap = g.lineJoin = 'round'; const rows = 2 + (n.pen % 2);
      for (let i = 0; i < rows; i++) { const Y = c * (0.42 + i * 0.185), L = c * (i === rows - 1 ? 0.3 + r() * 0.18 : 0.6 + r() * 0.12), X = c * 0.15, f = r() * 6; g.beginPath(); for (let q = 0; q <= L; q += 2) { const y2 = Y + c * 0.03 * Math.sin(q / (c * 0.022) + f) * (0.55 + 0.45 * Math.sin(q / (c * 0.07) + f * 2)); if (q) g.lineTo(X + q, y2); else g.moveTo(X, y2); } g.stroke(); } }
    g.restore();
  }
};
