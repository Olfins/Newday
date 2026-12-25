// Les scènes du pomodoro, prêtes pour le studio : sa table et son tapis, ce qu'il tient, les images qui avancent (sa toile,
// son cœur de feutre), et leur lumière. Ce qui bouge : crafts.js ; les formes : bench.js.
import { BASE } from '../grow.js';
import { benchOf, mat, table, TOOLS } from './bench.js';
import { along, DEAL, DIARY, edgeOf, HEART, heartAt, PICTURES, rowAt, SCREEN, SEAL, SIGN, STITCHES, TOP, WRITE } from './crafts.js';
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
// Les deux pages de son agenda : à gauche le mois, à droite sa journée, ligne après ligne (une case, un dessin, des mots).
const DAY = [['#D9774A', (g) => { g.beginPath(); g.ellipse(-2, 0, 7, 4.6, 0, 0, 7); g.moveTo(3, 0); g.lineTo(9, -5); g.lineTo(9, 5); g.fill(); }], ['#5C78A8', (g) => { g.beginPath(); g.arc(0, 0, 7, 0.6, 4.4); g.arc(3.4, -2.4, 5.8, 3.9, 1.1, true); g.fill(); }], ['#C9503D', (g) => { g.beginPath(); g.arc(-3, -2, 4, 0, 7); g.arc(3, -2, 4, 0, 7); g.moveTo(-6.6, 0); g.lineTo(0, 8); g.lineTo(6.6, 0); g.fill(); }], ['#5F9159', (g) => { g.beginPath(); g.arc(0, 0, 6.4, 0, 7); g.fill(); }]];
function plan(g, w, h, { done = 0, part = 0 } = {}) {
  const S = DIARY.w / 15, D = DIARY.d / 20, X = (x) => (0.5 + x / 30) * w, Y = (z) => (0.5 - z / 20) * h, k = w / 264; g.fillStyle = '#FBF5E6'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#C9503D'; g.fillRect(X(-13.6), Y(8.9), X(-1.8) - X(-13.6), 15 * k); g.fillStyle = '#4C97A0'; g.fillRect(X(2), Y(9.1), X(13.6) - X(2), 7 * k);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const x = X(-12.6 + 2.05 * i), y = Y(5.2 - 2.9 * r), q = r * 6 + i; g.strokeStyle = '#CDBF9F'; g.lineWidth = 1.6 * k; g.strokeRect(x - 6.5 * k, y - 9 * k, 13 * k, 18 * k); if (q < 13) { g.strokeStyle = '#8A7C68'; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(x - 4 * k, y - 5 * k); g.lineTo(x + 4 * k, y + 5 * k); g.stroke(); } else if (q === 13 || q === 21) { g.fillStyle = q === 13 ? '#E3AE38' : '#D98A9A'; g.beginPath(); g.arc(x, y, 5.4 * k, 0, 7); g.fill(); } }
  for (let r = 0; r < 4; r++) {
    const y = Y(rowAt(r) / D); g.strokeStyle = '#E2D6BB'; g.lineWidth = 1.4 * k; g.beginPath(); g.moveTo(X(1.8), y + 14 * k); g.lineTo(X(13.8), y + 14 * k); g.stroke(); const f = r < done ? 1 : r === done ? part : 0; if (f <= 0) continue;
    const [col, sign] = DAY[r]; g.save(); g.translate(X(2.9), y); g.scale(1.25 * k * Math.min(1, f * 5), 1.25 * k * Math.min(1, f * 5)); g.fillStyle = col; sign(g); g.restore(); g.strokeStyle = '#3B4F74'; g.lineWidth = 3.4 * k; g.beginPath(); const [x0, x1] = [X(WRITE[0] / S), X(WRITE[1] / S - (r % 2) * 1.6)], M = 40; for (let i = 0; i <= M * f; i++) { const u = i / M, x = x0 + (x1 - x0) * u, gap = Math.sin(u * 19 + r * 2) > 0.93; if (!i || gap) g.moveTo(x, y); else g.lineTo(x, y + 4.4 * k * Math.sin(u * 46 + r) * (0.6 + 0.4 * Math.sin(u * 13 + r))); } g.stroke();
  }
}
// Son contrat : ses articles, puis sa signature (ink : où elle en est) et son cachet (seal).
function deal(g, w, h, { ink = 0, seal = 0 } = {}) {
  const X = (x) => (0.5 + x / DEAL.w) * w, Y = (z) => (0.5 - z / DEAL.d) * h, k = w / 144; g.fillStyle = '#FBF5E6'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#C99A3E'; g.lineWidth = 1.6 * k; g.strokeRect(6 * k, 6 * k, w - 12 * k, h - 12 * k);
  const paws = (x, y, r, col) => { g.fillStyle = col; for (const [a, b, q] of [[0, 0.42, 1], [-1.12, -0.45, 0.42], [-0.42, -1.05, 0.42], [0.42, -1.05, 0.42], [1.12, -0.45, 0.42]]) { g.beginPath(); g.arc(x + a * r, y + b * r, q * r, 0, 7); g.fill(); } }; paws(X(0), Y(8.6), 6 * k, '#7E3650');
  const bar = (x0, x1, z, col, lw) => { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); g.moveTo(X(x0), Y(z)); g.lineTo(X(x1), Y(z)); g.stroke(); }; bar(-4, 4, 6.4, '#7E3650', 4.4); [[-7, 7], [-7, 6.2], [-7, 3.4]].forEach(([a, b], i) => bar(a, b, 4.6 - 1.2 * i, '#8F8778', 2.6)); [[-7, 7], [-7, 4.8]].forEach(([a, b], i) => bar(a, b, -7.9 - 1.2 * i, '#8F8778', 2.6)); bar(-8, 1, -3.6, '#D8CBAE', 1.4);
  if (ink > 0) { g.strokeStyle = '#2C3E73'; g.lineWidth = 4 * k; g.beginPath(); for (let i = 0; i <= 90; i++) { const [x, z] = along(SIGN, (ink * i) / 90); if (i) g.lineTo(X(x), Y(z)); else g.moveTo(X(x), Y(z)); } g.stroke(); }
  if (seal) { const x = X(SEAL[0]), y = Y(SEAL[1]), r = (3.5 / DEAL.w) * w; g.strokeStyle = '#B4312C'; g.lineWidth = 3.4 * k; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); paws(x, y, r * 0.44, '#B4312C'); }
}
// L'écran de sa visioconférence : au repos, une patte et le bouton pour se connecter ; puis ses quatre collègues, chacun dans sa case.
const GUESTS = [{ fur: '#8D97A6', in: '#C9A7AE', back: '#D9B27A', eye: '#E9C65A', wear: 'lunettes' }, { fur: '#F3E9DA', in: '#EDB3B3', back: '#5C8FA8', eye: '#6FA9C9', wear: 'noeud' }, { fur: '#4A4452', in: '#A9808A', back: '#8FB08A', eye: '#B9D46A', wear: 'cravate' }, { fur: '#E59A55', in: '#F0C0A8', back: '#8C76A8', eye: '#8CC27A', wear: 'casque' }];
function guest(g, r, { fur, in: ear, eye, wear }, mood, beat, i) {
  const ink = '#2E1F24', dot = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * r, y * r, a * r, b * r, 0, 0, 7); g.fill(); }, line = (P, c, lw) => { g.strokeStyle = c; g.lineWidth = lw * r; g.beginPath(); P.forEach(([x, y], k) => (k ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r))); g.stroke(); }, arch = (x, y, a, up, lw = 0.1) => { g.strokeStyle = ink; g.lineWidth = lw * r; g.beginPath(); g.ellipse(x * r, y * r, a * r, a * r * 0.9, 0, up ? Math.PI * 1.08 : 0.08 * Math.PI, up ? Math.PI * 1.92 : Math.PI * 0.92); g.stroke(); };
  const soft = shade(fur, 1.12), tri = (s, k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(s * 0.86 * r, -0.3 * r); g.lineTo(s * (0.8 + 0.02 * k) * r, -1.22 * k * r); g.lineTo(s * 0.18 * r, -0.72 * r); g.closePath(); g.fill(); }; g.lineCap = g.lineJoin = 'round';
  dot(0, 1.42, 0.92, 0.66, shade(fur, 0.86)); dot(0, 1.4, 0.4, 0.5, soft); for (const s of [-1, 1]) { tri(s, 1, fur); g.save(); g.translate(s * 0.13 * r, -0.12 * r); g.scale(0.72, 0.72); tri(s, 1, ear); g.restore(); } dot(0, 0, 1.06, 0.86, fur); dot(0, 0.36, 0.5, 0.36, shade(fur, 1.18));
  if (wear === 'casque') { g.strokeStyle = ink; g.lineWidth = 0.16 * r; g.beginPath(); g.ellipse(0, -0.05 * r, 1.04 * r, 0.98 * r, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); for (const s of [-1, 1]) dot(s * 1.04, 0.02, 0.17, 0.27, '#C9503D'); line([[-1.02, 0.2], [-0.72, 0.62], [-0.4, 0.62]], ink, 0.07); }
  const happy = mood === 'rit' || mood === 'salut', shut = mood === 'dort' || mood === 'dors'; for (const s of [-1, 1]) { const x = s * 0.46; if (happy) arch(x, 0.02, 0.19, true); else if (shut) arch(x, -0.1, 0.19, false); else { const k = mood === 'oh' ? 1.28 : 1; dot(x, -0.06, 0.215 * k, 0.27 * k, ink); dot(x, -0.06, 0.18 * k, 0.235 * k, eye); dot(x, -0.05, 0.115, 0.2 * k, ink); dot(x - 0.06, -0.16, 0.055, 0.07, '#FFFFFF'); } }
  dot(0, 0.2, 0.09, 0.06, '#D98080'); if (mood === 'rit' || (mood === 'parle' && beat % 2)) { dot(0, 0.44, 0.19, mood === 'rit' ? 0.17 : 0.13, ink); dot(0, 0.5, 0.12, 0.07, '#E0787C'); } else if (mood === 'oh') dot(0, 0.46, 0.1, 0.12, ink); else for (const s of [-1, 1]) arch(s * 0.12, 0.28, 0.12, false, 0.07);
  if (wear === 'lunettes') { g.strokeStyle = '#3A2C46'; g.lineWidth = 0.075 * r; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.46 * r, -0.05 * r, 0.34 * r, 0.34 * r, 0, 0, 7); g.stroke(); } line([[-0.12, -0.08], [0.12, -0.08]], '#3A2C46', 0.075); } if (wear === 'noeud') { for (const s of [-1, 1]) dot(-0.72 + s * 0.2, -0.76, 0.2, 0.15, '#D5587C'); dot(-0.72, -0.76, 0.09, 0.1, '#A83A5C'); } if (wear === 'cravate') { line([[-0.24, 0.98], [0, 1.06], [0.24, 0.98]], '#F3EEE4', 0.13); g.fillStyle = '#C9503D'; g.beginPath(); g.moveTo(-0.11 * r, 1.02 * r); g.lineTo(0.11 * r, 1.02 * r); g.lineTo(0.17 * r, 1.7 * r); g.lineTo(-0.17 * r, 1.7 * r); g.fill(); }
  if (mood === 'salut') { const a = (beat + i) % 2 ? 0.16 : -0.1; dot(0.92 + a, 0.62, 0.27, 0.3, shade(fur, 0.94)); for (const q of [-0.13, 0.03, 0.19]) dot(0.9 + a + q, 0.4, 0.075, 0.09, soft); } if (mood === 'dort') for (const [x, y, k] of [[0.98, -0.62, 0.2], [1.24, -0.98, 0.14]]) line([[x - k, y - k], [x + k, y - k], [x - k, y + k], [x + k, y + k]], '#FFF6E4', 0.07);
}
function call(g, w, h, { here = [0, 0, 0, 0], mood = [], beat = 0 } = {}) {
  const pill = (x, y, a, b, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + a, y, x + a, y + b, r); g.arcTo(x + a, y + b, x, y + b, r); g.arcTo(x, y + b, x, y, r); g.arcTo(x, y, x + a, y, r); g.closePath(); }; g.fillStyle = '#25384C'; g.fillRect(0, 0, w, h);
  if (here.some((v) => v < 1)) { g.fillStyle = '#41607C'; for (const [a, b, q] of [[0, 0.42, 1], [-1.12, -0.45, 0.42], [-0.42, -1.05, 0.42], [0.42, -1.05, 0.42], [1.12, -0.45, 0.42]]) { g.beginPath(); g.arc(w * 0.6 + a * h * 0.2, h * 0.47 + b * h * 0.2, q * h * 0.2, 0, 7); g.fill(); } g.fillStyle = '#5FB36A'; pill(w * 0.07, h * 0.46, w * 0.2, h * 0.18, h * 0.09); g.fill(); g.fillStyle = '#F7FBF2'; g.beginPath(); g.moveTo(w * 0.15, h * 0.5); g.lineTo(w * 0.2, h * 0.55); g.lineTo(w * 0.15, h * 0.6); g.fill(); }
  here.forEach((k, i) => { if (k <= 0) return; const m = h * 0.03, a = (w - 3 * m) / 2, b = (h - 3 * m) / 2, x = m + (i % 2) * (a + m), y = m + (i > 1 ? 1 : 0) * (b + m); g.save(); g.translate(x + a / 2, y + b / 2); g.scale(k, k); g.fillStyle = GUESTS[i].back; pill(-a / 2, -b / 2, a, b, h * 0.05); g.fill(); if (mood[i] === 'parle') { g.strokeStyle = '#FFE08A'; g.lineWidth = h * 0.028; g.stroke(); } g.save(); g.clip(); g.translate(0, b * (0.06 + (mood[i] === 'rit' && (beat + i) % 2 ? -0.05 : 0) + (mood[i] === 'dort' ? 0.07 : 0))); if (mood[i] === 'dort') g.rotate(0.16); guest(g, b * 0.36, GUESTS[i], mood[i], beat, i); g.restore(); g.restore(); });
}
const PICS = { ecran: [call, 264, 187], liasse: [deal, 144, 179], signes: [deal, 144, 179], contrat: [deal, 144, 179], canvas: [picture, 196, 168], heart: [felt, 132, 122], agenda: [plan, 288, 176], feuillet: [plan, 288, 176] };
const NEEDS = { ecrire: [], pc: ['laptop'], lire: ['book', 'sheet'], peindre: ['canvas', 'palette', 'brush'], jardiner: ['can', 'leafL', 'leafR', 'stem', 'flower'], coudre: ['heart', 'needle', 'th0', 'th1', 'th2', 'th3'],
  ranger: ['balle', 'toupie', 'cubeJ', 'doudou', 'couvercle'], cubes: ['cube0', 'cube1', 'cube2', 'cube3'], plier: ['couverture'],
  maquette: ['coque', 'mat', 'voiles', 'fanion'], agenda: ['agenda', 'feuillet', 'stylo', 'billet'], appel: ['socle', 'combine', 'cordon'],
  comptes: ['bourse', 'calc', 'patte', 'piece0', 'piece1', 'piece2', 'piece3', 'piece4'],
  signer: ['liasse', 'signes', 'contrat', 'plume', 'tampon'], visio: ['ecran', 'tasse'],
  echecs: ['echiquier', 'cavalier', 'dame', 'pion', 'roi'] };
