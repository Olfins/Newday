// Sculpter des formes rondes par le calcul : des boules et des boudins qui se fondent les uns dans les autres, puis
// une seule peau lisse par-dessus. Module pur (des nombres, sans Three.js), testé dans scripts/r3d.test.mjs.
//
// Une forme : { t: 'e' (boule étirée : c, r, m?), t: 'c' (boudin de a à b, rayons ra et rb), k (le fondu avec le reste),
// cut (creuse au lieu d'ajouter), grp (le groupe : fondu à part, puis collé aux autres avec un pli de largeur gk) }.
// f(x, y, z) : la distance à la peau (négative dedans). skin() suit la peau de proche en proche, sans jamais calculer le
// vide autour, puis colle chaque point exactement dessus : aucune facette visible, et peu de calcul (un téléphone le
// fait à l'ouverture de la pièce).

const { sqrt, abs, min, max, floor: fl, ceil, round } = Math;
const len3 = (x, y, z) => sqrt(x * x + y * y + z * z); // (Math.hypot est dix fois plus lent)

// Un repère : trois axes unitaires (lignes), d'après un axe principal et un axe « devant ».
export function frame(up, front) {
  const n = (v) => { const l = len3(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const y = n(up), dot = front[0] * y[0] + front[1] * y[1] + front[2] * y[2];
  const z = n([front[0] - dot * y[0], front[1] - dot * y[1], front[2] - dot * y[2]]);
  return [[y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], y, z];
}
// Fondre deux distances (k : la largeur du fondu).
export const smin = (a, b, k) => { const h = k - abs(a - b); return h > 0 ? (a < b ? a : b) - (h * h * 0.25) / k : a < b ? a : b; };
export const smax = (a, b, k) => -smin(-a, -b, k);

// Une forme en 24 nombres, prête à calculer : [genre, fondu, …].
const N = 24;
function pack(K, o, s) {
  K[o + 1] = s.k || 0;
  if (s.t === 'e') {
    K[o] = s.m ? 1 : 0; K.set(s.c, o + 2); for (let i = 0; i < 3; i++) K[o + 5 + i] = 1 / s.r[i]; K[o + 8] = min(...s.r); if (s.m) K.set(s.m.flat(), o + 9);
    return;
  }
  const d = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]], L = len3(...d) || 1e-6, l = s.m ? s.l : L, b = (s.ra - s.rb) / l, a = sqrt(max(1e-6, 1 - b * b));
  K[o] = s.m ? 3 : 2; K.set(s.a, o + 2); K[o + 5] = l; K[o + 6] = s.ra; K[o + 7] = s.rb; K[o + 8] = b; K[o + 9] = a;
  if (s.m) { K.set(s.m.flat(), o + 10); K[o + 19] = 1 / s.w; K[o + 20] = 1 / s.f; K[o + 21] = min(1, s.f * 1.6); } else { K[o + 10] = d[0] / L; K[o + 11] = d[1] / L; K[o + 12] = d[2] / L; }
}
// La distance d'un point à une forme.
function far(K, o, x, y, z) {
  const t = K[o]; let X = x - K[o + 2], Y = y - K[o + 3], Z = z - K[o + 4];
  if (t < 1.5) {
    if (t > 0.5) { const a = X * K[o + 9] + Y * K[o + 10] + Z * K[o + 11], b = X * K[o + 12] + Y * K[o + 13] + Z * K[o + 14]; Z = X * K[o + 15] + Y * K[o + 16] + Z * K[o + 17]; X = a; Y = b; }
    const i = K[o + 5], j = K[o + 6], k = K[o + 7]; X *= i; Y *= j; Z *= k;
    const k0 = sqrt(X * X + Y * Y + Z * Z); X *= i; Y *= j; Z *= k; const k1 = sqrt(X * X + Y * Y + Z * Z);
    return k1 < 1e-9 ? -K[o + 8] : (k0 * (k0 - 1)) / k1;
  }
  // un boudin dont les deux bouts n'ont pas le même rayon ; aplati selon son axe « devant » (genre 3)
  let r, v, q = 1; const l = K[o + 5], b = K[o + 8], a = K[o + 9];
  if (t > 2.5) { const u = (X * K[o + 10] + Y * K[o + 11] + Z * K[o + 12]) * K[o + 19], n = (X * K[o + 16] + Y * K[o + 17] + Z * K[o + 18]) * K[o + 20]; v = X * K[o + 13] + Y * K[o + 14] + Z * K[o + 15]; r = sqrt(u * u + n * n); q = K[o + 21]; }
  else { v = X * K[o + 10] + Y * K[o + 11] + Z * K[o + 12]; r = sqrt(max(0, X * X + Y * Y + Z * Z - v * v)); }
  const w = -b * r + a * v;
  if (w < 0) return (sqrt(r * r + v * v) - K[o + 6]) * q;
  if (w > a * l) return (sqrt(r * r + (v - l) * (v - l)) - K[o + 7]) * q;
  return (r * a + v * b - K[o + 6]) * q;
}
const one = new Float64Array(N);
export const dist = (s, x, y, z) => { pack(one, 0, s); return far(one, 0, x, y, z); };

