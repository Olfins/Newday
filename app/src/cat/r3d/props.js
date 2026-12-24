// Ce que le chat tient (sa tasse, son crayon, sa page) et ce qui traîne quand son poil n'est plus brossé (une boule de
// poils). Mesures : celles de la pièce. Module pur, sauf ink : la page écrite, peinte sur une toile.
import { ball, builder, lathe, puff, rbox, slab, tube } from './geo.js';

const ENAMEL = { gloss: 0.5 };
// La tasse : posée en son milieu, l'anse vers la droite ; une petite patte peinte devant.
export const mug = () => { const B = builder(); mugIn(B); return B.out(); };
export function mugIn(B) {
  const o = { col: '#B8554A', m: ENAMEL }, h = -0.125;
  B.add(lathe([[0, 0], [0.088, 0], [0.104, 0.008], [0.113, 0.03], [0.126, 0.19], [0.131, 0.238], [0.127, 0.25], [0.119, 0.247], [0.114, 0.22], [0.109, 0.2]], 30), { at: [0, h, 0], ...o });
  B.add(lathe([[0.112, 0.2], [0.06, 0.203], [0, 0.204]], 24), { at: [0, h, 0], col: '#4A2A1B', m: { gloss: 0.4 } });
  B.add(tube(Array.from({ length: 11 }, (_, i) => { const a = -1.25 + (i / 10) * 2.5; return [0.105 + 0.088 * Math.cos(a), 0.135 + 0.072 * Math.sin(a), 0]; }), 0.017, 8), { at: [0, h, 0], ...o, shade: 0.94 });
  B.group({ at: [0, h + 0.118, 0.1185], rot: [-5, 0, 0] }, () => { const c = { col: '#F0E2C6', m: ENAMEL }; B.add(ball(0.03, 10, 0.86), { at: [0, -0.014, 0], scale: [1, 1, 0.28], ...c }); for (const [x, y] of [[-0.033, 0.012], [-0.012, 0.03], [0.012, 0.03], [0.033, 0.012]]) B.add(ball(0.0115, 8), { at: [x, y, -0.001], scale: [1, 1.2, 0.4], ...c }); });
}
// Le crayon, debout sur sa pointe.
export function pen() {
  const B = builder(), K = 1.35, G = B.add; B.add = (g, o) => G(g, { ...o, scale: [1.15, K, 1.15] }); B.add(lathe([[0, 0], [0.007, 0.014], [0.0085, 0.02]], 8), { col: '#2C2328' }); B.add(lathe([[0.0085, 0.02], [0.02, 0.062]], 8), { col: '#E3C08F', m: { fuzz: 0.2 } });
  B.add(lathe([[0.02, 0.062], [0.0215, 0.068], [0.0215, 0.33], [0.02, 0.334]], 8), { col: '#D69A2E', m: { gloss: 0.3 } }); B.add(lathe([[0.0215, 0.332], [0.0225, 0.337], [0.0225, 0.358], [0.0215, 0.362]], 10), { col: '#B9A27A', m: { gloss: 0.7 } }); B.add(lathe([[0.02, 0.36], [0.0205, 0.386], [0.015, 0.398], [0, 0.401]], 10), { col: '#C96A66', m: { fuzz: 0.3 } });
  return B.out();
}
// Le carnet ouvert, à plat : la page où il écrit (uv : l'image de ink), et quelques feuilles dessous.
export const PAGE = [0.66, 0.56];
export function page() {
  const [w, d] = PAGE, B = builder(), leaf = (dx, dz, a, y, shade) => B.add(rbox(w, 0.008, d, 0.003, [6, 1, 1], 1), { at: [dx, y, dz], rot: [0, a, 0], col: '#F3EAD4', shade });
  leaf(0.012, -0.01, 2.2, 0.004, 0.9); leaf(-0.008, 0.006, -1.4, 0.011, 0.95);
  B.add({ P: [-w / 2, 0, d / 2, w / 2, 0, d / 2, w / 2, 0, -d / 2, -w / 2, 0, -d / 2], I: [0, 1, 2, 0, 2, 3], UV: [0, 0, 1, 0, 1, 1, 0, 1] }, { at: [0, 0.0165, 0], rot: [0, 180, 0], col: '#F6EEDB', pat: 'image', uv: (p, s) => s });
  return B.out();
}
// Un coussin de sol, posé à plat (0,22 de haut) : petit, il s'assoit dessus pour arriver à la table. i : lequel de la pile.
export const CUSHIONS = 4, COLORS = ['#A8483C', '#6E8A7C', '#C99A3E', '#5B7F92'];
export function cushion(i = 0) {
  const B = builder(), w = 1.12, d = 1.16, h = 0.22, col = COLORS[i % COLORS.length], m = { fuzz: 0.7 }, r = 0.1, X = w / 2 - r, Z = d / 2 - r;
  B.add(rbox(w - 0.02, h, d - 0.02, r, [6, 2, 6], 4), { at: [0, h / 2, 0], col, m });
  const ring = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let j = 0; j <= 5; j++) { const a = ((a0 + j * 18) * Math.PI) / 180; ring.push([sx * X + r * Math.cos(a), h / 2, sz * Z + r * Math.sin(a)]); }
  B.add(tube(ring, 0.014, 6, true), { col, shade: 0.72, m }); B.add(ball(0.035, 10, 0.45), { at: [0, h - 0.004, 0], col, shade: 0.72, m }); return B.out();
}
// Ce qui est écrit : rows lignes (la dernière en cours), d'une écriture qui change à chaque page (n).
export function ink(g, w, h, { n = 0, rows = 0 } = {}) {
  g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(178,86,74,0.55)'; g.fillRect(w * 0.115, 0, 1.6, h); g.lineCap = g.lineJoin = 'round';
  for (let r = 0; r < 7; r++) { const y = h * (0.17 + r * 0.125); g.strokeStyle = 'rgba(96,120,150,0.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(w * 0.05, y + 4); g.lineTo(w * 0.95, y + 4); g.stroke(); }
  let s = 11 + n * 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let r = 0; r < Math.ceil(rows); r++) {
    const y = h * (0.17 + r * 0.125), x0 = w * 0.16, x1 = x0 + w * (r === 5 ? 0.45 : 0.74) , end = x0 + (x1 - x0) * Math.min(1, rows - r); let x = x0, word = 0; g.strokeStyle = 'rgba(52,62,104,0.92)'; g.lineWidth = 1.9; g.beginPath(); g.moveTo(x, y);
    while (x < end) { if (word <= 0) { word = 16 + rnd() * 34; x += 7; g.moveTo(x, y); } const d = 3 + rnd() * 2.4, up = rnd() < 0.18 ? 11 : 4.6 + rnd() * 2; g.quadraticCurveTo(x + d * 0.3, y - up, x + d, y - rnd() * 1.4); x += d; word -= d; } g.stroke();
  }
}
// Une boule de poils, de la couleur du pelage (tint).
export function furball(seed = 1) {
  const B = builder(), R = 0.09; let s = seed * 31 + 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  B.add(ball(R, 14), { at: [0, R * 0.8, 0], col: 'tint', shade: 0.92, m: { fuzz: 1 }, def: [(p) => { const k = 1 + 0.13 * Math.sin(p[0] * 61 + seed) * Math.sin(p[1] * 57 + 2) + 0.09 * Math.sin(p[2] * 83 + p[0] * 40); p[0] *= k; p[1] *= k * 0.86; p[2] *= k; }] });
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, b = 0.3 + r() * 1.1, c = r() * 6.28, q = (t) => { const e = a + t * 1.3, f = b + 0.35 * Math.sin(t * 2 + c), d = R * (0.98 + 0.42 * t * t); return [d * Math.sin(f) * Math.cos(e), R * 0.8 + d * Math.cos(f) * 0.8, d * Math.sin(f) * Math.sin(e)]; }; B.add(tube(Array.from({ length: 7 }, (_, k) => q(k / 6)), (t) => 0.006 * (1 - 0.75 * t), 4), { col: 'tint', shade: 0.62 + r() * 0.3, m: { fuzz: 0.8 } }); }
  return B.out();
}
