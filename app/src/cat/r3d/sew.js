// De quoi coudre les vêtements du chat (wear.js) et ses chapeaux (hats.js) : couper un tissu dans sa peau, poser un ruban sur
// son buste, fermer une feuille, puis rassembler le tout en une seule forme attachée à ses os. Module pur, des nombres.
import { builder, grid, PATS, ss, tube } from './geo.js';
import { field, slope } from './sdf.js';

const { abs, cos, sin, sqrt, max, min, round, PI } = Math;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixH = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const dark = (c, t = 0.3) => mixH(c, '#2A1420', t), light = (c, t = 0.3) => mixH(c, '#FFF1DC', t);
export const RAINBOW = ['#F2B8C0', '#F6DC9A', '#BFE3C8', '#B9D3F0'], GOLD = '#D9B05A', BUCKLE = '#C9A66B', STEEL = '#B8BEC6';
export { builder };

// ---------- Tisser : rassembler les morceaux en une seule forme, chaque point attaché à ses os ----------
const OFF = { bag: 128, glasses: 64 }; // la somme des poids : 1, un demi ou un quart (voir SKIN, catMesh.js)
export function weave(bones) {
  const id = Object.fromEntries(bones.map((b, i) => [b[0], i])), store = () => ({ pos: [], nor: [], col: [], mat: [], uv: [], pat: [], zone: [], si: [], sw: [], idx: [] }), V = store(), G = store();
  // les quatre os qui comptent le plus, en 255es ; full : leur somme (OFF : de quoi reconnaître ce qui peut s'ôter)
  const bytes = (list, full = 255) => {
    const q = [...list].sort((a, b) => b[1] - a[1]).slice(0, 4), t = q.reduce((a, b) => a + b[1], 0) || 1, I = [0, 0, 0, 0], W = [0, 0, 0, 0]; let rest = full;
    q.forEach(([b, w], i) => { I[i] = id[b]; W[i] = i === q.length - 1 ? rest : min(rest, round((w / t) * full)); rest -= W[i]; }); return [I, W];
  };
  const more = (to, from) => { for (let i = 0; i < from.length; i++) to.push(from[i]); };
  function into(S, g, at, off, leg) {
    const k = S.pos.length / 3, n = g.pos.length / 3, full = off ? OFF[off] : 255, one = typeof at === 'string' ? bytes([[at, 1]], full) : null;
    for (const f of ['pos', 'nor', 'col', 'mat', 'uv', 'pat']) more(S[f], g[f]);
    for (let i = 0; i < n; i++) { const [I, W] = one || bytes(at(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]), full); S.si.push(I[0], I[1], I[2], I[3]); S.sw.push(W[0], W[1], W[2], W[3]); if (leg) S.zone.push(0, 255, max(0, min(255, (g.uv[i * 2 + 1] / 12) * 255)), 0); else S.zone.push(0, 0, 255, 0); }
    for (let i = 0; i < g.idx.length; i++) S.idx.push(g.idx[i] + k);
  }
  const pack = (S) => ({ pos: new Float32Array(S.pos), nor: new Float32Array(S.nor), col: new Uint8Array(S.col), mat: new Uint8Array(S.mat), uv: new Float32Array(S.uv), pat: new Uint8Array(S.pat), zone: new Uint8Array(S.zone), skI: new Uint8Array(S.si), skW: new Uint8Array(S.sw), idx: new Uint32Array(S.idx) });
  return {
    // un morceau de builder(), attaché : at, le nom d'un os, ou une fonction (x, y, z) → [[os, part], …] ;
    // off : ce qui peut s'ôter d'un coup, sans avoir son propre os (les bretelles avec le sac, les lunettes quand il dort) ;
    // leg : la suite d'une jambe de pantalon, son motif continue celui du tissu (uv[1] : la distance à l'ourlet)
    piece(B, at, off, leg) { const g = B.out(); if (g.pos.length) into(V, g, at, off, leg); if (g.glass) into(G, g.glass, at, off); },
    // un tissu découpé dans la peau (carve) ; s : { col, c2 (sa seconde couleur), pat (son motif), m (sa matière), at (ses os à lui, comme un morceau ;
    // sinon, il plie comme la peau dessous), shift (de combien son dessin monte, sur ce chat) }
    skin(c, s) {
      const k = V.pos.length / 3, n = c.pos.length / 3, a = rgb(s.col), b = rgb(s.c2 || s.col), m = s.m || {}, M = [m.fuzz ?? 0.35, m.gloss || 0, m.glow || 0].map((v) => round(v * 255)), p = PATS[s.pat || 'tissu'];
      more(V.pos, c.pos); more(V.nor, c.nor); more(V.zone, c.zone); if (!s.at) { more(V.si, c.si); more(V.sw, c.sw); } else for (let i = 0; i < n; i++) { const [I, W] = bytes(s.at(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2])); more(V.si, I); more(V.sw, W); } for (const v of c.idx) V.idx.push(v + k);
      for (let i = 0; i < n; i++) { V.col.push(a[0], a[1], a[2], 0); V.mat.push(M[0], M[1], M[2], 0); V.uv.push(0, s.shift || 0); V.pat.push(b[0], b[1], b[2], p); }
    },
    out: () => ({ ...pack(V), glass: G.pos.length ? pack(G) : null }),
  };
}