// Toutes les formes ensemble. floor : coupe à plat sous y = 0 (les semelles) ; bumps : un relief en plus.
// f(x, y, z, L) : L, les seules formes à regarder (f.near) ; f.each : la distance à chacune.
export function field(shapes, { floor = null, bumps = null } = {}) {
  const add = shapes.filter((s) => !s.cut).sort((a, b) => (a.grp || 0) - (b.grp || 0)), cut = shapes.filter((s) => s.cut), all = [...add, ...cut], K = new Float64Array(all.length * N), na = add.length;
  all.forEach((s, i) => pack(K, i * N, s));
  const grp = Int32Array.from(add, (s) => s.grp || 0), gk = []; for (const s of add) if (s.gk != null) gk[s.grp || 0] = s.gk;
  const full = Int32Array.from(all, (_, i) => i);
  // jusqu'où une forme compte : son fondu, ou celui d'une forme de son groupe qui vient après elle (on se fond à deux)
  const reach = new Float64Array(all.length); for (let i = all.length - 1; i >= 0; i--) reach[i] = max(all[i].k || 0, i < na ? gk[grp[i]] || 0 : 0, i + 1 < na && grp[i + 1] === grp[i] ? reach[i + 1] : 0);
  const f = (x, y, z, L = full) => {
    let d = 1e9, e = 1e9, g = -1, i = 0; const n = L.length;
    for (; i < n; i++) {
      const s = L[i]; if (s >= na) break;
      if (grp[s] !== g) { if (g >= 0) d = d > 1e8 ? e : smin(d, e, gk[g] || 0); e = 1e9; g = grp[s]; }
      const o = s * N, q = far(K, o, x, y, z); e = e > 1e8 ? q : smin(e, q, K[o + 1]);
    }
    if (g >= 0) d = d > 1e8 ? e : smin(d, e, gk[g] || 0);
    for (; i < n; i++) { const o = L[i] * N; d = smax(d, -far(K, o, x, y, z), K[o + 1]); }
    if (bumps) d -= bumps(x, y, z, d);
    if (floor != null) d = smax(d, floor - y, 2.2);
    return d;
  };
  f.shapes = add;
  // les formes qui comptent dans une boule de rayon R : [numéros], dans l'ordre (parmi L ; 10 : de la marge, les distances sont approchées)
  f.near = (x, y, z, R, L = full) => { let m = 1e9; const n = L.length, ds = new Float64Array(n), out = []; for (let i = 0; i < n; i++) { ds[i] = far(K, L[i] * N, x, y, z); if (L[i] < na && ds[i] < m) m = ds[i]; } for (let i = 0; i < n; i++) if (ds[i] < (L[i] < na ? m : 0) + 2 * R + reach[L[i]] + 10) out.push(L[i]); return Int32Array.from(out); };
  f.each = (L, x, y, z, out) => { let n = 0; for (let i = 0; i < L.length && L[i] < na; i++) { out[i] = far(K, L[i] * N, x, y, z); n++; } return n; };
  return f;
}