// La lueur de l'écran sur son museau, celle de la bougie sur son livre. (sans ombre : elles sont toutes proches ; plus près
// d'un petit chat, elles éclairent moins fort)
const near = (x, y, dz, lin, k) => (e, size, small) => ({ p: [x * small, (TOP + y) * small, e + dz * small].map((v) => v * U * size), lin, k: k * size * size, up: 1.5, down: -1.5, side: 1, range: 6, on: true });
const GLOW = { pc: [near(0, 17, 11, [0.5, 0.78, 1], 0.55)], lire: [near(44, 17, 18, [1, 0.62, 0.28], 0.75)], plier: [near(-44, 13, 20, [1, 0.74, 0.36], 0.6)], signer: [near(40, 12, 14, [1, 0.84, 0.56], 0.5)],
  visio: [near(22, 14, 12, [0.6, 0.82, 1], 0.4)] };

// weight : son poids (la table recule un peu) ; fur : la couleur de son pelage ; G : ses proportions (grow.js ; tout est à sa mesure).
// Rend { props (cat3d.js), still(shared) : les meubles (o), où (z) et de quelle taille (k), lamps }.
export function sceneOf(id, { weight = 0, fur, G = BASE } = {}) {
  const z = edgeOf(weight), size = G.size, small = G.desk.k, props = {};
  for (const k of NEEDS[id]) { const P = PICS[k], paint = P && ((g, w, h, o) => P[0](g, w, h, o, fur)), soft = SOFT[k] && ((rest, out, o) => reshape(SOFT[k], o, rest, out, U)); props[k] = Object.assign((sh) => makePiece(TOOLS[k](), sh, /^th|cordon/.test(k) ? { line: 0 } : { ...line, pic: P ? drawn(P[1], P[2], (g, w, h) => paint(g, w, h)) : null }), { paint, soft }); }
  const still = (shared) => [[mat, 0, 1 + 0.06 * G.desk.big], [table, z, small], [() => benchOf(id), z, small]].map(([f, dz, k]) => { const m = makePiece(f(), shared, line); if (/lire|plier|signer/.test(id)) m.u.uGlow.value.set(1, 0.62, 0.24); return { o: { parts: [m], ...m }, z: dz * U * size, k: size * k }; });
  return { props, still, lamps: (GLOW[id] || []).map((f) => f(z, size, small)) };
}
