// La forme physique de chaque article : son contour réel au sol, en prismes (un contour convexe, une hauteur),
// son poids, son frottement, son rebond. Module pur, testé dans scripts/shapes.test.mjs.
//
// Les meubles (lits, canapés, tables, commodes) sont relevés sur leur dessin même (models.js) : chaque boîte
// devient un prisme, et FIT ajoute ce que leur forme en volume (r3d/) a de plus. Les petits meubles et les objets
// ont pour contour une ellipse (ou deux ou trois) prise sur leur forme en volume. Repère local : centré sur le meuble, u vers sa droite,
// t vers son avant ; à l'angle 0 il est tourné vers nous (voir worldOf).
import { MODELS } from './models.js';
import { itemOf } from './home.js';
import { contour } from './rugForms.js';

// ---- Les poids (kg, pour le ressenti) et ce qui se porte à la main ----
const MASS = {
  bed: { bois: 90, futon: 40, barreaux: 85, cabane: 110, baldaquin: 120, nuage: 50 },
  sofa: { velours: 60, pouf: 25, banane: 55, angle: 90, griffe: 60, club: 35, chesterfield: 85 },
  table: { basse: 20, bureau: 30, ronde: 25, verre: 30 },
  store: { classique: 55, buffet: 50, haute: 45 },
};
const FRICTION = { bed: 0.8, sofa: 0.7, table: 0.65, store: 0.7 };

