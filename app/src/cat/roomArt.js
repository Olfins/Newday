// La pièce du chat, en perspective : murs de côté, sol fuyant, meubles en volume. Module pur : du texte SVG.
// x : gauche/droite (−6,6 à 6,6), y : hauteur, z : profondeur (0 devant, 8 au mur du fond) — voir view.js.
//
// Chaque chose se dessine à part, à sa place exacte et sous n'importe quel angle (Room.js empile les images
// dans l'ordre de la profondeur, le chat au milieu) : le décor (murs, sol), la fenêtre, chaque cadre, le tapis,
// chaque meuble ou objet, et le voile de lumière par-dessus. Un meuble est décrit en volumes dans son propre
// repère (models.js) : ses faces visibles et l'ordre de ses parties se recalculent selon l'angle. Un seul
// contour derrière toutes les formes d'un meuble : aucune couture.
import { LINE, lin, mix, P, S, sm, soft } from './draw.js';
import { catById, DUVETS, FURNITURE, itemOf, RUGS, THINGS, tintOf, WALLS } from './home.js';
import { FURN } from './furn.js';
import { PIC } from './pics.js';
import { PLAT } from './plats.js';
import { BRASS, lum, MODELS } from './models.js';
import { designOf, hasDesign } from './rugDesigns.js';
import { outlineOf, pileOf } from './rugs.js';
import { prismsAt, RUG as RUG_SIZE, shapeOf, worldOf } from './shapes.js';
import { isBoard, SAMPLE } from './board.js';
import { notesSvg } from './boardArt.js';
import { PICS, WIN } from './free.js';
import { viewOf } from './views4.js';
import { D, EYE, H, k, pr, W, wallPt, XW } from './view.js';

export { W, H, pr };
const SH = '#120D0A';
const f1 = (n) => String(Math.round(n * 10) / 10);
let box = null; // les limites du dessin en cours (unités de l'écran)
const see = (p) => { if (box) { if (p[0] < box[0]) box[0] = p[0]; if (p[1] < box[1]) box[1] = p[1]; if (p[0] > box[2]) box[2] = p[0]; if (p[1] > box[3]) box[3] = p[1]; } return p; };
const path = (ps) => 'M' + ps.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + ' Z';
const quad = (ps) => path(ps.map((p) => see(pr(...p))));
const ln = (a, b) => { const [p, q] = [see(pr(...a)), see(pr(...b))]; return `M${f1(p[0])} ${f1(p[1])} L${f1(q[0])} ${f1(q[1])}`; };
let n = 0;
const nid = () => 'rm' + ++n;
const r3 = (v) => Math.round(v * 1000) / 1000;
const SHIFT = { arbre: [-9, 5], panier: [0, 7], coussin: [0, 6], gamelle: [0, 5], griffoir: [0, 7], laine: [2, 3], lampadaire: [0, 2], plante: [0, 3], aquarium: [0, 1], livres: [0, 3], pendule: [0, 1], radio: [0, 2] };
const wrap = (inner, vb) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;
// Dessine fn en relevant ses limites : { inner, box: [x0, y0, x1, y1] } (m : la marge, pour les traits et les ombres).
function framed(fn, m = 6) {
  const was = box;
  box = [Infinity, Infinity, -Infinity, -Infinity];
  const inner = fn(), b = box;
  box = was;
  if (!Number.isFinite(b[0])) return { inner, box: [0, 0, 1, 1] };
  return { inner, box: [Math.floor(b[0] - m), Math.floor(b[1] - m), Math.ceil(b[2] + m), Math.ceil(b[3] + m)] };
}
// Une image à part : son SVG (cadré sur elle) et sa place à l'écran.
const sprite = ({ inner, box: b }, extra = {}) => ({ svg: wrap(inner, `${b[0]} ${b[1]} ${b[2] - b[0]} ${b[3] - b[1]}`), inner, box: b, ...extra });

// La vitre de la fenêtre, à l'écran.
export function glassBox(win) {
  const [a, b] = pr(win.u - WIN.w / 2, win.v + WIN.h, 8), [c, d] = pr(win.u + WIN.w / 2, win.v, 8);
  return { x: a, y: b, w: c - a, h: d - b };
}
// La taille du chat à la profondeur z ; celle d'un meuble ou d'un objet posé.
export const catScale = (z) => 0.02 * k(z);
export const floorScale = (z) => 0.0232 * k(z);
export const objScale = (z) => 0.026 * k(z);
// La lumière de la pièce : une couleur et sa force, mélangée à toutes les autres.
export const ambient = (phase) => (phase === 'night' ? ['#0D2030', 0.42] : phase === 'dusk' ? ['#7A4218', 0.18] : ['#FFE7C2', 0.05]);
// La couleur choisie pour un meuble (tint : la clé de la couleur, ou rien).
export const tintColor = (id, tint) => tintOf({ tint: { [id]: tint } }, id);

// ---------- La palette : la lumière du moment, les petits objets et les petits meubles (dessins plats) ----------
const paint = (phase) => {
  const amb = ambient(phase), on = phase !== 'day', night = phase === 'night';
  const t = (c) => mix(c, ...amb), dk = (c, a) => mix(c, '#14201A', a), lt = (c, a) => mix(c, '#FFF1DC', a);
  const glow = (y, r, a) => (on ? soft(0, y, r, r * 0.9, '#FFC46E', night ? a : a * 0.7, 0.05) : '');
  // Les petits objets (posés en (0, 0), hauts d'environ 30) et les petits meubles (dans l'échelle du chat : debout, il
  // mesure 165) : des images peintes (pics.js), qui prennent la lumière du moment. SHIFT : de quoi asseoir l'image sur
  // le sol (elle est vue d'un peu au-dessus) ou centrer ce qui compte. Le soir, les lampes s'allument.
  const LAMP = { lampe: [-22, 62, 0.45, 13, 7, 2], lampadaire: [-136, 120, 0.5, 26, 20, 0] }; // halo : y, rayon, force ; abat-jour : rx, ry, x
  // Les petites décos (plats.js) : [halo : x, y, rayon, force ; abat-jour : x, y, rx, ry…], en unités de la pièce ; side : vu de côté.
  const LUEUR = { 'obj:papier': [0, 0.5, 1.7, 0.42, 0, 0.5, 0.36, 0.4], 'obj:equilibre': [-0.13, 0.5, 1.6, 0.4, -0.13, 0.5, 0.22, 0.22], 'obj:champignon': [0, 0.45, 1.6, 0.42, 0, 0.42, 0.42, 0.24], 'obj:bougies': [0, 0.85, 1, 0.3], 'sol:arc': [-1.12, 3.5, 2.6, 0.5, -1.12, 3.42, 0.5, 0.2], 'sol:lanterne': [0, 0.42, 1.1, 0.34, 0, 0.42, 0.18, 0.24], 'mur:applique': [0, 0.35, 1.7, 0.42, 0, 0.05, 0.4, 0.38] };
  const tinted = (href, x, y, w, h, dim) => { const i = nid(), m = amb[1] * dim, c = [1, 3, 5].map((q) => parseInt(amb[0].slice(q, q + 2), 16) / 255), row = (q) => [0, 1, 2].map((r) => (r === q ? r3(1 - m) : 0)).join(' ') + ` 0 ${r3(c[q] * m)}`; return `<filter id="${i}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${row(0)} ${row(1)} ${row(2)} 0 0 0 1 0"/></filter><image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" filter="url(#${i})"/>`; };
  const plat = (id, side = false) => {
    const [src, w, h, x, y] = (side && PLAT[id + '/cote']) || PLAT[id], L = on && !(side && PLAT[id + '/cote']) && LUEUR[id], halo = (q, r, a) => soft(q[0], -q[1], r, r * 0.9, '#FFC46E', night ? a : a * 0.7, 0.05);
    return (L ? halo(L, L[2], L[3]) : '') + tinted(src, x, y, w, h, L ? 0.45 : 1) + (L && L[4] != null ? soft(L[4], -L[5], L[6], L[7], '#FFDF96', 0.55, 0.3) : '');
  };
  const image = (k2) => {
    const [src, w, h] = PIC[k2], [dx, dy] = SHIFT[k2] || [0, 0], i = nid(), L = on && LAMP[k2], m = amb[1] * (L ? 0.45 : 1), c = [1, 3, 5].map((q) => parseInt(amb[0].slice(q, q + 2), 16) / 255);
    const row = (q) => [0, 1, 2].map((r) => (r === q ? r3(1 - m) : 0)).join(' ') + ` 0 ${r3(c[q] * m)}`;
    const tint = `<filter id="${i}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${row(0)} ${row(1)} ${row(2)} 0 0 0 1 0"/></filter>`;
    return (L ? glow(L[0], L[1], L[2]) : '') + tint + `<image href="${src}" x="${f1(dx - w / 2)}" y="${f1(dy - h)}" width="${w}" height="${h}" preserveAspectRatio="none" filter="url(#${i})"/>`
      + (L ? soft(L[5], L[0] - (k2 === 'lampe' ? 5 : 0), L[3], L[4], '#FFDF96', 0.6, 0.35) : '');
  };
  const all = (o) => Object.fromEntries(Object.keys(o).filter((k2) => PIC[k2]).map((k2) => [k2, () => image(k2)]));
  const OBJ = all(THINGS), FLOOR = all(FURNITURE);
  return { amb, on, night, t, dk, lt, OBJ, FLOOR, plat };
};


const g = (x, y, s, inner, flip) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${flip ? -r3(s) : r3(s)} ${r3(s)})">${inner}</g>`;

