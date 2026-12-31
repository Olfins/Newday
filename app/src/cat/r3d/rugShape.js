// Le volume d'un tapis, quel que soit son contour, et la trace qu'il laisse dans celui qu'on pose dessus. Des nombres, sans
// Three.js. Il est fait d'anneaux, de son bord à son milieu : assez de points pour qu'un tapis se couche sur un autre.
import { RUGS } from '../home.js';
import { ring } from '../rugForms.js';
import { designOf } from '../rugDesigns.js';
import { DRAPE, drapeAt, edgeOf, matOf, thickOf } from '../rugs.js';
import { rugShape } from './decor.js';
import { builder, tube } from './geo.js';

const OLD = new Set(['damier', 'jute', 'raye', 'persan']);
function volume(kind) {
  const r = RUGS[kind], h = thickOf(kind), long = matOf(kind) === 'long', E = ring(r.form, r.w, r.d, r.w > 5 ? 0.16 : long ? 0.13 : 0.11), n = E.length, far = Math.max(...E.map((p) => Math.hypot(...p)));
  const pos = [], nor = [], col = [], uv = [], idx = [], put = (u, y, t, nx, ny, nz, c = 255) => { pos.push(u, y, t); const l = Math.hypot(nx, ny, nz) || 1; nor.push(nx / l, ny / l, nz / l); col.push(c, c, c, 255); uv.push(u / r.w + 0.5, 0.5 - t / r.d); };
  // vers le dehors, le long du bord
  const out = E.map((p, i) => { const a = E[(i + n - 1) % n], b = E[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1, s = x * p[0] + y * p[1] < 0 ? -1 : 1; return [(s * x) / l, (s * y) / l]; });
  const top = long ? h * 0.3 : h, back = long ? 0.05 : 0, rim = [[back, 0, 0.1], [back, top * 0.62, 0.5], [back + 0.022, top, 1.6]], M = Math.max(4, Math.round(far / 0.2)), loops = [];
  for (const [e, y, up] of rim) { loops.push(pos.length / 3); E.forEach(([u, t], i) => put(u - out[i][0] * e, y, t - out[i][1] * e, out[i][0], up, out[i][1])); }
  for (let k = 1; k < M; k++) { loops.push(pos.length / 3); const q = (1 - k / M) * (1 - 0.05 / far); E.forEach(([u, t]) => put(u * q, top, t * q, 0, 1, 0)); }
  const mid = pos.length / 3; put(0, top, 0, 0, 1, 0);
  const ccw = E.reduce((s, p, i) => { const q = E[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0, tri = (a, b, c) => (ccw ? idx.push(a, c, b) : idx.push(a, b, c));
  for (let k = 0; k < loops.length - 1; k++) for (let i = 0; i < n; i++) { const a = loops[k] + i, b = loops[k] + ((i + 1) % n), c = loops[k + 1] + i, d = loops[k + 1] + ((i + 1) % n); tri(a, b, c); tri(b, d, c); }
  for (let i = 0; i < n; i++) tri(loops.at(-1) + i, loops.at(-1) + ((i + 1) % n), mid);
  const out3 = { pos, nor, col, uv, idx }, D = designOf(kind, r.w, r.d);
  if (D.ends) fringe(out3, r, h, D.ends);
  const V = pos.length / 3, mat = Array(V * 4).fill(0);
  if (long) pelt(out3, mat, { E, out, h, M: Math.max(4, Math.round(far / 0.28)), n, r, ccw });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Uint8Array(col), mat: new Uint8Array(mat), uv: new Float32Array(uv), idx: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
}
// Les longs poils : des nappes l'une sur l'autre ; chacune ne garde que les mèches qui montent jusqu'à elle (matter.js). Celle du
// dessus vient d'abord : ce qu'elle cache n'est pas éclairé pour rien. Vers le haut, elles se couchent un peu, chaque coin à sa façon.
const NAP = 9;
function pelt(o, mat, { E, out, h, M, n, r, ccw }) {
  for (let s = NAP; s >= 1; s--) {
    const q = s / NAP, y = h * (0.28 + 0.72 * q), e = 0.015 + 0.05 * (q - 0.45) ** 2 * 2, base = o.pos.length / 3, L = q * q * 0.06;
    const put = (u, t, nx, nz) => { const a = 1.9 * Math.sin(u * 1.3 + t * 0.9) + 1.4 * Math.sin(t * 1.7 - u * 0.6); o.pos.push(u + Math.cos(a) * L, y, t + Math.sin(a) * L); const l = Math.hypot(nx, 1, nz); o.nor.push(nx / l, 1 / l, nz / l); o.col.push(255, 255, 255, 255); o.uv.push(u / r.w + 0.5, 0.5 - t / r.d); mat.push(255, Math.round(255 * (q - 0.5 / NAP) * 0.92), 0, 0); };
    for (let k = 0; k < M; k++) { const f = 1 - k / M; E.forEach(([u, t], i) => put((u - out[i][0] * e) * f, (t - out[i][1] * e) * f, k ? 0 : out[i][0] * 0.8, k ? 0 : out[i][1] * 0.8)); } put(0, 0, 0, 0);
    const tri = (a, b, c) => (ccw ? o.idx.push(base + a, base + c, base + b) : o.idx.push(base + a, base + b, base + c));
    for (let k = 0; k < M - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + ((i + 1) % n); tri(a, b, a + n); tri(b, b + n, a + n); }
    for (let i = 0; i < n; i++) tri((M - 1) * n + i, (M - 1) * n + ((i + 1) % n), M * n);
  }
}
// Des franges aux deux bouts, comme celles des anciens.
function fringe(o, { w, d }, h, c) {
  const B = builder(), N = Math.round(d / 0.085); for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const z = -d / 2 + 0.04 + (i * (d - 0.08)) / (N - 1), k = Math.sin(i * 2.7) * 0.03; B.add(tube([[s * (w / 2 - 0.02), h * 0.6, z], [s * (w / 2 + 0.08), h * 0.5, z + k * 0.5], [s * (w / 2 + 0.2), 0.013, z + k]], (q) => 0.019 - 0.006 * q, 5), { col: c }); }
  const g = B.out(), k = o.pos.length / 3; for (const v of g.pos) o.pos.push(v); for (const v of g.nor) o.nor.push(v); for (const v of g.col) o.col.push(v); for (let i = 0; i < (g.pos.length / 3) * 2; i++) o.uv.push(0); for (const i of g.idx) o.idx.push(k + i);
}
// Sa trace : une petite image vue d'en haut, 1 là où il soulève ce qui passe dessus, 0 à côté.
export function traceOf(kind) {
  const r = RUGS[kind], W = r.w + 2 * DRAPE[1] + 0.1, D = r.d + 2 * DRAPE[1] + 0.1, width = Math.round(W * 13), height = Math.round(D * 13), data = new Uint8Array(width * height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) data[j * width + i] = Math.round(255 * drapeAt(edgeOf(kind, ((i + 0.5) / width - 0.5) * W, ((j + 0.5) / height - 0.5) * D)));
  return { data, width, height, w: W, d: D };
}
// Tout ce qu'il faut pour le poser : sa forme, sa trace, son épaisseur.
export function rugVolume(kind) {
  let g; if (OLD.has(kind)) { g = rugShape(kind); const k = thickOf(kind) / 0.075; for (let i = 1; i < g.pos.length; i += 3) g.pos[i] *= k; } else g = volume(kind);
  return { ...g, trace: traceOf(kind), thick: thickOf(kind), long: matOf(kind) === 'long' };
}