// Ce que la forme en volume (r3d/sofas.js, r3d/beds.js) a de plus que le dessin d'origine : coussins du dossier,
// oreillers, accoudoirs. [u0, u1, t0, t1, haut], depuis le centre du meuble, dans son contour : les pièces déjà
// rangées gardent leur place.
const FIT = {
  'bed:bois': [[-1.6, -1.25, -0.95, 0.87, 2.0], [-1.25, -0.95, -0.38, 0.22, 1.82]],
  'bed:barreaux': [[-1.7, -1.35, -0.95, 0.83, 2.0], [-1.35, -1.05, -0.38, 0.23, 1.84], [1.85, 2, -1.07, 1.13, 1.7]],
  'bed:cabane': [[-1.65, -1.3, -0.95, 0.85, 1.85]],
  'bed:baldaquin': [[-1.75, -1.45, -1.0, 0.97, 2.27], [-1.45, -1.1, -0.38, 0.27, 2.06], [-2.05, -1.9, -1.2, 1.2, 2.46]],
  'bed:nuage': [[-2.01, -1.16, 0.44, 0.94, 1.65], [-2.01, -1.41, -0.91, -0.51, 1.75]],
  'sofa:velours': [[-1.05, 1.2, -0.25, -0.1, 1.8]],
  'sofa:angle': [[-1.6, 2.1, -0.7, -0.55, 1.84], [1.65, 2.1, -0.55, -0.1, 1.41], [-1.5, -1.15, -0.55, -0.25, 1.53]],
  'sofa:griffe': [[-1.72, -1.16, -0.7, 0.8, 1.48], [1.2, 1.76, -0.7, 0.8, 1.48]],
  'sofa:club': [[-0.3, 0.52, -0.41, -0.05, 1.9]],
};
// Les petits meubles et les objets : demi-largeur rx, demi-profondeur rz, hauteur h (unités de la pièce), en un ou
// plusieurs étages [rx, rz, y0, y1, dx, carré] : les mesures de leur forme en volume (r3d/things.js).
const BILL = {
  floor: {
    laine: { mass: 0.3, mu: 0.3, bounce: 0.45, parts: [[0.36, 0.36, 0, 0.72]] },
    gamelle: { mass: 1.5, mu: 0.6, parts: [[0.55, 0.55, 0, 0.5]] },
    coussin: { mass: 1.5, mu: 0.5, bounce: 0.3, parts: [[0.86, 0.86, 0, 0.65]], seat: 0.6 },
    griffoir: { mass: 6, mu: 0.6, parts: [[0.62, 0.42, 0, 0.26], [0.18, 0.18, 0.26, 1.45]] },
    plante: { mass: 7, mu: 0.6, parts: [[0.4, 0.4, 0, 0.6], [0.8, 0.68, 0.6, 2.3]] },
    panier: { mass: 4, mu: 0.6, parts: [[1.03, 0.77, 0, 0.85]], seat: 0.3 },
    lampadaire: { mass: 6, mu: 0.6, tall: true, parts: [[0.38, 0.38, 0, 0.12], [0.08, 0.08, 0.12, 2.65], [0.56, 0.56, 2.65, 3.53]] },
    arbre: { mass: 25, mu: 0.7, tall: true, parts: [[0.92, 0.6, 0, 0.3], [0.86, 0.62, 0.3, 3.3]], seat: 3.2 },
  },
  obj: {
    souris: { mass: 0.15, mu: 0.4, bounce: 0.3, parts: [[0.19, 0.17, 0, 0.55]] },
    cactus: { mass: 1, mu: 0.5, parts: [[0.29, 0.26, 0, 0.9]] },
    livres: { mass: 1.5, mu: 0.6, parts: [[0.42, 0.32, 0, 0.48]] },
    lampe: { mass: 1.5, mu: 0.5, parts: [[0.34, 0.21, 0, 0.85]] },
    bocal: { mass: 1, mu: 0.5, parts: [[0.24, 0.24, 0, 0.75]] },
    radio: { mass: 2.5, mu: 0.6, parts: [[0.42, 0.24, 0, 0.6]] },
    globe: { mass: 1.2, mu: 0.5, parts: [[0.27, 0.25, 0, 0.8]] },
    pendule: { mass: 2, mu: 0.6, parts: [[0.41, 0.2, 0, 0.71]] },
    boule: { mass: 1, mu: 0.5, parts: [[0.31, 0.31, 0, 0.72]] },
    maneki: { mass: 1, mu: 0.5, parts: [[0.3, 0.27, 0, 0.9]] },
    aquarium: { mass: 8, mu: 0.6, parts: [[0.5, 0.3, 0, 0.72]] },
    gres: { mass: 1.4, mu: 0.6, parts: [[0.27, 0.27, 0, 0.66], [0.5, 0.42, 0.66, 1.56]] },
    papier: { mass: 0.8, mu: 0.5, parts: [[0.34, 0.34, 0, 0.94]] },
    fruits: { mass: 1.5, mu: 0.6, parts: [[0.42, 0.42, 0, 0.3], [0.32, 0.32, 0.3, 0.68]] },
    equilibre: { mass: 3, mu: 0.6, parts: [[0.38, 0.16, 0, 0.36], [0.4, 0.2, 0.36, 0.8, 0.04]] },
    torsade: { mass: 1.2, mu: 0.6, parts: [[0.27, 0.27, 0, 0.77], [0.44, 0.32, 0.77, 1.58]] },
    plateau: { mass: 3, mu: 0.7, parts: [[0.55, 0.35, 0, 0.1, 0, true], [0.32, 0.2, 0.1, 0.5, -0.12]] },
    serrelivres: { mass: 3, mu: 0.7, parts: [[0.66, 0.19, 0, 0.67, 0, true]] },
    penseur: { mass: 5, mu: 0.7, parts: [[0.32, 0.29, 0, 0.4, 0, true], [0.24, 0.26, 0.4, 1.08]] },
    champignon: { mass: 1.5, mu: 0.6, parts: [[0.21, 0.21, 0, 0.4], [0.38, 0.38, 0.4, 0.78]] },
    bougies: { mass: 0.8, mu: 0.6, parts: [[0.33, 0.2, 0, 0.97]] },
    tulipes: { mass: 1.3, mu: 0.6, parts: [[0.21, 0.21, 0, 0.55], [0.52, 0.48, 0.55, 1.27]] },
  },
  sol: {
    olivier: { mass: 12, mu: 0.7, tall: true, parts: [[0.45, 0.45, 0, 0.66], [0.12, 0.12, 0.66, 1.85], [0.8, 0.76, 1.85, 3.05]] },
    tresse: { mass: 5, mu: 0.6, parts: [[0.76, 0.76, 0, 0.66]], seat: 0.64 },
    plaids: { mass: 4, mu: 0.6, parts: [[0.62, 0.56, 0, 1.12]] },
    arc: { mass: 16, mu: 0.8, tall: true, parts: [[0.34, 0.26, 0, 0.36, 1.12, true], [0.12, 0.07, 0.36, 4.2, 1.06], [1.15, 0.05, 4.2, 5.3, 0, true], [0.46, 0.46, 3.87, 4.4, -1.12]] },
    vasenoir: { mass: 11, mu: 0.7, tall: true, parts: [[0.48, 0.46, 0, 1.6], [0.5, 0.45, 1.6, 2.9]] },
    paravent: { mass: 12, mu: 0.8, parts: [[1.42, 0.29, 0, 2.12, 0, true]] },
    lanterne: { mass: 2.7, mu: 0.6, parts: [[0.34, 0.34, 0, 0.88, 0, true], [0.16, 0.16, 0.88, 1.38]] },
  },
};
// Un tapis : à plat, sans choc (tout passe dessus). RUG : la taille du tapis principal, la même pour les quatre premiers.
export const OVERHEAD = 3.8; // ce qui commence plus haut est au-dessus du chat, même debout : il passe dessous
export const RUG = { w: 5.8, d: 3.85 };
const rugShape = (id, { w, d, form }) => ({ id, kind: 'rug', cat: 'rug', prisms: [], parts: [], w, d, edge: contour(form, w, d), h: 0.02, mass: 0, mu: 1, bounce: 0, carry: false, fixed: false, cu: 0, ct: 0 });

