// Le corps du chat en volume : les formes à fondre (sdf.js), le squelette, et ce qui est peint dessus (rayures,
// taches, ventre, coussinets). Module pur, testé dans scripts/r3d.test.mjs.
//
// Mêmes mesures que le dessin (draw.js) : (0, 0, 0) est le sol entre les pattes, le chat debout mesure environ 165.
// x : la droite de l'image quand il nous regarde ; y : vers le haut ; z : devant lui. Au repos (la pose de sculpture),
// il est debout, les bras écartés et la queue droite derrière : rien ne se touche, donc rien ne se colle.
import { HAIR, colorsOf, eyesOf } from '../catalog.js';
import { field, frame, hitZ, skin, slope } from './sdf.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const SIDES = [['L', -1], ['R', 1]]; // L : à gauche de l'image quand il nous regarde

// ---------- Le squelette ----------
export const TAIL_N = 8;
// La queue au repos : droite derrière lui, un peu montante. len : sa longueur.
const tailLen = (look) => (look.tail === 'courte' ? 36 : look.tail === 'touffue' ? 84 : 88);
export const bushyOf = (look) => (look.tail === 'touffue' ? 1 : HAIR[look.hair].fur); // sa queue est-elle touffue ? (0 à 1)
const TAIL0 = [0, 37, -12], TAILD = [0, 0.16, -0.987];
export const tailAt = (look, t) => { const l = tailLen(look) * t; return [TAIL0[0] + TAILD[0] * l, TAIL0[1] + TAILD[1] * l, TAIL0[2] + TAILD[2] * l]; };
const ARM = (s) => [[s * 14.5, 79, 0], [s * 26.5, 66.5, 1], [s * 37, 54, 2]];
const LEG = (s) => [[s * 13.6, 37, 0], [s * 13.8, 20, 0.5], [s * 13.8, 7.5, 0]];
// [nom, parent, place au repos], du bassin vers les bouts.
export function bonesOf(look) {
  const out = [['root', null, [0, 0, 0]], ['hips', 'root', [0, 40, 0]], ['spine', 'hips', [0, 53, 0]], ['chest', 'spine', [0, 69, 0]], ['neck', 'chest', [0, 84, 0]], ['head', 'neck', [0, 93, 0]]];
  for (const [n, s] of SIDES) {
    out.push(['ear' + n, 'head', [s * 21, 134, -4]]);
    const A = ARM(s), L = LEG(s);
    out.push(['arm' + n, 'chest', A[0]], ['fore' + n, 'arm' + n, A[1]], ['hand' + n, 'fore' + n, A[2]]);
    out.push(['thigh' + n, 'hips', L[0]], ['shin' + n, 'thigh' + n, L[1]], ['foot' + n, 'shin' + n, L[2]]);
  }
  for (let i = 0; i < TAIL_N; i++) out.push(['tail' + i, i ? 'tail' + (i - 1) : 'hips', tailAt(look, i / TAIL_N)]);
  out.push(['x0', 'chest', [0, 80, 14]], ['x1', 'chest', [0, 80, -12]], ['x2', 'head', [0, 150, 0]]); // ce qui se balance : un pan d'écharpe, un sac, un pompon (rig.mount)
  for (let i = 0; i < 12; i++) out.push(['k' + i, 'hips', [24 * Math.sin((i * Math.PI) / 6), 51, 20 * Math.cos((i * Math.PI) / 6)]]); // les panneaux d'une jupe (skirt.js)
  return out;
}

