// Ce qui est sous le doigt, en volume : le rayon de l'œil part dans la pièce et s'arrête à la première chose qu'il touche,
// à sa vraie forme (on attrape la lampe entre les pieds de la table, pas la boîte de la table). Un petit objet frôlé passe
// avant le grand meuble touché derrière lui, comme avant. Module pur (des nombres), testé dans scripts/r3d.test.mjs.
import { BASE } from '../grow.js';
import { CX, D, EYE, F, HY, k } from '../view.js';
import { silhouette } from '../scene.js';

// Une forme prête à être touchée : ses points, ses triangles, et des boîtes pour ne pas tout regarder.
export function touchable(pos, idx) {
  const N = 96, tris = idx.length / 3, B = Math.ceil(tris / N), box = new Float32Array(B * 6), all = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let b = 0; b < B; b++) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = b * N * 3, e = Math.min(idx.length, i + N * 3); i < e; i++) { const p = idx[i] * 3, x = pos[p], y = pos[p + 1], z = pos[p + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    box.set([x0, y0, z0, x1, y1, z1], b * 6);
    all[0] = Math.min(all[0], x0); all[1] = Math.min(all[1], y0); all[2] = Math.min(all[2], z0); all[3] = Math.max(all[3], x1); all[4] = Math.max(all[4], y1); all[5] = Math.max(all[5], z1);
  }
  return { pos, idx, N, box, all };
}
// Le rayon o + t·d entre-t-il dans la boîte avant best ?
function inBox(B, i, o, d, best) {
  let t0 = 0, t1 = best;
  for (let a = 0; a < 3; a++) { const v = 1 / (d[a] || 1e-12), p = (B[i + a] - o[a]) * v, q = (B[i + 3 + a] - o[a]) * v; if (p < q) { if (p > t0) t0 = p; if (q < t1) t1 = q; } else { if (q > t0) t0 = q; if (p < t1) t1 = p; } if (t0 > t1) return false; }
  return true;
}
// La distance du premier triangle touché (Infinity : aucun).
export function hitShape(S, o, d, best = Infinity) {
  if (!inBox(S.all, 0, o, d, best)) return Infinity;
  const { pos, idx, N, box } = S; let hit = Infinity;
  for (let b = 0; b * 6 < box.length; b++) {
    if (!inBox(box, b * 6, o, d, best)) continue;
    for (let i = b * N * 3, e = Math.min(idx.length, i + N * 3); i < e; i += 3) {
      const a = idx[i] * 3, p = idx[i + 1] * 3, q = idx[i + 2] * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], ux = pos[p] - ax, uy = pos[p + 1] - ay, uz = pos[p + 2] - az, vx = pos[q] - ax, vy = pos[q + 1] - ay, vz = pos[q + 2] - az;
      const hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, det = ux * hx + uy * hy + uz * hz; if (det > -1e-12 && det < 1e-12) continue;
      const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
      const kx = sy * uz - sz * uy, ky = sz * ux - sx * uz, kz = sx * uy - sy * ux, w = f * (d[0] * kx + d[1] * ky + d[2] * kz); if (w < 0 || u + w > 1) continue;
      const t = f * (vx * kx + vy * ky + vz * kz); if (t > 1e-4 && t < best) { best = t; hit = t; }
    }
  }
  return hit;
}
// Le rayon de l'œil par le point (sx, sy) de l'écran, dans le repère de la scène (z change de sens). t : la profondeur.
export const eyeRay = (sx, sy) => [[0, EYE, D], [(sx - CX) / F, -(sy - HY) / F, -1]];
// Le même rayon vu depuis un meuble posé : { x, z, y, a } (free.js), agrandi de rien.
export function toLocal(P, o, d) {
  const c = Math.cos(P.a || 0), s = Math.sin(P.a || 0), x = o[0] - P.x, y = o[1] - (P.y || 0), z = o[2] + P.z;
  return [[x * c - z * s, y, x * s + z * c], [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]];
}
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
const distTo = (poly, x, y) => { let best = Infinity; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return best; };
const sphere = (o, d, c, r) => { const x = o[0] - c[0], y = o[1] - c[1], z = o[2] - c[2], a = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], b = x * d[0] + y * d[1] + z * d[2], q = b * b - a * (x * x + y * y + z * z - r * r); return q < 0 ? Infinity : (-b - Math.sqrt(q)) / a; };