// ---------- Couper un tissu dans la peau ----------
const RIM = 1.3, STEPS = [0, 0.45, RIM];
export const UNDER = 2.6; // au-delà de cette distance de l'ourlet, ce qui est dessous n'est plus dessiné
// S : la peau { pos, nor, idx, skI, skW, zone } ; D : pour chaque point, sa distance à l'ourlet (positive dans le tissu) ;
// T(x, y, z, d, bras) : l'épaisseur. Un triangle à cheval sur l'ourlet est coupé juste dessus : le bord est net et arrondi,
// sans dents. more : d'autres coupes (une semelle, un poignet) ; cover : ce qu'un autre tissu couvre déjà ; floor : le sol ;
// hem : false, ce bord n'est pas un ourlet mais un pli (la suite du tissu est dessous) : aucune couture ne s'y dessine ;
// way(x, y, z, sens de la peau) : de quel côté le tissu s'écarte ; sinon, tout droit ; open : plus bas que cette hauteur, son bord reste ouvert, loin de la peau (une jambe de short) ;
// roof : pour chaque point, l'épaisseur à ne pas dépasser (un autre tissu passe par-dessus).
export function carve(S, D, T, { more = [], cover = null, sink = 0.35, floor = null, hem = true, way = null, open = -99, roof = null } = {}) {
  const n = D.length, lv = [...STEPS, ...more].sort((a, b) => a - b), to = new Int32Array(n).fill(-1), P = [], N = [], d = [], Z = [], R = [], si = [], sw = [], idx = [], cut = new Map();
  const take = (i) => {
    if (to[i] >= 0) return to[i]; const k = d.length;
    for (let j = 0; j < 3; j++) { P.push(S.pos[i * 3 + j]); N.push(S.nor[i * 3 + j]); Z.push(S.zone ? S.zone[i * 3 + j] : 0); }
    for (let j = 0; j < 4; j++) { si.push(S.skI[i * 4 + j]); sw.push(S.skW[i * 4 + j]); }
    d.push(D[i]); if (roof) R.push(roof[i]); return (to[i] = k);
  };
  const mid = (a, b, q) => { // le point de l'arête a-b où D vaut le niveau q
    if (a > b) { const t = a; a = b; b = t; } const key = (a * 262144 + b) * 16 + q, was = cut.get(key); if (was !== undefined) return was;
    const k = d.length, t = (lv[q] - d[a]) / (d[b] - d[a]), v = [0, 0, 0], m = new Map(); let l = 0;
    for (let j = 0; j < 3; j++) { P.push(P[a * 3 + j] + (P[b * 3 + j] - P[a * 3 + j]) * t); v[j] = N[a * 3 + j] + (N[b * 3 + j] - N[a * 3 + j]) * t; l += v[j] * v[j]; Z.push(Z[a * 3 + j] + (Z[b * 3 + j] - Z[a * 3 + j]) * t); }
    l = sqrt(l) || 1; N.push(v[0] / l, v[1] / l, v[2] / l);
    for (let j = 0; j < 4; j++) { const p = si[a * 4 + j], r = si[b * 4 + j]; m.set(p, (m.get(p) || 0) + sw[a * 4 + j] * (1 - t)); m.set(r, (m.get(r) || 0) + sw[b * 4 + j] * t); }
    const L = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = L.reduce((x, y) => x + y[1], 0) || 1; let rest = 255;
    for (let j = 0; j < 4; j++) { const w = !L[j] ? 0 : j === L.length - 1 ? rest : min(rest, round((L[j][1] / s) * 255)); si.push(L[j] ? L[j][0] : 0); sw.push(w); rest -= w; }
    d.push(lv[q]); if (roof) R.push(R[a] + (R[b] - R[a]) * t); cut.set(key, k); return k;
  };
  const fan = (p) => { for (let i = 1; i + 1 < p.length; i++) if (p[0] !== p[i] && p[i] !== p[i + 1] && p[0] !== p[i + 1]) idx.push(p[0], p[i], p[i + 1]); };
  for (let i = 0; i < S.idx.length; i += 3) {
    const a = S.idx[i], b = S.idx[i + 1], c = S.idx[i + 2], lo = min(D[a], D[b], D[c]); if (max(D[a], D[b], D[c]) <= 0 || (cover && cover[a] > UNDER && cover[b] > UNDER && cover[c] > UNDER)) continue;
    let poly = [take(a), take(b), take(c)];
    for (let q = 0; q < lv.length && poly.length > 2; q++) {
      const L = lv[q] - 1e-6; if (lo >= L) continue; const up = [], dn = [];
      for (let e = 0; e < poly.length; e++) { const g = poly[e], h = poly[(e + 1) % poly.length], A = d[g] >= L, B = d[h] >= L; (A ? up : dn).push(g); if (A !== B) { const m = mid(g, h, q); up.push(m); dn.push(m); } }
      if (q) fan(dn); poly = up;
    }
    fan(poly);
  }
  // décoller le tissu : le bord rejoint la peau en s'arrondissant
  const m = d.length, pos = new Float32Array(m * 3), nor = new Float32Array(m * 3), g = new Float64Array(m * 3), zone = new Uint8Array(m * 4);
  for (let i = 0; i < m; i++) {
    const v = max(0, d[i]), q = v >= RIM || P[i * 3 + 1] < open ? 1 : sqrt(1 - (1 - v / RIM) ** 2), th = T(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], v, Z[i * 3] / 255), e = ((roof ? min(th, R[i]) : th) + sink) * q - sink;
    const to = way ? way(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]) : null; for (let j = 0; j < 3; j++) pos[i * 3 + j] = P[i * 3 + j] + (to ? to[j] : N[i * 3 + j]) * e; if (floor != null && pos[i * 3 + 1] < floor) pos[i * 3 + 1] = floor;
    zone[i * 4] = Z[i * 3]; zone[i * 4 + 1] = Z[i * 3 + 1]; zone[i * 4 + 2] = hem ? min(255, (v / 12) * 255) : 255; zone[i * 4 + 3] = Z[i * 3 + 2];
  }
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { g[q] += x; g[q + 1] += y; g[q + 2] += z; }
  }
  for (let i = 0; i < m; i++) { // le sens du tissu : celui de sa forme, adouci par celui de la peau
    const l = sqrt(g[i * 3] ** 2 + g[i * 3 + 1] ** 2 + g[i * 3 + 2] ** 2) || 1, k = d[i] < RIM + 0.2 ? 0.12 : 0.45; let s = 0;
    for (let j = 0; j < 3; j++) { const v = (g[i * 3 + j] / l) * (1 - k) + N[i * 3 + j] * k; nor[i * 3 + j] = v; s += v * v; } s = sqrt(s) || 1; for (let j = 0; j < 3; j++) nor[i * 3 + j] /= s;
  }
  return { pos, nor, d, zone, si, sw, idx };
}