// ---------- Les meubles en volumes, sous n'importe quel angle ----------
// Vu comme le modèle a été dessiné (de face, ou de trois quarts comme contre le mur de droite), on garde l'ordre du
// modèle tel quel : c'est le dessin d'avant. Vu autrement (de dos, de l'autre côté), on trie ses volumes.
// L'ordre de deux volumes (leurs boîtes [u0, u1, v0, v1, t0, t1] dans le repère du meuble) : 1 si a passe devant b,
// a venant avant b dans le modèle. Séparés sur un axe : celui qui est du côté de l'œil passe devant (l'œil entre les
// deux : aucun ne cache l'autre). Emboîtés : l'axe où ils se recouvrent le moins décide (vu de dos, le dossier cache
// l'assise) ; complètement emboîtés, l'ordre du modèle.
const AX = [[4, 5, 't'], [0, 1, 'u'], [2, 3, 'v']];
function nearer(a, b, cam) {
  for (const [i0, i1, key] of AX) {
    const e = cam[key];
    if (a[i1] <= b[i0] + 1e-6) return e >= b[i0] ? -1 : e <= a[i1] ? 1 : 0;
    if (b[i1] <= a[i0] + 1e-6) return e >= a[i0] ? 1 : e <= b[i1] ? -1 : 0;
  }
  let best = null;
  for (const [i0, i1, key] of AX) {
    const ov = Math.min(a[i1], b[i1]) - Math.max(a[i0], b[i0]), size = Math.max(1e-6, Math.min(a[i1] - a[i0], b[i1] - b[i0])), r = ov / size;
    if (r < 0.999 && (!best || r < best.r)) best = { r, i0, i1, key };
  }
  if (!best) return -1;
  const ca = (a[best.i0] + a[best.i1]) / 2, cb = (b[best.i0] + b[best.i1]) / 2, mid = (Math.max(a[best.i0], b[best.i0]) + Math.min(a[best.i1], b[best.i1])) / 2;
  if (Math.abs(ca - cb) < 1e-6) return -1;
  return (ca > cb) === (cam[best.key] > mid) ? 1 : -1;
}
// Les volumes dans l'ordre du peintre : du plus loin au plus près ; sans contrainte, l'ordre du modèle.
// Deux volumes qui ne se recouvrent pas à l'écran (scr : leurs cadres) n'ont pas d'ordre entre eux.
function paintOrder(prims, cam, scr) {
  const N = prims.length, deg = new Array(N).fill(0), next = Array.from({ length: N }, () => []);
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const p = scr[i], q = scr[j];
    if (p[2] < q[0] || q[2] < p[0] || p[3] < q[1] || q[3] < p[1]) continue;
    const r = nearer(prims[i].bb, prims[j].bb, cam);
    if (r > 0) { next[j].push(i); deg[i]++; } else if (r < 0) { next[i].push(j); deg[j]++; }
  }
  const out = [], done = new Array(N).fill(false);
  for (let s = 0; s < N; s++) {
    let pick = -1;
    for (let i = 0; i < N; i++) if (!done[i] && deg[i] <= 0) { pick = i; break; }
    // un cycle : on le rompt par celui qui attend le moins d'autres volumes (puis dans l'ordre du modèle)
    if (pick < 0) for (let i = 0; i < N; i++) if (!done[i] && (pick < 0 || deg[i] < deg[pick])) pick = i;
    done[pick] = true; out.push(prims[pick]);
    for (const j of next[pick]) deg[j]--;
  }
  return out;
}

