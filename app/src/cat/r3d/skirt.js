// Les jupes et les robes du chat. Une jupe n'est pas cousue sur ses jambes : elle est faite de douze panneaux accrochés autour de
// la taille, chacun porté par son os (k0 à k11, catBody.js). Elle tombe en s'évasant, s'écarte devant une patte, se pose sur les
// genoux, s'étale par terre, et traîne un peu derrière ses gestes. Module pur, testé dans scripts/r3dSkirt.test.mjs.
//
// cutSkirt et skirtShape : la couper (bossWear.js) ; createDrape : la faire tomber, à chaque pose (rig.js).
import { grid, ss } from './geo.js';
import { onSpine } from './sew.js';

const { sin, cos, sqrt, abs, min, max, asin, acos, atan2, hypot, exp, PI } = Math, RAD = PI / 180;
export const PANELS = 12;
const STEP = (2 * PI) / PANELS, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------- La couper ----------
// on : un point autour du buste (sew.js) ; y : la hauteur de la taille ; off : de combien elle est décollée ; len : sa longueur ;
// flare : son évasement (degrés) ; deep : la profondeur de ses plis en bas ; W : le poids ; fur : le poil long ; pad, shoe :
// l'épaisseur du pantalon, des chaussures ; puff : de combien elle bouffe (skirtShape : bulge et fold).
// Rend ce qu'il faut pour la faire tomber : les points d'attache, les os qui les portent, l'épaisseur des jambes dessous.
export function cutSkirt(on, { y = 51, off = 1.6, len = 34, flare = 20, deep = 1.5, W = 0, fur = 0, pad = 0, shoe = 0, puff = 0 }) {
  const ring = Array.from({ length: PANELS }, (_, i) => on(i * STEP, y, off).p);
  return { ring, hold: onSpine(0, y), y, off, len, flare: flare * RAD, deep, leg: [9.8 + W * 0.9 + fur * 0.64 + pad, 7.4 + W * 0.54 + fur * 0.64 + pad, 6.3 + fur * 0.64 + pad], shoe, puff };
}
// À quel panneau tient un point de la jupe au repos : aux trois plus proches, en douceur.
export const hangs = (x, y, z) => { const f = atan2(x, z) / STEP, j = Math.round(f), t = f - j, k = (i) => 'k' + (((i % PANELS) + PANELS) % PANELS); return [[k(j), 0.75 - t * t], [k(j - 1), 0.5 * (0.5 - t) ** 2], [k(j + 1), 0.5 * (0.5 + t) ** 2]]; };
// Sa forme : fold(a, v) : le relief des plis (a : l'angle, 0 devant ; v : de la taille, 0, à l'ourlet, 1) ; bulge : elle bouffe ;
// from, to : une partie du tour seulement (les pans d'une queue-de-pie) ; hem(a) : de combien l'ourlet est plus court (0 à 1).
// uv : « ring », les fils suivent les plis ; « cone », le motif garde sa taille partout (une couture au dos). inside : sa doublure
// v0 : elle commence plus bas que la taille (un galon, un volant). (La doublure est à part : elle ne prend pas le trait d'encre, qui passerait devant l'ourlet quand elle est par terre).
export function skirtShape(sk, on, { cols = 96, rows = 9, bulge = 0, fold = null, th = 1.2, uv = 'ring', from = -PI, to = PI, hem = null, up = 1.4, inside = false, v0 = 0 } = {}) {
  const { len, flare: q } = sk, S = sin(q), C = cos(q), base = new Map(), whole = to - from > 2 * PI - 1e-6;
  const at = (a) => { const k = Math.round(a * 1e4); if (!base.has(k)) { const p = on(a, sk.y, sk.off).p; base.set(k, [hypot(p[0], p[2]), p[1], atan2(p[0], p[2])]); } return base.get(k); };
  // le chemin d'un bord à l'autre : dehors, l'ourlet arrondi, dedans
  const road = []; if (inside) for (const v of [1, 0.75, 0.5, 0.25, 0.03]) road.push([v, 0, th]); else { if (v0) road.push([v0, 0, th]); for (let i = 0; i <= rows; i++) road.push([v0 + ((1 - v0) * i) / rows, 0, 0]); for (const t of [0.25, 0.5, 0.75, 1]) road.push([1, (th / 2) * sin(PI * t), (th / 2) * (1 - cos(PI * t))]); }
  const nv = road.length - 1, g = grid(cols, nv, (u, w) => {
    const a = from + (to - from) * u, [v, e, h] = road[Math.round(w * nv)], [r0, y0] = at(a), cut = hem ? 1 - hem(a) : 1, s = v * len * cut + e - (v < 0.01 ? up : 0), n = bulge * sin(PI * v ** 0.8) + (fold ? fold(a, v) : 0) - h, r = r0 + s * S + n * C;
    return [r * sin(a), y0 - s * C + n * S, r * cos(a)];
  }, { seamU: whole, flip: true });
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= cols; i++) { const k = (j * (cols + 1) + i) * 2, a = from + ((to - from) * i) / cols, v = road[j][0], s = v * len; if (uv === 'cone') { const R = at(0)[0] / max(0.12, S) + s, b = a * max(0.12, S); g.UV[k] = R * sin(b); g.UV[k + 1] = -R * cos(b); } else { g.UV[k] = a * 30; g.UV[k + 1] = -s; } }
  if (!whole) for (const i of [0, cols]) { const L = []; for (let j = 0; j <= nv; j++) L.push(j * (cols + 1) + i); for (let j = 1; j + 1 < L.length; j++) i ? g.I.push(L[0], L[j], L[j + 1]) : g.I.push(L[0], L[j + 1], L[j]); } // (ses deux bords, fermés)
  return g;
}

