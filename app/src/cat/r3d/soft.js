// Ce qui est souple, à sa table : la petite couverture qu'il plie. Son patron (bench.js) est à plat ; à chaque image, chacun de ses
// points est porté là où l'étoffe est maintenant. Mesures : celles du chat. Module pur (testé dans scripts/r3dWorks.test.mjs).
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
export const SOFT = { couverture: cover };