// ---------- Les formes ----------
// W : le poids (0 à 3) ; les rondeurs suivent celles du dessin.
// bare : ce que ses vêtements font à son poil (bareOf, wear.js). flat : habillé, son buste, ses bras et ses jambes ont la forme du
// poil court ; neck : un col ou une écharpe ; head, tail, ears : sous une capuche, un costume, un chapeau ; cut : le patron (buildCat).
// jaw : des joues plus carrées (grow.js).
export function shapesOf(look, W = 0, bare = {}, jaw = 0) {
  const bw = 4.6 * W, fur = bare.cut ? 0 : HAIR[look.hair].fur, S = [];
  const e = (g, c, r, k, m) => S.push({ t: 'e', g, c, r, k, m, ...(g === 'head' ? { grp: 1, gk: 3.2 } : {}) });
  const c = (g, a, b, ra, rb, k) => S.push({ t: 'c', g, a, b, ra, rb, k, ...(g === 'head' ? { grp: 1, gk: 3.2 } : {}) });
  const mane = fur * 1.6, puff = bare.flat ? 0 : mane; // le poil long gonfle un peu la tête et tout le corps
  // le buste : une poire
  e('torso', [0, 49.5, 0.5 + W * 1.6], [22.8 + bw * 1.1 + puff, 21 + W * 0.7, 18.5 + bw + puff], 0);
  e('torso', [0, 71, 0], [18.6 + bw * 0.6 + puff, 20, 15.2 + bw * 0.45 + puff], 16);
  c('torso', [0, 78, 0], [0, 96, 0], 12.5 + W * 0.6 + puff, 11, 9);
  // la tête : un crâne rond, des joues larges et basses, un petit museau
  const ck = W * 2.3;
  e('head', [0, 119.5, -1], [36.5 + ck * 0.8 + mane * 0.5, 29.8, 30.5], 7);
  e('head', [0, 106.5 - jaw * 0.4, 2.5], [39.2 + ck * 1.15 + mane + jaw, 21.6 + W * 0.3 + jaw * 0.3, 29.5 + W], 15);
  e('head', [0, 98.5, 27.5], [12.5, 8.2, 9.5], 9);
  for (const [n, s] of SIDES) {
    if (!bare.ears) ear(S, look, n, s);
    const [a0, a1, a2] = ARM(s), [l0, l1, l2] = LEG(s), wl = W * 0.9;
    c('arm' + n, a0, a1, 7.6 + bw * 0.12 + puff * 0.5, 6.4 + puff * 0.5, 6);
    c('arm' + n, a1, a2, 6.4 + puff * 0.5, 6.2 + puff * 0.4, 3);
    e('arm' + n, [a2[0] + s * 1.6, a2[1] - 2, a2[2] + 0.4], [7.2, 7.6, 7], 4);
    c('leg' + n, [l0[0] + s * (1.2 + wl * 0.5), l0[1] + 1.5, l0[2]], l1, 9.8 + wl + puff * 0.4, 7.4 + wl * 0.6 + puff * 0.4, 6);
    c('leg' + n, l1, l2, 7.4 + wl * 0.6 + puff * 0.4, 6.3 + puff * 0.4, 3);
    e('leg' + n, [l2[0] + s * 0.4, 5.6, 4.8], [9.2, 6.6, 12.6], 5);
  }
  // la queue. Le poil long l'épaissit ; habillé, seulement après sa naissance (free) : le tissu qui en fait le tour ne fait pas de bosse
  const plain = bare.cut && !bare.tail, bushy = bushyOf(plain ? { ...look, hair: 'court' } : look), N = 7, l = tailLen(look), free = bare.flat && !bare.tail && look.tail !== 'touffue' ? 17 + W * (look.tail === 'courte' ? 2.5 : 4) : 0;
  const tr = (t) => { const b = free ? bushy * ss(free, free + Math.min(14, (l - free) * 0.6), t * l) : bushy; return 0.5 * (9.5 + b * 8) * (0.84 - b * 0.2 + (0.4 + b * 0.2) * Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.02))); };
  const end = plain ? 40 / l : 1; // (sur le patron, seulement ce que le bord d'un tissu peut toucher)
  for (let i = 0; i < N; i++) if (i / N < end) c('tail', tailAt(look, i / N), tailAt(look, (i + 1) / N), tr(i / N), tr((i + 1) / N), i ? 3 : 6);
  const L = []; locks(L, look, W, { fur, bushy, tr, ck, bw, free: free / l, end }); if (fur && bare.flat && bare.neck) lift(L, S);
  for (const s of L) if (s.g === 'head' || s.g === 'tail' ? !bare[s.g] : !bare.flat && !(bare.neck && s.g === 'torso' && s.a[1] > 80)) S.push(s);
  return S;
}
// Devant un col ou une écharpe, les mèches du visage tombent par-dessus : de sa racine à sa pointe, chacune s'écarte du corps, un peu
// plus que le tissu n'est épais. Sinon, celles du menton partiraient de l'intérieur du col, et le perceraient.
const ROOM = 5.2;
function lift(L, S) {
  const f = field(S.filter((s) => /^(torso|arm)/.test(s.g)));
  const off = (p, r) => { const d = f(...p) - r, g = slope(f, ...p, 1), n = Math.hypot(...g) || 1; return d < ROOM ? p.map((v, i) => v + (g[i] / n) * (ROOM - d)) : p; };
  for (const s of L) if (s.g === 'head') { s.a = off(s.a, s.ra); s.b = off(s.b, s.rb); }
}
// Le poil mi-long et long : des mèches pointues aux joues, au cou, sur les pattes, aux flancs, tout le long de la queue (de free à end).
function locks(S, look, W, { fur, bushy, tr, ck, bw, free, end }) {
  const lock = (g, a, d, l, r, k = 4.5) => { const n = Math.hypot(d[0], d[1], d[2]); S.push({ t: 'c', g, a, b: [a[0] + (d[0] / n) * l, a[1] + (d[1] / n) * l, a[2] + (d[2] / n) * l], ra: r, rb: g === 'tail' ? 1.6 : 1.15, k, lock: 1, ...(g === 'head' ? { grp: 1, gk: 3.2 } : {}) }); };
  // la queue touffue a ses mèches même sur un poil court
  if (bushy) for (let i = 1; i < 12; i++) { const t = 0.1 + i * 0.07; if (t < free || t > end) continue; const a = i * 2.4, p = tailAt(look, Math.min(0.97, t)), R = tr(t), u = Math.sin(a), v = Math.cos(a); lock('tail', [p[0] + u * R * 0.55, p[1] + v * R * 0.55, p[2]], [u * 0.8, v * 0.8 + TAILD[1] * 0.8, TAILD[2] * 0.9], (R * 0.62 + 6.5) * (0.5 + 0.5 * bushy), R * 0.42 + 1.2); }
  if (!fur) return;
  const L = 0.42 + fur * 0.58;
  // les joues : des rangs de mèches qui descendent, du devant de l'oreille à la nuque (phi : 0 sur le côté, + vers nous)
  for (const [phi, list] of [[4, [[-14, 7], [6, 11], [26, 13], [47, 12]]], [-34, [[-4, 8], [17, 12], [38, 12]]], [-68, [[4, 8], [27, 11]]], [38, [[24, 7], [46, 10], [66, 8]]]]) for (const [n, s] of SIDES) list.forEach(([th, l], i) => {
    const f = ((phi + (n === 'L' ? 3 : 0)) * Math.PI) / 180, h = (th * Math.PI) / 180, cx = Math.cos(h), sx = Math.sin(h), X = s * Math.cos(f), Z = Math.sin(f);
    lock('head', [X * (34.5 + ck) * cx, 106.5 - 18.5 * sx, 2.5 + Z * 26 * cx], [X * (0.55 + 0.45 * cx), -0.42 - sx * 0.75, Z * (0.5 + 0.4 * cx)], (l + 4) * L, 6.4);
  });
  lock('head', [0, 92, -21], [0, -0.75, -0.75], 13 * L, 6.4); // la nuque
  // le jabot, le tour du cou
  for (const [a, l] of [[0, 15], [26, 13], [-26, 13], [54, 12], [-54, 12], [90, 11], [-90, 11], [132, 11], [-132, 11], [180, 12]]) { const q = (a * Math.PI) / 180; lock('torso', [Math.sin(q) * 10, 85 - Math.abs(a) * 0.01, Math.cos(q) * 9], [Math.sin(q) * 0.62, -0.95, Math.cos(q) * 0.72], (l + 4) * L, 5.6, 5); }
  // les flancs, les coudes, l'arrière des pattes
  for (const [, s] of SIDES) for (const [x, y, z, dx, dy, dz, l, r] of [[17, 45, 7, 0.55, -0.9, 0.3, 11, 6], [19, 47, -5, 0.6, -0.9, -0.3, 12, 6], [9, 44, -13, 0.25, -0.9, -0.6, 11, 6], [7, 42, 13, 0.1, -0.95, 0.4, 10, 5.6]]) lock('torso', [s * (x + bw * 0.8), y, z + Math.sign(z) * bw * 0.6], [s * dx, dy, dz], l * L, r, 5);
  for (const [n, s] of SIDES) {
    const [a0, a1, a2] = ARM(s), [l0, l1, l2] = LEG(s), at = (p, q, t) => lerp3(p, q, t);
    for (const [p, q, t, d, l] of [[a0, a1, 0.72, [0.1, -0.75, -0.7], 11], [a1, a2, 0.5, [0.25, -1, -0.3], 10], [a1, a2, 0.9, [0.45, -0.9, 0.25], 9]]) lock('arm' + n, at(p, q, t), [s * d[0], d[1], d[2]], l * L + 2, 5, 3.5);
    for (const [p, q, t, d, l] of [[l0, l1, 0.55, [0.5, -0.8, -0.55], 13], [l1, l2, 0.2, [0.55, -0.8, -0.2], 11], [l1, l2, 0.55, [0.1, -0.7, -0.75], 11]]) lock('leg' + n, at(p, q, t), [s * d[0], d[1], d[2]], l * L + 2, 5.2, 3.5);
  }
}
// Une oreille : un cornet aplati, creux devant. Selon la forme choisie : pointues, rondes, pliées, grandes, de lynx.
function ear(S, look, n, s) {
  const E = {
    pointues: { b: [22, 129.5, -3], t: [36.8, 159, -7], ra: 17.4, rb: 2.7 }, lynx: { b: [22, 129.5, -3], t: [37.2, 159, -7], ra: 17.2, rb: 2.5 },
    grandes: { b: [22.5, 130, -3], t: [40, 168, -8], ra: 19, rb: 2.8 }, rondes: { b: [22.5, 131, -4], t: [29.5, 145, -6], ra: 12.6, rb: 9 }, pliees: { b: [22, 132, -3], t: [30, 141, 5], ra: 12, rb: 6.5 },
  }[look.ears] || null;
  if (!E) return;
  const a = [s * E.b[0], E.b[1], E.b[2]], b = [s * E.t[0], E.t[1], E.t[2]], up = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...up), m = frame(up, look.ears === 'pliees' ? [s * 0.3, 1.2, 0.5] : [s * 0.3, 0, 1]);
  S.push({ t: 'c', g: 'ear' + n, grp: 1, a, b, m, l, ra: E.ra, rb: E.rb, w: 1, f: look.ears === 'rondes' || look.ears === 'pliees' ? 0.52 : 0.42, k: 5 });
  if (look.ears !== 'pliees') {
    const at = (v, f) => [a[0] + m[1][0] * v + m[2][0] * f, a[1] + m[1][1] * v + m[2][1] * f, a[2] + m[1][2] * v + m[2][2] * f];
    S.push({ t: 'c', g: 'ear' + n, cut: true, a: at(8, 7.4), b: at(l * 0.84, 3.8), m, l: l * 0.84 - 8, ra: E.ra * 0.62, rb: Math.max(1, E.rb * 0.45), w: 1, f: 0.42, k: 5 });
  }
  if (look.ears === 'lynx') S.push({ t: 'c', g: 'ear' + n, grp: 1, a: [s * 37, 159, -7], b: [s * 41, 171.5, -8], ra: 2.4, rb: 1.2, k: 2 }); // le pinceau
}

