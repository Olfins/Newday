// Le squelette du chat en mouvement : d'une pose (où est le bassin, où regarde la tête, où sont les pattes, la
// courbe de la queue) aux matrices des os. Module pur, testé dans scripts/r3d.test.mjs.
//
// Une pose est une simple liste de nombres (PF dit ce que chacun veut dire) et quatre rotations : on peut donc passer
// de l'une à l'autre en les mélangeant, sans à-coup. Les pattes atteignent leur point par le calcul (épaule, coude,
// main) : elles ne glissent pas au sol et se posent vraiment sur le coussin. Mesures : celles de catBody.js.
// Il grandit (grow.js) : chaque os étire la part de la sculpture qu'il porte ; ses poses s'écrivent dans ses propres unités.
import { BASE } from '../grow.js';
import { bonesOf, tailAt, TAIL_N } from './catBody.js';
import { createDrape } from './skirt.js';

// ---------- Petits outils : vecteurs [x, y, z], rotations (quaternions [x, y, z, w]) ----------
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), unit: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const RAD = Math.PI / 180;
export const Q = {
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  axis: (x, y, z, deg) => { const h = (deg * RAD) / 2, s = Math.sin(h); return [x * s, y * s, z * s, Math.cos(h)]; },
  // tourner la tête : yaw (vers sa gauche ou sa droite), pitch (+ : vers le bas), roll (pencher)
  euler: (pitch, yaw = 0, roll = 0) => Q.mul(Q.mul(Q.axis(0, 1, 0, yaw), Q.axis(1, 0, 0, pitch)), Q.axis(0, 0, 1, roll)),
  // la rotation qui met le haut du corps vers up et son devant vers front
  frame: (up, front) => {
    const y = V.unit(up), z = V.unit(V.sub(front, V.mul(y, V.dot(front, y)))), x = V.cross(y, z), t = x[0] + y[1] + z[2];
    let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
    return q;
  },
  mix: (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map((i) => a[i] * (1 - t) + b[i] * t * s), l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  rot: (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; },
};
// Une rotation en 9 nombres (lignes) ; et celle qui envoie deux directions sur deux autres (l'os, et son devant).
const matQ = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
const basis = (d, f) => { const a = V.unit(d), b = V.unit(V.sub(f, V.mul(a, V.dot(f, a)))); return [a, b, V.cross(a, b)]; };
function turnTo(d0, f0, d1, f1) {
  const A = basis(d0, f0), B = basis(d1, f1), m = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push(B[0][r] * A[0][c] + B[1][r] * A[1][c] + B[2][r] * A[2][c]);
  return m;
}

// ---------- Une pose ----------
// n : les nombres. hip : la place du bassin (au repos 0, 40, 0) ; hL, hR : les poignets ; eL, eR : vers où pointent
// les coudes ; fL, fR : les chevilles ; kL, kR : vers où pointent les genoux ; t1 à t4 : les points que suit la queue ;
// ears : [avant/arrière, écart] pour chaque oreille ; lid : les paupières (0 ouvertes, 1 fermées).
// q : les rotations : bassin, poitrine, tête, pied gauche, pied droit.
export const PF = { hip: 0, hL: 3, hR: 6, eL: 9, eR: 12, fL: 15, fR: 18, kL: 21, kR: 24, t1: 27, t2: 30, t3: 33, t4: 36, ears: 39, lid: 43, mouth: 44 };
export const PN = 45;
const mirror = (v) => [-v[0], v[1], v[2]];
// o : ce qui change ; r : la patte droite, l la gauche (par défaut le miroir de la droite).
export function makePose(o) {
  const n = new Float64Array(PN), put = (k, v) => v.forEach((x, i) => { n[PF[k] + i] = x; });
  put('hip', o.hip || [0, 39.2, 0]);
  put('hR', o.hand || [25, 47, 5]); put('hL', o.handL || mirror(o.hand || [25, 47, 5]));
  put('eR', o.elbow || [0.7, 0, -1]); put('eL', o.elbowL || mirror(o.elbow || [0.7, 0, -1]));
  put('fR', o.foot || [13.6, 7.5, 0]); put('fL', o.footL || mirror(o.foot || [13.6, 7.5, 0]));
  put('kR', o.knee || [0.15, 0, 1]); put('kL', o.kneeL || mirror(o.knee || [0.15, 0, 1]));
  (o.tail || [[14, 26, -26], [36, 24, -24], [47, 44, -18], [44, 78, -16]]).forEach((p, i) => put('t' + (i + 1), p));
  put('ears', o.ears || [0, 0, 0, 0]); put('lid', [o.lid || 0]); put('mouth', [o.mouth || 0]);
  const fr = o.sole || [0, 9, 0], fl = o.soleL || [fr[0], -fr[1], -fr[2]];
  const qh = o.hips ? (o.hips.length === 4 ? o.hips : Q.euler(...o.hips)) : [0, 0, 0, 1];
  return { n, q: [qh, o.chest ? (o.chest.length === 4 ? o.chest : Q.euler(...o.chest)) : qh, o.head ? (o.head.length === 4 ? o.head : Q.euler(...o.head)) : [0, 0, 0, 1], o.soleQL || Q.euler(...fl), o.soleQ || Q.euler(...fr)] };
}
export const clonePose = (p) => ({ n: Float64Array.from(p.n), q: p.q.map((x) => [...x]) });
// Rapprocher a de b d'une part t (a change sur place).
export function blendInto(a, b, t) {
  for (let i = 0; i < PN; i++) a.n[i] += (b.n[i] - a.n[i]) * t;
  for (let i = 0; i < 5; i++) a.q[i] = Q.mix(a.q[i], b.q[i], t);
  return a;
}

// ---------- L'étirer ----------
// en [largeur, hauteur, épaisseur] ; ou le long d'un membre qui va vers d : [longueur, grosseur]
const apply = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const times = (a, b) => { const m = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return m; };
const box = (k) => (Array.isArray(k) ? [k[0], 0, 0, 0, k[1], 0, 0, 0, k[2]] : box([k, k, k]));
const rod = (d, [l, w]) => { const u = V.unit(d), m = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push((r === c ? w : 0) + (l - w) * u[r] * u[c]); return m; };
// De combien chaque os étire (G : grow.js) ; rien du tout pour le chat de toujours. R : les articulations au repos.
function stretchOf(G, R, tail) {
  const K = {}; if (G === BASE) return K;
  for (const k of ['hips', 'spine', 'chest', 'neck', 'head']) K[k] = box(G[k]);
  for (const s of ['L', 'R']) {
    K['ear' + s] = times(K.head, rod([s === 'L' ? -14.8 : 14.8, 29.5, -4], G.ear)); K['hand' + s] = box(G.hand); K['foot' + s] = box(G.foot);
    for (const [a, b, k] of [['arm', 'fore', 'arm'], ['fore', 'hand', 'arm'], ['thigh', 'shin', 'leg'], ['shin', 'foot', 'leg']]) K[a + s] = rod(V.sub(R[b + s], R[a + s]), G[k]);
  }
  for (let i = 0; i < TAIL_N; i++) K['tail' + i] = rod(tail, G.tail);
  return K;
}

// ---------- Des os aux matrices ----------
export function createRig(look, G = BASE) {
  const bones = bonesOf(look), id = Object.fromEntries(bones.map((b, i) => [b[0], i])), R = Object.fromEntries(bones.map((b) => [b[0], b[2]]));
  const skin = new Float32Array(bones.length * 12), at = {}, turn = {}; let miss = 0;
  const td = V.unit(V.sub(tailAt(look, 1), tailAt(look, 0))), K = stretchOf(G, R, td);
  // d'une articulation à l'autre : au repos (rest), puis étiré (D)
  const wide = (bone, v) => (K[bone] ? apply(K[bone], v) : v), rest = (a, b) => V.sub(R[b], R[a]), D = (a, b) => wide(a, rest(a, b)), len = (a, b) => V.len(D(a, b));
  const L = { up: len('armR', 'foreR'), fo: len('foreR', 'handR'), th: len('thighR', 'shinR'), sh: len('shinR', 'footR') };
  const tl = V.len(V.sub(tailAt(look, 1), tailAt(look, 0))) * G.tail[0], tseg = tl / TAIL_N;
  // la matrice d'un os : m (sa rotation), p (où est son articulation), s (gonfler : la respiration), long (l'allonger encore)
  function put(name, m, p, s = 1, long = null) {
    const i = id[name] * 12, r = R[name]; at[name] = p; turn[name] = m; if (K[name]) m = times(m, long ? times(long, K[name]) : K[name]);
    for (let k = 0; k < 3; k++) {
      const a = m[k * 3] * s, b = m[k * 3 + 1] * (1 + (s - 1) * 0.3), c = m[k * 3 + 2] * s;
      skin[i + k * 4] = a; skin[i + k * 4 + 1] = b; skin[i + k * 4 + 2] = c; skin[i + k * 4 + 3] = p[k] - (a * r[0] + b * r[1] + c * r[2]);
    }
  }
  // Ce qui se balance (un pan d'écharpe, un sac, un pompon ; wear.js) : m : { x0, x1, x2 : { at (sa place au repos), to (l'os qui le porte), like
  // (l'os dont il prend la taille, si ce n'est pas le même), tip (son bout, [y, z] depuis son attache : il se pose sur la table où il travaille) } }.
  // E : { fold, twist } : ses oreilles sous un chapeau, couchées sur le côté et tournées vers le bas. skirt : sa jupe (skirt.js).
  let drape = null; const hung = [], under = { fold: 0, twist: 0 }; function mount(m, E, skirt) { hung.length = 0; drape = skirt ? createDrape(skirt, { G, on, at, turn }, look.tail === 'touffue' ? 1 : 0) : null; if (skirt) skirt.ring.forEach((p, i) => { R['k' + i] = p; }); under.fold = (E && E.fold) || 0; under.twist = (E && E.twist) || 0; for (const k of ['x0', 'x1', 'x2']) if (m && m[k]) { R[k] = m[k].at; const g = K[m[k].like || m[k].to]; hung.push([k, m[k].to, g ? Math.cbrt(g[0] * g[4] * g[8]) : 1, m[k].tip]); } }
  // De combien (degrés) ce qui pend s'écarte de la verticale, vers l'avant, quand son bout touche la hauteur h (depuis son attache) ; trop court : rien.
  const propped = ([y, z], h) => { const r = Math.hypot(y, z); return -h >= r ? -90 : (Math.acos(Math.max(-1, -h / r)) - Math.atan2(z, -y)) / RAD; };
  function hang(o) { for (const [k, to, big, tip] of hung) { let [fwd, side, show, broad = 1] = (o.sway && o.sway[k]) || [0, 0, 1]; const size = show * big, a = turn[to]; if (tip && o.table != null && size > 0) fwd = Math.min(fwd, -Math.atan2(a[7], a[4]) / RAD - propped(tip, (o.table - child(to, k)[1]) / size)); const b = matQ(Q.mul(Q.axis(0, 0, 1, side), Q.axis(1, 0, 0, fwd))), m = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push((a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]) * (c ? size : size * broad)); put(k, m, child(to, k)); } }
  const child = (parent, name) => V.add(at[parent], apply(turn[parent], D(parent, name)));
  // Où est maintenant un point du chat au repos porté par cet os.
  const on = (bone, v) => V.add(at[bone], apply(turn[bone], wide(bone, V.sub(v, R[bone]))));
  const vec = (n, k) => [n[PF[k]], n[PF[k] + 1], n[PF[k] + 2]];
  // Où se trouve, dans la pose P, un point du chat au repos porté par sa poitrine ('chest') ou sa tête ('head').
  function where(P, name, v) {
    const [qh, qc, qd] = P.q, sp = V.add(vec(P.n, 'hip'), Q.rot(qh, D('hips', 'spine'))), ch = V.add(sp, Q.rot(Q.mix(qh, qc, 0.45), D('spine', 'chest'))); if (name === 'chest') return V.add(ch, Q.rot(qc, wide('chest', V.sub(v, R.chest))));
    const nk = V.add(ch, Q.rot(qc, D('chest', 'neck'))), hd = V.add(nk, Q.rot(Q.mix(qc, qd, 0.5), D('neck', 'head'))); return V.add(hd, Q.rot(qd, wide('head', V.sub(v, R.head))));
  }
  // Un membre : de S vers T en deux os, l'articulation du milieu poussée vers pole. sign : le devant de l'os au repos
  // est du côté du genou (+1) ou à l'opposé du coude (-1). Petit, il a la tête trop grosse pour ses pattes : elles s'étirent un peu
  // (G.soft) quand elles vont chercher quelque chose, en douceur, sans se tendre tout à fait.
  function limb(a, b, c, S, T, l1, l2, pole, sign) {
    let d = V.sub(T, S), dist = V.len(d), la = null, lb = null;
    if (sign < 0 && G.soft > 1) { const s = Math.min(G.soft, 1 + 0.03 * Math.log(1 + Math.exp((dist / (l1 + l2) / 0.97 - 1) / 0.03))); if (s > 1.002) { l1 *= s; l2 *= s; la = rod(rest(a, b), [s, 1]); lb = rod(rest(b, c), [s, 1]); } }
    const max = (l1 + l2) * 0.998, min = Math.abs(l1 - l2) + 0.5;
    if (dist > max) { miss = Math.max(miss, sign < 0 ? dist - max : 0); d = V.mul(d, max / dist); dist = max; } else if (dist < min) { d = V.mul(V.unit(dist < 1e-3 ? [0, -1, 0] : d), min); dist = min; }
    const u = V.unit(d); let p = V.sub(pole, V.mul(u, V.dot(pole, u))); if (V.len(p) < 1e-3) p = [0, 0, 1]; p = V.unit(p);
    const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const M = V.add(S, V.add(V.mul(u, x), V.mul(p, h))), E = V.add(S, d), front = V.mul(p, sign), f0 = [0, 0, 1];
    put(a, turnTo(rest(a, b), f0, V.sub(M, S), front), S, 1, la);
    const d2 = V.sub(E, M), fr2 = V.sub(front, V.mul(V.unit(d2), V.dot(front, V.unit(d2))));
    put(b, turnTo(rest(b, c), f0, d2, V.len(fr2) < 0.05 ? V.mul(u, -sign) : fr2), M, 1, lb);
    return E;
  }
  // P : la pose ; o.breath : -1 à 1 ; o.wave : (i) → décalage de la queue ; o.minY : le sol ou le coussin sous la queue ; o.skirt : sur
  // quoi se pose sa jupe (skirt.js, floorOf), avec dt et sway.
  function solve(P, o = {}) {
    miss = 0; const n = P.n, [qh, qc, qd, ql, qr] = P.q, br = 1 + 0.022 * (o.breath || 0);
    put('root', [1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0]);
    put('hips', matQ(qh), vec(n, 'hip'), 1 + 0.008 * (o.breath || 0));
    put('spine', matQ(Q.mix(qh, qc, 0.45)), child('hips', 'spine'), br);
    put('chest', matQ(qc), child('spine', 'chest'), 1 + 0.03 * (o.breath || 0));
    put('neck', matQ(Q.mix(qc, qd, 0.5)), child('chest', 'neck'));
    put('head', matQ(qd), child('neck', 'head'));
    const E = PF.ears;
    for (const [s, k, side] of [['L', 0, -1], ['R', 2, 1]]) {
      let e = Q.axis(1, 0, 0, n[E + k]); if (under.twist) e = Q.mul(Q.axis(0, 1, 0, side * under.twist), e); const m = matQ(Q.mul(qd, Q.mul(Q.axis(0, 0, 1, -side * (n[E + k + 1] + under.fold)), e)));
      put('ear' + s, m, child('head', 'ear' + s));
      const hp = child('hips', 'thigh' + s), foot = limb('thigh' + s, 'shin' + s, 'foot' + s, hp, vec(n, 'f' + s), L.th, L.sh, vec(n, 'k' + s), 1);
      put('foot' + s, matQ(s === 'L' ? ql : qr), foot);
    }
    tail(P, o); if (drape) drape.solve(o.skirt).forEach(([m, p], i) => put('k' + i, m, p));
    for (const s of ['L', 'R']) { // (les bras après la jupe : ses mains se posent dessus)
      const to = vec(n, 'h' + s), sh = child('chest', 'arm' + s), hand = limb('arm' + s, 'fore' + s, 'hand' + s, sh, drape ? drape.clear(to, 7.4 * G.hand + 1.2) : to, L.up, L.fo, vec(n, 'e' + s), -1);
      put('hand' + s, turn['fore' + s], hand);
    }
    hang(o);
    return skin;
  }
  // La queue suit une courbe lisse par ses points, à longueur constante ; elle se pose sur ce qu'il y a dessous.
  function tail(P, o) {
    const n = P.n, base = on('hips', tailAt(look, 0)), out = apply(turn.hips, td);
    const pts = [V.sub(base, V.mul(out, 12)), base, vec(n, 't1'), vec(n, 't2'), vec(n, 't3'), vec(n, 't4')];
    pts.push(V.add(pts[5], V.mul(V.unit(V.sub(pts[5], pts[4])), 14)));
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    let cur = base, dir = out, up = V.cross(V.cross(out, [0, 1, 0]), out), seg = 1, t = 0; const S = 24;
    if (V.len(up) < 0.05) up = [0, 0, 1];
    const at1 = (k, u) => [0, 1, 2].map((c) => cr(pts[k - 1][c], pts[k][c], pts[k + 1][c], pts[Math.min(k + 2, pts.length - 1)][c], u));
    const U0 = V.cross(V.cross(td, [0, 1, 0]), td);
    let prev = base, walked = 0, i = 0;
    const joints = [base];
    while (joints.length <= TAIL_N && seg < pts.length - 1) {
      t += 1 / S; if (t > 1) { t -= 1; seg++; if (seg >= pts.length - 1) break; }
      const q = at1(seg, t), d = V.len(V.sub(q, prev)); walked += d;
      if (walked >= tseg) { const back = (walked - tseg) / (d || 1); const j = V.mix(q, prev, back); joints.push(j); walked = walked - tseg; }
      prev = q;
    }
    while (joints.length <= TAIL_N) { const a = joints[joints.length - 1], b = joints[joints.length - 2] || V.sub(a, dir); joints.push(V.add(a, V.mul(V.unit(V.sub(a, b)), tseg))); }
    for (i = 0; i < TAIL_N; i++) {
      let q = joints[i + 1];
      if (o.wave) q = V.add(q, o.wave((i + 1) / TAIL_N));
      if (o.minY != null && q[1] < o.minY + 4.2) q = [q[0], o.minY + 4.2, q[2]];
      if (o.minZ != null && q[2] < o.minZ) q = [q[0], q[1], o.minZ];
      const d = V.unit(V.sub(q, cur));
      // le dessus de la queue reste le dessus, sans vrille
      let u = V.sub(up, V.mul(d, V.dot(up, d))); if (V.len(u) < 1e-3) u = V.cross(d, [1, 0, 0]); u = V.unit(u);
      put('tail' + i, turnTo(td, U0, d, u), cur);
      cur = V.add(cur, V.mul(d, tseg)); dir = d; up = u;
    }
  }
  return { G, bones, id, skin, at, turn, on, solve, mount, where, tailLen: tl, missed: () => miss }; // (missed : de combien une patte est trop courte pour ce qu'on lui demande)
}
