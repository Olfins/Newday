// Ses activités à sa table basse, pendant le pomodoro : il tape, lit, peint, jardine, coud (écrire est dans gestures.js) ; petit, il range
// ses jouets, empile des cubes, plie sa couverture ; jeune chat, il construit un voilier.
// Chacune est une petite scène qui recommence et ne dépend que de t, depuis quand elle dure : où vont ses pattes, sa tête et son
// regard, où est chaque chose qu'il tient (bench.js). Mesures : celles du chat. Module pur (testé dans scripts/r3dWorks.test.mjs).
import { BASE, riseOf, SEATED } from '../grow.js';
import { ears, hands, hump, ss, turn } from './gestures.js';
import { PF, Q, V } from './rig.js';
import { COVER, cover } from './soft.js';

const { sin, cos, PI, min, max, floor, abs, hypot, atan2 } = Math, E = Q.euler, U = 0.02, DEG = 180 / PI;
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const TOP = 30; // le dessus de sa table, depuis le sol
export const edgeOf = (weight = 0) => 22 + weight; // le bord de la table, devant lui : un ventre rond la repousse un peu
// Ses scènes s'écrivent pour le chat de toujours. À une autre étape (G : grow.js), tout ce qu'il a devant lui est k fois plus petit, à partir du
// bord de la table : en faces, d'un point de la scène à ses unités (out), et retour (into).
const faces = (k, edge) => ({ out: ([x, y, z]) => [x * k, y * k, z * k + (1 - k) * edge], into: ([x, y, z]) => [x / k, y / k, (z - (1 - k) * edge) / k] });
// Ce que fait le chat (actor.js) quand il est à sa table ; elle est droit devant lui, et à sa mesure (own).
export const roleAt = (id, weight = 0, G = BASE) => { const e = edgeOf(weight), [, y, z] = faces(G.desk.k, e).out([0, TOP, id === 'ecrire' ? 29 : e]); return { x: 0, y: 0, z: 0, pose: 'sit', moving: false, air: false, on: null, seat: null, face: 0, work: id, own: true, desk: [0, y * U * G.size, -z * U * G.size] }; };
// Où il est à une table (y : son dessus, z : ce qu'il a devant lui, en ses unités), pour la scène (o) : { y, z, edge, eye, big, broad }. Et la scène f,
// jouée à la mesure de ses pattes (rig : le sien).
export function deskFor(G, weight, y, z) { const e = edgeOf(weight), p = faces(G.desk.k, e).into([0, y, z]), eye = riseOf(G, 113, SEATED) / G.size; return { y: p[1], z: p[2], edge: e, big: G.desk.big, broad: Math.max(0, G.chest[2] - 1), eye: [0, G === BASE ? 84 : eye / G.desk.k, 6] }; }
export function fitted(f, rig) {
  const k = rig.G.desk.k; if (k === 1) return f; let F = null; const own = { ...rig, where: (P, b, v) => F.into(rig.where(P, b, v)) };
  const swap = (X, m) => { for (const h of ['hR', 'hL']) { const i = PF[h], v = m([X.n[i], X.n[i + 1], X.n[i + 2]]); X.n[i] = v[0]; X.n[i + 1] = v[1]; X.n[i + 2] = v[2]; } };
  return (X, _, t, w, o) => {
    F = faces(k, o.edge); swap(X, F.into); const r = f(X, own, t, w, o); swap(X, F.out);
    for (const h of [r.pen, ...Object.values(r.held || {})]) if (h && h.p) { h.p = F.out(h.p); h.k *= k; }
    if (r.page) r.page = { ...r.page, z: F.out([0, 0, r.page.z])[2], s: k }; if (r.emit) r.emit = { ...r.emit, p: F.out(r.emit.p) }; return r;
  };
}
// Une chose qu'il tient par un point de côté : la patte (un peu en arrière) quand la prise est en grip, vue depuis l'épaule.
const wrist = (grip, s = 1, back = 5) => V.add(grip, V.mul(V.unit(V.sub([s * 16, 48, 0], grip)), back));
// Regarder un point : [lacet, tangage] depuis sa tête (eye : où sont ses yeux).
const toward = (p, eye = [0, 84, 6]) => { const d = V.sub(p, eye); return [clamp(atan2(d[0], d[2]) * DEG, -58, 58), clamp(-atan2(d[1], hypot(d[0], d[2])) * DEG, -12, 40)]; };
// Un trajet : K : [[quand, où, de combien il passe au-dessus, comment], …] ; il part et arrive en douceur, sauf s'il tombe ('g') ou s'il
// rebondit ('l').
const route = (K, c) => { let i = 0; while (i < K.length - 2 && c >= K[i + 1][0]) i++; const [a, p] = K[i], [b, q, up = 0, how] = K[i + 1], l = clamp((c - a) / (b - a), 0, 1), u = how ? l : ss(0, 1, l), v = V.mix(p, q, u); if (how === 'g') v[1] = mix(p[1], q[1], l * l); if (up) v[1] += 4 * up * u * (1 - u); return v; };
// Une patte qui va d'une prise à l'autre : L : [[elle prend à, elle lâche à, où elle est à l'instant c], …], dans l'ordre d'une boucle de durée C ;
// entre deux, elle y va en passant un peu au-dessus (up).
const paws = (L, c, C, up = 3) => {
  const n = L.length, i = L.findIndex((h) => c <= h[1]), h = L[i < 0 ? 0 : i], from = h[0] + (i < 0 ? C : 0); if (c >= from) return h[2](c);
  const p = L[(((i < 0 ? 0 : i) - 1) + n) % n], was = p[1] - (i === 0 ? C : 0), u = ss(was, from, c); return V.add(V.mix(p[2](p[1]), h[2](h[0]), u), [0, 4 * up * u * (1 - u), 0]);
};
// De combien il doit s'étirer (0 à 1) pour que cette patte (s : 1 la droite, -1 la gauche) arrive là : de ce côté, l'épaule s'avance.
const far = (p, s, o) => ss(28, 38, V.len(V.sub(p, [s * 14.5, o.y + 21, o.z - 23])));
// Une patte autour d'une chose ronde (son milieu c, son rayon r), du côté de l'épaule.
const round = (c, r, s = 1) => V.add(c, V.mul(V.unit(V.sub([s * 16, 52, 0], c)), r + 4.6));