// Un meuble posé en pose = { x, z, a, y }. part : 'main', 'chair' ou '*' (tout). col : sa couleur ; duvet : le linge du lit.
function model(it, sh, pose, part, pt, col, duvet) {
  const { t, dk, lt } = pt;
  const c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0), Y = pose.y || 0, cu = sh.cu, ct = sh.ct;
  // (u, v, t) dans le repère du meuble → (x, y, z) dans la pièce
  const f = (u, v, tt) => { const U = u - cu, T = tt - ct; return [pose.x + U * c + T * s, Y + v, pose.z + U * s - T * c]; };
  // l'œil, dans le repère du meuble
  const ex = -pose.x, ez = -D - pose.z, cam = { u: ex * c + ez * s + cu, t: ex * s - ez * c + ct, v: EYE - Y };
  const P3 = (u, v, tt) => see(pr(...f(u, v, tt))), K3 = (u, v, tt) => k(f(u, v, tt)[2]);
  const L = [], fill = (d, cc, r = 1.2, op) => L.push({ d, c: cc, r, op });
  const prims = [];
  let cur = 'main';
  // un volume : sa boîte (pour l'ordre), son dessin, sa visibilité ; ses décors suivent juste après lui
  const add = (bb, draw, vis) => { prims.push({ bb, draw, vis, part: cur, after: [] }); return prims.length - 1; };
  // un décor (tiroir, couture, reflet) : jamais trié à part, il suit le volume qui le porte — to, ou le plus proche de son
  // centre at (rattaché à la fin, quand tous les volumes sont connus) ; il ne passe donc jamais devant un autre volume
  const loose = [];
  const decal = (draw, vis, to, at) => { if (to >= 0) prims[to].after.push({ draw, vis }); else loose.push({ draw, vis, at }); };
  const gap = (bb, p) => Math.hypot(Math.max(0, bb[0] - p[0], p[0] - bb[1]), Math.max(0, bb[2] - p[1], p[1] - bb[3]), Math.max(0, bb[4] - p[2], p[2] - bb[5]));
  const bbOf = (pts, e = 0) => { const us = pts.map((p) => p[0]), vs = pts.map((p) => p[1]), ts = pts.map((p) => p[2]); return [Math.min(...us) - e, Math.max(...us) + e, Math.min(...vs) - e, Math.max(...vs) + e, Math.min(...ts) - e, Math.max(...ts) + e]; };
  // Les faces d'une boîte tournées vers l'œil, chacune avec sa lumière (la lumière vient de devant, à gauche, en haut).
  const shade = (cc, nu, nt) => { const nx = nu * c + nt * s, nz = nu * s - nt * c; return dk(cc, Math.max(0, 0.195 + 0.065 * nx + 0.195 * nz)); };
  const facesOf = (u0, u1, v0, v1, t0, t1) => {
    const q = (pts) => path(pts.map((p) => P3(...p))), out = [];
    if (cam.u < u0) out.push({ d: q([[u0, v0, t0], [u0, v1, t0], [u0, v1, t1], [u0, v0, t1]]), n: [-1, 0] });
    if (cam.u > u1) out.push({ d: q([[u1, v0, t0], [u1, v1, t0], [u1, v1, t1], [u1, v0, t1]]), n: [1, 0] });
    if (cam.t < t0) out.push({ d: q([[u0, v0, t0], [u1, v0, t0], [u1, v1, t0], [u0, v1, t0]]), n: [0, -1] });
    if (cam.t > t1) out.push({ d: q([[u0, v0, t1], [u1, v0, t1], [u1, v1, t1], [u0, v1, t1]]), n: [0, 1] });
    if (cam.v > v1) out.push({ d: q([[u0, v1, t0], [u1, v1, t0], [u1, v1, t1], [u0, v1, t1]]), top: true });
    return out;
  };
  const B = {
    dk, lt, part: (p) => { cur = p; },
    box(u0, u1, v0, v1, t0, t1, cc, r = 1.2) {
      const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1), b0 = Math.min(t0, t1), b1 = Math.max(t0, t1);
      return add([a0, a1, v0, v1, b0, b1], () => { const col0 = t(cc); facesOf(a0, a1, v0, v1, b0, b1).forEach((q) => fill(q.d, q.top ? lt(col0, 0.2) : shade(col0, ...q.n), r)); });
    },
    poly(pts, cc, r = 1.2) {
      const n = pts.length / 2, flat = pts.every((p) => Math.abs(p[2] - pts[0][2]) < 1e-6);
      if (!flat && n >= 4 && Number.isInteger(n) && pts.slice(0, n).every((p, i) => Math.abs(p[0] - pts[pts.length - 1 - i][0]) < 1e-6)) {
        // un ruban courbe : une bande par pas, pour qu'il se voie juste sous tous les angles
        for (let i = 0; i < n - 1; i++) {
          const q = [pts[i], pts[i + 1], pts[pts.length - 2 - i], pts[pts.length - 1 - i]];
          add(bbOf(q), () => fill(path(q.map((p) => P3(...p))), t(cc), r));
        }
        return;
      }
      add(bbOf(pts), () => fill(sm(pts.map((p) => P3(...p))), t(cc), r));
    },
    tri(pts, cc) { add(bbOf(pts), () => fill(path(pts.map((p) => P3(...p))), t(cc), 1)); },
    // Un prisme droit : un contour convexe [[u, t], …] monté de v0 à v1 (une hauteur, ou une par sommet : un dessus en
    // pente). Ses côtés tournés vers l'œil, chacun avec sa lumière : une suite de prismes fait une courbe (un canapé
    // banane, un dossier en tonneau). o.skip : les côtés collés à un voisin (on ne les dessine pas) ; o.seams : les côtés
    // qui portent une couture verticale à leur premier sommet (des côtes de velours).
    // o.top === false : les côtés seuls ; o.walls === false : le dessus seul (un couvercle, de v0 = son point le plus bas au
    // plus haut) : une rangée de tranches dessine tous ses côtés, puis tous ses dessus, d'une seule bande lisse
    prism(poly, v0, v1, cc, r = 1.2, o = {}) {
      const n = poly.length, top = Array.isArray(v1) ? v1 : poly.map(() => v1);
      const sg = Math.sign(poly.reduce((acc, p, i) => { const q = poly[(i + 1) % n]; return acc + p[0] * q[1] - q[0] * p[1]; }, 0)) || 1;
      const us = poly.map((p) => p[0]), ts = poly.map((p) => p[1]);
      return add([Math.min(...us), Math.max(...us), v0, Math.max(...top), Math.min(...ts), Math.max(...ts)], () => {
        const col0 = t(cc), skip = o.skip || [], seams = o.seams || [];
        for (let i = 0; i < n && o.walls !== false; i++) {
          if (skip.includes(i)) continue;
          const a = poly[i], b = poly[(i + 1) % n], nu = sg * (b[1] - a[1]), nt = -sg * (b[0] - a[0]), len = Math.hypot(nu, nt) || 1;
          if ((cam.u - a[0]) * nu + (cam.t - a[1]) * nt <= 0) continue;
          fill(path([P3(a[0], v0, a[1]), P3(b[0], v0, b[1]), P3(b[0], top[(i + 1) % n], b[1]), P3(a[0], top[i], a[1])]), shade(col0, nu / len, nt / len), r);
          if (seams.includes(i)) L.push({ line: 'M' + P3(a[0], v0 + 0.12, a[1]).map(f1).join(' ') + ' L' + P3(a[0], top[i] - 0.1, a[1]).map(f1).join(' '), c: dk(col0, 0.3), w: 1.1, out: false });
        }
        if (o.top !== false && cam.v > Math.min(...top)) fill(path(poly.map((p, i) => P3(p[0], top[i], p[1]))), lt(col0, 0.2), r);
      });
    },
    // un tissu ; back : une toile de fond, vue seulement de devant (de dos, elle cacherait tout le lit) ;
    // sharp : un contour droit, d'un point à l'autre (sinon une courbe douce qui passe par les points)
    drape(pts, cc, folds, back, sharp) {
      add(bbOf(pts), () => {
        const q = pts.map((p) => P3(...p)), d = sharp ? path(q) : sm(q), x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0])), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1]));
        let fl = ''; for (let i = 1; i < folds; i++) { const x = x0 + ((x1 - x0) * i) / folds; fl += `M${f1(x)} ${f1(y0 + 3)} Q${f1(x + 2)} ${f1((y0 + y1) / 2)} ${f1(x - 1)} ${f1(y1 - 2)}`; }
        const i = nid(); fill(d, t(cc), 1.4); L.push({ raw: `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${S(fl, dk(t(cc), 0.25), 2, 0.5)}</g>` });
      }, back ? () => cam.t > pts[0][2] : undefined);
    },
    line(pts, cc, w = 1.2, out = true) {
      const draw = (ps) => () => { const q = ps.map((p) => P3(...p)); L.push({ line: 'M' + q.map((p) => p.map(f1).join(' ')).join(' L'), c: t(cc), w, out }); };
      if (out) { add(bbOf(pts, 0.02), draw(pts)); return; }
      // une couture (sans contour) : un décor ; chaque morceau suit le volume qui le porte (une bande d'un ruban…)
      for (let i = 0; i < pts.length - 1; i++) decal(draw([pts[i], pts[i + 1]]), undefined, -1, pts[i].map((x, j) => (x + pts[i + 1][j]) / 2));
    },
    ball(u, v, tt, r, cc) {
      add([u - r, u + r, v - r, v + r, tt - r, tt + r], () => {
        const [a, b] = P3(u, v, tt), R = r * K3(u, v, tt);
        L.push({ raw: `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(R + 0.6)}" fill="${LINE}" opacity=".7"/><circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(R)}" fill="${t(cc)}"/>` + (R > 2 ? soft(f1(a - R * 0.3), f1(b - R * 0.3), f1(R * 0.5), f1(R * 0.4), '#FFFFFF', 0.5, 0.2) : '') });
      });
    },
    star(u, v, tt, r, cc) {
      add([u - r, u + r, v - r, v + r, tt - r, tt + r], () => {
        const [a, b] = P3(u, v, tt), R = r * K3(u, v, tt), d = 'M' + Array.from({ length: 10 }, (_, e) => `${f1(a + Math.sin(e * 0.628) * R * (e % 2 ? 0.45 : 1))} ${f1(b - Math.cos(e * 0.628) * R * (e % 2 ? 0.45 : 1))}`).join('L') + 'Z';
        L.push({ raw: S(d, LINE, 1.6) + P(d, t(cc)) });
      });
    },
    // un coussin : sur un lit, il est posé en travers (face au pied du lit) et se dessine toujours de face ;
    // sur un canapé, il s'appuie au dossier (face à l'avant) et s'amincit quand on le voit de biais
    pil(u, v, tt, w, h, cc, pat) {
      const bed = it.cat.id === 'bed';
      add(bed ? [u - 0.14, u + 0.14, v - h, v + h, tt - w, tt + w] : [u - w, u + w, v - h, v + h, tt - 0.14, tt + 0.14], () => {
        const p = f(u, v, tt), side = bed ? 1 : Math.max(0.42, Math.min(1, (1.15 * Math.abs(cam.t - tt)) / Math.hypot(cam.u - u, cam.t - tt)));
        L.push({ raw: pillow(p[0], p[1], p[2], w * side, h, cc, pat, pt) });
      });
    },
    // Des boules qui se fondent en une seule forme (un nuage) : tous les contours, puis tous les remplissages.
    puffs(list, cc) {
      list.forEach(([u, v, tt, r]) => add([u - r, u + r, v - r, v + r, tt - r, tt + r], () => {
        const [a, b] = P3(u, v, tt), R = r * K3(u, v, tt); see([a - R, b - R]); see([a + R, b + R]);
        fill(`M${f1(a - R)} ${f1(b)} a${f1(R)} ${f1(R * 0.82)} 0 1 0 ${f1(2 * R)} 0 a${f1(R)} ${f1(R * 0.82)} 0 1 0 ${f1(-2 * R)} 0Z`, t(cc), 1);
      }));
    },
    feet(list, h, cc) { list.forEach(([u, tt]) => B.box(u - 0.08, u + 0.08, 0, h, tt - 0.08, tt + 0.08, cc, 1.4)); },
    // un cylindre debout : son côté ombré en travers (lumière à gauche, ombre propre, puis un peu de reflet au bord)
    cyl(u, tt, r, v0, v1, cc) {
      return add([u - r, u + r, v0, v1, tt - r, tt + r], () => {
        const p = f(u, 0, tt), [a, b1] = see(pr(p[0], Y + v1, p[2])), [, b0] = pr(p[0], Y + v0, p[2]), R = r * k(p[2]), col0 = t(cc);
        const ry = Math.abs(pr(p[0], Y + v1, p[2] - r)[1] - pr(p[0], Y + v1, p[2] + r)[1]) / 2, ry0 = Math.abs(pr(p[0], Y + v0, p[2] - r)[1] - pr(p[0], Y + v0, p[2] + r)[1]) / 2;
        see([a - R, b1 - ry]); see([a + R, b0 + ry0]);
        const [gd, gu] = lin(f1(a - R), 0, f1(a + R), 0, [[0, lt(col0, 0.1), 1], [0.35, col0, 1], [0.78, dk(col0, 0.24), 1], [1, dk(col0, 0.13), 1]]);
        L.push({ raw: gd });
        fill(`M${f1(a - R)} ${f1(b1)} L${f1(a - R)} ${f1(b0)} A${f1(R)} ${f1(ry0)} 0 0 0 ${f1(a + R)} ${f1(b0)} L${f1(a + R)} ${f1(b1)} Z`, gu, 1.4);
        if (Y + v1 < EYE) fill(`M${f1(a - R)} ${f1(b1)} a${f1(R)} ${f1(ry)} 0 1 0 ${f1(2 * R)} 0 a${f1(R)} ${f1(ry)} 0 1 0 ${f1(-2 * R)} 0Z`, lt(col0, 0.16), 1.4);
      });
    },
    // de la corde enroulée autour du dernier cylindre (un griffoir) : l'arc de devant de chaque tour, tous les step
    rings(u, tt, r, v0, v1, cc, step = 0.13) {
      decal(() => {
        const p = f(u, 0, tt), R = r * k(p[2]);
        let dd = '';
        for (let v = v0 + step / 2; v < v1 - step / 3; v += step) {
          const [a, b] = pr(p[0], Y + v, p[2]), ry = Math.abs(pr(p[0], Y + v, p[2] - r)[1] - pr(p[0], Y + v, p[2] + r)[1]) / 2;
          dd += `M${f1(a - R + 0.6)} ${f1(b)} A${f1(R)} ${f1(ry)} 0 0 0 ${f1(a + R - 0.6)} ${f1(b)}`;
        }
        L.push({ raw: S(dd, dk(t(cc), 0.38), 0.9, 0.75) });
      }, undefined, prims.length - 1);
    },
    glass(u0, u1, v0, v1, t0, t1) {
      add([u0, u1, v0, v1, t0, t1], () => {
        const F0 = facesOf(u0, u1, v0, v1, t0, t1), top = F0.filter((q) => q.top).map((q) => q.d).join(' '), fr = F0.filter((q) => !q.top).map((q) => q.d).join(' ');
        const [a, b] = P3(u0 + 0.3, v1, t1 - 0.2), [cx2, cy2] = P3(u0 + 0.9, v1, t0 + 0.2);
        L.push({ raw: P(top, t('#A9CFCB'), 0.42) + P(fr, t('#6E9C98'), 0.6) + S(top + ' ' + fr, t('#E8F4F2'), 1, 0.8) + S(`M${f1(a)} ${f1(b)} L${f1(cx2)} ${f1(cy2)}`, '#FFFFFF', 1.4, 0.5) });
      });
    },
    // La façade : un tiroir, des lattes, une niche, un reflet — seulement si la face est tournée vers l'œil.
    drawer(u0, u1, v0, v1, tt, cc, knobs = 1) {
      decal(() => {
        const q = path([P3(u0, v0, tt + 0.01), P3(u1, v0, tt + 0.01), P3(u1, v1, tt + 0.01), P3(u0, v1, tt + 0.01)]), [a, b] = P3((u0 + u1) / 2, (v0 + v1) / 2, tt);
        L.push({ raw: P(q, lt(t(cc), 0.12)) + S(q, dk(t(cc), 0.5), 0.8, 0.55) + (knobs === 2 ? [-1, 1].map((sg) => { const [x, y] = P3((u0 + u1) / 2 + sg * (u1 - u0) * 0.25, (v0 + v1) / 2, tt); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.5" fill="${t(BRASS)}"/>`; }).join('') : `<circle cx="${f1(a)}" cy="${f1(b)}" r="1.7" fill="${t(BRASS)}"/>`) });
      }, () => cam.t > tt, -1, [(u0 + u1) / 2, (v0 + v1) / 2, tt - 0.02]);
    },
    slats(u0, u1, v0, v1, tt, cc) {
      B.drawer(u0, u1, v0, v1, tt, cc);
      decal(() => { let d = ''; for (let i = 1; i < 6; i++) { const u = u0 + ((u1 - u0) * i) / 6; d += 'M' + P3(u, v0, tt + 0.01).map(f1).join(' ') + ' L' + P3(u, v1, tt + 0.01).map(f1).join(' '); } L.push({ raw: S(d, dk(t(cc), 0.45), 0.9, 0.6) }); }, () => cam.t > tt, -1, [(u0 + u1) / 2, (v0 + v1) / 2, tt - 0.02]);
    },
    hole(u, v, tt, rx, ry) { decal(() => { const [a, b] = P3(u, v, tt), K = K3(u, v, tt); L.push({ raw: P(`M${f1(a - rx * K)} ${f1(b)} V${f1(b - ry * K * 2)} a${f1(rx * K)} ${f1(rx * K)} 0 0 1 ${f1(2 * rx * K)} 0 V${f1(b)}Z`, '#1E1612', 0.9) }); }, () => cam.t > tt, -1, [u, v + ry, tt - 0.04]); },
    shine(u, v, tt, cc) { decal(() => { const [a, b] = P3(u, v, tt); L.push({ raw: soft(f1(a), f1(b), f1(0.35 * K3(u, v, tt)), f1(0.12 * K3(u, v, tt)), lt(t(cc), 0.6), 0.55, 0.2) }); }, () => cam.t > tt, -1, [u, v, tt - 0.02]); },
    duvet(u0, u1, v0, v1, t0, t1, r = 5) {
      const du = DUVETS[duvet] || DUVETS.bleu, cc = du.c, m = du.m ? t(du.m) : lt(t(cc), 0.6);
      const main = B.box(u0, u1, v0, v1, t0, t1, cc, r);
      B.box(u0 - 0.05, u0 + 0.35, v1 - 0.06, v1 + 0.05, t0, t1, lt(cc, 0.45), r); // le revers
      if (!du.motif) return;
      if (du.motif === 'carreaux') {
        decal(() => {
          let pat = '';
          for (let i = 0; u0 + 0.6 + i * 0.6 < u1; i++) pat += path([P3(u0 + 0.6 + i * 0.6, v1, t0), P3(u0 + 0.78 + i * 0.6, v1, t0), P3(u0 + 0.78 + i * 0.6, v1, t1), P3(u0 + 0.6 + i * 0.6, v1, t1)]);
          for (let j = 0; j < 3; j++) { const tt = t0 + ((t1 - t0) * (j + 0.6)) / 3.2; pat += path([P3(u0 + 0.4, v1, tt), P3(u1, v1, tt), P3(u1, v1, tt + 0.15), P3(u0 + 0.4, v1, tt + 0.15)]); }
          L.push({ raw: P(pat, m, 0.45) });
        }, () => cam.v > v1, main);
        decal(() => {
          let pat = '';
          for (let i = 0; u0 + 0.6 + i * 0.6 < u1; i++) pat += path([P3(u0 + 0.6 + i * 0.6, v0, t1), P3(u0 + 0.78 + i * 0.6, v0, t1), P3(u0 + 0.78 + i * 0.6, v1, t1), P3(u0 + 0.6 + i * 0.6, v1, t1)]);
          L.push({ raw: P(pat, m, 0.45) });
        }, () => cam.t > t1, main);
        return;
      }
      decal(() => {
        let pat = '';
        for (let i = 0; u0 + 0.75 + i * 0.75 < u1; i++) for (let j = 0; j < 3; j++) {
          const uu = u0 + 0.75 + i * 0.75 + (j % 2) * 0.3;
          if (uu > u1 - 0.3) continue; // une fleur ne déborde jamais de la couette
          const tt = t0 + ((t1 - t0) * (j + 0.5)) / 3, [x, y] = P3(uu, v1, tt), sc = K3(u0, v1, tt) * 0.16;
          if (du.motif === 'etoiles') { pat += P('M' + Array.from({ length: 8 }, (_, e) => `${f1(x + Math.cos(e * 0.785) * sc * (e % 2 ? 0.42 : 1.15))} ${f1(y + Math.sin(e * 0.785) * sc * (e % 2 ? 0.26 : 0.7))}`).join('L') + 'Z', m, 0.85); continue; }
          for (let e = 0; e < 5; e++) pat += `<ellipse cx="${f1(x + Math.cos(e * 1.257) * sc)}" cy="${f1(y + Math.sin(e * 1.257) * sc * 0.55)}" rx="${f1(sc * 0.72)}" ry="${f1(sc * 0.42)}" fill="${m}" opacity=".8"/>`;
          pat += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(sc * 0.5)}" ry="${f1(sc * 0.3)}" fill="${t('#F0C070')}"/>`;
        }
        L.push({ raw: pat });
      }, () => cam.v > v1, main);
    },
  };
  MODELS[it.cat.id][it.k](B, it.w, it.d, col);
  for (const q of loose) {
    let best = -1, bd = Infinity;
    prims.forEach((p, i) => { const g0 = gap(p.bb, q.at); if (g0 <= bd + 1e-9) { bd = g0; best = i; } });
    if (best >= 0) prims[best].after.push(q); else add([0, 0, 0, 0, 0, 0], q.draw, q.vis);
  }
  // les vues pour lesquelles le modèle a été dessiné : de face (au fond de la pièce, à gauche comme à droite) et de trois
  // quarts par le bout +u (contre le mur de droite) ; phi : d'où vient l'œil, vu du dessus (0 : de face)
  const phi = Math.atan2(cam.u - cu, cam.t - ct), canon = Math.abs(phi) < 0.42 || (phi > 0.85 && phi < 1.35);
  // le cadre de chaque volume à l'écran (ses 8 coins, et une marge pour les traits)
  const scr = canon ? null : prims.map(({ bb }) => {
    const r = [Infinity, Infinity, -Infinity, -Infinity];
    for (const u of [bb[0], bb[1]]) for (const v of [bb[2], bb[3]]) for (const tt of [bb[4], bb[5]]) { const [x, y] = pr(...f(u, v, tt)); if (x < r[0]) r[0] = x; if (y < r[1]) r[1] = y; if (x > r[2]) r[2] = x; if (y > r[3]) r[3] = y; }
    return [r[0] - 3, r[1] - 3, r[2] + 3, r[3] + 3];
  });
  for (const p of canon ? prims : paintOrder(prims, cam, scr)) {
    if (part !== '*' && p.part !== part) continue;
    if (!p.vis || p.vis()) p.draw();
    for (const q of p.after) if (!q.vis || q.vis()) q.draw();
  }
  return L.filter((x) => x.d || (x.line && x.out)).map((x) => (x.d ? `<path d="${x.d}" fill="${LINE}" stroke="${LINE}" stroke-width="${x.r + 2.2}" stroke-linejoin="round"/>` : S(x.line, LINE, x.w + 2.2))).join('')
    + L.map((x) => (x.d ? `<path d="${x.d}" fill="${x.c}" stroke="${x.c}" stroke-width="${x.r}" stroke-linejoin="round"${x.op ? ` opacity="${x.op}"` : ''}/>` : x.line ? S(x.line, x.c, x.w) : x.raw)).join('');
}
// Un coussin, face à nous, posé en (x, y, z) dans la pièce : w, h ses demi-mesures ; pat : un damier.
function pillow(x, y, z, w, h, c, pat, pt) {
  const { t } = pt, [a, b] = see(pr(x, y, z)), X = w * k(z), Y = h * k(z), i = nid();
  see([a - X, b - Y * 1.1]); see([a + X, b + Y]);
  const d = sm([[a - X, b - Y], [a, b - Y * 1.12], [a + X, b - Y], [a + X * 0.93, b], [a + X, b + Y * 0.8], [a, b + Y], [a - X, b + Y * 0.8], [a - X * 0.93, b]]);
  let sq = ''; if (pat) for (let j = 0; j < 24; j++) if ((j + Math.floor(j / 6)) % 2) sq += `M${f1(a - X + (j % 6) * X / 3)} ${f1(b - Y * 1.1 + Math.floor(j / 6) * Y * 0.55)}h${f1(X / 3)}v${f1(Y * 0.55)}h${f1(-X / 3)}Z`;
  return S(d, LINE, 2.4) + P(d, t(c)) + `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${sq ? P(sq, t(pat), 0.6) : ''}${soft(f1(a - X * 0.3), f1(b - Y * 0.5), f1(X), f1(Y * 0.8), '#FFF3E0', 0.35, 0.1)}${soft(f1(a + X * 0.5), f1(b + Y * 0.9), f1(X * 1.2), f1(Y * 0.7), '#14201A', 0.3, 0.1)}</g>`;
}
// Un meuble peint (furn.js) : une image par côté. L'œil choisit la vue la plus proche ; l'image remplit le cadre du
// volume à l'écran, donc le chat, les objets et les collisions tombent au même endroit qu'avec le modèle.
export const isPainted = (id) => !!FURN[id];
// tint : la couleur du tissu ou du bois ; duvet : le linge d'un lit.
function paintedModel(id, it, pose, pt, tint, duvet) {
  const c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0), Y = pose.y || 0;
  const [n0, flip, deep] = viewOf(id, pose), [src, quilt] = FURN[id][n0];
  // les 4 coins au sol, du plus près au plus loin ; on ne garde que la profondeur montrée par l'image
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = (i * it.w) / 2, q = (j * it.d) / 2; return [pose.x + u * c + q * s, pose.z + u * s - q * c]; });
  const zn = Math.min(...C.map((p) => p[1])), zf = zn + (Math.max(...C.map((p) => p[1])) - zn) * deep;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [px, pz] of C) for (const v of [0, it.h]) {
    const [x, y] = see(pr(px, Y + v, Math.min(pz, zf))); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const wd = x1 - x0, ht = y1 - y0, at = `x="${f1(-wd / 2)}" y="0" width="${f1(wd)}" height="${f1(ht)}" preserveAspectRatio="none"`;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), [ac, m] = [rgb(pt.amb[0]), pt.amb[1]];
  const filter = (i, rows) => `<filter id="${i}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${rows} 0 0 0 1 0"/></filter>`;
  const i = nid(); let o = filter(i, ac.map((a, q) => [0, 1, 2].map((r) => (r === q ? r3(1 - m) : 0)).join(' ') + ` 0 ${r3(a * m)}`).join(' ')) + `<image href="${src}" ${at} filter="url(#${i})"/>`;
  const du = it.cat.id === 'bed' ? DUVETS[duvet] || DUVETS.bleu : tint ? { c: tint } : null;
  if (quilt && du) {
    const j = nid(), col = rgb(pt.t(du.c));
    o += filter(j, col.map((a) => `${r3(a * 1.59)} 0 0 0 0`).join(' ')) + `<image href="${quilt}" ${at} filter="url(#${j})"/>`;
    if (du.motif) {
      const mk = nid(), pn = nid(), white = nid(), e = f1(wd * 0.085), M = pt.t(du.m || mix(du.c, '#FFF1DC', 0.6));
      const shape = du.motif === 'carreaux' ? '<path d="M0 3h10M3 0v10" stroke-width="2.6" stroke-opacity=".5" fill="none" stroke="' + M + '"/>'
        : du.motif === 'etoiles' ? `<path d="M3 .8L3.6 2.4 5.2 3 3.6 3.6 3 5.2 2.4 3.6 .8 3 2.4 2.4ZM8 6.4l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4Z" fill="${M}"/>`
          : [[2.8, 2.8], [7.8, 7.6]].map(([a, b]) => Array.from({ length: 5 }, (_, q) => `<circle cx="${f1(a + Math.cos(q * 1.257) * 1.1)}" cy="${f1(b + Math.sin(q * 1.257) * 1.1)}" r=".85" fill="${M}"/>`).join('') + `<circle cx="${a}" cy="${b}" r=".7" fill="${pt.t('#F0C070')}"/>`).join('');
      o += filter(white, '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1') + `<mask id="${mk}"><image href="${quilt}" ${at} filter="url(#${white})"/></mask><pattern id="${pn}" width="${e}" height="${e}" patternUnits="userSpaceOnUse" viewBox="0 0 10 10">${shape}</pattern><rect x="${f1(-wd / 2)}" y="0" width="${f1(wd)}" height="${f1(ht)}" fill="url(#${pn})" mask="url(#${mk})" opacity=".8"/>`;
    }
  }
  return `<g transform="translate(${f1((x0 + x1) / 2)} ${f1(y0)})${flip ? ' scale(-1 1)' : ''}">${o}</g>`;
}
// L'ombre douce d'un meuble au sol, sous son emprise : { svg, box }.
function shadowOf(sh, pose, part, op = 0.42) {
  const P0 = prismsAt(sh, pose).filter((p) => part === '*' || p.part === part), pts = P0.flatMap((p) => p.poly);
  if (!pts.length) return { svg: '', box: null };
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), Y = pose.y || 0;
  const a = pr((x0 + x1) / 2 + 0.15, Y, (z0 + z1) / 2 - 0.15), w = ((x1 - x0) / 2 + 0.75) * k((z0 + z1) / 2), h = (pr(0, Y, z0 - 0.7)[1] - pr(0, Y, z1 + 0.4)[1]) / 2;
  return { svg: soft(f1(a[0]), f1(a[1]), f1(w), f1(h), SH, op, 0.6), box: [a[0] - w, a[1] - h, a[0] + w, a[1] + h] };
}
// Une petite déco (plats.js), posée en pose : de face, de côté si elle en a un, ou retournée.
function flatPiece(id, pose, pt, shadow) {
  const [a, b] = see(pr(pose.x, pose.y || 0, pose.z)), s = k(pose.z), c = Math.cos(pose.a || 0), q = Math.sin(pose.a || 0), side = Math.abs(q) > 0.75 && !!PLAT[id + '/cote'], flip = side ? q < 0 : c < -1e-6;
  const [, w, h, x, y] = PLAT[side ? id + '/cote' : id], X = flip ? -x - w : x, sh = shapeOf(id); see([a + X * s, b + y * s]); see([a + (X + w) * s, b + (y + h) * s]);
  const rx = (side ? sh.d : sh.w) / 2, sd = !shadow ? '' : soft(f1(a + 2), f1(b), f1((rx + 0.12) * s), f1(((side ? sh.w : sh.d) / 2) * 0.42 * s), SH, 0.45, 0.4);
  return sd + g(a, b, s, pt.plat(id, side), flip);
}
// Un dessin plat (petit meuble, objet) posé en pose : face à nous ; tourné de plus d'un quart de tour, il se retourne.
function bill(it, pose, pt, shadow) {
  const id = it.cat.id + ':' + it.k; if (PLAT[id]) return flatPiece(id, pose, pt, shadow);
  const [a, b] = see(pr(pose.x, pose.y || 0, pose.z)), floor = it.cat.id === 'floor', s = floor ? floorScale(pose.z) : objScale(pose.z), flip = Math.cos(pose.a || 0) < -1e-6;
  if (floor) { see([a - 62 * s, b - (it.tall ? 166 : 118) * s]); see([a + 62 * s, b + 9 * s]); } else { see([a - 32 * s, b - 42 * s]); see([a + 32 * s, b + 6 * s]); }
  const sd = !shadow ? '' : floor ? soft(f1(a + 3), f1(b), f1(46 * s), f1(8 * s), SH, 0.5, 0.45) : soft(f1(a + 2), f1(b), f1(15 * s), f1(4 * s), SH, 0.35, 0.3);
  return sd + g(a, b, s, (floor ? pt.FLOOR : pt.OBJ)[it.k](), flip);
}
const cachePaint = {};
const paintOf = (phase) => cachePaint[phase] || (cachePaint[phase] = paint(phase));