// ---------- Poser quelque chose sur le corps ----------
// Autour d'une forme : le point à l'angle a (0 : devant, + vers x) et à la hauteur y, décollé de off → { p, n, r }. (Et gap(x, y, z) : à quelle distance d'elle est un point.)
export function around(shapes, z0 = 0, far = 56) {
  const f = field(shapes);
  return Object.assign((a, y, off = 0) => {
    const sx = sin(a), sz = cos(a); let r = far; for (let i = 0; i < 70; i++) { const v = f(r * sx, y, z0 + r * sz); if (v < 0.02) break; r -= max(0.06, v * 0.9); if (r < 3) { r = 3; break; } }
    const g = slope(f, r * sx, y, z0 + r * sz, 1.2), l = sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) || 1, n = [g[0] / l, g[1] / l, g[2] / l]; return { p: [r * sx + n[0] * off, y + n[1] * off, z0 + r * sz + n[2] * off], n, r };
  }, { gap: f });
}
export const bust = (shapes) => around(shapes.filter((s) => !s.lock && !s.cut && (s.g === 'torso' || (/^arm/.test(s.g) && s.a && s.a[1] > 78))));
export const skull = (shapes) => around(shapes.filter((s) => !s.lock && !s.cut && s.g === 'head' && s.r && s.r[0] > 20), 0, 64); // sans le museau
// Le buste plie par le bassin, le dos, la poitrine et le cou : la même attache que sa peau, à cette hauteur.
export const onSpine = (x, y) => { const J = [0, 12, 27, 46], N = ['hips', 'spine', 'chest', 'neck'], out = []; let left = 1; for (let b = 3; b >= 0 && left > 0; b--) { const v = b ? ss(J[b] - 8, J[b] + 8, y - 40) : 1, p = min(left, v); if (p > 0) out.push([N[b], p]); left -= p; } return out; };
export const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * 2 * PI, i));