// things : [{ id, pose, shapes ([touchable]), small, prisms }] ; cat : [[x, y, z, r]…] (des boules, repère de la scène) ou null.
// Rend { id } ('cat' : le chat ; 'pal' : l'autre, en visite), ou null. slop : la marge du doigt, en unités du dessin.
export function pickIn(things, cat, sx, sy, slop = 6, pal = null) {
  const cast = (x, y) => {
    const [o, d] = eyeRay(x, y); let best = Infinity, id = null;
    for (const T of things) { const [lo, ld] = toLocal(T.pose, o, d); for (const S of T.shapes) { const t = hitShape(S, lo, ld, best); if (t < best) { best = t; id = T.id; } } }
    for (const [who, balls] of [['cat', cat], ['pal', pal]]) if (balls) for (const c of balls) { const t = sphere(o, d, c, c[3]); if (t < best) { best = t; id = who; } }
    return id && { id, t: best };
  };
  const hit = cast(sx, sy), T = hit && things.find((x) => x.id === hit.id);
  if (T && T.small) return { id: hit.id };
  // un petit objet, juste à côté du doigt et pas caché : il se prend plus large
  let near = null;
  for (const S of things) {
    if (!S.small) continue; const sil = silhouette({ prisms: S.prisms }), reach = Math.max(slop, 18 * (k(S.pose.z) / k(4))), d = inside(sil, sx, sy) ? 0 : distTo(sil, sx, sy);
    if (d > reach || (near && d >= near.d) || (hit && S.pose.z + D > hit.t + 0.35)) continue;
    near = { S, d, foot: Math.max(...sil.map((p) => p[1])) };
  }
  if (near) {
    // sous son pied, sur le meuble qui le porte, le doigt vise le meuble
    const S = near.S, onIt = T && (S.pose.y || 0) > 0.02 && sy > near.foot + slop && T.prisms.some((p) => Math.abs(p.y1 - (S.pose.y || 0)) < 0.06 && inside(p.poly, S.pose.x, S.pose.z));
    if (!onIt && !(hit && (hit.id === 'cat' || hit.id === 'pal'))) return { id: S.id };
  }
  if (hit) return { id: hit.id };
  // rien juste dessous : le plus proche de nous, à une largeur de doigt
  let best = null; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI, h = cast(sx + Math.cos(a) * slop, sy + Math.sin(a) * slop); if (h && (!best || h.t < best.t)) best = h; }
  return best && { id: best.id };
}
// Les boules du chat, d'après ses os (rig.at), sa place et son sens : la tête, le ventre, les pattes. G : ses proportions (grow.js).
const BALLS = [['head', 26, 34, 'head'], ['chest', 6, 21, 'chest'], ['hips', 4, 24, 'hips'], ['footL', 0, 10, 'foot'], ['footR', 0, 10, 'foot'], ['handL', 0, 8, 'hand'], ['handR', 0, 8, 'hand']];
export function catBalls(at, turn, p, G = BASE) {
  if (!at.head) return null; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), U = 0.02 * G.size, big = (k) => (Array.isArray(k) ? [k[1], (k[0] + k[1] + k[2]) / 3] : [k, k]);
  return BALLS.map(([b, up0, r, part]) => { const [tall, wide] = big(G[part]), up = up0 * tall, q = at[b], m = turn[b], x = (q[0] + (m ? m[1] * up : 0)) * U, y = (q[1] + (m ? m[4] * up : up)) * U, z = (q[2] + (m ? m[7] * up : 0)) * U; return [p.x + x * c + z * s, p.y + y, -p.z - x * s + z * c, r * wide * U]; });
}