export const ellipse = (rx, rz, n = 10, dx = 0, dz = 0) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n; return [dx + Math.cos(a) * rx, dz + Math.sin(a) * rz]; });
const rect = (u0, u1, t0, t1) => [[u0, t0], [u1, t0], [u1, t1], [u0, t1]];
export const area = (p) => Math.abs(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0)) / 2;

// L'enveloppe convexe d'un nuage de points, dans le sens direct.
export function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
  for (const q of p) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), q) <= 1e-9) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (hi.length > 1 && cross(hi.at(-2), hi.at(-1), q) <= 1e-9) hi.pop(); hi.push(q); }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}
// Au plus n sommets : on retire ceux qui comptent le moins (le plus petit triangle avec leurs voisins).
function simplify(poly, n = 12) {
  const p = poly.slice();
  while (p.length > n) {
    let best = 0, bi = 0;
    p.forEach((q, i) => { const s = area([p[(i + p.length - 1) % p.length], q, p[(i + 1) % p.length]]); if (i === 0 || s < best) { best = s; bi = i; } });
    p.splice(bi, 1);
  }
  return p;
}
// Une forme trop fine (une plaque de dossier) devient une bande de 0,12 d'épaisseur.
function solid(pts) {
  const h = hull(pts);
  if (h.length >= 3 && area(h) > 0.004) return simplify(h);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), e = 0.06;
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return rect(x0 - (x1 - x0 < 0.1 ? e : 0), x1 + (x1 - x0 < 0.1 ? e : 0), y0 - (y1 - y0 < 0.1 ? e : 0), y1 + (y1 - y0 < 0.1 ? e : 0));
}
const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
export { inPoly };