// Ses yeux : leur place sur le crâne et leur taille (G : grow.js) ; leur forme reste celle qu'il a choisie.
export const eyeOf = (look, G) => ({ x: 15.8 + G.eyeAt[0], y: 114.5 + G.eyeAt[1], rx: (look.eye === 'amande' ? 9.2 : 8.7) * G.eye, ry: (look.eye === 'amande' ? 8.6 : 9.9) * G.eye });

// ---------- L'attache de la peau aux os ----------
// Chaque forme suit une chaîne d'os ; à chaque articulation, la peau passe de l'un à l'autre en douceur.
function chains(look) {
  const C = {
    torso: { names: ['hips', 'spine', 'chest', 'neck'], pts: [[0, 40, 0], [0, 52, 0], [0, 67, 0], [0, 86, 0], [0, 96, 0]], soft: 8 },
    head: { names: ['head'], pts: [[0, 90, 0], [0, 150, 0]], soft: 1 },
    tail: { names: ['hips', ...Array.from({ length: TAIL_N }, (_, i) => 'tail' + i)], pts: [[0, 38, -4], ...Array.from({ length: TAIL_N + 1 }, (_, i) => tailAt(look, i / TAIL_N))], soft: tailLen(look) / TAIL_N * 0.7 },
  };
  for (const [n, s] of SIDES) {
    const A = ARM(s), L = LEG(s);
    C['arm' + n] = { names: ['chest', 'arm' + n, 'fore' + n, 'hand' + n], pts: [[s * 7, 82, 0], A[0], A[1], A[2], [s * 43, 47, 2]], soft: 5.5 };
    C['leg' + n] = { names: ['hips', 'thigh' + n, 'shin' + n, 'foot' + n], pts: [[s * 13.6, 48, 0], L[0], L[1], L[2], [L[2][0], 0, 0]], soft: 5.5 };
    C['ear' + n] = { names: ['head', 'ear' + n], pts: [[s * 18, 122, -3], [s * 22.5, 136, -4], [s * 36, 160, -8]], soft: 6 };
  }
  // l'abscisse de chaque articulation
  for (const c of Object.values(C)) { let l = 0; c.J = [0]; c.pts.slice(1).forEach((p, i) => { l += Math.hypot(p[0] - c.pts[i][0], p[1] - c.pts[i][1], p[2] - c.pts[i][2]); c.J.push(l); }); }
  return C;
}
// Où l'on est le long d'une ligne brisée : l'abscisse.
function along(pts, x, y, z) {
  let best = 1e18, at = 0, L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, l = Math.sqrt(l2);
    const t0 = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2, t = clamp(t0, i ? 0 : -9, i === pts.length - 2 ? 9 : 1);
    const ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, ez = z - a[2] - dz * t, d = ex * ex + ey * ey + ez * ez;
    if (d < best) { best = d; at = L + t * l; }
    L += l;
  }
  return at;
}
const REG = { head: 0, ear: 1, torso: 2, arm: 3, leg: 3, tail: 4 };
const regOf = (g) => REG[g.replace(/[LR]$/, '')];

