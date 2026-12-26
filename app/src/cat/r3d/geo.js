// Fabriquer des formes : boîtes arrondies et rebondies (coussins), pièces tournées (lampes, pots), tubes, planches, oreillers,
// draps qui retombent, surfaces quelconques. Des nombres, sans Three.js ; testé dans scripts/r3d.test.mjs. Chaque point garde
// sa couleur et sa matière.
//
// const B = builder(); B.add(rbox(...), { at: [x, y, z], rot: [deg, deg, deg], col: '#8F613D', m: { fuzz, gloss, glow, soft } });
// col : une couleur, ou 'tint' (la couleur choisie par la personne) ; soft : ce qui s'enfonce sous le chat ; pat : un motif
// (PATS), c2 : sa seconde couleur, uv : où il se pose ; glass : du verre, dessiné à part.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RAD = Math.PI / 180;
export const BRASS = '#A67C3A'; // le laiton, le même partout
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Une forme : { P: [x, y, z, …], I: [a, b, c, …] } ; soude les points confondus.
function weld(P, I) {
  const map = new Map(), Q = [], to = new Array(P.length / 3), big = P.reduce((m, v) => Math.max(m, Math.abs(v)), 30), k2 = 6e4 / big, q = (v) => Math.round(v * k2) + 65536; // au demi-millième, trois nombres rangés en un seul
  for (let i = 0; i < to.length; i++) { const k = (q(P[i * 3]) * 131072 + q(P[i * 3 + 1])) * 131072 + q(P[i * 3 + 2]); let j = map.get(k); if (j === undefined) { j = Q.length / 3; map.set(k, j); Q.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } to[i] = j; }
  const J = []; for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && a !== c) J.push(a, b, c); }
  return { P: Q, I: J };
}
// Une boîte aux bords ronds (rayon r). n : les divisions de chaque côté ; nc : celles des arrondis.
export function rbox(w, h, d, r, n = [2, 2, 2], nc = 3) {
  const S = [w, h, d], half = S.map((v) => v / 2), rr = Math.min(r, ...half.map((v) => v * 0.999)), inn = half.map((v) => v - rr), P = [], I = [];
  const line = (k) => { const a = []; for (let j = 0; j < nc; j++) a.push(-inn[k] - rr * Math.tan((Math.PI / 4) * (1 - j / nc))); for (let j = 0; j <= n[k]; j++) a.push(-inn[k] + (2 * inn[k] * j) / n[k]); for (let j = 1; j <= nc; j++) a.push(inn[k] + rr * Math.tan((Math.PI / 4) * (j / nc))); return a; };
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, A = line(u), B = line(v), k = P.length / 3;
    for (const b of B) for (const a of A) {
      const p = [0, 0, 0]; p[ax] = s * half[ax]; p[u] = a; p[v] = b;
      const q = p.map((x, i) => clamp(x, -inn[i], inn[i])), e = p.map((x, i) => x - q[i]), l = Math.hypot(...e) || 1;
      P.push(q[0] + (e[0] / l) * rr, q[1] + (e[1] / l) * rr, q[2] + (e[2] / l) * rr);
    }
    const W = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = k + j * W + i, b = a + 1, c = a + W, e = c + 1; if (s > 0) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); }
  }
  return weld(P, I);
}
// Une pièce tournée autour de y : profil [[rayon, hauteur], …] du bas vers le haut (l'extérieur à droite).
export function lathe(prof, seg = 24) {
  const P = [], I = [];
  for (const [r, y] of prof) for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; P.push(r * Math.sin(a), y, r * Math.cos(a)); }
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); }
  return weld(P, I);
}
// Un tube le long de points ; r : rayon, ou fonction (0 à 1) → rayon.
export function tube(pts, r, seg = 8, closed = false) {
  const P = [], I = [], n = pts.length, R = typeof r === 'function' ? r : () => r; let up = null;
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l);
    if (!up) up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const k = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]; let u = up.map((v, j) => v - t[j] * k); const m = Math.hypot(...u) || 1; u = u.map((v) => v / m); up = u;
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], rr = R(n > 1 ? i / (n - 1) : 0);
    for (let j = 0; j < seg; j++) { const c = Math.cos((j / seg) * 2 * Math.PI) * rr, s = Math.sin((j / seg) * 2 * Math.PI) * rr; P.push(pts[i][0] + u[0] * c + v[0] * s, pts[i][1] + u[1] * c + v[1] * s, pts[i][2] + u[2] * c + v[2] * s); }
  }
  const N = closed ? n : n - 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg), i2 = ((i + 1) % n) * seg, c = i2 + j, d = i2 + ((j + 1) % seg); I.push(a, b, c, b, d, c); }
  if (!closed) for (const [e, f] of [[0, 1], [n - 1, 0]]) { const c = P.length / 3; P.push(...pts[e]); for (let j = 0; j < seg; j++) { const a = e * seg + j, b = e * seg + ((j + 1) % seg); if (f) I.push(c, b, a); else I.push(c, a, b); } }
  return { P, I };
}
// Une feuille de w × h (dans le plan x, y, face à nous), en nx × ny morceaux : rideau, tableau, tapis.
export function sheet(w, h, nx = 1, ny = 1) {
  const P = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(-w / 2 + (w * i) / nx, -h / 2 + (h * j) / ny, 0);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  return { P, I };
}
// Une surface quelconque : fn(u, v) → [x, y, z], u et v de 0 à 1 ; u va vers la droite et v vers le haut pour qui la regarde.
// closeU : elle se referme (sans motif) ; seamU : elle se referme, avec une couture cachée (le motif fait le tour).
export function grid(nu, nv, fn, { closeU = false, seamU = false, flip = false } = {}) {
  const P = [], I = [], UV = [], S = [], cu = closeU ? nu : nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) { const u = i / nu, v = j / nv; P.push(...fn(u, v).slice(0, 3)); UV.push(u, v); if (seamU && i === nu) S.push(j * cu, j * cu + nu); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cu + i, b = j * cu + ((i + 1) % cu), c = a + cu, d = b + cu; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  return { P, I, UV, S };
}
// Une pièce tournée comme lathe, avec une couture cachée : le motif (corde, osier) en fait le tour. uv : [tour en unités, hauteur].
export function turned(prof, seg = 20) {
  const R = Math.max(...prof.map((p) => p[0])), g = grid(seg, prof.length - 1, (u, v) => { const [r, y] = prof[Math.round(v * (prof.length - 1))], a = u * 2 * Math.PI; return [r * Math.sin(a), y, r * Math.cos(a)]; }, { seamU: true });
  let s = 0; for (let j = 0; j < prof.length; j++) { if (j) s += Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]); for (let i = 0; i <= seg; i++) { const k = (j * (seg + 1) + i) * 2; g.UV[k] *= 2 * Math.PI * R; g.UV[k + 1] = s; } }
  return g;
}
// Le profil d'un cylindre debout aux bords ronds (rayon r, hauteur h, arrondi e), pour lathe ou turned.
export const drum = (r, h, e = 0.03, n = 1) => { const p = [[0, 0]], q = [0, 1, 2, 3].map((i) => (i * Math.PI) / 6); for (const a of q) p.push([r - e + e * Math.sin(a), e - e * Math.cos(a)]); for (let i = 1; i < n; i++) p.push([r, e + ((h - 2 * e) * i) / n]); for (const a of [...q].reverse()) p.push([r - e + e * Math.sin(a), h - e + e * Math.cos(a)]); p.push([0, h]); return p; };
// Un arc de points [x, y], du premier angle au second (degrés, sens direct).
export const arc = (cx, cy, r, a0, a1, n = 8, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * RAD; return [cx + r * Math.cos(a), cy + ry * Math.sin(a)]; });
// Découper un contour en triangles (sens direct).
function ears(poly) {
  const ix = poly.map((_, i) => i), out = [], X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); let guard = 0;
  while (ix.length > 3 && guard++ < 4000) {
    let cut = -1, best = -Infinity;
    for (let i = 0; i < ix.length; i++) {
      const [p, q, r] = [ix[(i + ix.length - 1) % ix.length], ix[i], ix[(i + 1) % ix.length]], [a, b, c] = [poly[p], poly[q], poly[r]]; if (X(a, b, c) <= 1e-10) continue;
      if (ix.some((k) => k !== p && k !== q && k !== r && X(a, b, poly[k]) >= 0 && X(b, c, poly[k]) >= 0 && X(c, a, poly[k]) >= 0)) continue;
      const s = X(a, b, c) / (Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1])) ** 2); if (s > best) { best = s; cut = i; }
    }
    if (cut < 0) break; out.push(ix[(cut + ix.length - 1) % ix.length], ix[cut], ix[(cut + 1) % ix.length]); ix.splice(cut, 1);
  }
  if (ix.length === 3) out.push(...ix);
  return out;
}
// Une planche découpée : le contour poly (x, y ; sens direct), d d'épaisseur (le long de z), les arêtes arrondies de r.
export function slab(poly, d, r = 0.03, nc = 3) {
  const n = poly.length, un = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; };
  const M = poly.map((p, i) => { const a = un(poly[(i + n - 1) % n], p), b = un(p, poly[(i + 1) % n]), k = Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; });
  const P = [], I = [], rings = []; for (let j = 0; j <= nc; j++) { const a = (j / nc) * (Math.PI / 2); rings.push([r * (1 - Math.sin(a)), -d / 2 + r * (1 - Math.cos(a))]); } for (let j = nc; j >= 0; j--) rings.push([rings[j][0], -rings[j][1]]);
  for (const [e, z] of rings) poly.forEach((p, i) => P.push(p[0] + M[i][0] * e, p[1] + M[i][1] * e, z));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, e = b + n; I.push(a, b, c, b, e, c); }
  const T = ears(poly), top = (rings.length - 1) * n; for (let i = 0; i < T.length; i += 3) { I.push(top + T[i], top + T[i + 1], top + T[i + 2]); I.push(T[i], T[i + 2], T[i + 1]); }
  return { P, I };
}
// Une poutre de a à b, de section w × h (h vers le haut), aux arêtes rondes ; le motif suit sa longueur.
export function beam(a, b, w, h, r = 0.02) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), x = d.map((v) => v / L), up = Math.abs(x[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0];
  let z = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]]; const m = Math.hypot(...z); z = z.map((v) => v / m); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const g = rbox(L, h, w, r, [Math.max(1, Math.round(L)), 1, 1], 2), P = [], UV = []; for (let i = 0; i < g.P.length; i += 3) { const [p, q, s] = g.P.slice(i, i + 3); P.push(...[0, 1, 2].map((k) => (a[k] + b[k]) / 2 + x[k] * p + y[k] * q + z[k] * s)); UV.push(p, q + 0.73 * s); }
  return { P, I: g.I, UV };
}
// Un oreiller de w × h, épais de d (le long de z) : rebondi au milieu, pincé aux coins. uv : à plat, en unités.
export function pillow(w, h, d, n = 9, pinch = 0.07) {
  const face = (s) => grid(n, n, (u, v) => { const U = Math.sin((u - 0.5) * Math.PI), V = Math.sin((v - 0.5) * Math.PI), t = Math.pow(Math.max(0, 1 - Math.abs(U) ** 2.3), 0.55) * Math.pow(Math.max(0, 1 - Math.abs(V) ** 2.3), 0.55); return [(w / 2) * U * (1 - pinch * (1 - V * V)), (h / 2) * V * (1 - pinch * (1 - U * U)), (s * d * t) / 2]; }, { flip: s < 0 });
  const a = face(1), b = face(-1), k = a.P.length / 3, S = [], N = n + 1; for (let i = 0; i < N; i++) S.push(i, k + i, n * N + i, k + n * N + i); for (let j = 1; j < n; j++) S.push(j * N, k + j * N, j * N + n, k + j * N + n);
  const P = [...a.P, ...b.P], UV = []; for (let i = 0; i < P.length; i += 3) UV.push(P[i], P[i + 1]);
  return { P, I: [...a.I, ...b.I.map((i) => i + k)], UV, S };
}
// Un drap qui se resserre : une étoffe nouée (rideau), en plis tout autour. sec(v) → { c: [x, y, z], rx, rz, f (la profondeur des plis) }.
export const bundle = (sec, { folds = 9, nu = 54, nv = 20 } = {}) => grid(nu, nv, (u, v) => { const { c, rx, rz, f } = sec(v), a = u * 2 * Math.PI, k = 1 + f * (Math.sin(a * folds + Math.sin(v * 5) * 0.5) + 0.35 * Math.sin(a * (folds * 2 + 1))); return [c[0] + rx * k * Math.sin(a), c[1], c[2] + rz * k * Math.cos(a)]; }, { closeU: true });
// Le contour d'une étoile à n branches.
export const star = (r, q = 0.5, n = 5) => Array.from({ length: 2 * n }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r * q : r; return [k * Math.cos(a), k * Math.sin(a)]; });
// Le bord d'un oreiller, pour son passepoil.
export const rim = (w, h, pinch = 0.07, n = 8) => { const E = (t) => Math.sin((t - 0.5) * Math.PI), p = []; for (let i = 0; i < n; i++) p.push([E(i / n), -1]); for (let i = 0; i < n; i++) p.push([1, E(i / n)]); for (let i = 0; i < n; i++) p.push([-E(i / n), 1]); for (let i = 0; i < n; i++) p.push([-1, -E(i / n)]); return p.map(([U, V]) => [(w / 2) * U * (1 - pinch * (1 - V * V)), (h / 2) * V * (1 - pinch * (1 - U * U)), 0]); };
// Un drap posé sur un matelas dont le dessus va de x0 à x1 et de -z1 à z1, à la hauteur y ; il s'arrondit de r au bord et
// retombe de drop sur les côtés (et au pied, foot). hem : l'ourlet, un peu épais, qui ondule. top(a, b) : ce qui gonfle le dessus.
// lip : de combien ses deux bouts (vers x0, vers x1) plongent en s'arrondissant (le revers épais d'une couette).
export function drape({ x0, x1, z1, y, r = 0.28, drop = 0.8, foot = 0, hem = 0.05, wave = 0.035, top = null, lip = null, na = 22, nb = 40, phase = 0 }) {
  const Q = (r * Math.PI) / 2, E = Q + drop, curl = hem * 3.4, Lb = z1 - r + E + curl, Ef = Q + foot, La = foot ? x1 - r + Ef + curl : x1, UV = [];
  // plus de points là où ça tourne : sur l'arrondi et l'ourlet
  const stops = (L, side) => { const f = []; const a = side ? z1 - r : x1 - r - x0; f.push([0, 0], [side ? 0.36 : 0.55, a], [side ? 0.6 : 0.74, a + Q], [side ? 0.86 : 0.92, L - curl], [1, L]); return (t) => { for (let i = 1; i < f.length; i++) if (t <= f[i][0] + 1e-9) return f[i - 1][1] + ((f[i][1] - f[i - 1][1]) * (t - f[i - 1][0])) / (f[i][0] - f[i - 1][0]); return L; }; };
  const lw = (k) => (lip && lip[k] ? Math.max(0.05, lip[k] * 0.8) : 0), S = x1 - x0, ends = (t) => { const p = lw(0), q = lw(1), a = p ? 0.22 : 0, b = q ? 0.22 : 0; if (a && t < a) return p * (1 - Math.cos((t / a) * (Math.PI / 2))); if (b && t > 1 - b) return S - q * (1 - Math.cos(((1 - t) / b) * (Math.PI / 2))); return p + ((S - p - q) * (t - a)) / (1 - a - b); };
  const fb = stops(Lb, true), fa = foot ? stops(La - x0, false) : ends;
  const g = grid(na, nb, (u, v) => {
    const a = x0 + fa(u), t = v * 2 - 1, b = Math.sign(t) * fb(Math.abs(t)), ex = foot ? Math.max(a - (x1 - r), 0) : 0, ez = Math.max(Math.abs(b) - (z1 - r), 0), e = Math.hypot(ex, ez), dx = e ? ex / e : 0, dz = e ? (ez / e) * Math.sign(b) : 0;
    const q = a * dz * Math.sign(b || 1) + b * dx, lim = dx > 0.02 ? Ef + (E - Ef) * (dz * dz) : E, l2 = lim * (1 + 0.035 * Math.sin(q * 4.1 + phase) + 0.02 * Math.sin(q * 7.3 + 1 + phase)); let h, dn;
    if (e <= Q) { h = r * Math.sin(e / r); dn = r * (1 - Math.cos(e / r)); } else if (e <= l2) { h = r; dn = r + e - Q; } else { const c = Math.min((e - l2) / hem, 3.4); h = r - hem * (1 - Math.cos(c)); dn = r + l2 - Q + hem * Math.sin(c); }
    const k = ss(Q * 0.8, lim, e), w = k * wave * (Math.sin(q * 6.3 + phase) + 0.55 * Math.sin(q * 11.7 + 2 + phase)); h += w + 0.02 * k;
    let run = a; // (le motif suit le bord qui retombe, sinon il s'y étire)
    if (lip) { const f = (k2, dist) => (lw(k2) && dist < lw(k2) ? lip[k2] * (1 - Math.sqrt(Math.max(0, 1 - (1 - dist / lw(k2)) ** 2))) : 0), s0 = f(0, a - x0), s1 = foot ? 0 : f(1, x1 - a), s = s0 + s1, th = Math.min(e / r, Math.PI / 2); run += 0.75 * (s1 - s0); h -= s * Math.sin(th); dn += s * Math.cos(th); }
    const X = Math.min(a, foot ? x1 - r : x1) + dx * h, Z = Math.max(-(z1 - r), Math.min(z1 - r, b)) + dz * h, up = top ? top(Math.min(a, x1), b) * (1 - ss(0, Q, e)) : 0; UV.push(run, b);
    return [X, y - dn + up, Z];
  }, { flip: true });
  return { ...g, UV };
}
export const ball = (r, seg = 14, sy = 1) => lathe(Array.from({ length: seg / 2 + 1 }, (_, i) => { const a = (i / (seg / 2)) * Math.PI - Math.PI / 2; return [Math.max(0, r * Math.cos(a)), r * sy * Math.sin(a)]; }), seg);
// Rebondir une face : ax (0, 1, 2), de combien, sur une boîte de côtés S.
export const puff = (ax, amt, S, side = 0) => (p) => { const u = (ax + 1) % 3, v = (ax + 2) % 3, a = clamp((2 * p[u]) / S[u], -1, 1), b = clamp((2 * p[v]) / S[v], -1, 1), k = (2 * p[ax]) / S[ax]; if (side && Math.sign(k) !== side) return; p[ax] += amt * clamp(k, -1, 1) * (1 - a * a) * (1 - b * b); };

