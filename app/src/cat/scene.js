// La scène : ce qui est posé dans la pièce, dans l'ordre où le peindre (du fond vers nous, le chat au milieu),
// et ce qui se trouve sous le doigt. Module pur (testé dans scripts/scene.test.mjs).
//
// Chaque chose posée est une « entrée » : ses volumes dans la pièce (prismes), sa hauteur, son cadre à l'écran.
// Une table avec chaise donne deux entrées (la chaise et la table), pour que le chat assis entre les deux
// passe devant la chaise et derrière la table. Deux entrées ne sont comparées que là où leurs volumes se
// recouvrent à l'écran. Pour deux volumes, un plan les sépare (posés l'un sur l'autre : un plan horizontal ;
// côte à côte : un plan debout) ; celui qui est du côté de l'œil passe devant. Chaque paire de volumes vote, avec
// le poids de ce qu'elle recouvre à l'écran (une table glissée sous le bord d'une couette reste devant le lit).
import { centroid, separator } from './geom.js';
import { isRug } from './rugForms.js';
import { hull as hullOf, prismsAt, shapeOf } from './shapes.js';
import { seatOn } from './views4.js';
import { CX, D, EYE, F, HY, k, pr } from './view.js';

const EYE_XZ = [0, -D];
// Le chat, pour l'ordre : un petit cylindre (r), de la hauteur de sa pose (unités de la pièce).
export const CAT_H = { sleep: 1.25, sit: 2.95, front: 3.35, walk: 3.25 };
const catPrism = (c) => {
  const r = c.pose === 'walk' ? 0.7 : 0.5, y = c.y || 0, h = CAT_H[c.pose] || 3;
  return { part: 'cat', y0: y, y1: y + h, poly: Array.from({ length: 8 }, (_, i) => [c.x + r * Math.cos((i * Math.PI) / 4), c.z + r * Math.sin((i * Math.PI) / 4)]) };
};

// Le cadre à l'écran de volumes (avec une marge pour les traits et les coussins qui dépassent).
function screenBox(prisms, m = 10) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of prisms) for (const [x, z] of p.poly) for (const y of [p.y0, p.y1]) {
    const [sx, sy] = pr(x, y, z);
    if (sx < b[0]) b[0] = sx; if (sy < b[1]) b[1] = sy; if (sx > b[2]) b[2] = sx; if (sy > b[3]) b[3] = sy;
  }
  return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
}