// Relève les volumes d'un modèle : chaque boîte, cylindre ou nuage devient un prisme ; les détails
// (tiroirs, coussins, barreaux, voilages) ne comptent pas.
function record(cat, k, w, d) {
  const out = [];
  let part = 'main';
  const add = (poly, y0, y1) => { if (y1 - y0 > 0.02) out.push({ poly, y0, y1, part }); };
  const id = (c) => c, none = () => {};
  const B = {
    dk: id, lt: id, part: (p) => { part = p; },
    box: (u0, u1, v0, v1, t0, t1) => add(rect(Math.min(u0, u1), Math.max(u0, u1), Math.min(t0, t1), Math.max(t0, t1)), v0, v1),
    feet: (list, h) => list.forEach(([u, t]) => add(rect(u - 0.08, u + 0.08, t - 0.08, t + 0.08), 0, h)),
    poly: (pts) => add(solid(pts.map(([u, , t]) => [u, t])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))),
    prism: (poly, v0, v1, cc, r, o) => (o && o.walls === false ? -1 : add(solid(poly), v0, Array.isArray(v1) ? Math.max(...v1) : v1)), // un couvercle seul ne compte pas
    tri: none, drape: none, line: none, ball: none, star: none, pil: none, shine: none, hole: none, drawer: none, slats: none, rings: none,
    puffs: (list) => list.forEach(([u, v, t, r]) => add(ellipse(r, r * 0.85, 8, u, t), Math.max(0, v - r), v + r * 0.8)),
    cyl: (u, t, r, v0, v1) => add(ellipse(r, r, 10, u, t), v0, v1),
    glass: (u0, u1, v0, v1, t0, t1) => add(rect(u0, u1, t0, t1), v0, v1),
    duvet: (u0, u1, v0, v1, t0, t1) => add(rect(u0, u1, t0, t1), v0, v1),
  };
  MODELS[cat][k](B, w, d, '#808080');
  return out;
}

const cache = new Map();
// La forme d'un article (null si ce n'est pas une chose qui se pose dans la pièce).
export function shapeOf(id) {
  if (cache.has(id)) return cache.get(id);
  const it = id === 'rug' ? null : itemOf(id);
  let sh = null;
  if (id === 'rug') sh = rugShape(id, { ...RUG, form: 'droit' });
  else if (it && it.cat.id === 'rug') sh = rugShape(id, it);
  else if (it && MODELS[it.cat.id] && MODELS[it.cat.id][it.k]) sh = modelShape(it);
  else if (it && BILL[it.cat.id] && BILL[it.cat.id][it.k]) sh = billShape(it, BILL[it.cat.id][it.k]);
  cache.set(id, sh);
  return sh;
}

