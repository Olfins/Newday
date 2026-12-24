// Les scènes du pomodoro, prêtes pour le studio : sa table et son tapis, ce qu'il tient, les images qui avancent (sa toile,
// son cœur de feutre), et leur lumière. Ce qui bouge : crafts.js ; les formes : bench.js.
import { BASE } from '../grow.js';
import { benchOf, mat, table, TOOLS } from './bench.js';
import { along, edgeOf, HEART, heartAt, PICTURES, STITCHES, TOP } from './crafts.js';
import { drawn, makePiece } from './matter.js';
import { reshape, SOFT } from './soft.js';

const U = 0.02, line = { line: 0.8, lift: 0.05 };
const shade = (h, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
// Sa toile, à ce moment-là : chaque coup en quelques traits de poils, un peu plus clairs ou plus foncés.
function picture(g, w, h, { n = 0, done = 0, part = 0 } = {}, fur = '#D9874A') {
  g.fillStyle = '#FBF5E6'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  PICTURES[n].slice(0, done + 1).forEach((s, i) => {
    const f = i < done ? 1 : part; if (f <= 0) return; const c = s.c === 'fur' ? fur : s.c, N = Math.max(1, Math.round(s.w * 22)), M = 22, pts = Array.from({ length: M + 1 }, (_, k) => along(s.p, (f * k) / M));
    for (let j = 0; j < N; j++) { const o = N > 1 ? (j / (N - 1) - 0.5) * s.w * 0.82 : 0; g.strokeStyle = shade(c, 0.95 + 0.1 * (((j * 7 + i * 3) % 5) / 4)); g.lineWidth = Math.max(1.2, ((s.w * h) / N) * 1.5); g.beginPath(); pts.forEach(([x, y], k) => { const [a, b] = pts[Math.max(0, k - 1)], [d, e] = pts[Math.min(M, k + 1)], l = Math.hypot(d - a, e - b) || 1, X = (x - ((e - b) / l) * o * 0.86) * w, Y = (1 - y - ((d - a) / l) * o) * h; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); }
  });
}
// Le cœur de feutre : sa couleur, et ses points déjà cousus.
const FELTS = ['#C8453B', '#E0B23E', '#5F8F9E', '#D98A9A'];
function felt(g, w, h, { n = 0, stitches = 0 } = {}) {
  const c = FELTS[n % FELTS.length]; g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = shade(c, 0.9 + ((i * 37) % 21) / 100); g.fillRect((i * 53) % w, (i * 97) % h, 2, 2); }
  const at = (f) => { const [x, y] = heartAt(f, 0.78); return [(0.5 + x / HEART.w) * w, (0.5 - y / HEART.h) * h]; }; g.lineCap = 'round';
  for (const [col, lw, dy] of [[shade(c, 0.62), w * 0.042, h * 0.012], ['#FFF6E4', w * 0.034, 0]]) { g.strokeStyle = col; g.lineWidth = lw; for (let i = 0; i < stitches; i++) { const a = at((i + 0.5) / STITCHES), b = at((i + 1.08) / STITCHES); g.beginPath(); g.moveTo(a[0], a[1] + dy); g.lineTo(b[0], b[1] + dy); g.stroke(); } }
}
const PICS = { canvas: [picture, 196, 168], heart: [felt, 132, 122] };
const NEEDS = { ecrire: [], pc: ['laptop'], lire: ['book', 'sheet'], peindre: ['canvas', 'palette', 'brush'], jardiner: ['can', 'leafL', 'leafR', 'stem', 'flower'], coudre: ['heart', 'needle', 'th0', 'th1', 'th2', 'th3'],
  ranger: ['balle', 'toupie', 'cubeJ', 'doudou', 'couvercle'], cubes: ['cube0', 'cube1', 'cube2', 'cube3'], plier: ['couverture'],
  maquette: ['coque', 'mat', 'voiles', 'fanion'] };
// La lueur de l'écran sur son museau, celle de la bougie sur son livre. (sans ombre : elles sont toutes proches ; plus près
// d'un petit chat, elles éclairent moins fort)
const near = (x, y, dz, lin, k) => (e, size, small) => ({ p: [x * small, (TOP + y) * small, e + dz * small].map((v) => v * U * size), lin, k: k * size * size, up: 1.5, down: -1.5, side: 1, range: 6, on: true });
const GLOW = { pc: [near(0, 17, 11, [0.5, 0.78, 1], 0.55)], lire: [near(44, 17, 18, [1, 0.62, 0.28], 0.75)], plier: [near(-44, 13, 20, [1, 0.74, 0.36], 0.6)] };

// weight : son poids (la table recule un peu) ; fur : la couleur de son pelage ; G : ses proportions (grow.js ; tout est à sa mesure).
// Rend { props (cat3d.js), still(shared) : les meubles (o), où (z) et de quelle taille (k), lamps }.
export function sceneOf(id, { weight = 0, fur, G = BASE } = {}) {
  const z = edgeOf(weight), size = G.size, small = G.desk.k, props = {};
  for (const k of NEEDS[id]) { const P = PICS[k], paint = P && ((g, w, h, o) => P[0](g, w, h, o, fur)), soft = SOFT[k] && ((rest, out, o) => reshape(SOFT[k], o, rest, out, U)); props[k] = Object.assign((sh) => makePiece(TOOLS[k](), sh, /^th/.test(k) ? { line: 0 } : { ...line, pic: P ? drawn(P[1], P[2], (g, w, h) => paint(g, w, h)) : null }), { paint, soft }); }
  const still = (shared) => [[mat, 0, 1 + 0.06 * G.desk.big], [table, z, small], [() => benchOf(id), z, small]].map(([f, dz, k]) => { const m = makePiece(f(), shared, line); if (id === 'lire' || id === 'plier') m.u.uGlow.value.set(1, 0.62, 0.24); return { o: { parts: [m], ...m }, z: dz * U * size, k: size * k }; });
  return { props, still, lamps: (GLOW[id] || []).map((f) => f(z, size, small)) };
}