const TIPS = { y: [134, 146], z: -5, k: 0.42, q: 0.62, deep: [28, 36] }; // la pointe de ses oreilles est mince : la peau s'y calcule plus finement
// Le chat entier, prêt pour la carte graphique : la peau, ses attaches, sa région (tête, oreilles, buste, membres ; le
// reste : la queue), et de quoi poser le visage dessus. zone : la part du bras, de la jambe, de la queue ; run : où l'on est le
// long du bras (0 : l'épaule) ou de la queue (0 : sa base). o : { weight, h (finesse), bare et jaw (voir shapesOf) }.
// Habillé, un chat à poil long a aussi un patron (cut) : la même peau à poil court, sans une mèche, jusqu'au cou. Ses vêtements y sont
// coupés (clothes, wear.js) : ils tombent donc comme sur un chat à poil court, et les longs poils de ses joues ne tirent pas sur les cols.
export function buildCat(look, o = {}) { const cat = sculpt(look, o); if (o.bare && o.bare.flat && HAIR[look.hair].fur) cat.cut = sculpt(look, { ...o, bare: { ...o.bare, cut: true } }); return cat; }
export const CHIN = 97; // le patron s'arrête là : au-dessus, il n'y a que la tête, ses chapeaux et ses capuches (hats.js)
function sculpt(look, { weight = 0, h = 2, bare = {}, jaw = 0 }) {
  const shapes = shapesOf(look, weight, bare, jaw), fur = bare.cut ? 0 : HAIR[look.hair].fur * 8, bones = bonesOf(look), id = Object.fromEntries(bones.map((b, i) => [b[0], i])), C = chains(look);
  const f = field(shapes, { floor: 0 });
  const tl = tailAt(look, 1), r = 47 + weight * 4 + (bare.flat ? Math.ceil(fur / h) * h : fur); // (habillé : un nombre entier de pas en plus, pour retrouver au point près la peau du poil court)
  const { pos, nor, idx, list } = skin(f, [-r - 3, -5, tl[2] - 12, r + 3, bare.cut ? CHIN : look.ears === 'grandes' || look.ears === 'lynx' ? 178 : 168, 44 + weight * 6], h, bare.ears ? null : TIPS);
  const n = pos.length / 3, nb = id.x0, skI = new Uint8Array(n * 4), skW = new Uint8Array(n * 4), reg = new Uint8Array(n * 4), zone = new Uint8Array(n * 3), run = new Float32Array(n), lim = new Float64Array(3);
  const own = f.shapes.map((s) => ({ r: regOf(s.g), m: s.g.startsWith('arm') ? 0 : s.g.startsWith('leg') ? 1 : s.g === 'tail' ? 2 : -1, J: C[s.g].J, pts: C[s.g].pts, soft: Math.min(C[s.g].soft, 8), ids: C[s.g].names.map((b) => id[b]) })), w = new Float32Array(nb), g = new Float32Array(5), ds = new Float64Array(own.length);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], L = list(x, y, z), k = f.each(L, x, y, z, ds);
    w.fill(0); g.fill(0); lim.fill(0); let m = 1e9, top = 0; for (let j = 0; j < k; j++) if (ds[j] < m) m = ds[j];
    for (let j = 0; j < k; j++) {
      const q = Math.exp((m - ds[j]) / 1.7); if (q < 0.004) continue;
      const c = own[L[j]], at = along(c.pts, x, y, z); g[c.r] += q; if (c.m >= 0) { lim[c.m] += q; if (q > top) { top = q; run[i] = at - c.J[1]; } } let left = 1;
      for (let b = c.ids.length - 1; b >= 0; b--) { const v = b ? ss(c.J[b] - c.soft, c.J[b] + c.soft, at) : 1, part = Math.min(left, v); w[c.ids[b]] += q * part; left -= part; if (left <= 0) break; }
    }
    // les quatre os qui comptent le plus, en 255es
    let sum = 0, rest = 255; const o = i * 4;
    for (let j = 0; j < 4; j++) { let b = 0, bw = -1; for (let e = 0; e < nb; e++) if (w[e] > bw) { bw = w[e]; b = e; } skI[o + j] = b; ds[j] = bw; sum += bw; w[b] = -2; }
    for (let j = 0; j < 4; j++) { const v = j === 3 ? rest : Math.min(rest, Math.round((Math.max(0, ds[j]) / sum) * 255)); skW[o + j] = v; rest -= v; }
    const gs = g[0] + g[1] + g[2] + g[3] + g[4] || 1;
    for (let j = 0; j < 4; j++) reg[o + j] = Math.round((g[j] / gs) * 255);
    for (let j = 0; j < 3; j++) zone[i * 3 + j] = Math.round((lim[j] / gs) * 255);
  }
  const face = f.near(0, 107, 28, 26); // le visage : seulement les formes d'ici
  return { pos, nor, idx, skI, skW, reg, zone, run, bones, shapes, field: f, hit: (x, y) => hitZ(f, x, y, 80, -60, face) };
}
// ---------- Ce qui est peint sur le pelage ----------
// Une marque : { k: 'soft' (tache douce : c, r, hold), 'line' (trait de a à b, de rayon ra à rb), 'hoop' (rayure qui
// tourne autour d'un axe : c, n, w, max, ref, end, slope) }, col, op, reg (la région ; null : partout), sym (les deux
// côtés), side ('front', 'down' : seulement les poils tournés vers là), arc (le centre du crâne : le trait en suit la rondeur).
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixH = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const PINK = '#E3A196', PAD = '#DE8F88', LINE = '#33201F';