// Un point du dessus de la jupe : à l'angle a, à la fraction v de sa longueur, décollé de off (y poser un nœud, une poche).
export function skirtAt(sk, on, a, v, off) { const p = on(a, sk.y, sk.off).p, S = sin(sk.flare), C = cos(sk.flare), r = hypot(p[0], p[2]) + v * sk.len * S + off * C, q = atan2(p[0], p[2]); return { p: [r * sin(q), p[1] - v * sk.len * C + off * S, r * cos(q)], n: [sin(q) * C, S, cos(q) * C] }; }

// ---------- La faire tomber ----------
// Dans quelle pose il est : floor : ce qui l'arrête en bas (null : rien) ; edge : au-delà, le siège s'arrête, elle pend ; back : le
// dossier derrière lui ; most : jusqu'où elle peut s'étaler (degrés).
const SPREAD = { seat: 36, nest: 18, doze: 18, perch: 24, desk: 40 };
export const floorOf = (name, { seat = false, air = false } = {}) => ({ floor: air ? null : 0, edge: name === 'perch' ? 15 : null, back: seat && (name === 'seat' || name === 'nest' || name === 'doze') ? -17 : null, most: SPREAD[name] || (seat ? 26 : 62) });

const GAP = 1.2; // l'air entre une patte et le tissu
// sk : cutSkirt ; rig : { G, on, at, turn } (rig.js) ; bushy : une queue touffue. solve(o) rend, pour chaque panneau, sa matrice et sa
// place ; clear(p, r) : où va une main (une boule de rayon r) pour se poser sur la jupe.
export function createDrape(sk, { G, on, at, turn }, bushy = 0) {
  const N = PANELS, low = sin(sk.flare), high = cos(sk.flare), grown = (G.hip + (sk.y - 40) * G.hips[1]) / sk.y, now = { a: new Float64Array(N), l: new Float64Array(N), on: false };
  const rest = sk.ring.map((p, i) => { const q = i * STEP, e = [sin(q), 0, cos(q)], d = [e[0] * low, -high, e[2] * low], n = [e[0] * high, low, e[2] * high]; return { d, n, t: cross(d, n), wide: hypot(G.hips[0] * cos(q), G.hips[2] * sin(q)) }; });
  let A = [0, 1, 0], E = [], H = [], C = [0, 0, 0], rh = [], uh = [], stand = 1;
  // une boule, vue de l'axe de la jupe : sa profondeur sous la taille, sa distance à l'axe, sa direction
  const seen = (p, r) => { const v = sub(p, C), u = -dot(v, A), q = plus(v, A, u), rho = hypot(q[0], q[1], q[2]); return { r, u, rho, dir: rho > 1e-3 ? [q[0] / rho, q[1] / rho, q[2] / rho] : [0, 0, 1] }; };
  // l'angle qu'il faut au panneau i pour passer par-dessus cette boule (chaque panneau tient un douzième du tour, et un peu plus)
  const over = (i, b) => {
    const d = max(0, acos(clamp(dot(b.dir, E[i]), -1, 1)) - 0.27), side = b.rho * sin(d); if (d > 1.2 || side >= b.r) return null;
    const r = sqrt(b.r * b.r - side * side) + GAP, x = b.rho * cos(d) - rh[i], y = b.u - uh[i], D = hypot(x, y); return { x, y, r, D, far: D - r, touch: sqrt(max(0, D * D - r * r)), a: D <= r ? 1.75 : atan2(x, y) + asin(r / D) };
  };
  function solve(o = {}) {
    const h = turn.hips, up = [h[1], h[4], h[7]], right = [h[0], h[3], h[6]], front = [h[2], h[5], h[8]]; stand = ss(0.4, 0.85, up[1]); // (debout ou assis : 1 ; couché : 0)
    A = unit(plus([up[0], up[1], up[2]].map((v) => v * (1 - 0.65 * stand)), [0, 1, 0], 0.65 * stand)); // elle tombe surtout vers le bas, même s'il se penche
    H = sk.ring.map((p) => { let q = [0, 0, 0]; for (const [b, k] of sk.hold) q = plus(q, on(b, p), k); return q; }); C = [0, 0, 0]; for (const p of H) C = plus(C, p, 1 / N);
    E = sk.ring.map((_, i) => { const q = i * STEP, e = plus([right[0] * sin(q), right[1] * sin(q), right[2] * sin(q)], front, cos(q)); return unit(plus(e, A, -dot(e, A))); });
    rh = H.map((p, i) => dot(sub(p, C), E[i])); uh = H.map((p) => -dot(sub(p, C), A));
    // ce qu'il y a dessous : ses jambes, ses pieds, sa queue quand elle traîne par terre
    const legs = [], thighs = [], feet = [], K = G.leg[1], floor = o.floor ?? null, sit = stand * ss(34, 26, C[1]); let toe = -99;
    for (const s of [-1, 1]) {
      const n = s < 0 ? 'L' : 'R', bar = (bone, a, b, ra, rb, T) => { for (const t of T) legs.push(seen(on(bone, [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]), mix(ra, rb, t) * K)); };
      bar('thigh' + n, [s * 14.8, 38.5, 0], [s * 13.8, 20, 0.5], sk.leg[0], sk.leg[1], [0.1, 0.4, 0.7, 1]); thighs.push([legs.slice(-4), stand * ss(0.35, 0.8, 1 + dot(unit(sub(on('thigh' + n, [s * 13.8, 20, 0.5]), on('thigh' + n, [s * 14.8, 38.5, 0]))), A))]); bar('shin' + n, [s * 13.8, 20, 0.5], [s * 13.8, 7.5, 0], sk.leg[1], sk.leg[2], [0.35, 0.8]);
      for (const [z, r] of [[-2.4, 6.6], [4.8, 7.6], [11.6, 6.4]]) { const p = on('foot' + n, [s * 14.2, 5.6, z]); feet.push(seen(p, r * G.foot + sk.shoe)); toe = max(toe, p[2] + r * G.foot * 0.5); }
    }
    if (sit > 0 && floor != null) for (let i = 1; i < 8; i++) { const p = at['tail' + i]; if (p && p[1] < floor + 11) legs.push(seen([p[0], p[1], p[2]], (4.6 + 3.4 * bushy) * G.tail[1] * sit)); }
    const up1 = new Float64Array(N); for (const [B, bent] of thighs) if (bent > 0) for (const b of B) for (let i = 0; i < N; i++) { const d = max(0, acos(clamp(dot(b.dir, E[i]), -1, 1)) - 0.27), r = b.r * b.r - (b.rho * sin(d)) ** 2, x = b.rho * cos(d) - rh[i]; if (d < 1.2 && r > x * x) up1[i] = max(up1[i], bent * (sqrt(r - x * x) + GAP - b.u + uh[i])); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) up1[i] = max(up1[i], (up1[(i + 1) % N] + up1[(i + N - 1) % N]) / 2 - 0.6); for (let i = 0; i < N; i++) if (up1[i] > 0) { const k = min(up1[i], 7); H[i] = plus(H[i], A, k); uh[i] -= k; }
    const len = sk.len * grown * mix(0.55, 1, stand), most = min(o.most ?? 62, 38 + sk.flare / RAD) * RAD, [fwd, side, open] = o.sway || [0, 0, 0], T = new Float64Array(N), L = new Float64Array(N).fill(len), rest1 = new Float64Array(N).fill(len), stop = [];
    for (let i = 0; i < N; i++) {
      const q = i * STEP; let a = mix((6 - 16 * E[i][1]) * RAD, sk.flare, stand) + (-fwd * cos(q) + side * sin(q) + open) * RAD * mix(0.3, 1, stand);
      for (const b of legs) { const v = over(i, b); if (!v) continue; const t = mix(a, v.a, ss(len + 3, len - 3, v.far)); if (t > a) { a = t; rest1[i] = v.touch + 6; } }
      for (const b of feet) { const v = over(i, b); if (!v) continue; if (v.a < 0.92) a = max(a, mix(a, v.a, ss(len + 3, len - 3, v.far))); else stop.push([i, v]); } // (un pied dressé l'arrête, au lieu de la soulever)
      T[i] = min(a, 1.7);
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) T[i] = max(T[i], (T[(i + 1) % N] + T[(i + N - 1) % N]) / 2 - mix(0.22, 0.95, sit)); // du tissu tendu entre deux genoux ; assis, il retombe entre eux
    const end = (i) => { const s = sin(T[i]), c = cos(T[i]); return [E[i][0] * s - A[0] * c, E[i][1] * s - A[1] * c, E[i][2] * s - A[2] * c]; };
    for (let i = 0; i < N; i++) {
      if (o.back != null && E[i][2] < -0.3) T[i] = min(T[i], max(0, asin(clamp((H[i][2] - o.back + 1.5) / (len * -E[i][2]), 0, 1))));
      if (floor != null && !(o.edge != null && H[i][2] + len * end(i)[2] > o.edge)) { // le sol : elle s'étale, puis elle s'arrête
        const room = H[i][1] - floor - 0.6 - sk.deep - sk.puff * max(0, -(E[i][1] * cos(T[i]) + A[1] * sin(T[i]))), k = hypot(A[1], E[i][1]), w = atan2(E[i][1], A[1]), c = room / (len * k);
        if (c < 1) { const z = acos(clamp(c, -1, 1)), hi = z - w, lo = -z - w; if (T[i] < hi && T[i] > lo) T[i] = hi - T[i] <= T[i] - lo ? min(hi, max(T[i], most)) : mix(lo, T[i], stand); const drop = -end(i)[1]; if (drop > 0.02) L[i] = clamp(room / drop, 3, len); }
      }
    }
    for (let i = 0; i < N; i++) L[i] = min(L[i], mix(len, rest1[i], ss(0.95, 1.3, T[i]) * stand)); // posée à plat sur un genou, elle s'arrête un peu après
    for (const [i, v] of stop) { const s = sin(T[i]), c = cos(T[i]), p = v.x * s + v.y * c, e = v.D * v.D - p * p; if (p > 0 && e < v.r * v.r) L[i] = min(L[i], max(5, p - sqrt(v.r * v.r - e))); }
    if (sit > 0) for (let i = 0; i < N; i++) { const z = end(i)[2]; if (E[i][2] > 0.3 && z > 0.05) L[i] = mix(L[i], min(L[i], max(6, max(toe + 1 - H[i][2], 7) / z)), sit); } // devant, elle ne dépasse pas ses pieds
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) L[i] = min(L[i], (L[(i + 1) % N] + L[(i + N - 1) % N]) / 2 + 0.3 * len);
    // elle s'écarte vite, et retombe plus doucement ; une image fixe : tout de suite
    const live = now.on && o.dt > 0, go = (rate) => (live ? 1 - exp(-o.dt * rate) : 1), fast = go(34), slow = go(13), da = live ? 9 * o.dt : 99, dl = live ? 160 * o.dt : 999; now.on = true;
    return sk.ring.map((_, i) => {
      now.a[i] += clamp((T[i] - now.a[i]) * (T[i] > now.a[i] ? fast : slow), -da, da); now.l[i] += clamp((L[i] - now.l[i]) * (L[i] < now.l[i] ? fast : slow), -dl, dl);
      const s = sin(now.a[i]), c = cos(now.a[i]), d = plus([E[i][0] * s, E[i][1] * s, E[i][2] * s], A, -c), n = plus([E[i][0] * c, E[i][1] * c, E[i][2] * c], A, s), t = cross(d, n), R = rest[i], k = now.l[i] / sk.len, m = [], thick = floor == null || n[1] >= 0 ? 1 : clamp((min(H[i][1], H[i][1] + d[1] * now.l[i]) - floor) / (sk.puff * -n[1] + 0.01), 0.12, 1); // (écrasée contre le sol, elle ne bouffe plus)
      for (let r = 0; r < 3; r++) for (let e = 0; e < 3; e++) m.push(k * d[r] * R.d[e] + thick * n[r] * R.n[e] + R.wide * t[r] * R.t[e]);
      return [m, H[i]];
    });
  }
  function clear(p, r0) {
    const r = r0 + 0.2 * sk.puff, b = seen(p, r), f = atan2(dot(b.dir, E[3]), dot(b.dir, E[0])) / STEP, j = Math.floor(f), t = f - j, i0 = ((j % N) + N) % N, i1 = (i0 + 1) % N, of = (v) => mix(v[i0], v[i1], t), a = of(now.a), s = sin(a), c = cos(a), x = b.rho - of(rh), y = b.u - of(uh);
    const along = x * s + y * c, l = max(of(now.l), 1), puff = max(...[0, 0.35, 0.7].map((e) => sk.puff * sin(PI * clamp((along + e * r) / l, 0, 1) ** 0.8) - r * (1 - sqrt(1 - e * e)))), out = x * c - y * s - puff, k = stand * ss(-15, -7, along) * ss(of(now.l) + 9, of(now.l) + 1, along); if (out >= r || k <= 0) return p;
    const go = min(r - out, 2.4 * r) * k; return plus(plus(p, b.dir, c * go), A, s * go);
  }
  return { solve, clear, reset: () => { now.on = false; } };
}