// La peau d'un champ de distance : { pos, nor, idx, list (les formes voisines d'un point : list(x, y, z)) }.
// box : [x0, y0, z0, x1, y1, z1] ; h : le pas de la grille. thin : tout en haut, des formes minces (les oreilles) : la grille s'y
// resserre peu à peu, { y: [de, à] (la hauteur), z (le plan autour duquel elle se resserre), k, q (son pas en profondeur, en
// hauteur : une part de h), deep: [derrière, devant] (jusqu'où elle doit encore aller) }.
export function skin(f, box, h, thin = null) {
  const [X0, Y0] = box, Zc = thin ? thin.z : 0, Z0 = thin ? min(box[2], Zc - thin.deep[0] / thin.k) : box[2], Z1 = thin ? max(box[5], Zc + thin.deep[1] / thin.k) : box[5], ys = [Y0], sq = [];
  // chaque étage : sa hauteur (ys), et de combien il est resserré en profondeur (sq)
  const tight = (y) => { if (!thin) return 0; const t = max(0, min(1, (y - thin.y[0]) / (thin.y[1] - thin.y[0]))); return t * t * (3 - 2 * t); }, step = (j) => { const t = tight(ys[j]); sq[j] = 1 + t * ((thin ? thin.k : 1) - 1); return h * (1 + t * ((thin ? thin.q : 1) - 1)); };
  while (ys[ys.length - 1] < box[4]) ys.push(ys[ys.length - 1] + step(ys.length - 1)); step(ys.length - 1);
  const nx = ceil((box[3] - X0) / h) + 1, ny = ys.length, nz = ceil((Z1 - Z0) / h) + 1, nxy = nx * ny, NN = nxy * nz;
  // de la grille à l'espace (j, k : pas forcément entiers), et retour
  const yAt = (j) => { const a = max(0, min(ny - 2, fl(j))); return ys[a] + (ys[a + 1] - ys[a]) * (j - a); }, sAt = (j) => { const a = max(0, min(ny - 2, fl(j))); return sq[a] + (sq[a + 1] - sq[a]) * (j - a); }, zAt = (j, k) => Zc + (Z0 + k * h - Zc) * sAt(j);
  const jOf = (y) => { let a = 0, b = ny - 2; while (a < b) { const m = (a + b + 1) >> 1; if (ys[m] <= y) a = m; else b = m - 1; } return a + (y - ys[a]) / (ys[a + 1] - ys[a]); }, kOf = (z, j) => ((z - Zc) / sAt(j) + Zc - Z0) / h;
  // par blocs de 8 cases, puis de 4 : les seules formes à regarder
  const block = (i, j, k, B, L) => { const j1 = min(ny - 1, j + B), z = [zAt(j, k), zAt(j, k + B), zAt(j1, k), zAt(j1, k + B)], z0 = min(...z), z1 = max(...z); return f.near(X0 + (i + B / 2) * h, (ys[j] + ys[j1]) / 2, (z0 + z1) / 2, 0.5 * len3(B * h, max(B * h, ys[j1] - ys[j]), z1 - z0), L); };
  const blocks = (s, big) => { const B = 1 << s, bx = ceil(nx / B), by = ceil(ny / B), lists = new Array(bx * by * ceil(nz / B)); return (i, j, k) => { const a = (i >> s) + bx * ((j >> s) + by * (k >> s)); return lists[a] || (lists[a] = block(i & -B, j & -B, k & -B, B, big && big(i, j, k))); }; };
  const listAt = blocks(2, blocks(3));
  const cl = (v, n) => (v < 0 ? 0 : v > n - 1 ? n - 1 : v), list = (x, y, z) => { const j = jOf(y); return listAt(cl(fl((x - X0) / h), nx), cl(fl(j), ny), cl(fl(kOf(z, j)), nz)); };
  const val = new Float32Array(NN).fill(NaN), at = (i, j, k) => { const a = i + nx * j + nxy * k; let v = val[a]; if (v !== v) v = val[a] = f(X0 + i * h, ys[j], Zc + (Z0 + k * h - Zc) * sq[j], listAt(i, j, k)); return v; };
  // on part de chaque forme, on marche jusqu'à la peau, puis on suit la peau de case en case
  const cell = new Int32Array(NN).fill(-2), todo = [], P = [], I = [];
  const visit = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i > nx - 2 || j > ny - 2 || k > nz - 2) return; const a = i + nx * j + nxy * k; if (cell[a] === -2) { cell[a] = -1; todo.push(a); } };
  for (const s of f.shapes) { const c = s.c || s.a, i0 = cl(round((c[0] - X0) / h), nx - 1), j = cl(round(jOf(c[1])), ny - 1), k = cl(round(kOf(c[2], j)), nz - 1), up = i0 < nx / 2 ? -1 : 1; let i = i0; const v0 = at(i, j, k) < 0; while (i > 0 && i < nx - 2 && at(i + up, j, k) < 0 === v0) i += up; visit(up > 0 ? i : i - 1, j, k); }
  const v = new Float32Array(8), EA = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], EB = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
  while (todo.length) {
    const a = todo.pop(), i = a % nx, j = fl(a / nx) % ny, k = fl(a / nxy); let m = 0;
    for (let q = 0; q < 8; q++) { v[q] = at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)); if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    // un point par case traversée, au milieu de ses croisements
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let e = 0; e < 12; e++) { const p = EA[e], q = EB[e]; if (((m >> p) & 1) !== ((m >> q) & 1)) { const t = v[p] / (v[p] - v[q]); sx += (p & 1) + ((q & 1) - (p & 1)) * t; sy += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t; sz += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++; } }
    // un premier pas vers la peau, d'après les coins de la case
    const u = sx / n, w = sy / n, t = sz / n, l00 = v[0] + (v[1] - v[0]) * u, l10 = v[2] + (v[3] - v[2]) * u, l01 = v[4] + (v[5] - v[4]) * u, l11 = v[6] + (v[7] - v[6]) * u, a0 = l00 + (l10 - l00) * w, a1 = l01 + (l11 - l01) * w, d = a0 + (a1 - a0) * t;
    const gx = ((v[1] - v[0]) * (1 - w) + (v[3] - v[2]) * w) * (1 - t) + ((v[5] - v[4]) * (1 - w) + (v[7] - v[6]) * w) * t, gy = (l10 - l00) * (1 - t) + (l11 - l01) * t, gz = a1 - a0, g2 = gx * gx + gy * gy + gz * gz || 1, s = max(-0.6, min(0.6, d / sqrt(g2))) / sqrt(g2);
    cell[a] = P.length / 3; I.push(a); P.push(X0 + (i + u - gx * s) * h, yAt(j + w - gy * s), zAt(j + w - gy * s, k + t - gz * s));
    // les voisines par les faces que la peau traverse
    if ((m & 0x55) && (m & 0x55) !== 0x55) visit(i - 1, j, k); if ((m & 0xAA) && (m & 0xAA) !== 0xAA) visit(i + 1, j, k);
    if ((m & 0x33) && (m & 0x33) !== 0x33) visit(i, j - 1, k); if ((m & 0xCC) && (m & 0xCC) !== 0xCC) visit(i, j + 1, k);
    if ((m & 0x0F) && (m & 0x0F) !== 0x0F) visit(i, j, k - 1); if ((m & 0xF0) && (m & 0xF0) !== 0xF0) visit(i, j, k + 1);
  }
  // une face par arête traversée
  const idx = [], L2 = (p, q) => { const a = P[p * 3] - P[q * 3], b = P[p * 3 + 1] - P[q * 3 + 1], c = P[p * 3 + 2] - P[q * 3 + 2]; return a * a + b * b + c * c; };
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (L2(a, c) < L2(b, d)) { if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); } else if (flip) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
  };
  for (const a of I) {
    const i = a % nx, j = fl(a / nx) % ny, k = fl(a / nxy), o = val[a] < 0;
    if (j && k && o !== val[a + 1] < 0) quad(cell[a - nx - nxy], cell[a - nxy], cell[a], cell[a - nx], !o);
    if (i && k && o !== val[a + nx] < 0) quad(cell[a - 1 - nxy], cell[a - 1], cell[a], cell[a - nxy], !o);
    if (i && j && o !== val[a + nxy] < 0) quad(cell[a - 1 - nx], cell[a - nx], cell[a], cell[a - 1], !o);
  }
  // les points glissent exactement sur la peau ; la lumière suit la vraie pente, pas les facettes
  const pos = new Float32Array(P), nor = new Float32Array(P.length), g = [0, 0, 0, 0];
  for (let i = 0; i < pos.length; i += 3) {
    const L = list(pos[i], pos[i + 1], pos[i + 2]);
    tetra(f, pos[i], pos[i + 1], pos[i + 2], 0.35, L, g);
    const s = max(-h * 0.6, min(h * 0.6, g[3])) / (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1);
    pos[i] -= g[0] * s; pos[i + 1] -= g[1] * s; pos[i + 2] -= g[2] * s;
    tetra(f, pos[i], pos[i + 1], pos[i + 2], 0.8, L, g);
    const l = len3(g[0], g[1], g[2]) || 1; nor[i] = g[0] / l; nor[i + 1] = g[1] / l; nor[i + 2] = g[2] / l;
  }
  return { pos, nor, idx: new Uint32Array(idx), list };
}
// La pente en quatre mesures (les coins d'un tétraèdre) ; out[3] : la distance.
function tetra(f, x, y, z, e, L, out) {
  const a = f(x + e, y - e, z - e, L), b = f(x - e, y - e, z + e, L), c = f(x - e, y + e, z - e, L), d = f(x + e, y + e, z + e, L), q = 0.25 / e;
  out[0] = (a - b - c + d) * q; out[1] = (c + d - a - b) * q; out[2] = (b + d - a - c) * q; out[3] = (a + b + c + d) * 0.25;
}
export const slope = (f, x, y, z, e) => { const g = [0, 0, 0, 0]; tetra(f, x, y, z, e, undefined, g); return [g[0], g[1], g[2]]; };

// Où un rayon qui va droit devant (de z = from vers le fond) touche la peau : z, ou null. L : les seules formes à regarder.
export function hitZ(f, x, y, from = 80, to = -60, L = undefined) {
  let z = from;
  for (let i = 0; i < 90 && z > to; i++) { const d = f(x, y, z, L); if (d < 0.02) return z; z -= max(0.05, d * 0.85); }
  return null;
}
