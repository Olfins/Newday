// Le contour de chaque tapis, à un seul endroit : le toucher, les bords de la pièce, le volume, la peinture et le dessin à plat
// lisent tous celui-ci. Module pur (testé dans scripts/rugs.test.mjs).
//
// Repère du tapis, vu d'en haut : u vers sa droite, t vers nous ; (0, 0) est son milieu. Un contour est une liste de points
// [u, t] qui en fait le tour ; du milieu, on voit tout son bord (il se découpe donc en parts, comme une tarte).
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const around = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * TAU, i / n));

// Une courbe douce qui passe par ces points (fermée), k points entre deux.
export function smooth(P, k = 8) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  }
  return out;
}
// Le contour, étiré pour tenir pile dans w × d.
function fit(P, w, d) {
  const us = P.map((p) => p[0]), ts = P.map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), t0 = Math.min(...ts), t1 = Math.max(...ts);
  return P.map(([u, t]) => [((u - u0) / (u1 - u0) - 0.5) * w, ((t - t0) / (t1 - t0) - 0.5) * d]);
}
// Un rectangle aux coins ronds (r).
const rounded = (w, d, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, j], q) => Array.from({ length: 7 }, (_, k) => { const a = (q + k / 6) * (Math.PI / 2); return [i * (w / 2 - r) + r * Math.cos(a), j * (d / 2 - r) + r * Math.sin(a)]; }));

// Le chat roulé en boule, vu d'en haut : son dos fait le tour, sa tête est devant à gauche, avec ses deux oreilles.
const CURL = [[1.74, 0.0], [1.66, -0.7], [1.2, -1.24], [0.42, -1.5], [-0.42, -1.4], [-1.02, -1.02], [-1.3, -0.56], [-1.44, -0.44], [-1.76, -0.5], [-1.86, -0.38], [-1.74, 0.08], [-1.72, 0.5], [-1.66, 0.86], [-1.7, 1.3], [-1.56, 1.42], [-1.2, 1.26], [-0.8, 1.4], [-0.1, 1.5], [0.7, 1.4], [1.36, 0.94]];
// Une patte : le gros coussinet, et quatre doigts au-dessus.
const PAW = [[0.62, 0.62], [0.32, 0.9], [-0.32, 0.9], [-0.62, 0.62], [-0.72, 0.24], [-0.96, 0.06], [-1.0, -0.26], [-0.78, -0.42], [-0.66, -0.76], [-0.38, -0.94], [-0.12, -0.8], [0, -0.66], [0.12, -0.8], [0.38, -0.94], [0.66, -0.76], [0.78, -0.42], [1.0, -0.26], [0.96, 0.06], [0.72, 0.24]];

const FORMS = {
  droit: (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]],
  arrondi: (w, d) => rounded(w, d, 0.16),
  ovale: (w, d) => around(56, (a) => [(w / 2) * Math.cos(a), (d / 2) * Math.sin(a)]),
  galet: (w, d) => fit(around(64, (a) => { const r = 1 + 0.085 * Math.cos(2 * a + 0.9) + 0.06 * Math.cos(3 * a - 0.6) + 0.018 * Math.cos(5 * a + 2); return [r * Math.cos(a), r * Math.sin(a)]; }), w, d),
  vague: (w, d) => {
    const n = 44, m = 30, A = 0.12, long = (s) => (q) => [s * (0.5 - q) * (w - 2 * A), s * (d / 2 - A + A * Math.cos(q * TAU * 4))], wide = (s) => (q) => [s * (w / 2 - A + A * Math.cos(q * TAU * 3)), s * (q - 0.5) * (d - 2 * A)];
    const side = (f, k) => Array.from({ length: k }, (_, i) => f(i / k));
    return fit(soften([...side(long(-1), n), ...side(wide(1), m), ...side(long(1), n), ...side(wide(-1), m)]), w, d);
  },
  soleil: (w, d) => around(216, (a) => { const q = Math.abs(((((a / TAU) * 18) % 1) + 1) % 1 - 0.5) * 2, r = 0.83 + 0.17 * q; return [(w / 2) * r * Math.cos(a), (d / 2) * r * Math.sin(a)]; }),
  // la demi-lune : son côté droit va contre le lit ou la porte, son arrondi vient vers nous
  lune: (w, d) => { const r = 0.1, P = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; P.push([(w / 2) * Math.cos(a), -d / 2 + r + (d - r) * Math.sin(a)]); } for (let i = 1; i <= 4; i++) { const a = Math.PI + (i / 4) * (Math.PI / 2); P.push([-w / 2 + r + r * Math.cos(a), -d / 2 + r + r * Math.sin(a)]); } for (let i = 0; i < 4; i++) { const a = Math.PI * 1.5 + (i / 4) * (Math.PI / 2); P.push([w / 2 - r + r * Math.cos(a), -d / 2 + r + r * Math.sin(a)]); } return P; },
  chat: (w, d) => fit(smooth(CURL, 6), w, d),
  patte: (w, d) => fit(smooth(PAW, 6), w, d),
};
// Les coins d'une vague s'adoucissent (deux passes : chaque point se rapproche de ses voisins).
function soften(P) { for (let k = 0; k < 2; k++) { const n = P.length; P = P.map((p, i) => [0, 1].map((q) => 0.5 * p[q] + 0.25 * (P[(i + 1) % n][q] + P[(i + n - 1) % n][q]))); } return P; }

export const contour = (form, w, d) => (FORMS[form] || FORMS.droit)(w, d);
// Le même contour, avec des points réguliers, tous les step environ, sans manquer un coin (le volume suit le sol et les autres tapis).
export function ring(form, w, d, step = 0.15) {
  const P = contour(form, w, d), out = [], sharp = P.length < 8; let L = 0;
  if (sharp) { P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 0; k < n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); }); return out; }
  const cut = [0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; L += Math.hypot(q[0] - p[0], q[1] - p[1]); cut.push(L); });
  const n = Math.round(L / step); let i = 0;
  for (let k = 0; k < n; k++) { const s = (k / n) * L; while (cut[i + 1] < s) i++; const p = P[i], q = P[(i + 1) % P.length], t = clamp((s - cut[i]) / (cut[i + 1] - cut[i] || 1), 0, 1); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  return out;
}

// 'rug' : le tapis principal, celui d'avant (son motif est dans s.lib.set.rug) ; 'rug:…' : tous les autres, sous leur nom entier.
export const isRug = (id) => id === 'rug' || String(id).startsWith('rug:');