// Un meuble ou un objet, à part, à sa place : { svg, inner, box, anchor (le pied, à l'écran), k (l'échelle) }.
// opt : { phase, part ('main', 'chair', '*'), tint (la clé de sa couleur), duvet, shadow (vrai par défaut) }.
export function pieceArt(id, pose, opt = {}) {
  const it = itemOf(id), sh = shapeOf(id);
  if (!it || !sh) return null;
  const pt = paintOf(opt.phase || 'day'), part = opt.part || 'main', withShadow = opt.shadow !== false;
  const sd = withShadow && sh.kind === 'model' && (part === 'main' || part === '*') ? shadowOf(sh, pose, part) : { svg: '', box: null };
  const fr = framed(() => (sh.kind === 'bill' ? bill(it, pose, pt, withShadow) : FURN[id] ? paintedModel(id, it, pose, pt, tintColor(id, opt.tint), opt.duvet) : model(it, sh, pose, part, pt, tintColor(id, opt.tint), opt.duvet)), 8);
  if (sd.box) fr.box = [Math.floor(Math.min(fr.box[0], sd.box[0])), Math.floor(Math.min(fr.box[1], sd.box[1])), Math.ceil(Math.max(fr.box[2], sd.box[2])), Math.ceil(Math.max(fr.box[3], sd.box[3]))];
  fr.inner = sd.svg + fr.inner;
  return sprite(fr, { anchor: pr(pose.x, pose.y || 0, pose.z), k: k(pose.z) });
}

