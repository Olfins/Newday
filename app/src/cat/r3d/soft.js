// Ce qui est souple, à sa table : la petite couverture qu'il plie, la page de son agenda, le cordon de son téléphone. Son patron (bench.js) est à
// plat ; à chaque image, chacun de ses points est porté là où l'étoffe est maintenant. Mesures : celles du chat. Module pur (testé dans
// scripts/r3dWorks.test.mjs).
const { sin, cos, PI, min, max } = Math, mix = (a, b, t) => a + (b - a) * t;

// Un morceau qui se rabat : à la distance e de son pli, il a tourné de a (radians), en rond sur la longueur r, puis tout droit.
// Rend [de combien il avance, de combien il monte, son angle].
const bend = (e, a, r) => { if (a < 1e-4) return [e, 0, 0]; const R = r / a, q = min(e, r), b = q / R, d = e - q; return [R * sin(b) + d * cos(b), R * (1 - cos(b)) + d * sin(b), b]; };
// f : de 0 (à plat) à 1 (rabattu) ; pendant qu'il bouge, tout le morceau s'arrondit ; posé, il ne reste qu'un pli serré.
const fold = (e, f, L, tight) => bend(e, PI * f, mix(tight, L, sin(PI * f)));

// ---------- Sa couverture ----------
// w : sa largeur, d : sa longueur (0 : le bord près de lui) ; side : la largeur de chaque côté, qui se rabat sur le milieu ; puis la moitié près
// de lui (mid) se rabat sur l'autre.
export const COVER = { w: 64, d: 26, side: 16, mid: 13 };
// v : un point du patron (x, y : au-dessus de l'étoffe, z), n : son sens ; f : [le côté gauche, le côté droit, la moitié] → [où il est, son sens].
export function cover(v, n, f) {
  let [x, y, z] = v, [nx, ny, nz] = n; const s = x < 0 ? -1 : 1, e = s * x - (COVER.w / 2 - COVER.side), g = f[s < 0 ? 0 : 1];
  if (e > 0 && g > 0) { // (le coin qu'il tient part le premier, d'un rien : plus, l'étoffe s'étirerait)
    const [a, h, b] = fold(e, min(1, max(0, g * 1.16 - (0.16 * z) / COVER.d)), COVER.side, 1.9), c = cos(b), k = sin(b); x = s * (COVER.w / 2 - COVER.side + a - y * k); [nx, ny] = [nx * c - s * ny * k, s * nx * k + ny * c]; y = h + y * c;
  }
  if (z < COVER.mid && f[2] > 0) { const [a, h, b] = fold(COVER.mid - z, f[2], COVER.mid, 5.6), c = cos(b), k = sin(b); z = COVER.mid - a + y * k; [ny, nz] = [ny * c - nz * k, nz * c + ny * k]; y = h + y * c; }
  return [[x, y, z], [nx, ny, nz]];
}

// Les points d'une forme (rest : son patron, { pos, nor }), portés à leur place dans out ; k : l'échelle de ses mesures.
export function reshape(f, o, rest, out, k = 1) {
  for (let i = 0; i < rest.pos.length; i += 3) { const [p, n] = f([rest.pos[i] / k, rest.pos[i + 1] / k, rest.pos[i + 2] / k], [rest.nor[i], rest.nor[i + 1], rest.nor[i + 2]], o); for (let j = 0; j < 3; j++) { out.pos[i + j] = p[j] * k; out.nor[i + j] = n[j]; } }
  return out;
}

// ---------- La page de son agenda ----------
// Une page qu'on tourne : zéro à la reliure, à plat vers la droite. f : [l'angle à la reliure, de combien le bord traîne derrière] (radians).
export function leaf(v, n, [a, k]) {
  const e = v[0], q = Math.abs(k) < 1e-4 ? 1e-5 : k / LEAF, b = a - q * e, c = cos(b), s = sin(b); return [[(sin(a) - sin(b)) / q - v[1] * s, (cos(b) - cos(a)) / q + v[1] * c, v[2]], [n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2]]];
}
export const LEAF = 18; // sa largeur

// ---------- Le cordon de son téléphone ----------
// Un cordon en ressort : son patron est droit, de 0 à WIRE le long de x. f : ses quatre points (une courbe de Bézier), et la hauteur sous laquelle il
// ne descend pas (la table).
export const WIRE = 30;
export function wire(v, n, [a, b, c, d, low]) {
  const u = min(1, max(0, v[0] / WIRE)), w = 1 - u, at = (i) => w * w * w * a[i] + 3 * w * w * u * b[i] + 3 * w * u * u * c[i] + u * u * u * d[i], to = (i) => w * w * (b[i] - a[i]) + 2 * w * u * (c[i] - b[i]) + u * u * (d[i] - c[i]);
  const l = Math.hypot(to(0), to(1), to(2)) || 1, T = [to(0) / l, to(1) / l, to(2) / l], m = Math.hypot(T[1], T[0]) || 1, S = [T[1] / m, -T[0] / m, 0], N = [S[1] * T[2], -S[0] * T[2], S[0] * T[1] - S[1] * T[0]]; // (T : où il va ; S, N : en travers)
  const put = (p, y, z, x = 0) => [0, 1, 2].map((i) => p[i] + T[i] * x + S[i] * y + N[i] * z); return [put([at(0), max(low, at(1)), at(2)], v[1], v[2]), put([0, 0, 0], n[1], n[2], n[0])];
}
export const SOFT = { couverture: cover, feuillet: leaf, cordon: wire };
