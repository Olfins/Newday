// Les tracés du vitrail : les fleurs de la semaine et la rosace du mois. Module pur (des nombres et du texte SVG), testé dans
// scripts/univers.test.mjs. Les mesures viennent des maquettes.
import { dayPc, liveHabits } from '../pause.js';

const UP = -Math.PI / 2;
export const pt = (r, a) => (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2);

// ---- La fleur d'un jour ----
export const MOST = 8; // au-delà, les pétales ne se liraient plus : ils se remplissent en proportion
// Un pétale par habitude active ce jour-là. n : les habitudes actives ; done : celles qui sont faites.
export function flowerOf(n, done) {
  if (!(n > 0)) return { petals: 0, lit: 0, full: false };
  const petals = Math.min(MOST, n), d = Math.max(0, Math.min(n, done));
  // rien de fait ne s'allume pas, et tout n'est allumé que si tout est fait
  const lit = n <= MOST ? d : d === 0 ? 0 : d === n ? petals : Math.max(1, Math.min(petals - 1, Math.round((d / n) * petals)));
  return { petals, lit, full: d === n };
}
// Le pétale i d'une fleur de n, dans un cercle de rayon 31,5 centré en (0, 0). Seul, il fait tout le tour ; à deux, deux demi-lunes.
export function petalPath(i, n) {
  if (n <= 1) return 'M0 -30A30 30 0 1 1 0 30A30 30 0 1 1 0 -30ZM0 -8A8 8 0 1 0 0 8A8 8 0 1 0 0 -8Z';
  const a = UP + (i * 2 * Math.PI) / n, h = Math.PI / n, k = Math.min(1, n / 5), g = n > 5 ? 5 / n : 1; // k, g : les jours entre les pétales, resserrés quand ils sont nombreux
  if (n === 2) { const p = (r, o) => pt(r, a + o); return `M${p(8, -h + 0.18)}L${p(29, -h + 0.06)}A30 30 0 0 1 ${p(29, h - 0.06)}L${p(8, h - 0.18)}A8 8 0 0 0 ${p(8, -h + 0.18)}Z`; }
  const c = 0.34 * Math.min(1.15, 5 / n) * (n < 5 ? 1.25 : 1);
  return `M${pt(8, a - h + 0.16 * g)}L${pt(21, a - h + 0.07 * k * g)}Q${pt(31.5, a - c)} ${pt(30, a)}Q${pt(31.5, a + c)} ${pt(21, a + h - 0.07 * k * g)}L${pt(8, a + h - 0.16 * g)}Q${pt(6.5, a)} ${pt(8, a - h + 0.16 * g)}Z`;
}
// Un jour de la semaine : { kind, n, done } ; kind : 'off' (jour off), 'away' (toutes les habitudes en vacances), 'none' (pas d'habitude),
// 'next' (un jour à venir), 'day'. Un jour à venir montre les habitudes de ce jour-là, sans compteur.
export function dayOf(S, k, T) {
  const live = liveHabits(S, k), did = S.d[k] || [], n = live.length, done = live.filter((h) => did.includes(h.id)).length;
  const kind = S.off[k] ? 'off' : !S.h.length ? 'none' : !n ? 'away' : k > T ? 'next' : 'day';
  return { kind, n, done };
}

// ---- La rosace du mois ----
export const LEVELS = ['#1b1715', '#642a20', '#87331f', '#ae5420', '#e29a3a', '#fbdd88']; // du brun-rouge à l'or
export const INK = ['#fdebcb', '#fdebcb', '#fdebcb', '#fff4dc', '#241608', '#241608']; // le numéro du jour, lisible sur chacune
// La part des habitudes faites (0 à 1, null : rien ne comptait) devient un niveau de 0 (rien) à 5 (tout) ; 5 seulement si tout est fait.
export const levelOf = (p) => (p == null ? null : p <= 0 ? 0 : p >= 1 ? 5 : Math.max(1, Math.min(4, Math.ceil(p * 5 - 1e-9) - (p * 5 > 4 ? 1 : 0))));
// L'état d'un jour dans la rosace : { kind: 'off' | 'next' | 'rest' | 'day', level }. rest : aucune habitude ne comptait.
export function dayIn(S, k, T) {
  if (S.off[k]) return { kind: 'off', level: null };
  if (k > T) return { kind: 'next', level: null };
  const p = dayPc(S, k); return p == null ? { kind: 'rest', level: null } : { kind: 'day', level: levelOf(p) };
}
// Les angles du jour i (0 : le premier) d'un mois de n jours : le premier est en haut, puis on tourne comme une montre.
export const sector = (i, n) => { const st = (2 * Math.PI) / n, a = UP + i * st - st / 2; return { a, b: a + st, m: a + st / 2, st }; };
export function dayPath(i, n, g = 0.022) {
  const { a, b, m, st } = sector(i, n);
  return `M${pt(112, a + g)}L${pt(160, a + g * 0.8)}Q${pt(184, a + st * 0.12)} ${pt(186, m)}Q${pt(184, b - st * 0.12)} ${pt(160, b - g * 0.8)}L${pt(112, b - g)}Q${pt(100, m)} ${pt(112, a + g)}Z`;
}
export function initialPath(i, n, g = 0.014) { const { a, b } = sector(i, n); return `M${pt(85, a + g)}L${pt(105, a + g)}A105 105 0 0 1 ${pt(105, b - g)}L${pt(85, b - g)}A85 85 0 0 0 ${pt(85, a + g)}Z`; }
// Toute la part du cercle répond : du jour de la semaine jusqu'au bord, et un peu au-delà (un doigt déborde).
export const INNER = 82, OUTER = 208;
// Le jour sous le point (x, y), mesuré depuis le centre : 0 à n − 1, ou −1. loose : le doigt glisse déjà, il peut s'écarter du cercle.
export function dayAt(x, y, n, loose = false) {
  const r = Math.hypot(x, y); if (r < (loose ? 24 : INNER) || (!loose && r > OUTER)) return -1;
  const st = (2 * Math.PI) / n; return Math.floor(((((Math.atan2(y, x) - UP + st / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / st) % n;
}
// Le ciel doré derrière le chat : douze rayons.
export const rays = () => Array.from({ length: 12 }, (_, i) => { const a = UP + (i * Math.PI) / 6 + Math.PI / 12; return { d: `M0 30L${pt(82, a)}A82 82 0 0 1 ${pt(82, a + Math.PI / 6)}Z`, c: ['#c98436', '#dba04a', '#b87430'][i % 3] }; });