// Les entrées de la scène. at : { id: pose } (free.js, les tapis à part) ; cat : { x, y, z, pose } ou null ; pal : un deuxième chat, en visite.
const made = new Map();
export function entriesOf(at, first, pal) {
  const out = [];
  for (const [id, pose] of Object.entries(at || {})) {
    if (isRug(id)) continue;
    const was = made.get(id);
    if (was && same(was.pose, pose)) { out.push(...was.list); continue; }
    const sh = shapeOf(id);
    if (!sh) continue;
    const at0 = out.length;
    const all = prismsAt(sh, pose), parts = sh.parts.length > 1 ? sh.parts : ['main'];
    for (const part of parts) {
      const prisms = sh.parts.length > 1 ? all.filter((p) => p.part === part) : all;
      if (!prisms.length) continue;
      out.push(entry(sh.parts.length > 1 ? id + '#' + part : id, id, sh.parts.length > 1 ? part : 'main', prisms, pose));
    }
    made.set(id, { pose: { x: pose.x, z: pose.z, a: pose.a, y: pose.y }, list: out.slice(at0) });
  }
  for (const [key, cat] of [['cat', first], ['pal', pal]]) if (cat) {
    // sur un canapé vu de côté ou de dos : sa place à l'image, et le canapé devant lui (under)
    const seat = cat.on && at && at[cat.on] ? seatOn(cat.on, at[cat.on], cat.z) : null, z = seat ? seat.z : cat.z;
    out.push({ ...entry(key, key, 'cat', [catPrism({ ...cat, z })], { x: cat.x, z, a: 0, y: cat.y || 0 }), under: seat ? cat.on : null });
  }
  return out;
}
function entry(key, id, part, prisms, pose) {
  const hull = hullOf(prisms.flatMap((p) => p.poly)), scr = prisms.map(onScreen);
  return { key, id, part, pose, prisms, hull, scr, y0: Math.min(...prisms.map((p) => p.y0)), y1: Math.max(...prisms.map((p) => p.y1)), box: screenBox(prisms), c: centroid(hull) };
}
// Un volume à l'écran : l'enveloppe de ses coins projetés, et son cadre.
function onScreen(p) {
  const pts = [];
  for (const [x, z] of p.poly) pts.push(pr(x, p.y0, z), pr(x, p.y1, z));
  const h = hullOf(pts), b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of h) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  return { h, b };
}
const area2 = (P) => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s / 2; };
// L'aire commune de deux polygones convexes (Sutherland–Hodgman).
function common(A, B) {
  const o = area2(B) > 0 ? 1 : -1;
  let out = A;
  for (let i = 0, n = B.length; i < n && out.length > 2; i++) {
    const [ax, ay] = B[i], [bx, by] = B[(i + 1) % n], inp = out;
    const side = (P) => o * ((bx - ax) * (P[1] - ay) - (by - ay) * (P[0] - ax));
    out = [];
    for (let j = 0, m = inp.length; j < m; j++) {
      const P = inp[j], Q = inp[(j + 1) % m], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
  }
  return out.length > 2 ? Math.abs(area2(out)) : 0;
}
// Où le rayon de l'œil vers le point (sx, sy) de l'écran entre dans le volume p (sa profondeur z + D), ou Infinity.
function enter(p, dx, dy) {
  let t0 = 0, t1 = Infinity;
  if (Math.abs(dy) < 1e-12) { if (EYE < p.y0 || EYE > p.y1) return Infinity; }
  else { let a = (p.y0 - EYE) / dy, b = (p.y1 - EYE) / dy; if (a > b) { const c = a; a = b; b = c; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  const P = p.poly, o = area2(P) > 0 ? 1 : -1;
  for (let i = 0; i < P.length && t0 <= t1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], c1 = bx - ax - (bz - az) * dx, c0 = (bx - ax) * (-D - az) + (bz - az) * ax;
    if (Math.abs(c1) < 1e-12) { if (o * c0 < 0) return Infinity; continue; }
    if (o * c1 > 0) t0 = Math.max(t0, -c0 / c1); else t1 = Math.min(t1, -c0 / c1);
  }
  return t0 <= t1 ? t0 : Infinity;
}
// Le vote de a contre b, rayon par rayon sur la zone de l'écran où ils se recouvrent (au plus ~300 rayons).
function look(a, b, z) {
  const A = (z[2] - z[0]) * (z[3] - z[1]);
  if (!(A > 0)) return 0;
  const st = Math.max(1.5, Math.sqrt(A / 300));
  let n = 0;
  for (let sy = z[1] + st / 2; sy < z[3]; sy += st) for (let sx = z[0] + st / 2; sx < z[2]; sx += st) {
    const dx = (sx - CX) / F, dy = -(sy - HY) / F;
    let ta = Infinity, tb = Infinity;
    for (let i = 0; i < a.prisms.length; i++) { const u = a.scr[i].b; if (sx >= u[0] && sx <= u[2] && sy >= u[1] && sy <= u[3]) ta = Math.min(ta, enter(a.prisms[i], dx, dy)); }
    if (ta === Infinity) continue;
    for (let j = 0; j < b.prisms.length; j++) { const w = b.scr[j].b; if (sx >= w[0] && sx <= w[2] && sy >= w[1] && sy <= w[3]) tb = Math.min(tb, enter(b.prisms[j], dx, dy)); }
    if (tb === Infinity) continue;
    n += ta < tb ? 1 : -1;
  }
  return n * st * st;
}
// 1 si le volume p passe devant q, −1 sinon, 0 s'ils s'enfoncent l'un dans l'autre.
function before(p, q) {
  if (p.y0 >= q.y1 - 0.06) return (p.y0 + q.y1) / 2 < EYE ? 1 : -1;
  if (q.y0 >= p.y1 - 0.06) return (q.y0 + p.y1) / 2 < EYE ? -1 : 1;
  const sep = separator(p.poly, q.poly);
  return sep ? (EYE_XZ[0] * sep.nx + EYE_XZ[1] * sep.nz <= sep.c ? 1 : -1) : 0;
}

// 1 si a passe devant b, −1 si b passe devant a, 0 si l'ordre n'importe pas.
export const rel = (a, b) => Math.sign(vote(a, b));
// Le même avec son poids : ce que l'erreur inverse coûterait à l'écran (aire, unités du dessin²).
export function vote(a, b) {
  const s = a.box, t = b.box;
  if (s[2] < t[0] || t[2] < s[0] || s[3] < t[1] || t[3] < s[1]) return 0;
  if (a.under === b.id) return -1e6;
  if (b.under === a.id) return 1e6;
  let v = 0, sunk = 0, pos = 0, neg = 0;
  const zone = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < a.prisms.length; i++) for (let j = 0; j < b.prisms.length; j++) {
    const P = a.scr[i], Q = b.scr[j], u = P.b, w = Q.b;
    if (u[2] <= w[0] || w[2] <= u[0] || u[3] <= w[1] || w[3] <= u[1]) continue;
    const m = common(P.h, Q.h);
    if (m < 2) continue; // un liseré d'un pixel : rien à voir (et le dessin déborde un peu des volumes)
    const r = before(a.prisms[i], b.prisms[j]);
    if (r) v += r * m; else sunk += m;
    if (r > 0) pos += m; else if (r < 0) neg += m;
    zone[0] = Math.min(zone[0], Math.max(u[0], w[0])); zone[1] = Math.min(zone[1], Math.max(u[1], w[1]));
    zone[2] = Math.max(zone[2], Math.min(u[2], w[2])); zone[3] = Math.max(zone[3], Math.min(u[3], w[3]));
  }
  // ses volumes votent l'un contre l'autre (la lampe sous la table : le plateau la cache, elle cache les pieds du
  // fond) : on regarde vraiment, rayon par rayon, lequel des deux se voit le plus là où ils se recouvrent
  if (pos && neg) { const r = look(a, b, zone); if (r) return r; }
  if (v) return v;
  return sunk ? nearer(a, b) * sunk : 0; // ils s'enfoncent l'un dans l'autre : le plus près de l'œil devant
}
const dist = (e) => Math.hypot(e.c[0] - EYE_XZ[0], e.c[1] - EYE_XZ[1]);
const nearer = (a, b) => (dist(a) < dist(b) ? 1 : -1);

// Les votes entre deux meubles qui n'ont pas bougé sont gardés (quand seul le chat marche, on ne refait que les siens).
const memo = new Map(), same = (p, q) => p.x === q.x && p.z === q.z && p.a === q.a && p.y === q.y;
function kept(a, b) {
  if (a.id === 'cat' || b.id === 'cat' || a.id === 'pal' || b.id === 'pal') return vote(a, b);
  let row = memo.get(a.key);
  if (!row) memo.set(a.key, (row = new Map()));
  const m = row.get(b.key);
  if (m && same(m.pa, a.pose) && same(m.pb, b.pose)) return m.v;
  const v = vote(a, b);
  row.set(b.key, { pa: { ...a.pose }, pb: { ...b.pose }, v });
  return v;
}

// L'ordre de la scène : du fond vers nous. Sans contrainte entre deux entrées, la plus loin d'abord.
export function depthOrder(entries) {
  const N = entries.length, deg = new Array(N).fill(0), cost = new Array(N).fill(0), next = Array.from({ length: N }, () => []);
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const w = kept(entries[i], entries[j]);
    if (w > 0) { next[j].push([i, w]); deg[i]++; cost[i] += w; } else if (w < 0) { next[i].push([j, -w]); deg[j]++; cost[j] -= w; }
  }
  const far = entries.map((e, i) => i).sort((p, q) => dist(entries[q]) - dist(entries[p]) || entries[p].y0 - entries[q].y0);
  const out = [], done = new Array(N).fill(false);
  for (let s = 0; s < N; s++) {
    let pick = far.find((i) => !done[i] && deg[i] <= 0);
    // un cycle (le bol au bord de la table, le griffoir qui en cache un liseré, la table devant le griffoir) : on
    // le rompt là où l'erreur se voit le moins
    if (pick === undefined) pick = far.filter((i) => !done[i]).reduce((m, i) => (m === undefined || cost[i] < cost[m] ? i : m), undefined);
    done[pick] = true; out.push(entries[pick]);
    for (const [j, w] of next[pick]) { deg[j]--; cost[j] -= w; }
  }
  return out;
}