// ---------- Ses toiles ----------
// Des coups de pinceau, dans l'ordre : c : la couleur ('fur' : celle de son pelage), w : la largeur, p : par où il passe (x vers
// la droite, y vers le haut, de 0 à 1). Un paysage, un poisson, et lui.
const row = (c, w, y, back) => ({ c, w, p: back ? [[0.93, y], [0.5, y + 0.015], [0.07, y - 0.01]] : [[0.07, y - 0.01], [0.5, y + 0.015], [0.93, y]] });
const ring = (x, y, r, n = 9, k = 1) => Array.from({ length: n }, (_, i) => { const a = 0.6 + (i / (n - 1)) * 2 * PI * 1.1, q = r * (1 - ((1 - k) * i) / n); return [x + q * cos(a) * 0.86, y + q * sin(a)]; });
export const PICTURES = [
  [row('#9CC9CC', 0.2, 0.89), row('#9CC9CC', 0.2, 0.73, 1), row('#F2CF9C', 0.18, 0.56), { c: '#E9A02F', w: 0.12, p: ring(0.7, 0.68, 0.07, 9, 0.3) }, { c: '#7FA86B', w: 0.2, p: [[0.07, 0.38], [0.3, 0.47], [0.55, 0.38], [0.93, 0.42]] }, { c: '#5B8A55', w: 0.24, p: [[0.93, 0.25], [0.62, 0.32], [0.35, 0.22], [0.07, 0.27]] }, { c: '#5B8A55', w: 0.18, p: [[0.07, 0.09], [0.5, 0.11], [0.93, 0.09]] },
    { c: '#6E4630', w: 0.045, p: [[0.27, 0.3], [0.275, 0.5]] }, { c: '#36684A', w: 0.15, p: [[0.2, 0.54], [0.27, 0.65], [0.35, 0.56], [0.27, 0.53]] }, { c: '#F4E8CE', w: 0.09, p: [[0.6, 0.34], [0.72, 0.34]] }, { c: '#C24F3A', w: 0.05, p: [[0.56, 0.4], [0.66, 0.47], [0.76, 0.4], [0.58, 0.405]] }, { c: '#F4E8CE', w: 0.03, p: [[0.42, 0.84], [0.47, 0.86], [0.52, 0.84]] }],
  [row('#4C97A0', 0.24, 0.88), row('#4C97A0', 0.24, 0.64, 1), row('#3D8290', 0.24, 0.4), row('#3D8290', 0.24, 0.13, 1), { c: '#6FA765', w: 0.05, p: [[0.13, 0.06], [0.17, 0.2], [0.12, 0.33], [0.17, 0.45]] }, { c: '#6FA765', w: 0.05, p: [[0.24, 0.06], [0.21, 0.17], [0.26, 0.27]] },
    { c: '#EE8B35', w: 0.17, p: [[0.36, 0.5], [0.5, 0.6], [0.65, 0.52], [0.5, 0.42], [0.38, 0.5], [0.62, 0.51]] }, { c: '#EE8B35', w: 0.09, p: [[0.68, 0.51], [0.86, 0.66], [0.82, 0.5], [0.86, 0.36], [0.7, 0.5]] }, { c: '#FBE9C6', w: 0.05, p: [[0.47, 0.64], [0.45, 0.51], [0.47, 0.38]] }, { c: '#FBE9C6', w: 0.05, p: [[0.6, 0.6], [0.58, 0.51], [0.6, 0.42]] }, { c: '#2B2130', w: 0.06, p: [[0.36, 0.545], [0.366, 0.55]] },
    { c: '#DDF1F2', w: 0.03, p: ring(0.22, 0.62, 0.028, 7) }, { c: '#DDF1F2', w: 0.03, p: ring(0.18, 0.75, 0.036, 7) }, { c: '#DDF1F2', w: 0.03, p: ring(0.25, 0.87, 0.026, 7) }],
  [row('#DDB65C', 0.26, 0.87), row('#DDB65C', 0.26, 0.62, 1), row('#DDB65C', 0.26, 0.37), row('#C9984A', 0.22, 0.1, 1), { c: 'fur', w: 0.24, p: [[0.36, 0.47], [0.5, 0.57], [0.64, 0.47], [0.5, 0.37], [0.37, 0.46], [0.63, 0.46]] }, { c: 'fur', w: 0.1, p: [[0.3, 0.56], [0.27, 0.79], [0.42, 0.66], [0.32, 0.6]] }, { c: 'fur', w: 0.1, p: [[0.58, 0.66], [0.73, 0.79], [0.7, 0.56], [0.62, 0.62]] },
    { c: '#FFF4E0', w: 0.12, p: [[0.44, 0.375], [0.56, 0.375]] }, { c: '#2B2130', w: 0.08, p: [[0.38, 0.5], [0.383, 0.525]] }, { c: '#2B2130', w: 0.08, p: [[0.62, 0.5], [0.617, 0.525]] }, { c: '#D9737B', w: 0.045, p: [[0.485, 0.43], [0.515, 0.43]] }, ...[[0.31, 0.4, 0.13, 0.44], [0.31, 0.36, 0.14, 0.33], [0.69, 0.4, 0.87, 0.44], [0.69, 0.36, 0.86, 0.33]].map(([a, b, c, d]) => ({ c: '#2B2130', w: 0.016, p: [[a, b], [c, d]] })),
    { c: '#C24F3A', w: 0.055, p: [[0.85, 0.85], [0.81, 0.89], [0.78, 0.84], [0.85, 0.75], [0.92, 0.84], [0.89, 0.89], [0.85, 0.85]] }],
];
export const CANVAS = { at: [48, 60, 5], yaw: -32, lean: -8, w: 25, h: 21.6 }; // sa toile, sur son chevalet (z : depuis le bord de la table)
const WIDE = CANVAS.w / CANVAS.h, long = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += hypot((p[i][0] - p[i - 1][0]) * WIDE, p[i][1] - p[i - 1][1]); return s; };
// Le point à la part f (0 à 1) de ce chemin.
export const along = (p, f) => { let s = f * long(p); for (let i = 1; i < p.length; i++) { const l = hypot((p[i][0] - p[i - 1][0]) * WIDE, p[i][1] - p[i - 1][1]); if (s <= l || i === p.length - 1) { const k = l ? min(1, s / l) : 1; return [mix(p[i - 1][0], p[i][0], k), mix(p[i - 1][1], p[i][1], k)]; } s -= l; } return p[0]; };
// Quand chaque coup se donne ; une nouvelle couleur : il passe par sa palette. LOOKS : à la fin, il regarde sa toile, puis il en prend une autre.
const LOOKS = 6.4, PLAN = PICTURES.map((S) => { let t = 0.7, c = null; const L = S.map((s, i) => { const from = t, dip = s.c !== c, t0 = t + (dip ? 1.7 : 0.55), t1 = t0 + max(0.4, long(s.p) / 0.8); c = s.c; t = t1; return { i, from, dip, t0, t1 }; }); return { L, end: t, all: t + LOOKS }; }), ROUND = PLAN.reduce((s, p) => s + p.all, 0);
// Où en est la toile à l'instant t : n (laquelle), done (coups finis), part (du coup en cours), c (la couleur au bout du pinceau) ;
// tip : la pointe est sur la toile, là ; sinon move (0 à 1) : elle va de a vers b, par la palette si dip ; ou end : depuis quand il a fini.
export function paintAt(t) {
  t = ((t % ROUND) + ROUND) % ROUND; let n = 0; while (t >= PLAN[n].all) { t -= PLAN[n].all; n++; }
  const S = PICTURES[n], { L, end } = PLAN[n], g = L.find((s) => t < s.t1), last = S[S.length - 1]; if (!g) return { n, done: S.length, part: 0, c: last.c, a: last.p[last.p.length - 1], end: t - end };
  const s = S[g.i], was = S[g.i - 1]; if (t >= g.t0) { const part = (t - g.t0) / (g.t1 - g.t0); return { n, done: g.i, part, c: s.c, tip: along(s.p, part) }; }
  const move = t < g.from ? 0 : (t - g.from) / (g.t0 - g.from); return { n, done: g.i, part: 0, c: g.dip && move < 0.45 && was ? was.c : g.dip && move < 0.45 ? null : s.c, a: was ? was.p[was.p.length - 1] : null, b: s.p[0], move, dip: g.dip };
}
export const PALETTE = ['#9CC9CC', '#F2CF9C', '#E9A02F', '#5B8A55', '#C24F3A', '#2B2130']; // les couleurs autour de sa palette

// ---------- Son petit cœur ----------
export const STITCHES = 16, HEART = { w: 26.5, h: 24, d: 4.8 };
// Le bord du cœur à la part f du tour (depuis le creux du haut), réduit de k vers son milieu : [x, y].
export const heartAt = (f, k = 1) => { const a = f * 2 * PI, x = 16 * sin(a) ** 3, y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a); return [(x / 32) * HEART.w * k, ((y + 2.5) / 29) * HEART.h * k]; };

