// Ses activités à sa table basse, pendant le pomodoro : il tape, lit, peint, jardine, coud (écrire est dans gestures.js).
// Chacune est une petite scène qui recommence et ne dépend que de t, depuis quand elle dure : où vont ses pattes, sa tête et son
// regard, où est chaque chose qu'il tient (bench.js). Mesures : celles du chat. Module pur (testé dans scripts/r3dWorks.test.mjs).
import { BASE, riseOf, SEATED } from '../grow.js';
import { ears, hands, hump, ss, turn } from './gestures.js';
import { PF, Q, V } from './rig.js';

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

// f(X, rig, t, w, o) → comme dans gestures.js, plus : held (ce qu'il tient ou touche : { p, q, k, s : étiré, pic : son image }), emit
// (ce qui s'en échappe), eye (il nous regarde). o : { y : le dessus de la table, z : son bord, lean : tout rond, il se penche, big : petit, sa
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
};