// Les motifs, dans l'ordre que lit la matière (matter.js) : le veinage du bois, la corde de sisal, le vichy, la couette
// (couleurs et dessin choisis par la personne), l'osier, la paille du tatami, des rayures, une image peinte, des pages.
// À partir de 20 : les tissus du chat (wear.js), dessinés par catWear.js.
export const PATS = {
  bois: 1, corde: 2, vichy: 3, couette: 4, osier: 5, paille: 6, rayures: 7, image: 8, pages: 9,
  tissu: 20, coton: 21, maille: 22, mailleBande: 23, mariniere: 24, carreaux: 25, chemise: 26, veste: 27, costume: 28, jean: 29, cotele: 30, pantalon: 31, bain: 32, basket: 33, botte: 34, chausson: 35, tabard: 36,
  abeille: 37, grenouille: 38, dinosaure: 39, licorne: 40, chevalier: 41, astronaute: 42, cotes: 43, maille2: 44, echarpe: 45, pan: 46, pois: 47, eponge: 48,
  // Les tissus des collections Boss : sur le corps (49 à 68), ou à plat, sur une pièce qui a ses propres repères (le même, plus 20 : « …2 »).
  ...Object.fromEntries(['craie', 'perdrix', 'velours', 'chevrons', 'poule', 'lin', 'pois', 'tartan', 'satin', 'matelasse', 'cachemire', 'club', 'losanges', 'galon', 'perles', 'pattes', 'bicolore', 'brogue', 'ecaille', 'pli'].flatMap((k, i) => [[k === 'pois' ? 'pois1' : k, 49 + i], [k + '2', 69 + i]])),
  grimace: 89, bandes: 90, delave: 91, skate: 92, travail: 93, parachute: 94, noirci: 95, bowling: 96, debardeur: 97, etoile: 98, molleton: 99, plateforme: 100, // ceux de la collection Skater
};
export function builder() {
  const store = () => ({ pos: [], nor: [], col: [], mat: [], uv: [], pat: [], idx: [] }), W = store(), G = store(); let stack = [], seed = 0;
  // Une place dans l'espace : tourner (z, puis x, puis y), agrandir (size), puis glisser.
  const placer = (at = [0, 0, 0], rot = [0, 0, 0], size = 1) => { const [rx, ry, rz] = rot.map((v) => v * RAD), cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz); return ([x, y, z]) => { [x, y] = [x * cz - y * sz, x * sz + y * cz]; [y, z] = [y * cx - z * sx, y * sx + z * cx]; [x, z] = [x * cy + z * sy, -x * sy + z * cy]; return [x * size + at[0], y * size + at[1], z * size + at[2]]; }; };
  // o : { at, rot (degrés), scale, def : [fonctions qui déforment un point], col, shade (un peu plus clair ou foncé), m,
  //       pat, c2, axis (le fil du bois : 0, 1 ou 2), uv : fonction (point d'origine, uv de la forme) → [u, v], glass }
  function add(sh, o = {}) {
    const V = o.glass ? G : W, P = [...sh.P], I = sh.I, k0 = V.pos.length / 3, n = P.length / 3, nor = new Float64Array(P.length), sc = o.scale || [1, 1, 1], put = placer(o.at, o.rot), flip = sc[0] * sc[1] * sc[2] < 0;
    const pat = o.pat ? PATS[o.pat] : 0, ax = o.axis ?? 0, off = pat === 1 ? (seed = (seed + 0.377) % 7) : 0;
    for (let i = 0; i < n; i++) {
      let p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
      if (pat) { const s = sh.UV ? [sh.UV[i * 2], sh.UV[i * 2 + 1]] : null, q = o.uv ? o.uv(p, s) : s || [p[ax], p[(ax + 1) % 3] + 0.73 * p[(ax + 2) % 3]]; V.uv.push(q[0] + off * 1.7, q[1] + off); } else V.uv.push(0, 0);
      for (const f of o.def || []) f(p);
      p = put([p[0] * sc[0], p[1] * sc[1], p[2] * sc[2]]); for (let k = stack.length - 1; k >= 0; k--) p = stack[k](p);
      P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2];
    }
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (flip) for (let k = 0; k < 3; k++) m[k] = -m[k];
      for (const q of [a, b, c]) { nor[q] += m[0]; nor[q + 1] += m[1]; nor[q + 2] += m[2]; }
    }
    // une couture : deux points au même endroit partagent leur sens, elle ne se voit pas
    const S = sh.S || []; for (let i = 0; i < S.length; i += 2) for (let k = 0; k < 3; k++) { const a = S[i] * 3 + k, b = S[i + 1] * 3 + k, v = nor[a] + nor[b]; nor[a] = v; nor[b] = v; }
    const c2 = hex(o.c2 || '#FFFFFF');
    const tint = o.col === 'tint', c = tint ? [200, 200, 200] : hex(o.col || '#FFFFFF'), sh1 = o.shade || 1, m = o.m || {};
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
      V.pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); V.nor.push(nor[i * 3] / l, nor[i * 3 + 1] / l, nor[i * 3 + 2] / l);
      const f = typeof o.paint === 'function' ? o.paint([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]) : 1;
      V.col.push(...c.map((v) => clamp(Math.round(v * sh1 * f), 0, 255)), tint ? 255 : 0);
      const so = typeof m.soft === 'function' ? m.soft([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]) : m.soft || 0;
      V.mat.push(Math.round((m.fuzz || 0) * 255), Math.round((m.gloss || 0) * 255), Math.round((m.glow || 0) * 255), Math.round(so * 255)); V.pat.push(c2[0], c2[1], c2[2], pat);
    }
    if (flip) for (let i = 0; i < I.length; i += 3) V.idx.push(k0 + I[i], k0 + I[i + 2], k0 + I[i + 1]); else for (const i of I) V.idx.push(k0 + i);
    return B;
  }
  const pack = (V) => ({ pos: new Float32Array(V.pos), nor: new Float32Array(V.nor), col: new Uint8Array(V.col), mat: new Uint8Array(V.mat), uv: new Float32Array(V.uv), pat: new Uint8Array(V.pat), idx: V.pos.length / 3 > 65535 ? new Uint32Array(V.idx) : new Uint16Array(V.idx) });
  // group : tout ce qui est ajouté dans fn se place d'un bloc
  const B = { add, group(o, fn) { stack.push(placer(o.at, o.rot, o.size)); fn(B); stack.pop(); return B; }, out: () => { const g = pack(W); if (G.pos.length) g.glass = pack(G); return g; } };
  return B;
}