// ---------- Ses jouets, ses cubes ----------
export const CHEST = { x: 29, z: 12.5, w: 23, h: 14, d: 20 }; // son coffre (son milieu, sur la table), et ses mesures ; le couvercle s'ouvre vers la droite
export const TOP_TILT = 44.6; // couchée, sa toupie penche de tant
export const CUBE = 9.6, TOWER = [33, 10]; // le côté d'un cube ; où monte sa tour (x, z)
// (petit, sa grosse tête prend de la place : il monte sa tour un peu plus loin)
// Où chaque cube attend, tombé de la tour : [x, z, de combien il est de travers, combien de quarts de tour il a faits en roulant].
const LIES = [null, [17.5, 12, 14, 1], [3, 13.5, -11, 2], [-13, 11, 15, 3]];

// ---------- Sa maquette ----------
export const DOCK = { x: 30, z: 13, yaw: -28 }; // le ber où il monte son voilier, et comment il est tourné
export const KIT = [-34, 11.5]; // la boîte de ses pièces
const HULLS = ['#C2503E', '#3F8C92', '#E0A63A'], MAST = 9, RIG = 12; // les couleurs de ses coques ; à quelle hauteur il tient le mât, les voiles

// f(X, rig, t, w, o) → comme dans gestures.js, plus : held (ce qu'il tient ou touche : { p, q, k, s : étiré, pic : son image }), emit
// (ce qui s'en échappe), eye (il nous regarde) ; form : comment est pliée une chose souple (soft.js). o : { y : le dessus de la table, z : son bord, lean : tout rond, il se penche, big : petit, sa
// grosse tête prend plus de place (0 à 1) : il se tient plus droit, et ce qu'il a près du museau est un peu plus loin, broad : sa poitrine de boss }.
export const CRAFTS = {
  // Des rafales de touches ; puis il s'arrête : une fois il cherche, une patte sous le menton, une fois ce qu'il lit le fait rire.
  pc(X, rig, t, w, o) {
    const C = 14, n = floor(t / C), c = t - n * C, stop = hump(8.6, 9.4, 12, 12.8, c), fun = n % 2, go = (1 - stop) * ss(-0.5, 0, sin(t * 1.7) + 0.6 * sin(t * 0.63)), think = stop * (1 - fun), laugh = stop * fun, tap = (s) => go * max(0, sin(t * 14 + (s > 0 ? 0 : PI)));
    turn(X, 1, E(o.lean + 9 - 5 * stop + 1.5 * laugh * sin(t * 13), 2.5 * sin(t * 0.7)), w); turn(X, 2, E(8 - 6 * think - 9 * laugh + go * sin(t * 14), 7 * sin(t * 0.9) * (1 - stop), 2 * sin(t * 0.5) + 10 * think - 5 * laugh), w); ears(X, 4 * laugh, -2, w * laugh);
    const key = (s) => [s * (8.6 + 1.4 * sin(t * 1.3 + s) + 3 * laugh), o.y + 6.6 + 3.6 * tap(s) + 6 * laugh, o.z + 6.2 - 3 * stop], chin = rig.where(X, 'head', rig.G.desk.chin);
    hands(X, rig, null, (s) => (s > 0 ? V.mix(key(s), chin, think) : key(s)), w, [0.95, -0.25, -0.4]);
    return { head: 1, lid: 0.16 * (1 - stop), glad: laugh > 0.5 ? 1 : 0, mouth: 1.1 * laugh, look: think > 0.4 ? [-0.5, 0.55] : [0.5 * sin(t * 2.6), -0.55 * (1 - stop)], held: { laptop: { p: [0, o.y, o.z + 14], q: Q.axis(0, 0, 1, 0.25 * go * sin(t * 28)), k: w } } };
  },
  // Un gros livre debout devant lui : ses yeux suivent les lignes, il tourne la page, et l'histoire le surprend ou le fait rire.
  lire(X, rig, t, w, o) {
    const P = 6.2, n = floor(t / P), c = t - n * P, f = ss(4.6, 5.5, c), feel = n % 3, on = n ? hump(0.5, 0.9, 2.3, 2.9, c) : 0, wow = feel === 1 ? on : 0, laugh = feel === 2 ? on : 0, eye = ((c * 0.62) % 1), x = eye < 0.86 ? -1 + (2 * eye) / 0.86 : 1 - (2 * (eye - 0.86)) / 0.14;
    const q = Q.axis(1, 0, 0, 13), p = [0, o.y + 0.5, o.z + 14 + 4.5 * o.big], at = (v) => V.add(p, Q.rot(q, v)), a = (17 + 146 * f) / DEG, r = 21 * (1 - 0.5 * sin(a)), take = hump(3.7, 4.5, 4.95, 5.7, c), lift = hump(4.1, 4.8, 5.3, 6, c), b = min(a, 1.5), edge = [24.5, 13 - 1.5 * sin(t * 1.1), -12.5];
    turn(X, 1, E(o.lean + 6 - 6 * o.big - 3 * wow - 4 * lift * (1 - o.big) + 1.6 * laugh * sin(t * 13), 3 * x * (1 - take)), w); turn(X, 2, E(12 - 4 * o.big - 9 * wow - 8 * laugh - 8 * lift, 9 * x * (1 - on), 2 * sin(t * 0.6) - 6 * laugh), w); ears(X, 7 * wow, -4 * wow, w * wow);
    hands(X, rig, null, (s) => (s > 0 ? at(V.mix(edge, [r * cos(b) + 5, 12, -0.8 * r * sin(b) - 7], take)) : at([-edge[0], 13, -12.5])), w, [0.95, -0.35, -0.2]);
    return { head: 1, lid: 0.24 * (1 - on), glad: laugh > 0.5 ? 1 : 0, mouth: 1.15 * wow + 1.1 * laugh, look: [0.55 * x * (1 - on), -0.6 + 0.25 * wow], held: { book: { p, q, k: w }, sheet: { p: at([0, 1.6, -2.4]), q: Q.mul(q, Q.axis(0, 1, 0, a * DEG)), k: f > 0 && f < 1 ? w : 0, s: [1 - 0.5 * sin(a), 1, 1] } } };
  },
  // Il peint, coup après coup (paintAt), et passe par sa palette à chaque couleur ; la toile finie, il recule un peu pour la regarder.
  peindre(X, rig, t, w, o) {
    const a = paintAt(t), q = Q.mul(Q.axis(0, 1, 0, CANVAS.yaw), Q.axis(1, 0, 0, CANVAS.lean)), C = [CANVAS.at[0], CANVAS.at[1] - TOP + o.y, CANVAS.at[2] + o.z], on = ([x, y], z = 1.1) => V.add(C, Q.rot(q, [(x - 0.5) * CANVAS.w, (y - 0.5) * CANVAS.h, z])), ease = (u) => ss(0, 1, u);
    const pal = [-15.5, o.y + 10 + 0.5 * sin(t * 1.3), o.z + 7], qp = Q.mul(Q.axis(0, 1, 0, 14), Q.axis(1, 0, 0, 30)), wet = V.add(pal, Q.rot(qp, [5, 1.4, -1 + 1.2 * sin(t * 9)])), idle = [30, o.y + 8, o.z + 14], down = a.end == null ? 0 : ss(0.1, 0.9, a.end), over = down * (1 - ss(LOOKS - 1, LOOKS - 0.1, a.end || 0)), swap = a.end == null ? 0 : ss(LOOKS - 1.3, LOOKS - 0.4, a.end), proud = over * (1 - ss(LOOKS - 1.6, LOOKS - 0.9, a.end || 0));
    let tip, dip = 0; const air = (A, B, u, k) => V.add(V.mix(A, B, ease(u)), [0, 0.2 * k * sin(PI * clamp(u, 0, 1)), k * sin(PI * clamp(u, 0, 1))]);
    if (a.tip) tip = on(a.tip); else if (a.end != null) tip = V.mix(on(a.a), idle, down); else { const A = a.a ? on(a.a) : idle, B = on(a.b), u = a.move; if (!a.dip) tip = air(A, B, u, 3); else { dip = hump(0.05, 0.38, 0.6, 0.95, u); tip = u < 0.4 ? air(A, wet, u / 0.4, 12) : u < 0.6 ? wet : air(wet, B, (u - 0.6) / 0.4, 12); } }
    const reach = clamp((tip[0] - 20) / 40, -0.6, 1), [yaw, pitch] = toward(V.mix(tip, C, over), o.eye), back = proud * hump(2.2, 2.9, 4, 4.6, a.end || 0); // (il nous montre sa toile du regard)
    turn(X, 1, E(o.lean + (8 - 7 * over) * (1 - o.big), 3 - 15 * max(0, reach) + 9 * min(0, reach), -15 * max(0, reach) * (1 - o.big) + 14 * o.big), w); turn(X, 2, E(pitch * 0.42 - 3 - 6 * o.big, yaw * 0.46 * (1 - back), 2 + 6 * o.big + 8 * proud * (1 - back)), w); ears(X, 4 * proud, -2 * proud, w * proud);
    const dir = V.unit(V.mix(V.unit(V.add(V.sub([19 + 7 * o.big, 46 - 8 * o.big, 6], tip), [0, 0, 7])), [0.9, 0.42, 0.1], dip)), far = 1 + 0.22 * o.big, grip = V.add(tip, V.mul(dir, 18 * far));
    hands(X, rig, null, (s) => (s > 0 ? wrist(grip) : V.add(pal, Q.rot(qp, [-6.4, -3.5, -5.6]))), w, [0.95, -0.3, -0.35]);
    const flip = 360 * swap, qc = Q.mul(q, Q.axis(0, 1, 0, flip)), blank = swap > 0.5, n = blank ? (a.n + 1) % PICTURES.length : a.n, done = blank ? 0 : a.done, part = blank ? 0 : a.part;
    return { head: 1 - 0.95 * back, eye: back > 0.4, lid: 0.08, mouth: 0.9 * proud + (a.tip ? 0.12 : 0), look: [clamp(yaw / 46, -0.8, 0.8), clamp(-pitch / 50, -0.7, 0.3)], held: { canvas: { p: C, q: qc, k: w, pic: { key: n + ':' + done + ':' + floor(part * 12), n, done, part } }, palette: { p: pal, q: qp, k: w }, brush: { p: tip, q: Q.frame(dir, [0, 0, 1]), k: w, s: [1, far, 1], tint: a.c } } };
  },
  // Il prend son arrosoir, arrose ; la plante se redresse et s'ouvre ; il vient la sentir. Puis elle a soif de nouveau, tout doucement.
  jardiner(X, rig, t, w, o) {
    const C = 15, c = t % C, up = hump(0.6, 1.9, 6, 7.2, c), pour = hump(2, 2.8, 5.2, 5.9, c), dry = 1 - ss(3.4, 6.6, c) + ss(9.6, C, c), sniff = hump(7.6, 8.6, 10.6, 11.6, c), glance = hump(11.8, 12.3, 13.8, 14.4, c), sway = 1.2 * sin(t * 1.6);
    const rest = [20.5, o.y + 0.2, o.z + 7.5], over = [12.5, o.y + 14.4, o.z + 15], p = V.mix(rest, over, up), q = Q.mul(Q.axis(0, 1, 0, -6 * up), Q.axis(0, 0, 1, 24 * pour + (10 + sway) * up)), held = {}, pot = [-25, o.y + 12.6, o.z + 17];
    turn(X, 1, E(o.lean + 8 - 7 * o.big + 3 * sniff, -7 * up - 10 * sniff, 7 * sniff * (1 - o.big) - 2 * up - 5 * o.big), w); turn(X, 2, E(8 - 5 * o.big - 2 * up + 3 * sniff - 4 * glance, (-17 * up - 21 * sniff) * (1 - glance), 4 * up + 7 * sniff + 5 * glance), w); ears(X, 5 * sniff, -3, w * sniff);
    const handle = V.add(p, Q.rot(q, [12.2, 7.4, 0])), leaf = [-14, o.y + 21, o.z + 6], lay = [-13, o.y + 5.2, o.z + 3];
    hands(X, rig, null, (s) => (s > 0 ? wrist(handle) : V.mix(lay, leaf, sniff)), w, [0.95, -0.3, -0.4]);
    // chaque feuille s'incline quand elle a soif, et se balance un peu sous l'eau
    const wet = pour * 2.2 * sin(t * 11), bend = (s, k) => Q.axis(0, 0, 1, s * (k * dry) + 1.1 * sin(t * 1.4 + s) + wet), grow = 1.04 - 0.16 * dry, qs = Q.mul(bend(1, -9), Q.axis(1, 0, 0, 5)), tall = 21.5 * (1.02 - 0.1 * dry) * (1 - 0.5 * o.big);
    held.can = { p, q, k: w }; held.leafL = { p: pot, q: bend(1, 20), k: w, s: [1, grow, 1] }; held.leafR = { p: pot, q: bend(-1, 20 + (18 * sniff) / max(0.2, dry + 0.2)), k: w, s: [1, grow, 1] }; held.stem = { p: pot, q: qs, k: w, s: [1, tall / 21.5, 1] };
    held.flower = { p: V.add(pot, Q.rot(qs, [0, tall, 0])), q: Q.mul(qs, Q.axis(1, 0, 0, 38 + 30 * dry)), k: w * (1.05 - 0.5 * dry) };
    const nose = V.add(p, Q.rot(q, [-18.5, 12.4, 0]));
    return { head: 1 - 0.95 * glance, eye: glance > 0.4, lid: 0.12 + 0.75 * sniff, mouth: 0.8 * sniff, look: [-0.45 * max(up, sniff), -0.5], held, emit: pour > 0.55 ? { k: 'drop', p: nose, v: [-0.5, -0.3, 0], every: 0.06 } : null };
  },
  // Il coud un cœur de feutre : l'aiguille pique, tire son fil, revient ; le tour fini, il le lève, content, et en prend un autre.
  coudre(X, rig, t, w, o) {
    const per = 1.45, C = STITCHES * per + 4.6, n = floor(t / C), c = t - n * C, i = min(STITCHES, floor(c / per)), u = i < STITCHES ? c / per - i : 0, end = c - STITCHES * per, show = hump(0, 0.6, 3.1, 3.9, end), put = 1 - ss(0, 0.6, c) + ss(C - 0.7, C, c);
    const lap = (i + ss(0.68, 0.98, u)) / STITCHES, qh = E(-38 + 20 * show, -10 + 2 * show, 0), q = Q.mul(qh, Q.axis(0, 0, 1, mix(360 * lap - 96, 360, ss(0.15, 1, end)))), p = V.add(V.add([-4, o.y + 13 + 0.4 * sin(t * 1.2), o.z + 4.5], V.mul([2, 2, 8], show)), [0, -15 * ss(0.4, 1, put), -11 * (1 - 2 * o.broad) * ss(0, 0.6, put)]), at = (v) => V.add(p, Q.rot(q, v)), pt = (j) => { const [x, y] = heartAt((((j + 0.5) / STITCHES) % 1 + 1) % 1, 0.78); return at([x, y, HEART.d * 0.62]); };
    const A = pt(i), B = pt(i + 1), out = V.add(A, [10, 5, -2]), pull = ss(0.3, 0.62, u) * (1 - ss(0.68, 0.98, u)), aim = V.mix(i < STITCHES ? V.mix(V.mix(A, B, ss(0.68, 0.98, u)), out, pull) : A, [18, o.y + 14, o.z + 1], max(ss(0, 0.6, end), 1 - ss(0.2, 0.7, c))), poke = i ? hump(0.1, 0.2, 0.26, 0.36, u) : 0;
    const dir = V.unit([0.82, 0.34, 0.34]), tip = V.add(aim, V.mul(dir, 0.6 - 2.4 * poke)), eye = V.add(tip, V.mul(dir, 13.4)), [yaw] = toward(p, o.eye), laugh = show;
    turn(X, 1, E(o.lean + 6 - 4 * show, -8 * (1 - show), 0), w); turn(X, 2, E(7 - 7 * show, yaw * 0.5 * (1 - show), 3 + 5 * show), w); ears(X, 4 * show, -3, w * show);
    hands(X, rig, null, (s) => (s > 0 ? wrist(V.add(tip, V.mul(dir, 9)), 1, 5.4) : V.add(p, Q.rot(qh, [-14, -2.5, -4.5]))), w, [0.95, -0.3, -0.35]);
    // le fil, du dernier point au chas : il pend quand l'aiguille revient, se tend quand elle tire
    const from = V.mix(pt(max(0, i - 1)), pt(i), ss(0.16, 0.34, u)), d = V.sub(eye, from), sag = max(0, 26 - V.len(d)) * 0.36, thread = (k) => V.add(V.add(from, V.mul(d, k)), [0, -4 * sag * k * (1 - k), 1.2 * sin(PI * k)]), held = { heart: { p, q, k: w * (1 - ss(0.3, 0.9, put)), pic: { key: n + ':' + (i + (u > 0.24 ? 1 : 0)), n, stitches: min(STITCHES, i + (u > 0.24 ? 1 : 0)) } }, needle: { p: tip, q: Q.frame(dir, [0, 0, 1]), k: w } };
    for (let k = 0; k < 4; k++) { const a = thread(k / 4), b = thread((k + 1) / 4), v = V.sub(b, a); held['th' + k] = { p: a, q: Q.frame(v, [0, 0.1, 1]), k: w * (end > 0.2 || !i ? 0 : 1), s: [1, max(0.05, V.len(v)), 1] }; }
    return { head: 1 - 0.95 * hump(0.9, 1.4, 2.9, 3.4, end), eye: show > 0.6, lid: 0.3 * (1 - show), mouth: laugh, look: [-0.1, -0.7 * (1 - show)], held, emit: show > 0.9 ? { k: 'heart', p: [p[0], p[1] + 16, p[2]], every: 1.1 } : null };
  },
  // Il range sa balle, sa toupie (il la lance d'abord), son cube ; son doudou, lui, il ne peut pas : il le serre. Une tape, le couvercle
  // retombe d'un coup et le fait sursauter ; tout fier, il nous regarde… puis il rouvre le coffre, l'air de rien, et ressort tout.
  ranger(X, rig, t, w, o) {
    const C = 28, c = t % C, T = (x, y, z) => [x, o.y + y, o.z + z], K = CHEST, x0 = K.x - K.w / 2, hinge = T(K.x + K.w / 2, K.h, K.z);
    const ball = (c) => route([[0, T(-14, 6, 12.5)], [1.5, T(-14, 6, 12.5)], [2.5, T(24, 21, 12), 1], [2.65, T(24.4, 21, 12.5)], [2.95, T(24.7, 7.6, 14), 0, 'g'], [3.25, T(24.7, 7.6, 14.3), 3.2, 'l'], [3.4, T(24.7, 7.6, 14.5), 1, 'l'], [25.75, T(24.7, 7.6, 14.5)], [26.1, T(22, 21, 12)], [26.75, T(-14, 6, 12.5), 1], [C, T(-14, 6, 12.5)]], c);
    const spin = hump(4.6, 4.85, 7, 7.6, c), slow = ss(4.85, 7.5, c), tip = (c) => route([[0, T(-6, 0, 11)], [4, T(-6, 0, 11)], [4.45, T(-3, 0, 11.5), 1], [7.7, T(-3, 0, 11.5)], [8.55, T(32, 15.5, 12), 1], [8.7, T(33, 15, 12)], [8.95, T(36.6, 8.9, 10.8), 0, 'g'], [9.15, T(36.6, 8.9, 10.8), 1.3, 'l'], [18.5, T(36.6, 8.9, 10.8)], [18.68, T(37.2, 8, 10.8)], [24.45, T(37.2, 8, 10.8)], [24.8, T(29, 16, 12)], [25.4, T(-6, 0, 11), 1], [C, T(-6, 0, 11)]], c);
    const lie = 1 - ss(4.02, 4.4, c) - ss(8.6, 8.95, c) - 0.8 * ss(18.5, 18.68, c) + 1.8 * ss(24.45, 24.85, c) + ss(25, 25.4, c), wob = spin * (2 + 13 * slow ** 3), prec = c * 9, axis = V.unit([sin((lie * TOP_TILT) / DEG) + sin((wob * cos(prec)) / DEG), cos((lie * TOP_TILT) / DEG), sin((wob * sin(prec)) / DEG)]), u = clamp(c - 4.6, 0, 3), whirl = 1700 * (u - (u * u) / 6), qt = Q.mul(Q.frame(axis, [0, 0, 1]), Q.axis(0, 1, 0, whirl)), stem = (c) => V.add(tip(c), V.mul(axis, 11.5));
    const cube = (c) => route([[0, T(9.5, 4.35, 13)], [9.95, T(9.5, 4.35, 13)], [10.55, T(11, 13, 10)], [11, T(11, 13, 10)], [11.75, T(32, 19.5, 14), 2], [11.9, T(33, 19.5, 14.5)], [12.2, T(33.9, 6.1, 15.9), 0, 'g'], [12.4, T(33.9, 6.1, 15.9), 1.5, 'l'], [23.1, T(33.9, 6.1, 15.9)], [23.45, T(31, 19.5, 14)], [24, T(9.5, 4.35, 13), 2], [C, T(9.5, 4.35, 13)]], c), turned = route([[0, [0, 20, 0]], [10.1, [0, 20, 0]], [11.1, [0, -70, 0]], [11.8, [0, -84, 0]], [23.1, [0, -90, 0]], [24, [0, 20, 0]], [C, [0, 20, 0]]], c);
    // le couvercle : dressé (1), rabattu (0). Une tape sur le coffre : il bascule, tombe et rebondit ; pour rouvrir, il le soulève par le bord et le lance.
    const drop = clamp((c - 18.12) / 0.6, 0, 1), lift = ss(22.05, 22.6, c), fling = ss(22.5, 22.95, c), open = c < 21 ? 1 - drop ** 2.4 + 0.07 * sin(PI * clamp((c - 18.72) / 0.2, 0, 1)) : 0.53 * lift + 0.47 * fling + 0.05 * hump(22.9, 23, 23, 23.25, c), phi = -98 * open, ql = Q.axis(0, 0, 1, phi), edge = (c) => V.add(hinge, Q.rot(Q.axis(0, 0, 1, -52 * ss(22.05, 22.6, c)), [-26.5, 3, -7]));
    const bang = hump(18.2, 18.45, 18.95, 19.3, c), pat = max(hump(19.6, 19.72, 19.75, 19.9, c), hump(20, 20.12, 20.15, 20.3, c)), knock = hump(17.98, 18.08, 18.12, 18.3, c), away = max(bang, hump(21.5, 22.2, 22.8, 23.3, c));
    const hug = hump(14, 14.8, 16.5, 17.3, c), doubt = hump(12.6, 13.2, 13.8, 14.4, c), proud = hump(20.3, 20.7, 21.4, 21.8, c), d = V.mix(T(-27, 0.5, 11.5), T(-1, 0.9, 7), hug), qd = E(-6 - 4 * hug, 14 - 18 * hug, 7 - 7 * hug + 5 * hug * sin(t * 2.4));
    const right = paws([[1.45, 2.6, (c) => round(ball(c), 6)], [3.95, 4.7, (c) => wrist(stem(c), 1, 4)], [5.2, 6.9, () => T(14, 9, 2)], [7.6, 8.65, (c) => wrist(stem(c), 1, 4)], [9.9, 11.85, (c) => round(cube(c), 4.4)], [12.6, 13.9, () => T(x0 + 0.5, K.h + 5.4, 6)], [14.7, 16.5, () => V.add(d, [13, 7, -1])], [17.6, 18.5, () => T(x0 - 9 + 4.5 * knock - 3 * bang, 10, 5 - 2 * bang)], [19.45, 21.5, () => T(x0 + 6, K.h + 10 - 4.2 * pat, 6)], [22.02, 22.6, edge], [23.1, 24.02, (c) => round(cube(c), 4.4)], [24.45, 25.42, (c) => wrist(stem(c), 1, 4)], [25.8, 26.78, (c) => round(ball(c), 6)], [27.3, C, () => T(14, 7, 2)]], c, C), a = far(right, 1, o), left = V.add(d, V.mix([8, 8, -6.5 - 5 * a], [-13, 7, -2], hug));
    const side = clamp((right[0] - 14) / 20, 0, 1), [yaw, pitch] = toward(V.mix(right, V.add(d, [0, 14, 0]), max(hug, 0.7 * doubt)), o.eye), us = max(proud, hump(27, 27.3, 27.7, 28, c)), joy = hump(2.95, 3.15, 3.6, 3.9, c), sly = hump(21.5, 21.75, 22, 22.4, c);
    turn(X, 1, E(o.lean + 7 - 5 * hug - 3 * proud + 7 * a - (6 + 2 * o.big) * away, 2 - 25 * a, (4 + 7 * side) * o.big), w); turn(X, 2, E((pitch * 0.34 - 2 - 7 * o.big) * (1 - us) + 8 * hug * (1 - o.big) - 4 * us - (4 + 3 * o.big) * away, yaw * 0.42 * (1 - us) - 14 * sly, 3 * sin(prec * spin) * spin + 9 * doubt + 7 * hug + 5 * us + 5 * side * o.big + 4 * away), w); ears(X, 5 * (joy + proud) - 6 * doubt - 12 * bang, 7 * doubt - 3 * proud + 8 * bang, w * max(joy, proud, doubt, bang));
    hands(X, rig, null, (s) => (s > 0 ? right : left), w, [0.95, -0.3, -0.35]);
    return { head: 1 - 0.95 * us, eye: us > 0.4, lid: 0.95 * hug + 0.3 * sly, glad: hug > 0.3 ? 1 : 0, mouth: 0.9 * joy + 0.35 * hug + 0.9 * us + 0.4 * sly + 0.8 * bang, look: [clamp(yaw / 40, -0.8, 0.8) * (1 - sly) - 0.7 * sly, clamp(-pitch / 44, -0.75, 0.4) * (1 - sly)], emit: hug > 0.85 ? { k: 'heart', p: rig.where(X, 'head', [t % 2.6 < 1.3 ? 30 : -30, 152, 16]), every: 1.3 } : c > 18.72 && c < 18.85 ? { k: 'dust', p: T(K.x - 4, K.h + 1, K.z + K.d / 2), every: 0.06 } : null,
      held: { balle: { p: ball(c), q: Q.mul(Q.axis(0, 0, 1, -6 * (ball(c)[0] + 14)), E(-14, 20, 24)), k: w }, toupie: { p: tip(c), q: qt, k: w }, cubeJ: { p: cube(c), q: E(...turned), k: w }, doudou: { p: d, q: qd, k: w }, couvercle: { p: hinge, q: ql, k: w } } };
  },
  // Il empile ses cubes en retenant son souffle ; la tour tient, il lève les pattes de joie… et tout s'écroule. Il rit, et recommence.
  cubes(X, rig, t, w, o) {
    const C = 17.2, c = t % C, T = (x, y, z) => [x, o.y + y, o.z + z], [tx, tz] = V.add([...TOWER, 0], [4 * o.big, 4 * o.big, 0]), half = CUBE / 2, boom = 12.1;
    // la tour se balance un peu quand on la touche, et de plus en plus quand elle est haute
    const shake = hump(4.5, 4.7, 5.1, 6, c) * 0.5 + hump(9.9, 10.2, 10.9, 12, c) * 0.55 + 1.5 * ss(11, boom, c) ** 2 * (c < boom + 1 ? 1 : 0), sway = shake * (0.35 * sin(t * 8.5) - (c > 11 ? 0.9 * ss(11, boom, c) : 0)), on = (i) => { const a = i / 3; return T(tx + 5.5 * sway * a * a, half + CUBE * i, tz + 0.8 * sway * a); };
    const YAW = [-5, 3, -4, 5], up = [null, [0.9, 2.1], [3.1, 4.5], [8, 9.9]], cubeAt = (i, c) => {
      const [x, z, yaw, rolls] = LIES[i], R = T(x, half, z), qR = Q.mul(Q.axis(0, 1, 0, yaw), Q.axis(0, 0, 1, 90 * rolls)), qT = Q.axis(0, 1, 0, YAW[i]), [g, d] = up[i];
      if (c < boom) { // il attend, monte sur la tour, y reste (le dernier passe d'une patte à l'autre)
        const by = T(tx - 12, 12, tz + 4), K = i < 2 ? [[g, R], [mix(g, d, 0.72), V.add(on(i), [-1.5, 4, 0]), 4], [d, on(i)]] : i < 3 ? [[g, R], [3.65, by], [4.2, V.add(on(i), [-2, 3.5, 1])], [d, on(i)]] : [[6.3, R], [7.2, T(3, 11, 10), 2], [7.6, T(3, 11, 10)], [8.2, by], [9.1, V.add(on(i), [-3, 4, 2])], [9.45, V.add(on(i), [-1, 3, 0])], [d, on(i)]], u = i < 2 ? ss(g, mix(g, d, 0.72), c) : i < 3 ? ss(g, 4.1, c) : ss(7.6, 8.9, c);
        return { p: c < K[0][0] ? R : c > d ? on(i) : route(K, c), q: Q.mix(qR, qT, u) };
      }
      // il tombe : une chute, deux rebonds, il roule et se pose sur une face
      const late = 0.05 * (3 - i), D = 0.95 + 0.1 * i, u = clamp((c - boom - late) / D, 0, 1), go = 1 - (1 - u) ** 1.9, S = on(i), a = 90 * rolls * go, tau = u * D, H = S[1] - R[1], G = 330, fall = Math.sqrt((2 * H) / G), v = 0.32 * G * fall, r = tau - fall, y = tau < fall ? H - (G * tau * tau) / 2 : r < (2 * v) / G ? v * r - (G * r * r) / 2 : 0, rad = a / DEG, lift = half * (abs(cos(rad)) + abs(sin(rad)) - 1);
      return { p: [mix(S[0], R[0], go), R[1] + max(y, lift), mix(S[2], R[2], go) + (10 + 3 * o.big) * ss(0, 0.4, go) * (1 - ss(0.5, 1, go))], q: Q.mul(Q.axis(0, 1, 0, mix(YAW[i], yaw, go)), Q.axis(0, 0, 1, a)) };
    };
    const held = { cube0: { p: T(tx, half, tz), q: Q.axis(0, 1, 0, YAW[0]), k: w } }; for (let i = 1; i < 4; i++) held['cube' + i] = { ...cubeAt(i, c), k: w };
    const take = (i, s = 1) => (c) => round(cubeAt(i, c).p, 4.6, s), joy = hump(10.6, 11, 11.95, 12.25, c), oh = hump(boom - 0.25, boom + 0.04, 13.6, 14.2, c), laugh = hump(14.3, 14.7, 15.9, 16.5, c), hold = max(hump(4.4, 4.7, 5.4, 6.2, c), hump(8.8, 9.2, 10.2, 10.6, c));
    const cheer = (s) => T(s * (31 + 3 * o.big + 2 * sin(t * 15) * joy), 24 - 7 * o.big + 6 * joy, -2 + 6 * o.big - 2 * oh), right = paws([[0.85, 2.12, take(1)], [3.05, 4.55, take(2)], [5.2, 6.6, () => T(14, 14, 3)], [7.5, 9.95, take(3)], [10.7, 13.4, () => cheer(1)], [14.4, 16.2, () => T(13, 7 + 1.6 * laugh * abs(sin(t * 12)), 3)]], c, C), left = paws([[0.01, 7.75, take(3, -1)], [8.4, 9.9, () => T(-18, 9, 4)], [10.7, 13.3, () => cheer(-1)], [14.1, C, take(3, -1)]], c, C);
    const busy = c < 10.3 || c > 16.6, F = V.mix(busy ? V.mix(right, [tx, right[1], right[2]], 0.4) : V.mix(right, T(tx, 30, tz), 0.9), T(2, 4, 13), hump(boom + 0.1, boom + 0.7, 16.2, 16.8, c)), [yaw, pitch] = toward(F, o.eye), a = far(right, 1, o), b = far(left, -1, o), side = clamp((right[0] - 10) / 18, 0, 1), us = max(hump(10.8, 11.15, 11.7, 11.95, c), hump(14.6, 15, 15.8, 16.3, c));
    turn(X, 1, E(o.lean + 6 - 7 * joy + 1.4 * laugh * sin(t * 13) * (1 - o.big) - 12 * oh + 7 * max(a, b), 1 + 25 * (b - a), 14 * side * o.big), w); turn(X, 2, E((pitch * 0.36 - 3 - 6 * o.big) * (1 - us) - 4 * us - 4 * oh, yaw * 0.42 * (1 - us), 4 * hold + 5 * joy * sin(t * 7) - 6 * laugh + 5 * side * o.big), w); ears(X, 5 * joy - 14 * oh, 9 * oh - 3 * joy, w * max(joy, oh));
    hands(X, rig, null, (s) => (s > 0 ? right : left), w, [0.95, -0.3, -0.35]);
    return { head: 1 - 0.95 * us, eye: us > 0.4, lid: 0.95 * max(hump(10.85, 11, 11.45, 11.65, c), hump(14.45, 14.65, 15.6, 15.9, c)), glad: us > 0.05 ? 1 : 0, mouth: 1.2 * joy * (c < boom ? 1 : 0) + 0.95 * oh + 1.1 * laugh + 0.16 * hold, look: [clamp(yaw / 40, -0.8, 0.8), clamp(-pitch / 44, -0.75, 0.5)], held };
  },
  // Il plie sa petite couverture : un côté, l'autre, puis en deux ; il la tapote. Elle est si douce qu'il pose la tête dessus et s'endort… il
  // se réveille en sursaut, et la déplie.
  plier(X, rig, t, w, o) {
    const C = 21, c = t % C, T = (x, y, z) => [x, o.y + y, o.z + z], flap = (a, b) => hump(a, a + 1.5, b, b + 1.3, c), f = [flap(1, 18.1), flap(2, 18.1), hump(4.9, 6.4, 16.7, 17.8, c)], base = T(0, 0.75, 0.6), at = (x, z, y = 0.5) => V.add(base, cover([x, y, z], [0, 1, 0], f)[0]);
    const nap = hump(10, 11.3, 15.1, 15.28, c), start = hump(15.12, 15.25, 16, 16.6, c), pat = (s) => hump(7.2, 7.4, 8.9, 9.1, c) * max(0, sin((c - 7.2) * 8 + (s > 0 ? 0 : PI))), hold = (x, z, y = 4.2) => (c) => V.add(at(x, z), [x > 0 ? 1.5 : -1.5, y, -2]);
    const packet = (s) => T(s * (12 + 3 * nap + 13 * glee), 8.2 + 3.4 * pat(s) - 2.6 * glee, 10 - 5 * glee - 3.5 * start), glee = hump(9.1, 9.5, 10.1, 10.8, c), H = (s) => paws([[0, 0.55, () => T(s * (17 + 9 * sin(PI * c)), 5.6, 4.5)], [s < 0 ? 1 : 2, s < 0 ? 2.5 : 3.5, hold(s * 30.5, 2.5)], [4, 4.6, () => T(s * (9 + 3 * sin(c * 9)), 7, 7)], [4.9, 5.7, () => V.add(at(s * 13, 0.8), [s * 2, 3.6 + 1.6 * f[2], -3 - 1 * f[2]])], [6.6, 16.4, () => packet(s)], [17.1, 17.75, () => V.add(at(s * 14, 5.5, -0.5), [s * 2.5, 4.4, -3])], [18.1, 19.4, hold(s * 30.5, 2.5)], [20, C, () => T(s * (17 + 9 * sin(PI * (c - C))), 5.6, 4.5)]], c, C);
    const right = H(1), left = H(-1), mid = V.mul(V.add(right, left), 0.5), [yaw, pitch] = toward([c < 4 ? right[0] + left[0] : 0, mid[1], mid[2] + 4], o.eye), breath = nap * sin(t * 1.9);
    turn(X, 1, E(o.lean + 7 + 11 * max(far(right, 1, o), far(left, -1, o)) * (1 - nap) - 3 * o.big + (22 - 6 * o.big) * nap - 6 * start - 7 * glee + 0.6 * breath, 0.16 * yaw * (1 - nap)), w); turn(X, 2, E((pitch * 0.36 - 2 - 6 * o.big) * (1 - nap) + 13 * nap - 7 * start - 5 * glee, yaw * 0.4 * (1 - nap) + 22 * hump(15.3, 15.6, 15.8, 16.1, c) - 16 * hump(15.8, 16.1, 16.3, 16.6, c), 8 * nap + 4 * glee), w); ears(X, -7 * nap + 6 * start, 8 * nap - 4 * start, w * max(nap, start));
    hands(X, rig, null, (s) => (s > 0 ? right : left), w, [0.95, -0.3, -0.35]);
    return { head: 1, lid: ss(0.55, 0.95, nap), glad: glee > 0.4 ? 1 : 0, mouth: 0.9 * start + 0.7 * glee, look: [clamp(yaw / 40, -0.7, 0.7), clamp(-pitch / 44, -0.8, 0.3) * (1 - start)], emit: nap > 0.97 ? { k: 'z', p: rig.where(X, 'head', [16, 146, 14]), every: 1.25 } : null,
      held: { couverture: { p: base, q: [0, 0, 0, 1], k: w, form: { key: f.map((v) => v.toFixed(3)).join(), f } } } };
  },
  // Il construit un voilier, pièce par pièce, d'après son plan. Le mât penche : il le rattrape, et retient son souffle. Les voiles se déplient, le
  // fanion se pose tout en haut ; il souffle dessus, prend le bateau, le fait voguer sur ses vagues, nous le montre… et en commence un autre.
  maquette(X, rig, t, w, o) {
    const C = 27, n = floor(t / C), c = t - n * C, T = (x, y, z) => [x, o.y + y, o.z + z], b0 = o.big, dock = T(DOCK.x + 2 * b0, 1.6, DOCK.z + 2 * b0), sail = hump(16.7, 17.5, 21, 21.8, c), show = hump(21.2, 21.9, 22.9, 23.4, c), u = c - 17;
    const draw = hump(13.9, 14.35, 14.45, 14.75, c), blow = hump(14.5, 14.75, 15.7, 16.1, c), rock = 3.5 * sin(t * 6) * hump(14.7, 15.1, 15.9, 16.6, c), here = c < 24.05 ? 1 - ss(23.15, 23.7, c) : ss(24.15, 24.5, c), S = max(0.02, (1 - 0.14 * b0) * here);
    const top = V.add(dock, V.add(V.mul([3 + 4 * sin(u * 1.55), 5 + 3 * sin(u * 3.1), 2 + 2 * b0], sail), V.mul([-5 + 5 * b0, 9 - 3 * b0, 3], show))), lap = T(6, -10, -6);
    const B = c < 23.1 ? top : route([[23.1, top], [23.5, T(12, 10, 0)], [24, lap], [24.1, lap], [24.5, T(10, 9, 0)], [25.4, dock, 3], [C, dock]], c), qB = Q.mul(Q.axis(0, 1, 0, DOCK.yaw + 10 * sail * sin(u * 1.55) - 14 * show), Q.mul(Q.axis(1, 0, 0, rock), Q.axis(0, 0, 1, (11 - 3 * b0) * sail * cos(u * 3.1) + 0.5 * rock))), on = (v) => V.add(B, Q.rot(qB, V.mul(v, S)));
    // chaque pièce : [il la prend dans la boîte, elle passe d'une patte à l'autre, elle est en place], par où il la tient, où elle va
    const tilt = -12 * hump(4.2, 4.95, 5.25, 5.75, c), open = ss(9.15, 9.8, c), lying = Q.mul(Q.axis(0, 1, 0, 8), Q.axis(0, 0, 1, -84)), part = (a, b, d, grip, foot, long, qe = qB, over = 6) => {
      const on1 = on(foot), end = V.add(on1, Q.rot(qe, [0, grip, 0])), k = w * S * (c < 24 ? ss(a - 0.05, a + 0.35, c) : 0), low = long ? 7.5 : 5; if (c >= d) return { p: on1, q: qe, k, g: end };
      const g = route([[0, T(KIT[0], low, KIT[1])], [a, T(KIT[0], low, KIT[1])], [a + 0.45, T(KIT[0] + 4, 13.5, KIT[1] - 1)], [b - 0.1, T(3, 11.5, 11)], [b + 0.15, T(3, 11.5, 11)], [mix(b + 0.15, d - 0.45, 0.5), T(20, 14, 15)], [d - 0.45, V.add(end, [0, over, 1])], [d, end]], c), q0 = Q.axis(0, 0, 1, -14), q = c < b ? Q.mix(q0, long ? lying : q0, ss(a + 0.05, a + 0.6, c)) : Q.mix(long ? lying : q0, qe, ss(b + 0.15, d - 0.5, c)); return { p: V.sub(g, Q.rot(q, [0, grip, 0])), q, k, g };
    };
    const FOOT = [1.5, 4.9, 0], mast = part(0.9, 2.2, 3.7, MAST * S, FOOT, 1, Q.mul(qB, Q.axis(0, 0, 1, tilt))), sails = part(6.9, 8, 9.2, RIG * S, FOOT, 1), flag = part(10.1, 11.1, 12.3, 1.4 * S, [1.5, 27.6, 0], 0, qB, 3), held = {};
    const stern = (c) => wrist(on([-13.5, 4.6, 0]), 1, 5.5), hold = (g) => (c) => wrist(g, 1, 5.5), give = (g) => () => wrist(g, -1, 5.5), rest = () => T(-13.5, 5.5 + 1.2 * sail * abs(sin(t * 3.1)), 1.2), M = V.add(mast.p, Q.rot(mast.q, [0, (MAST - 2.5) * S, 0]));
    const right = paws([[0, 1.75, stern], [2.15, 4, hold(mast.g)], [4.45, 4.7, stern], [5.15, 6.05, () => wrist(M, 1, 7)], [6.75, 7.6, stern], [7.95, 9.6, () => wrist(V.add(sails.g, Q.rot(qB, [-7 * open, -4 * open, 0])), 1, 5.5)], [10.05, 10.7, stern], [11.05, 12.5, () => V.add(flag.g, V.mix([1, 5, -2.5], [-4.5, -1.5, -3.5], ss(11.4, 11.85, c)))], [13.6, C, stern]], c, C), left = paws([[0.85, 2.25, give(mast.g)], [2.9, 6.1, rest], [6.85, 8.05, give(sails.g)], [8.7, 9.4, rest], [10.05, 11.1, give(flag.g)], [11.55, C, rest]], c, C);
    const oh = hump(4.6, 4.9, 5.5, 6, c), breath = max(hump(5.3, 5.8, 6.5, 6.9, c), hump(11.6, 12, 12.6, 13, c)), glad = max(hump(13, 13.4, 13.9, 14.3, c), show), focus = c < 2.2 ? mast.g : c > 6.7 && c < 9 ? sails.g : c > 9.9 && c < 13 ? flag.g : on([0, 12, 0]), was = c > 6.7 && c < 9 ? ss(6.7, 7.2, c) : c > 9.9 && c < 13 ? ss(9.9, 10.4, c) : c >= 13 ? ss(13, 13.5, c) : c < 2.2 ? ss(0, 0.8, c) : 1, F = V.mix(on([0, 10, 0]), focus, was), [yaw, pitch] = toward([F[0], max(F[1], o.y + 8), max(F[2], o.z + 6)], o.eye), a = far(right, 1, o), b = far(left, -1, o), side = clamp((right[0] - 8) / 16, 0, 1);
    turn(X, 1, E(o.lean + 7 - 4 * show - 5 * oh - (5 - 2 * b0) * draw + 3 * blow + 7 * max(a, b), 25 * (b - a) - 3 * blow, (4 + 8 * side + 3 * sail) * b0 + 4 * sail + 3 * sail * sin(u * 1.55)), w); turn(X, 2, E((pitch * 0.36 * (1 - 0.7 * hump(22.9, 23.5, 24.3, 25, c)) - 3 - 6 * b0) * (1 - glad) - 3 * glad - 4 * oh - (7 - 3 * b0) * draw + 4 * blow, yaw * 0.44 * (1 - glad) + 6 * blow, 5 * breath - 5 * oh + 5 * glad + 4 * sail * sin(u * 1.55 + 0.6) + 5 * side * b0), w); ears(X, 5 * glad - 9 * oh, 6 * oh - 3 * glad, w * max(glad, oh));
    hands(X, rig, null, (s) => (s > 0 ? right : left), w, [0.95, -0.3, -0.35]);
    held.coque = { p: B, q: qB, k: w * S, tint: HULLS[(n + (c > 24.05 ? 1 : 0)) % 3] }; held.mat = { p: mast.p, q: mast.q, k: mast.k }; held.voiles = { p: sails.p, q: sails.q, k: sails.k, s: [mix(0.14, 1, open), 1, mix(0.5, 1, open) + 0.8 * blow * (1 + 0.15 * sin(t * 13))] };
    held.fanion = { p: flag.p, q: Q.mul(flag.q, Q.axis(0, 1, 0, (10 + 14 * max(blow, sail)) * sin(t * (6 + 5 * max(blow, sail))))), k: flag.k };
    return { head: 1 - 0.95 * glad, eye: glad > 0.4, lid: (0.22 * breath + 0.35 * blow) * (1 - glad), glad: 0, mouth: 0.45 * oh + 0.42 * blow + 0.9 * glad + 0.6 * sail, look: [clamp(yaw / 40, -0.8, 0.8), clamp(-pitch / 44, -0.75, 0.4)], held, emit: blow > 0.6 ? { k: 'steam', p: rig.where(X, 'head', [8, 88, 42]), v: [0.75, -0.5, 0.1], every: 0.16 } : show > 0.9 && c < 22.4 ? { k: 'spark', p: on([10, 25, 4]), v: [0.5 * sin(t * 40), 0.4, 0], every: 0.14 } : null };
  },
};