// ---------- Les tapis, posés n'importe où ----------
// Un nouveau tapis : son contour et son dessin (rugDesigns.js), à plat sur le sol.
function wovenArt(kind, pose, phase, tint) {
  const { t, dk, lt } = paintOf(phase), r = RUGS[kind], D = designOf(kind, r.w, r.d), dye = r.tints ? tintColor('rug:' + kind, tint) : null, cl = nid(), k0 = k(pose.z);
  const flat = (P, shut = true) => { const q = P.map(([u, v]) => { const [x, z] = worldOf(pose, u, v); return see(pr(x, 0, z)); }); return 'M' + q.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + (shut ? 'Z' : ''); };
  const hue = (c) => t(dye && c === '#FFFFFF' ? dye : c), all = flat(outlineOf(kind)), A = hue(D.base), long = r.mat === 'long';
  return sprite(framed(() => {
    const o = [];
    if (D.ends) { let d = ''; for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const v = -r.d / 2 + ((i + 0.5) * r.d) / 18; d += flat([[s * (r.w / 2), v], [s * (r.w / 2 + 0.18), v]], false); } o.push(S(d, dk(t(D.ends), 0.12), 1.3, 0.9)); }
    o.push(`<path d="${all}" fill="${A}" stroke="${LINE}" stroke-opacity=".55" stroke-width="${long ? 6.5 : 5}" stroke-linejoin="round"/><path d="${all}" fill="${A}" stroke="${A}" stroke-width="${long ? 5 : 3.4}" stroke-linejoin="round"/><clipPath id="${cl}"><path d="${all}"/></clipPath><g clip-path="url(#${cl})">`);
    for (const x of D.over) o.push(x.p ? P(flat(x.p), hue(x.c), x.o ?? 1) : S(flat(x.l, !!x.shut), hue(x.c), Math.max(0.5, x.w * k0), x.o ?? 1));
    // la matière, en quelques traits : des touffes, ou les rangs du tissage
    if (long) { let d = ''; for (let i = 0; i < 46; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 46), u = (r.w / 2) * 0.94 * q * Math.cos(a), v = (r.d / 2) * 0.94 * q * Math.sin(a); d += flat([[u, v], [u + 0.05, v + 0.09]], false); } o.push(S(d, dk(A, 0.28), 1.1, 0.4)); }
    else if (r.mat === 'jute' || r.mat === 'sisal' || r.mat === 'plat') { let d = ''; const n = Math.round(r.d / 0.3); for (let i = 1; i < n; i++) { const v = -r.d / 2 + (i * r.d) / n; d += flat([[-r.w / 2, v], [r.w / 2, v]], false); } o.push(S(d, dk(A, 0.4), 0.7, 0.35)); }
    o.push('</g>'); return o.join('');
  }, 5), { anchor: pr(pose.x, 0, pose.z), k: k0 });
}
export function rugArt(kind0, pose, phase = 'day', tint = null) {
  if (hasDesign(kind0)) return wovenArt(kind0, pose, phase, tint);
  const { t, dk } = paintOf(phase), kind = RUGS[kind0] ? kind0 : 'damier', c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0);
  // le tapis est dessiné comme avant, centré en (0, 2,775), puis posé à sa place : x le long, z en profondeur
  const M = ([x, y, z]) => [pose.x + x * c + (2.775 - z) * s, y, pose.z + x * s - (2.775 - z) * c];
  const qd = (ps) => quad(ps.map(M));
  return sprite(framed(() => {
    const x0 = -RUG_SIZE.w / 2, x1 = RUG_SIZE.w / 2, z0 = 2.775 - RUG_SIZE.d / 2, z1 = 2.775 + RUG_SIZE.d / 2, K = { damier: '#EADFC4', jute: '#C6A26A', raye: '#EADFC4', persan: '#8E3A34' }, A = t(K[kind]), o = [];
    const bx2 = (m, e = m) => qd([[x0 + m, 0, z0 + e], [x1 - m, 0, z0 + e], [x1 - m, 0, z1 - e], [x0 + m, 0, z1 - e]]);
    const ring = (r) => sm(Array.from({ length: 16 }, (_, i) => see(pr(...M([Math.cos(i * 0.3927) * 2.9 * r, 0, 2.775 + Math.sin(i * 0.3927) * 1.9 * r])))));
    const all = kind === 'jute' ? ring(1) : bx2(0);
    o.push(`<path d="${all}" fill="${A}" stroke="${LINE}" stroke-opacity=".55" stroke-width="5" stroke-linejoin="round"/><path d="${all}" fill="${A}" stroke="${A}" stroke-width="3.4" stroke-linejoin="round"/>`);
    if (kind === 'damier') {
      let d = ''; const nx = 8, nz = 5, dx = (x1 - x0 - 0.3) / nx, dz = (z1 - z0 - 0.24) / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2) { const a = x0 + 0.15 + i * dx, e = z0 + 0.12 + j * dz; d += qd([[a, 0, e], [a + dx, 0, e], [a + dx, 0, e + dz], [a, 0, e + dz]]); }
      o.push(P(d, t('#BF9558'), 0.75));
    }
    if (kind === 'jute') o.push(S([0.88, 0.74, 0.6, 0.46, 0.32, 0.17].map(ring).join(' '), dk(A, 0.35), 1.5, 0.5), S(ring(0.81), t('#EADFC4'), 3, 0.7));
    if (kind === 'raye') {
      let d = ''; for (let i = 0; i < 8; i++) { const e = z0 + 0.2 + i * 0.46; d += qd([[x0 + 0.1, 0, e], [x1 - 0.1, 0, e], [x1 - 0.1, 0, e + 0.2], [x0 + 0.1, 0, e + 0.2]]); }
      o.push(P(d, t('#4B6C8C'), 0.85));
    }
    if (kind === 'persan') {
      const cr = t('#E3C893'), nv = t('#2E3F5E'), dia = (x, z, a, b) => qd([[x - a, 0, z], [x, 0, z + b], [x + a, 0, z], [x, 0, z - b]]), zc = (z0 + z1) / 2, xc = (x0 + x1) / 2;
      let small = ''; for (let i = 0; i < 11; i++) for (const z of [z0 + 0.32, z1 - 0.32]) small += dia(x0 + 0.5 + i * 0.49, z, 0.13, 0.1);
      for (let i = 0; i < 5; i++) for (const x of [x0 + 0.32, x1 - 0.32]) small += dia(x, z0 + 0.75 + i * 0.58, 0.12, 0.14);
      o.push(P(bx2(0.14), nv), P(bx2(0.52), A), S(bx2(0.14) + bx2(0.52), cr, 1.4, 0.9), P(small, cr, 0.9), P(dia(xc, zc, 1.7, 0.95), nv), P(dia(xc, zc, 1.3, 0.72), cr), P(dia(xc, zc, 1, 0.54), A), P(dia(xc, zc, 0.4, 0.24), cr), P([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => dia(xc + a * 1.9, zc + b * 0.9, 0.32, 0.22)).join(''), cr, 0.8));
    }
    return o.join('');
  }, 5), { anchor: pr(pose.x, 0, pose.z), k: k(pose.z) });
}