export function coatOf(look, W = 0) {
  const K = colorsOf(look), { pattern: p, spots = [], ears } = look, bw = 4.6 * W, ck = W * 2.3, M = [];
  const soft = (reg, c, r, col, op = 1, hold = 0.55, o = {}) => M.push({ k: 'soft', reg, c, r, col, op, hold, ...o });
  const line = (reg, a, b, ra, rb, col, op = 0.85, o = {}) => M.push({ k: 'line', reg, a, b, ra, rb, col, op, ...o });
  const hoop = (reg, c, n, w, max, ref, end, slope, col, op = 0.85, o = {}) => M.push({ k: 'hoop', reg, c, n, w, max, ref, end, slope, col, op, ...o });
  const sock = p === 'bicolore' || p === 'calico' || spots.includes('chaussettes');
  const eb = { pointues: [23.5, 134], lynx: [23.5, 134], grandes: [24.5, 136], rondes: [23, 134], pliees: [24, 134] }[ears], et = { pointues: [34.6, 153], lynx: [34.6, 153], grandes: [37.6, 161], rondes: [28, 143], pliees: [29, 140] }[ears];
  // --- les grandes couleurs
  if (p === 'calico') { soft(0, [-27, 131, 0], [27, 24, 44], K.mark, 1, 0.86); soft(0, [29, 131, 0], [25, 26, 44], K.mark2, 1, 0.86); soft(2, [-22 - bw, 60, 2], [18, 19, 26], K.mark, 1, 0.87); soft(2, [23 + bw, 43, 0], [17, 17, 24], K.mark2, 1, 0.87); soft(2, [4, 70, -18], [15, 12, 12], K.mark, 1, 0.86); soft(4, tailAt(look, 0.97), [15, 15, 24], K.mark2, 1, 0.8); }
  if (p === 'ecaille') {
    soft(0, [-22, 132, 6], [22, 18, 34], K.mark, 0.95, 0.75); soft(0, [24, 122, 2], [19, 20, 34], K.mark2, 0.95, 0.75); soft(0, [-22, 98, 14], [14, 9, 26], K.mark2, 0.8, 0.6); soft(0, [3, 138, 16], [9, 9, 20], K.mark2, 0.8, 0.6); soft(0, [-8, 118, -28], [17, 14, 14], K.mark2, 0.9, 0.7); soft(0, [16, 104, -24], [14, 11, 14], K.mark, 0.9, 0.7);
    for (const [x, y, z, a, b, c] of [[-7, 70, 12, 9, 9, 1], [13, 57, 10, 12, 11, 2], [-12, 44, 10, 13, 9, 2], [7, 78, 10, 7, 6, 2], [2, 50, 16, 8, 7, 1], [-9, 64, -15, 12, 10, 1], [11, 48, -16, 13, 11, 2], [2, 79, -13, 9, 7, 2]]) soft(2, [x * (1 + W * 0.2), y, z], [a, b, 13], c === 1 ? K.mark : K.mark2, 0.9, 0.72);
    for (const [x, y, z, c] of [[30, 63, 2, 1], [-34, 58, 2, 2]]) soft(3, [x, y, z], [8, 9, 12], c === 1 ? K.mark : K.mark2, 0.85, 0.7);
    for (const t of [0.3, 0.68]) soft(4, tailAt(look, t), [12, 12, 10], t < 0.5 ? K.mark2 : K.mark, 0.85, 0.7);
  }
  if (p === 'calico' || p === 'ecaille') { soft(1, [-30, 148, -6], [20, 24, 26], K.mark, 1, 0.95); soft(1, [30, 148, -6], [20, 24, 26], K.mark2, 1, 0.95); }
  if (p === 'siamois') {
    soft(0, [0, 104, 26], [33, 31, 34], K.mark, 0.95, 0.3); soft(1, [30, 150, -6], [22, 28, 28], K.mark, 1, 0.9, { sym: true });
    soft(3, [42, 48, 2], [17, 19, 17], K.mark, 1, 0.45, { sym: true }); soft(3, [14, 2, 4], [18, 22, 26], K.mark, 1, 0.45, { sym: true }); soft(4, tailAt(look, 0.6), [40, 40, 70], K.mark, 1, 0.75);
  }
  // --- le ventre, la poitrine, le museau clairs
  if (p === 'uni' || p === 'ecaille') soft(2, [0, 60, 17 + bw], [15 + bw * 0.8, 28, 16], mixH(K.base, '#FFF0D8', 0.3), 0.7, 0.15);
  else { soft(2, [0, 56.5 - W * 1.4, 18 + bw], [13.5 + bw * 0.95, 25 - W * 0.8, 17], K.pale, p === 'siamois' ? 0.75 : 1, sock ? 0.84 : 0.7); soft(2, [0, 78, 14], [6.8 + W * 0.4, 19, 13], K.pale, p === 'siamois' ? 0.5 : 1, sock ? 0.8 : 0.6); }
  if (spots.includes('plastron')) soft(2, [0, 80, 13], [12, 15, 13], K.pale, 1, 0.78);
  if (spots.includes('oeil')) soft(0, [15.5, 115, 28], [16, 17, 22], K.mark, 1, 0.8);
  if (p === 'bicolore') { soft(0, [0, 95, 26], [38 + ck, 18, 30], K.pale, 1, 0.94); line(0, [0, 143, 22], [0, 108, 33], 2.4, 12.5, K.pale, 1); }
  if (spots.includes('flamme')) line(0, [0, 149, 14], [0, 106, 34], 1.4, 8.6, K.pale, 1);
  if (sock) { soft(3, [43, 47, 2], [12.5, 12.5, 12.5], K.pale, 1, 0.84, { sym: true }); soft(3, [14, 1, 5], [14, 13, 17], K.pale, 1, 0.84, { sym: true }); if (p !== 'calico') soft(4, tailAt(look, 1), [14, 14, 17], K.pale, 1, 0.78); }
  // --- le tigré : le front, les joues, le dos, les flancs, les pattes, la queue
  if (p === 'tigre') {
    const c = K.mark, C = [0, 112, 0], arc = (a, b, ra, rb, o = {}) => line(0, a, b, ra, rb, c, 0.85, { arc: C, ...o });
    // trois traits au front, qui filent vers la nuque ; deux sur chaque joue
    arc([0, 149, 4], [0, 131, 31], 2.7, 0.5); arc([9.6, 148, 6], [7.6, 132.5, 30.5], 2.5, 0.5, { sym: true });
    arc([0, 149, 2], [0, 120, -30], 2.7, 2.2); arc([9.6, 148, 4], [12.5, 121, -29], 2.5, 1.4, { sym: true }); arc([22, 142, -6], [25, 114, -25], 2.5, 0.8, { sym: true });
    arc([39, 113, -4], [28, 108.5, 25], 2.6, 0.4, { sym: true }); arc([38, 102.5, 0], [28.5, 100.5, 26], 2.3, 0.4, { sym: true }); arc([39, 113, -4], [20, 106, -28], 2.6, 0.9, { sym: true });
    line(2, [0, 88, -13], [0, 34, -20 - bw], 2.7, 2.9, c, 0.8);
    for (const y of [81, 71.5, 62, 52, 42]) hoop(2, [0, y, 0], [0, 1, 0], 2.5, 60, [0, 0, -1], 2.05, -2.2, c);
    for (const [q, w] of [[0.45, 2.3], [0.98, 2.2]]) { const A = ARM(1), a = q < 1 ? lerp3(A[0], A[1], 0.35 + q * 0.4) : A[1]; hoop(3, a, [0.64, -0.76, 0.07], w, 12, [0.75, 0.62, -0.25], 1.7, 1, c, 0.8, { sym: true }); }
    hoop(3, lerp3(ARM(1)[1], ARM(1)[2], 0.42), [0.64, -0.76, 0.07], 2.1, 12, [0.75, 0.62, -0.25], 1.7, 1, c, 0.8, { sym: true });
    for (const y of [30, 18.5]) hoop(3, [13.8, y, 0], [0, 1, 0], 2.2, 13, [0.9, 0, -0.45], 1.75, 1, c, 0.8, { sym: true });
    for (let i = 1; i < 6; i++) hoop(4, tailAt(look, i / 6 + 0.02), TAILD, 2.4, 20, [0, 1, 0], 9, 0, c, 0.8);
    soft(4, tailAt(look, 1), [9, 9, 7], c, 0.8, 0.8);
  }
  if (p === 'tachete') {
    const c = K.mark, dot = (reg, P, r) => soft(reg, P, [r, r * 0.86, r], c, 0.8, 0.82);
    for (const [x, y, r] of [[-9, 136, 3.4], [1, 139, 3], [10, 135, 3.4], [-34, 107, 3.4], [34, 106, 3.4], [-22, 129, 2.6], [23, 130, 2.8]]) { const z = 33 * Math.sqrt(Math.max(0.05, 1 - (x / 40) ** 2 - ((y - 112) / 40) ** 2)); dot(0, [x, y, z], r); }
    for (let i = 0; i < 9; i++) dot(0, [Math.sin(i * 2.4) * 22, 114 + ((i * 37) % 26), -27 + Math.abs(Math.sin(i * 2.4)) * 9], 3.4);
    for (let i = 0; i < 26; i++) { const a = 0.9 + (i * 2.399) % 4.5, y = 36 + ((i * 17) % 48), R = y > 62 ? 17 : 21 + bw; dot(2, [Math.sin(a) * R, y, Math.cos(a) * R * 0.86], 3.4 + (i % 3) * 0.7); }
    for (const [x, y, z] of [[27, 62, 7], [22, 70, -6], [33, 56, -5], [22, 33, 4], [20, 24, -5], [8, 20, 7]]) soft(3, [x, y, z], [3.2, 3, 3.2], c, 0.8, 0.82, { sym: true });
    for (let i = 1; i < 8; i++) { const [x, y, z] = tailAt(look, i / 8); dot(4, [x + (i % 2 ? 4 : -4), y + 3, z], 3.2); }
  }
  // --- le visage : museau, joues roses, dedans des oreilles
  if (p !== 'siamois') soft(0, [0, 97.5, 30], [21, 13, 18], p === 'uni' ? mixH(K.base, '#FFF4DC', 0.34) : K.pale, 1, 0.5);
  if (spots.includes('nez')) soft(0, [8.8, 101, 34], [2.5, 2.2, 12], K.mark, 0.92, 0.8);
  if (spots.includes('joue')) soft(0, [-25, 104, 25], [5.6, 4.8, 9], K.mark, 0.85, 0.85);
  soft(0, [25, 101.5, 23], [8.4, 5.8, 14], '#E8705F', 0.42, 0.15, { sym: true });
  const earC = p === 'siamois' ? K.mark : p === 'calico' || p === 'ecaille' ? null : K.base;
  if (ears !== 'pliees') line(1, [eb[0], eb[1], 2], [et[0], et[1], -3], ears === 'rondes' ? 7.4 : 9.6, ears === 'rondes' ? 5.4 : 1.2, earC ? mixH(PINK, earC, 0.12) : PINK, 1, { sym: true, side: 'front' });
  else soft(1, [24, 131, 6], [7, 4, 6], PINK, 0.7, 0.5, { sym: true, side: 'front' });
  // --- les coussinets et les doigts
  for (const [x, z, a, b] of [[14, 0.5, 5, 4.6], [8.6, 9, 2.2, 2.6], [14, 11.2, 2.3, 2.8], [19.4, 9, 2.2, 2.6]]) soft(3, [x, 0, z], [a, 4, b], PAD, 0.95, 0.8, { sym: true, side: 'down' });
  for (const x of [10.8, 17.2]) line(3, [x, 7.4, 16.6], [x, 2.6, 18], 0.62, 0.5, LINE, 0.55, { sym: true });
  const h = ARM(1)[2]; for (const q of [-2.6, 2.6]) line(3, [h[0] + 6.4, h[1] - 7 + q * 0.3, h[2] + q], [h[0] + 3.4, h[1] - 9.4, h[2] + q], 0.55, 0.45, LINE, 0.5, { sym: true });
  return { base: K.base, nose: K.nose, eyes: eyesOf(look), marks: M };
}