// Une forme fermée, tournée vers l'extérieur.
export function solid(sh) {
  let v = 0; const P = sh.P, I = sh.I; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) + P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
  if (v < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } return sh;
}
const dist = (a, b) => sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2), fnOf = (v) => (typeof v === 'function' ? v : () => v);
// Une courbe douce qui passe par ces points, en n pas.
export function curve(pts, n) {
  const m = pts.length - 1, P = (i) => pts[max(0, min(m, i))]; return Array.from({ length: n + 1 }, (_, q) => { const t = (q / n) * m, i = min(m - 1, Math.floor(t)), f = t - i, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); });
}
// Un ruban le long de pts ({ p, n : vers l'extérieur }), large de w et épais de th (nombres, ou fonctions de 0 à 1) ; uv : [longueur, largeur].
export function ribbon(pts, w, th, closed = false) {
  const n = pts.length, m = closed ? n : n - 1, W = fnOf(w), H = fnOf(th), C = [[-0.5, 0.05], [-0.5, 0.6], [-0.4, 1], [0, 1.1], [0.4, 1], [0.5, 0.6], [0.5, 0.05], [0, -0.25]], cu = C.length, L = [0], at = (i) => pts[((i % n) + n) % n];
  for (let i = 1; i <= m; i++) L.push(L[i - 1] + dist(at(i - 1).p, at(i).p));
  const g = grid(cu, m, (u, v) => {
    const i = round(v * m), q = at(i), a = closed || i > 0 ? at(i - 1).p : q.p, b = closed || i < m ? at(i + 1).p : q.p, t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = q.n, x = [t[1] * k[2] - t[2] * k[1], t[2] * k[0] - t[0] * k[2], t[0] * k[1] - t[1] * k[0]], l = sqrt(x[0] ** 2 + x[1] ** 2 + x[2] ** 2) || 1, c = C[round(u * cu) % cu], s = (c[0] * W(i / m)) / l, h = c[1] * H(i / m);
    return [0, 1, 2].map((e) => q.p[e] + x[e] * s + k[e] * h);
  }, { closeU: true });
  for (let j = 0; j <= m; j++) for (let i = 0; i < cu; i++) { const k = (j * cu + i) * 2; g.UV[k] = L[j]; g.UV[k + 1] = C[i][0] * W(j / m); }
  if (closed) for (let i = 0; i < cu; i++) g.S.push(i, m * cu + i); else for (let i = 1; i + 1 < cu; i++) { const q = m * cu; g.I.push(0, i + 1, i, q, q + i, q + i + 1); }
  return solid(g);
}
// Un tube fermé en anneau, un peu écrasé (k) vers l'axe ; uv : [longueur, tour].
export function ringTube(pts, r, seg = 8, k = 1) {
  const n = pts.length, g = tube([...pts, pts[0]], r, seg), cu = seg, R = typeof r === 'function' ? r(0.5) : r; g.P.length = (n + 1) * cu * 3; g.I = []; g.UV = []; g.S = []; let l = 0;
  const p = tube(pts, r, seg, true).P; for (let i = 0; i <= n; i++) { const a = pts[i % n]; if (i) l += dist(a, pts[i - 1]); for (let j = 0; j < cu; j++) { for (let e = 0; e < 3; e++) { const v = p[((i % n) * cu + j) * 3 + e]; g.P[(i * cu + j) * 3 + e] = k !== 1 && e !== 1 ? a[e] + (v - a[e]) * k : v; } g.UV.push(l, (j / cu) * 2 * PI * R); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < cu; j++) { const a = i * cu + j, b = i * cu + ((j + 1) % cu), c = a + cu, d = b + cu; g.I.push(a, b, c, b, d, c); } for (let j = 0; j < cu; j++) g.S.push(j, n * cu + j);
  return g;
}
// Une feuille épaisse : fn(u, v) → { p, n } (u, v de 0 à 1) ; th : l'épaisseur. Fermée sur ses quatre bords.
export function plate(nu, nv, fn, th) {
  const P = [], I = [], UV = [], S = [], W = nu + 1, N = W * (nv + 1), rim = [];
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv), e = i === 0 || j === 0 || i === nu || j === nv ? 0.12 : 0.5; for (let k = 0; k < 3; k++) P.push(q.p[k] + q.n[k] * s * th * e); UV.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; I.push(a, b, c, b, d, c, N + a, N + c, N + b, N + b, N + c, N + d); }
  for (let i = 0; i < nu; i++) rim.push(i); for (let j = 0; j < nv; j++) rim.push(j * W + nu); for (let i = nu; i > 0; i--) rim.push(nv * W + i); for (let j = nv; j > 0; j--) rim.push(j * W);
  for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length]; I.push(a, N + a, b, b, N + a, N + b); S.push(a, N + a); }
  return solid({ P, I, UV, S });
}
// Un cœur, un peu bombé, de largeur w.
export const heart = (w, th) => plate(18, 6, (u, v) => { const x = (u - 0.5) * 3.998, top = sqrt(max(0, 1 - (abs(x) - 1) ** 2)), low = Math.acos(max(-1, min(1, 1 - abs(x)))) - PI, k = w / 4; return { p: [x * k, (low + (top - low) * v + 0.7) * k, th * 0.6 * sin(PI * v) * sin(PI * u)], n: [0, 0, 1] }; }, th);
// Une pique molle, debout sur y.
export const cone = (h, r, seg = 9) => tube([-0.05, 0.3, 0.66, 0.92, 1].map((t) => [0, h * t, 0]), (t) => r * [1, 0.8, 0.45, 0.17, 0.02][round(t * 4)], seg);