// ---------- Le décor : murs, plafond, sol, plinthes, guirlande (la fenêtre et les cadres sont à part) ----------
export function shellSvg(wallKey, phase = 'day') {
  const { t, dk, lt, on } = paintOf(phase);
  const o = [], add = (...a) => o.push(...a), grad = (q, d) => add(q[0], P(d, q[1]));
  const wall0 = (WALLS[wallKey] || WALLS.base).c, wall = t(wall0), fl = t('#9C6B45'), light = lum(wall0) > 0.55 ? 0.7 : 1; // mur clair : des coins moins sombres
  const home = { wall: wallKey };
  grad(lin(0, 30, 0, 290, [[0, dk(wall, 0.24 * light), 1], [0.5, wall, 1], [1, lt(wall, 0.1), 1]]), `M0 0H${W}V${H}H0Z`);
  grad(lin(0, 0, pr(-XW, 0, 8)[0], 0, [[0, dk(wall, 0.42 * light), 1], [1, dk(wall, 0.2 * light), 1]]), quad([[-XW, 0, -4], [-XW, 0, 8], [-XW, 10, 8], [-XW, 10, -4]]));
  grad(lin(W, 0, pr(XW, 0, 8)[0], 0, [[0, dk(wall, 0.3 * light), 1], [1, dk(wall, 0.12 * light), 1]]), quad([[XW, 0, -4], [XW, 0, 8], [XW, 10, 8], [XW, 10, -4]]));
  motif();
  add(P(quad([[-XW, 10, -4], [XW, 10, -4], [XW, 10, 8], [-XW, 10, 8]]), dk(wall, 0.46 * light)));
  grad(lin(0, 279, 0, 420, [[0, dk(fl, 0.3), 1], [0.35, fl, 1], [1, dk(fl, 0.12), 1]]), quad([[-XW, 0, -4], [XW, 0, -4], [XW, 0, 8], [-XW, 0, 8]]));
  let pl = '';
  for (let i = -6; i <= 6; i++) { pl += ln([i, 0, -3], [i, 0, 8]); for (const z of [(i * 3 + 24) % 8, (i * 3 + 28) % 8]) pl += ln([i, 0, z], [i + 1, 0, z]); }
  add(S(pl, dk(fl, 0.4), 0.9, 0.55));
  add(P(quad([[-XW, 0, 8], [XW, 0, 8], [XW, 0.5, 8], [-XW, 0.5, 8]]), lt(wall, 0.28)), P(quad([[-XW, 0, -4], [-XW, 0, 8], [-XW, 0.5, 8], [-XW, 0.5, -4]]), dk(wall, 0.08)), P(quad([[XW, 0, -4], [XW, 0, 8], [XW, 0.5, 8], [XW, 0.5, -4]]), wall));
  {
    let d = ''; const bs = [];
    for (let i = 0; i <= 60; i++) {
      const x = -6.5 + i * (13 / 60), [a, b] = pr(x, 9.35 - 0.55 * Math.abs(Math.sin((x + 6.6) * 0.72)), 7.95);
      d += (i ? 'L' : 'M') + f1(a) + ' ' + f1(b); if (i % 4 === 2) bs.push([a, b + 2]);
    }
    add(S(d, dk(wall, 0.5), 0.8, 0.8), bs.map(([a, b]) => soft(f1(a), f1(b), 9, 9, '#FFD27E', on ? 0.5 : 0.25, 0.05) + `<circle cx="${f1(a)}" cy="${f1(b)}" r="1.7" fill="#FFE9B0"/>`).join(''));
  }
  return o.join('');
  // Le motif du mur, dans la perspective, sur les trois murs (la fenêtre se pose par-dessus).
  function motif() {
    const m = home.wall, W3 = (w, a, b) => (w === 'b' ? [a, b, 8] : [w === 'l' ? -XW : XW, b, a]);
    const span = (w) => (w === 'b' ? [-XW, XW] : [-3, 8]);
    const wq = (w, a0, a1, b0, b1) => quad([W3(w, a0, b0), W3(w, a1, b0), W3(w, a1, b1), W3(w, a0, b1)]);
    const wl = (w, a0, b0, a1, b1) => ln(W3(w, a0, b0), W3(w, a1, b1));
    // une petite forme (en unités du mur, y vers le bas) posée à plat sur le mur
    const at = (w, a, b, s) => { const p = pr(...W3(w, a, b)), q = pr(...W3(w, a + 0.01, b)), K = k(W3(w, a, b)[2]); return (x, y) => [p[0] + ((q[0] - p[0]) / 0.01) * x * s, p[1] + ((q[1] - p[1]) / 0.01) * x * s + K * y * s]; };
    const shape = (T, pts) => sm(pts.map(([x, y]) => T(x, y)));
    const id = nid(), c = (fn) => { o.push(fn); };
    const clip = ['b', 'l', 'r'].map((w) => (w === 'b' ? wq(w, -XW, XW, 0.5, 10) : wq(w, -4, 8, 0.5, 10))).join(' ');
    const begin = `<clipPath id="${id}"><path d="${clip}"/></clipPath><g clip-path="url(#${id})">`;
    let inner = '';
    const each = (step, bstep, fn, off = 0.5) => { for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); let r = 0; for (let b = 0.9; b < 10; b += bstep, r++) for (let a = a0 + (r % 2) * step * off; a < a1; a += step) fn(w, a, b, r); } };
    if (m === 'raye' || m === 'larges') {
      const [p, wd] = m === 'raye' ? [0.78, 0.34] : [1.3, 0.62]; let d = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); for (let a = a0; a < a1; a += p) d += wq(w, a, a + wd, 0.5, 10); }
      inner += P(d, m === 'raye' ? lt(wall, 0.22) : t('#F1E4C4'), m === 'raye' ? 0.5 : 0.85);
    }
    if (m === 'lambris') {
      const y = 2.4; let d = '', panel = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); panel += wq(w, a0, a1, 0.5, y); for (let a = a0; a < a1; a += 0.7) d += wl(w, a, 0.5, a, y); d += wl(w, a0, y, a1, y); }
      inner += P(panel, dk(wall, 0.16)) + S(d, dk(wall, 0.5), 1, 0.6);
    }
    if (m === 'boisclair') {
      let d = '', alt = '', knot = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); let i = 0; for (let a = a0; a < a1; a += 0.62, i++) { d += wl(w, a, 0.5, a, 10); if (i % 3 === 1) alt += wq(w, a, a + 0.62, 0.5, 10); if (i % 4 === 2) { const T = at(w, a + 0.3, 2 + ((i * 3.7) % 6), 0.09); knot += shape(T, [[-1, 0], [0, -0.6], [1, 0], [0, 0.6]]); } } }
      inner += P(alt, lt(wall, 0.12), 0.7) + S(d, dk(wall, 0.35), 1, 0.7) + P(knot, dk(wall, 0.3), 0.7);
    }
    if (m === 'metro' || m === 'briques') {
      const [tw, th] = m === 'metro' ? [0.72, 0.36] : [1, 0.44]; let d = '', var1 = '', var2 = '';
      for (const w of ['b', 'l', 'r']) {
        const [a0, a1] = span(w);
        for (let r = 0, b = 0.5; b < 10; b += th, r++) {
          d += wl(w, a0, b, a1, b);
          for (let a = a0 - (r % 2) * tw * 0.5, i = 0; a < a1; a += tw, i++) { d += wl(w, a, b, a, b + th); if (m === 'briques' && (i * 7 + r * 3) % 5 === 0) var1 += wq(w, a + 0.04, a + tw - 0.04, b + 0.04, b + th - 0.04); if (m === 'briques' && (i * 5 + r * 2) % 7 === 0) var2 += wq(w, a + 0.04, a + tw - 0.04, b + 0.04, b + th - 0.04); }
        }
      }
      inner += m === 'metro' ? S(d, dk(wall, 0.2), 1, 0.8) + P(var1, '#FFFFFF', 0.1) : P(var1, dk(wall, 0.18), 0.8) + P(var2, lt(wall, 0.12), 0.8) + S(d, lt(wall, 0.42), 1.3, 0.85);
    }
    if (m === 'beton') {
      let d = '', dots = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); for (let a = a0; a < a1; a += 2.4) d += wl(w, a, 0.5, a, 10); for (let b = 1.9; b < 10; b += 1.6) d += wl(w, a0, b, a1, b); for (let a = a0 + 0.5; a < a1; a += 1.2) for (let b = 1.1; b < 10; b += 1.6) dots += shape(at(w, a, b, 0.07), [[-1, 0], [0, -1], [1, 0], [0, 1]]); }
      for (const [x, y, a, b] of [[150, 120, 70, 40], [400, 90, 60, 30], [80, 200, 40, 60], [480, 210, 40, 70]]) inner += soft(x, y, a, b, lt(wall, 0.25), 0.35, 0.05);
      inner += S(d, dk(wall, 0.18), 0.9, 0.6) + P(dots, dk(wall, 0.35), 0.8);
    }
    if (m === 'fleuri') {
      let pet = '', mid = '', leaf = '';
      each(0.95, 0.85, (w, a, b) => {
        const T = at(w, a, b, 0.13);
        for (let e = 0; e < 5; e++) { const ang = e * 1.257, cx = Math.cos(ang) * 0.95, cy = Math.sin(ang) * 0.95; pet += shape(T, [[cx - 0.6, cy], [cx, cy - 0.6], [cx + 0.6, cy], [cx, cy + 0.6]]); }
        mid += shape(T, [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]]);
        leaf += shape(T, [[1.2, 1], [2.2, 1.2], [2.8, 2], [1.8, 1.9]]);
      });
      inner += P(leaf, t('#6E9C78'), 0.8) + P(pet, t('#F1E6D0'), 0.9) + P(mid, t('#D9A441'));
    }
    if (m === 'chats') {
      let a1 = '', a2 = '';
      each(1.15, 1.05, (w, a, b, r) => { const d = shape(at(w, a, b, 0.24), [[-1, 0], [-0.92, -0.7], [-0.85, -1.5], [-0.3, -1.02], [0.3, -1.02], [0.85, -1.5], [0.92, -0.7], [1, 0], [0.6, 0.72], [0, 0.86], [-0.6, 0.72]]); if ((Math.round(a * 3) + r) % 2) a1 += d; else a2 += d; });
      inner += P(a1, t('#F7ECE4'), 0.95) + P(a2, t('#B9654E'), 0.75);
    }
    if (m === 'etoile') {
      let st = '', dot = '';
      each(0.9, 0.8, (w, a, b, r) => {
        const j = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453, rnd = j - Math.floor(j), T = at(w, a + rnd * 0.5, b + rnd * 0.4, rnd > 0.75 ? 0.2 : 0.09);
        if (rnd > 0.55) st += shape(T, [[0, -1], [0.22, -0.22], [1, 0], [0.22, 0.22], [0, 1], [-0.22, 0.22], [-1, 0], [-0.22, -0.22]]);
        else dot += shape(T, [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]]);
      });
      inner += soft(200, 90, 200, 40, '#6E7FB8', 0.18, 0.05) + P(dot, '#F3EBD2', 0.7) + P(st, '#F7E3A6', 0.95);
    }
    if (m === 'ocre') for (const [x, y, a, b] of [[160, 110, 60, 34], [190, 220, 40, 50], [390, 120, 60, 36], [60, 150, 50, 90], [520, 180, 46, 80]]) inner += soft(x, y, a, b, lt(wall, 0.35), 0.35, 0.05);
    if (m === 'washi') { let d = ''; for (let i = 0; i < 46; i++) { const x = i % 2 ? 345 + ((i * 37) % 200) : 8 + ((i * 53) % 190), y = 50 + ((i * 71) % 210); d += `M${x} ${y} q${6 + (i % 4) * 2} ${(i % 5) - 2} ${14 + (i % 3) * 5} ${(i % 3) - 1}`; } inner += S(d, dk(wall, 0.25), 0.8, 0.4); }
    if (inner) c(begin + inner + '</g>');
  }

}