function modelShape(it) {
  const cat = it.cat.id;
  let P = record(cat, it.k, it.w, it.d);
  // Rien ne se perd dessous : sous un lit, un canapé ou une commode, les petits vides sont fermés.
  if (cat !== 'table') P.forEach((p) => { if (p.y0 < 0.45) p.y0 = 0; });
  // Un prisme tout entier dans un autre ne sert à rien.
  const holds = (b, a) => b.y0 <= a.y0 + 1e-6 && b.y1 >= a.y1 - 1e-6 && a.poly.every(([x, y]) => inPoly(grow(b.poly, 0.002), x, y));
  P = P.filter((a, i) => !P.some((b, j) => j !== i && holds(b, a) && (j < i || !holds(a, b)))); // deux pareils : on garde le premier
  const all = P.flatMap((p) => p.poly), xs = all.map((p) => p[0]), ts = all.map((p) => p[1]);
  const cu = (Math.min(...xs) + Math.max(...xs)) / 2, ct = (Math.min(...ts) + Math.max(...ts)) / 2;
  let prisms = P.map((p) => ({ ...p, poly: p.poly.map(([u, t]) => [u - cu, t - ct]) }));
  // le canapé à griffer : ses deux poteaux ronds sont devenus des accoudoirs, et un perchoir sur son pied
  if (it.id === 'sofa:griffe') prisms = [...prisms.filter((p) => p.poly.length < 9), { part: 'main', y0: 1.48, y1: 2.46, poly: ellipse(0.14, 0.14, 8, 1.32, -0.03) }, { part: 'main', y0: 2.46, y1: 2.66, poly: ellipse(0.47, 0.47, 10, 1.32, -0.03) }];
  for (const [u0, u1, t0, t1, y1] of FIT[it.id] || []) prisms.push({ part: 'main', y0: 0, y1, poly: rect(u0, u1, t0, t1) });
  return {
    id: it.id, kind: 'model', cat, k: it.k, prisms, parts: [...new Set(prisms.map((p) => p.part))],
    w: Math.max(...xs) - Math.min(...xs), d: Math.max(...ts) - Math.min(...ts), h: Math.max(...prisms.map((p) => p.y1)),
    cu, ct, mass: MASS[cat][it.k] || 40, mu: FRICTION[cat] || 0.7, bounce: 0.12, carry: false, fixed: false, tall: !!it.tall,
  };
}
function billShape(it, b) {
  const prisms = b.parts.map(([rx, rz, y0, y1, dx = 0, sq]) => ({ poly: sq ? rect(dx - rx, dx + rx, -rz, rz) : ellipse(rx, rz, 10, dx, 0), y0, y1, part: 'main' }));
  const rx = Math.max(...b.parts.map((p) => p[0] + Math.abs(p[4] || 0))), rz = Math.max(...b.parts.map((p) => p[1]));
  return {
    id: it.id, kind: 'bill', cat: it.cat.id, k: it.k, prisms, parts: ['main'], w: 2 * rx, d: 2 * rz, h: Math.max(...b.parts.map((p) => p[3])),
    cu: 0, ct: 0, mass: b.mass, mu: b.mu, bounce: b.bounce || 0.2, seat: b.seat, fixed: true, tall: !!b.tall, // fixed : les chocs ne le font pas pivoter ; le bouton, si
    // ce qui se prend à la main et se pose sur une table, un lit, un canapé : les objets et les petits meubles légers
    carry: it.cat.id === 'obj' || (b.mass <= 8 && !b.tall),
  };
}
const grow = (q, e) => { const cx = q.reduce((a, p) => a + p[0], 0) / q.length, cy = q.reduce((a, p) => a + p[1], 0) / q.length; return q.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / d) * e, y + ((y - cy) / d) * e]; }); };

// ---- Du repère du meuble à celui de la pièce ----
// pose : { x, z, a, y } — a : l'angle (0 : tourné vers nous ; π/2 : tourné vers la droite de la pièce).
export const axes = (a) => { const c = Math.cos(a), s = Math.sin(a); return { c, s }; };
export const worldOf = (pose, u, t) => { const c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0); return [pose.x + u * c + t * s, pose.z + u * s - t * c]; };
export const localOf = (pose, x, z) => { const c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0), dx = x - pose.x, dz = z - pose.z; return [dx * c + dz * s, dx * s - dz * c]; };
// Les prismes d'un article posé, dans la pièce : { poly (x, z), y0, y1, part }.
export function prismsAt(sh, pose) {
  const y = pose.y || 0, a = pose.a || 0, c = Math.cos(a), s = Math.sin(a);
  return sh.prisms.map((p) => ({ part: p.part, y0: y + p.y0, y1: y + p.y1, poly: p.poly.map(([u, t]) => [pose.x + u * c + t * s, pose.z + u * s - t * c]) }));
}
// L'emprise au sol (enveloppe convexe de tous les prismes) d'un article posé.
export function footAt(sh, pose) {
  if (sh.kind === 'rug') return sh.edge.map(([u, t]) => worldOf(pose, u, t));
  return hull(prismsAt(sh, pose).flatMap((p) => p.poly));
}
// Le dessus le plus haut sous le point (x, z) parmi ces prismes, sans dépasser yMax : { y, prism } ou null.
// La distance de (x, z) à un polygone (0 dedans).
export function distPoly(poly, x, z) {
  if (inPoly(poly, x, z)) return 0;
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}
export function topUnder(prisms, x, z, yMax = Infinity) {
  let best = null;
  for (const p of prisms) if (p.y1 <= yMax && (!best || p.y1 > best.y) && inPoly(p.poly, x, z)) best = { y: p.y1, prism: p };
  return best;
}