// La silhouette à l'écran d'une entrée (l'enveloppe de ses volumes), pour le toucher.
export function silhouette(e) {
  const pts = [];
  for (const p of e.prisms) for (const [x, z] of p.poly) for (const y of [p.y0, p.y1]) pts.push(pr(x, y, z));
  return hullOf(pts);
}
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
const distTo = (poly, x, y) => {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
};

// Ce qui est sous le point (sx, sy) de l'écran (unités du dessin) : la plus proche de nous des entrées touchées.
// order : depthOrder(...) ; slop : la marge du doigt (en unités du dessin) ; les petits objets se prennent plus large,
// et un petit objet frôlé passe avant le grand meuble touché derrière lui (un grand meuble frôlé, non : le doigt posé
// en plein sur un meuble le prend). Mais sous son pied, sur le meuble qui le porte, un petit objet n'a que la marge du
// doigt : c'est là que tombe le doigt qui vise la table sous le globe.
const restsOn = (a, b) => a.y0 > 0.02 && b.prisms.some((p) => Math.abs(p.y1 - a.y0) < 0.06 && inside(p.poly, a.pose.x, a.pose.z));
export function pickAt(order, sx, sy, slop = 6) {
  let best = null;
  for (let i = order.length - 1; i >= 0; i--) {
    const e = order[i], b = e.box;
    if (sx < b[0] - 24 || sx > b[2] + 24 || sy < b[1] - 24 || sy > b[3] + 24) continue;
    const sil = silhouette(e), small = e.y1 - e.y0 < 1.2 && (b[2] - b[0]) < 60, reach = small ? Math.max(slop, 18 * (k(e.pose.z) / k(4))) : slop;
    if (inside(sil, sx, sy)) return best && best.small && !(sy > best.foot + slop && restsOn(best.e, e)) ? best.e : e;
    const d = distTo(sil, sx, sy);
    if (d <= reach && (!best || d < best.d)) best = { e, d, small, foot: Math.max(...sil.map((p) => p[1])) };
  }
  return best ? best.e : null;
}