// ---------- La fenêtre : cadre, croisillons, appui, rideaux, tringle (la vitre est vide : le paysage est derrière) ----------
export function windowArt(win, phase = 'day') {
  const { t, dk, lt, night } = paintOf(phase);
  return sprite(framed(() => {
    const o = [], add = (...a) => o.push(...a), y0 = win.v, y1 = win.v + WIN.h, WX0 = win.u - WIN.w / 2, WX1 = win.u + WIN.w / 2;
    const hole = quad([[WX0, y0, 8], [WX1, y0, 8], [WX1, y1, 8], [WX0, y1, 8]]);
    const frame0 = t('#F1E9DA'), fx0 = WX0 - 0.2, fx1 = WX1 + 0.2, mid = (WX0 + WX1) / 2, ym = y0 + (y1 - y0) * 0.62;
    add(`<path d="${quad([[fx0, y0 - 0.2, 8], [fx1, y0 - 0.2, 8], [fx1, y1 + 0.2, 8], [fx0, y1 + 0.2, 8]])} ${hole}" fill="${frame0}" fill-rule="evenodd" stroke="${LINE}" stroke-width="1.6"/>`);
    const bars = ln([mid, y0, 8], [mid, y1, 8]) + ln([WX0, ym, 8], [WX1, ym, 8]);
    add(S(bars, LINE, 4.4), S(bars, frame0, 2.6), S(hole, dk(frame0, 0.4), 0.8, 0.6));
    const [gx, gy] = pr(WX0, y1, 8);
    add(P(`M${f1(gx + 5)} ${f1(gy + 2)} h14 l-20 46 h-8 Z`, '#FFFFFF', night ? 0.05 : 0.12));
    const sill = cube(fx0 - 0.15, fx1 + 0.15, y0 - 0.42, y0 - 0.2, 7.5, 8, t('#F1E9DA'), dk, lt);
    add(sill.map(([d]) => `<path d="${d}" fill="${LINE}" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>`).join(''), sill.map(([d, c]) => P(d, c)).join(''));
    const cu = t('#EFE2C4');
    const curt = (a, b) => {
      const [x0, yy0] = see(pr(a, y1 + WIN.rod + 0.1, 7.8)), [x1, yy1] = see(pr(b, y0 - 0.6, 7.8)), w = x1 - x0, ym2 = (yy0 + yy1) / 2;
      const d = `M${f1(x0)} ${f1(yy0)} H${f1(x1)} Q${f1(x1 - 1.5)} ${f1(ym2)} ${f1(x1 + 1)} ${f1(yy1)} q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.34)} 0 q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.34)} 0 q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.38)} 0 Q${f1(x0 + 1.5)} ${f1(ym2)} ${f1(x0)} ${f1(yy0)}Z`;
      add(S(d, LINE, 1.6));
      const [gd, gu] = lin(f1(x0), 0, f1(x1), 0, [[0, dk(cu, 0.2), 1], [0.16, lt(cu, 0.15), 1], [0.36, dk(cu, 0.14), 1], [0.54, lt(cu, 0.15), 1], [0.74, dk(cu, 0.14), 1], [0.9, lt(cu, 0.1), 1], [1, dk(cu, 0.16), 1]]);
      add(gd, P(d, gu));
    };
    curt(WX0 - WIN.out + 0.1, WX0 - 0.1); curt(WX1 + 0.1, WX1 + WIN.out - 0.1);
    const rod = ln([WX0 - WIN.out - 0.1, y1 + WIN.rod + 0.2, 7.8], [WX1 + WIN.out + 0.1, y1 + WIN.rod + 0.2, 7.8]);
    add(S(rod, LINE, 4), S(rod, t('#C79A5E'), 2.4));
    return o.join('');
  }, 4), { anchor: pr(win.u, win.v, 8), k: k(8) });
}
// Une boîte droite (l'appui de fenêtre) : ses faces visibles, [chemin, couleur].
function cube(x0, x1, y0, y1, z0, z1, c, dk, lt) {
  const a = [];
  if (x0 > 0) a.push([quad([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]), dk(c, 0.13)]);
  if (x1 < 0) a.push([quad([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]), dk(c, 0.26)]);
  if (y1 < EYE) a.push([quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]), lt(c, 0.2)]);
  a.push([quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]), c]);
  return a;
}

// ---------- Un cadre accroché : at = { w (mur), u, v } ----------
const HILL = [[0.1, 0.1], [0.9, 0.1], [0.9, 0.34], [0.6, 0.6], [0.35, 0.32], [0.1, 0.5]], BUST = [[0.18, 0.1], [0.28, 0.4], [0.22, 0.6], [0.24, 0.85], [0.41, 0.73], [0.59, 0.73], [0.76, 0.85], [0.78, 0.6], [0.72, 0.4], [0.82, 0.1]]; // un paysage ; un chat
// notes : les post-it d'un tableau de tâches (board.js).
export function picArt(id, at, phase = 'day', notes = SAMPLE) {
  const p = PICS[id], { t, plat } = paintOf(phase);
  return sprite(framed(() => {
    if (PLAT[id]) { // la déco murale : son dessin, couché sur le mur (de côté, il se resserre)
      const [, w, h, x, y] = PLAT[id], [o, a, b] = [[0, 0], [0.5, 0], [0, -0.5]].map(([u, v]) => pr(...wallPt(at.w, at.u + u, at.v + v))); for (const [u, v] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) see(pr(...wallPt(at.w, at.u + u, at.v - v)));
      return `<g transform="matrix(${[a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]].map((q) => r3(q * 2)).join(' ')} ${r3(o[0])} ${r3(o[1])})">${plat(id)}${isBoard(id) ? notesSvg(id.slice(6), notes, t) : ''}</g>`;
    }
    const u0 = at.u - p.w / 2, v0 = at.v - p.h / 2, Q = (a, b) => wallPt(at.w, u0 + p.w * a, v0 + p.h * b), q4 = (m) => quad([Q(m, m), Q(1 - m, m), Q(1 - m, 1 - m), Q(m, 1 - m)]);
    return S(q4(0), LINE, 1.6) + P(q4(0), t(p.wood || '#F3E3D3')) + P(q4(0.1), t(p.c)) + P(quad((p.wood ? BUST : HILL).map(([a, b]) => Q(a, b))), t(p.d));
  }, 3), { anchor: pr(...wallPt(at.w, at.u, at.v)), k: k(wallPt(at.w, at.u, at.v)[2]) });
}

// ---------- Par-dessus tout : les plantes suspendues, la lumière de la fenêtre au sol, les coins plus sombres ----------
export function overlaySvg(win, phase = 'day') {
  const { t, night } = paintOf(phase), o = [], WX0 = win.u - WIN.w / 2, WX1 = win.u + WIN.w / 2, bx = win.u;
  function hang(x, len, s, seed) {
    const y = len + 16 * s, c = ['#4F7A56', '#6B9864', '#86B075'].map(t); let a = ''; const b = ['', '', ''];
    for (let v = 0; v < 6; v++) {
      const sx = x + (v - 2.5) * 5.4 * s, l = (30 + ((seed * (v + 3)) % 5) * 9) * s, dir = v < 3 ? -1 : 1;
      for (let q = 0; q * 7 * s < l; q++) {
        const lx = sx + dir * (4 * Math.sin(q * 0.8) + q * 0.8) * s, ly = y - 4 + q * 7 * s, r = (q % 2 ? 0.66 : -0.66), ux = Math.sin(r) * 4.8 * s, uy = Math.cos(r) * 4.8 * s;
        const d = `M${f1(lx + ux)} ${f1(ly - uy)}Q${f1(lx + uy)} ${f1(ly + ux)} ${f1(lx - ux)} ${f1(ly + uy)}Q${f1(lx - uy)} ${f1(ly - ux)} ${f1(lx + ux)} ${f1(ly - uy)}Z`;
        a += d; b[(q + v) % 3] += d;
      }
    }
    const pot = `M${f1(x - 15 * s)} ${f1(y - 12 * s)} H${f1(x + 15 * s)} Q${f1(x + 13 * s)} ${f1(y + 5 * s)} ${x} ${f1(y + 6 * s)} Q${f1(x - 13 * s)} ${f1(y + 5 * s)} ${f1(x - 15 * s)} ${f1(y - 12 * s)}Z`;
    return S(`M${x} 0 L${f1(x - 14 * s)} ${f1(y - 12 * s)} M${x} 0 L${f1(x + 14 * s)} ${f1(y - 12 * s)}`, LINE, 1.2, 0.8) + S(pot, LINE, 2.4) + S(a, LINE, 2) + P(pot, t('#D9A98C')) + b.map((d, i) => P(d, c[i])).join('');
  }
  o.push(hang(34, 26, 1, 11), hang(528, 22, 0.95, 17));
  if (!night) { const [gd, gu] = lin(0, 280, 0, 420, [[0, phase === 'dusk' ? '#FFB07A' : '#FFF0C0', 0.26], [1, '#FFF0C0', 0]]); o.push(gd, P(quad([[WX0, 0, 7.9], [WX1, 0, 7.9], [WX1 + 0.4 * Math.sign(bx || 1), 0, 1.2], [WX0 + 0.4 * Math.sign(bx || 1), 0, 1.2]]), gu)); }
  const i = nid(); // coins un peu plus sombres
  o.push(`<radialGradient id="${i}" cx=".5" cy=".52" r=".75"><stop offset=".5" stop-color="#050E0A" stop-opacity="0"/><stop offset="1" stop-color="#050E0A" stop-opacity="${night ? 0.55 : 0.32}"/></radialGradient><rect width="${W}" height="${H}" fill="url(#${i})"/>`);
  return o.join('');
}

// ---------- La pièce entière, en une seule image (boutique, guide, tests) ----------
// home : homeOf (couleurs, linge, tapis, mur) ; L : layoutOf (free.js) ; list : ce qui est posé, dans l'ordre de la
// profondeur (scene.js) — [{ id, part, pose }] ; opt.sky : un ciel uni derrière la vitre.
export function roomSvg(home, L, phase, list, opt = {}) {
  const out = [shellSvg(home.wall, phase)];
  if (opt.sky) { const gb = glassBox(L.win), [gd, gu] = lin(0, gb.y, 0, gb.y + gb.h, [[0, '#8FC0DD', 1], [1, '#DCEDF2', 1]]); out.push(gd, `<rect x="${f1(gb.x)}" y="${f1(gb.y)}" width="${f1(gb.w)}" height="${f1(gb.h)}" fill="${gu}"/>`); }
  out.push(windowArt(L.win, phase).inner);
  Object.entries(L.wall || {}).forEach(([id, at]) => out.push(picArt(id, at, phase).inner));
  for (const { id, kind, p } of pileOf(L.at, home.rug)) out.push(rugArt(kind, p, phase, (home.tint || {})[id]).inner);
  for (const e of list) { const a = pieceArt(e.id, e.pose, { phase, part: e.part, tint: (home.tint || {})[e.id], duvet: home.duvet }); if (a) out.push(a.inner); }
  out.push(overlaySvg(L.win, phase));
  return wrap(out.join(''), `0 0 ${W} ${H}`);
}

// ---------- Les vignettes de la boutique ----------
// Le même dessin que dans la pièce, et UNE échelle par catégorie (un cactus reste plus petit qu'un aquarium,
// un pouf plus petit qu'un canapé d'angle), tous posés sur la même ligne de sol.
const THUMB = { x: 0, z: 3.35, a: 0, y: 0 };
const boxes = {};
function furnBox(id, tint, duvet) {
  const it = itemOf(id), pt = paintOf('day');
  const sh = shapeOf(it.cat.id === 'duvet' ? 'bed:bois' : id), base = it.cat.id === 'duvet' ? itemOf('bed:bois') : it;
  const fr = framed(() => shadowOf(sh, THUMB, '*').svg + (FURN[base.id] ? paintedModel(base.id, base, THUMB, pt, tintColor(base.id, tint), it.cat.id === 'duvet' ? it.k : duvet) : model(base, sh, THUMB, '*', pt, tintColor(base.id, tint), null)), 0);
  return [fr.inner, fr.box];
}
function catBox(c, tall) {
  const key = c + (tall ? '+' : '');
  if (!boxes[key]) {
    let Wc = 0, Hc = 0;
    for (const kk of Object.keys(catById(c).items)) { if (!!catById(c).items[kk].tall !== tall) continue; const [, [x0, y0, x1, y1]] = furnBox(c + ':' + kk); Wc = Math.max(Wc, x1 - x0); Hc = Math.max(Hc, y1 - y0); }
    boxes[key] = [Wc, Hc];
  }
  return boxes[key];
}
// duvet : le linge du lit de la pièce, pour qu'un lit de la boutique ressemble à celui qu'on posera
export function itemSvg(id, tint, duvet) {
  const it = itemOf(id), c = it.cat.id, p = paintOf('day');
  if (PLAT[id]) { // (un petit reste un peu plus petit qu'un grand ; tous posés sur la même ligne)
    const [, w, h, x, y] = PLAT[id], hung = c === 'mur' || c === 'board', big = c === 'obj' ? 1.6 : hung ? 2.6 : 3.4, Hv = Math.max(h * 1.12, (w * 1.12 * 15) / 26, big * 0.72), Wv = (Hv * 26) / 15, y0 = hung ? y + h / 2 - Hv / 2 : y + h + Hv * 0.05 - Hv;
    return wrap((hung ? '' : soft(0, 0, w * 0.55, 0.13, SH, 0.45, 0.4)) + p.plat(id) + (c === 'board' ? notesSvg(it.k, SAMPLE) : ''), `${r3(x + w / 2 - Wv / 2)} ${r3(y0)} ${r3(Wv)} ${r3(Hv)}`);
  }
  if (c === 'obj') return wrap(soft(1, 0, 17, 3, SH, 0.4, 0.3) + p.OBJ[it.k](), '-32 -42 64 46'); // le même cadre que dans la pièce (bill) : rien n'est coupé
  if (c === 'floor') return wrap(soft(2, 0, 46, 6, SH, 0.45, 0.4) + p.FLOOR[it.k](), it.tall ? '-92 -158 184 166' : '-66 -106 132 114');
  if (c === 'wall') { const L = { u: 0, v: 2.75 }, gb = glassBox(L), [gd, gu] = lin(0, gb.y, 0, gb.y + gb.h, [[0, '#8FC0DD', 1], [1, '#DCEDF2', 1]]); return wrap(shellSvg(it.k, 'day') + gd + `<rect x="${f1(gb.x)}" y="${f1(gb.y)}" width="${f1(gb.w)}" height="${f1(gb.h)}" fill="${gu}"/>` + windowArt(L, 'day').inner, '60 10 300 250'); } // un ciel clair derrière la vitre
  if (c === 'rug' && hasDesign(it.k)) { const a = rugArt(it.k, { x: 0, z: 2.775, a: 0 }, 'day', tint), [x0, y0, x1, y1] = a.box, Wv = Math.max(120, x1 - x0 + 14, (y1 - y0 + 14) * (26 / 15)), Hv = (Wv * 15) / 26; return wrap(a.inner, `${f1((x0 + x1 - Wv) / 2)} ${f1((y0 + y1 - Hv) / 2)} ${f1(Wv)} ${f1(Hv)}`); } // (chacun à sa taille, bien au milieu)
  if (c === 'rug') return wrap(rugArt(it.k, { x: 0, z: 2.775, a: 0 }, 'day', tint).inner, '150 240 260 150');
  const [svg, [x0, y0, x1, y1]] = furnBox(id, tint, c === 'bed' ? duvet : null), [Wc, Hc] = c === 'duvet' ? [x1 - x0, y1 - y0] : catBox(c, !!it.tall), m = 8, cx = (x0 + x1) / 2;
  const top = m + Hc * 0.06; // les courbes (rideaux, coussins) dépassent un peu de leurs points de contrôle
  return wrap(svg, `${f1(cx - Wc / 2 - m)} ${f1(y1 - Hc - top)} ${f1(Wc + 2 * m)} ${f1(Hc + top + m)}`);
}
// Une photo de la pièce (pour une vignette) : un article seul, à part.
export const thumbOf = (id) => (itemOf(id) ? itemSvg(id) : null);
