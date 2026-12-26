// Le dessin du chat, en SVG (chaînes de texte, sans React) : testé dans scripts/cat.test.mjs, affiché par Cat.js.
// Le chat est d'un seul tenant : les contours de toutes ses parties sont tracés DERRIÈRE l'ensemble,
// les raccords (épaules, hanches, menton) se fondent, et la même lumière passe sur tout le corps.
// Il reste pourtant en calques (queue, corps, tête, visage, patte levée) pour pouvoir l'animer.
// Repère : (0, 0) est le sol entre les pattes ; le chat mesure environ 165 de haut, vers le haut.
//
// Construction : la tête (64), le buste (62), les jambes (30 visibles) ; une seule lumière, en haut à gauche.
// - Raccords enterrés : bras et jambes commencent À L'INTÉRIEUR du buste, sans aucun trait à cet endroit.
//   Le trait d'un bras n'apparaît qu'à partir de l'aisselle, là où il passe vraiment devant le ventre.
// - Les deux bords d'un membre ne sont jamais symétriques : cuisse bombée dehors, plus droite dedans.
// - Le contour est plus épais du côté de l'ombre (il est tracé deux fois, avec un petit décalage).
import { blob, mute, PAPER, taper as taper0 } from '../bonsai/lofi.js';
import { bossFlat, BOSS_LONG, skirtOf } from './bossFlat.js';
import { colorsOf, eyesOf, HAIR } from './catalog.js';
import { BASE, growOf, riseOf, SEATED } from './grow.js';
import { skaterFlat, SKATER_LONG } from './skaterFlat.js';

export const BOX = '-76 -186 152 196'; // cadre du chat entier
export const HEAD_BOX = '-52 -180 104 108'; // cadre de la tête

// ---------- Il grandit ----------
// À plat, il suit ses proportions (grow.js) plus simplement : le corps d'un bloc, autour de ses pieds ; la tête, autour de son cou ; ses yeux,
// ses oreilles, ses épaules, sa queue et la tenue de ses bras. Le « Bon compagnon » reste le chat de toujours, trait pour trait. Rien n'est
// ajouté à son visage : ses yeux, ses paupières et son sourire sont ceux que le joueur a choisis.
// fit : 'real', sa vraie taille (dans sa pièce) ; 'full', seul sur un écran (le cadre le suit à moitié, comme shots.js) ; 'near', un vêtement
// vu de près ; 'head', son portrait (la tête remplit toujours le cadre) ; 'work', derrière sa table, qui garde sa taille.
const NECK = -88;
// Sa hauteur à cette étape, pour 1 au chat de toujours dans la même pose.
export function tallOf(stage, pose) {
  const G = growOf(stage), hip = (g) => (pose === 'sit' ? SEATED : g.hip); if (pose === 'sleep') return G.size;
  return riseOf(G, 165, hip(G)) / riseOf(BASE, 165, hip(BASE));
}
// body, head : [largeur, hauteur] ; neck : la hauteur de son cou dans le dessin, at : là où il arrive. Rien au « Bon compagnon ».
export function sizesOf(stage, pose, fit = 'full') {
  const G = growOf(stage); if (G === BASE) return null;
  const sit = pose === 'sit', neck = NECK + (sit ? 21 : 0), hip = (g) => (sit ? SEATED : g.hip), rise = riseOf(G, 93, hip(G)) / riseOf(BASE, 93, hip(BASE)), wide = G.size * G.head[0], high = G.size * G.head[1];
  if (fit === 'work') { const k = Math.sqrt(high / rise); return { body: [1, 1], head: [k * (wide / high), k], neck, at: neck }; }
  const z = fit === 'head' ? 1 / high : fit === 'near' ? 1 / tallOf(stage, pose) : fit === 'real' ? 1 : 2 / (1 + G.size), body = [G.size * z, (pose === 'sleep' ? G.size : rise) * z];
  return { body, head: [wide * z, high * z], neck, at: fit === 'head' ? neck : neck * body[1] };
}

const r1 = (n) => Math.round(n * 10) / 10;
export const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const P = (d, fill, op = 1) => `<path d="${d}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
export const S = (d, c, w = 1, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;

// Courbe lisse et fermée passant par les points. fur : longueur des mèches (poil long).
export function sm(pts, { fur = 0 } = {}) {
  const n = pts.length, at = (i) => pts[(i + n) % n];
  if (!fur) {
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += ` C${r1(b[0] + (c[0] - a[0]) / 6)} ${r1(b[1] + (c[1] - a[1]) / 6)} ${r1(c[0] - (e[0] - b[0]) / 6)} ${r1(c[1] - (e[1] - b[1]) / 6)} ${r1(c[0])} ${r1(c[1])}`;
    }
    return d + ' Z';
  }
  // Poil long : des mèches en pointe qui tombent, posées à intervalles réguliers le long du contour.
  const out = [], acc = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < 12; j++) {
      const t = j / 12, q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  let len = 0, area = 0;
  out.forEach((p, i) => { const q = out[(i + 1) % out.length]; acc.push(len); len += Math.hypot(q[0] - p[0], q[1] - p[1]); area += p[0] * q[1] - q[0] * p[1]; });
  const locks = Math.max(6, Math.round(len / (7 + fur * 2.2))), g = area > 0 ? 1 : -1;
  const on = (v) => { // le point à la distance v le long du contour
    const x = ((v % len) + len) % len, f = acc.findIndex((z) => z > x), i = (f < 0 ? out.length : f) - 1, p = out[i], q = out[(i + 1) % out.length], k = (x - acc[i]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1);
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  let d = '';
  for (let i = 0; i < locks; i++) {
    const A = on((i * len) / locks), B = on(((i + 1) * len) / locks), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    const nx = (g * (B[1] - A[1])) / L, ny = (-g * (B[0] - A[0])) / L; // vers l'extérieur
    // la mèche part du bout le plus haut, se bombe, et finit en pointe près du bout le plus bas
    const h = fur * (1.1 + 0.4 * ((i * 7) % 3)) * (ny < -0.45 ? 0.15 : 1) * (Math.max(A[1], B[1]) > -1.5 && Math.max(A[1], B[1]) < 6 ? 0.1 : 1), dn = fur * 0.8 * (1 - Math.abs(ny)), down = B[1] >= A[1], lo = down ? B : A, hi = down ? A : B;
    const T = [lo[0] * 0.8 + hi[0] * 0.2 + nx * h, lo[1] * 0.8 + hi[1] * 0.2 + ny * h + dn], M = [(A[0] + B[0]) / 2 + nx * h * 0.85, (A[1] + B[1]) / 2 + ny * h * 0.85], I = [lo[0] + nx * h * 0.25, lo[1] + ny * h * 0.25];
    if (!i) d = `M${r1(A[0])} ${r1(A[1])}`;
    const [c1, c2] = down ? [M, I] : [I, M];
    d += ` Q${r1(c1[0])} ${r1(c1[1])} ${r1(T[0])} ${r1(T[1])} Q${r1(c2[0])} ${r1(c2[1])} ${r1(B[0])} ${r1(B[1])}`;
  }
  return d + ' Z';
}
// Membre effilé, au bout arrondi.
const taper = (sp, w) => {
  const p = taper0(sp, w), n = sp.length, [a, b] = [sp[n - 2], sp[n - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = w(1) * 0.42;
  return [...p.slice(0, n), [b[0] + ((b[0] - a[0]) / L) * r, b[1] + ((b[1] - a[1]) / L) * r], ...p.slice(n)];
};
// Identifiants des dégradés et des découpes : uniques dans toute la page.
let u = 0;
const nid = () => 'nd' + ++u;
export const LINE = '#33201F';
const SH = '#3A1C12';
const stop = (o, c, a) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
// Tache douce, sans bord net.
export const soft = (cx, cy, rx, ry, c, op = 1, hold = 0.55) => { const i = nid(); return `<radialGradient id="${i}">${stop(0, c, op)}${stop(hold, c, op)}${stop(1, c, 0)}</radialGradient><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${i})"/>`; };
export const lin = (x0, y0, x1, y1, stops) => { const i = nid(); return [`<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}">${stops.map((s) => stop(...s)).join('')}</linearGradient>`, `url(#${i})`]; };

// parts : { d, c, inner, fade: [x0,y0,x1,y1] } ; fade va du raccord (invisible) vers le bout (trait visible).
const outline = (parts) => { const d = parts.map((p) => `<path d="${p.d}"/>`).join(''); return `<g fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round">${d}<g transform="translate(.55 .7)">${d}</g></g>`; };
const body = (parts, o) => outline(parts) + fill(parts, o);
function fill(parts, { light = [-34, 46], under = [] } = {}) {
  let r = '';
  parts.forEach((p, i) => {
    const id = nid(), below = [...under, ...parts.slice(0, i)].filter((q) => !q.leg);
    if (p.fade && below.length) {
      // ombre de contact, seulement là où la pièce passe devant une autre
      const un = nid(), [gd, gu] = lin(...p.fade, [[0, SH, 0], [0.3, SH, 0.06], [1, SH, 0.34]]);
      r += `<clipPath id="${un}">${below.map((q) => `<path d="${q.d}"/>`).join('')}</clipPath>${gd}<g clip-path="url(#${un})"><path d="${p.d}" fill="${gu}" transform="translate(1.5 2.2)"/></g>`;
    }
    r += `<clipPath id="${id}"><path d="${p.d}"/></clipPath>` + P(p.d, p.c) + `<g clip-path="url(#${id})">${p.inner || ''}</g>`;
    if (p.fade && below.length) { const [gd, gu] = lin(...p.fade, [[0, LINE, 0], [0.25, LINE, 0], [1, LINE, 0.9]]); r += gd + S(p.d, gu, 1.2); }
  });
  // Une seule lumière pour toutes les pièces : clair en haut à gauche, ombre propre à droite, reflet au bord.
  const all = nid(), [g1, u1] = lin(light[0], -100, light[1], -72, [[0, '#FFF0D0', 0.3], [0.22, '#FFF0D0', 0.1], [0.42, '#FFF0D0', 0], [0.43, SH, 0], [0.62, SH, 0.08], [0.88, SH, 0.29], [1, SH, 0.2]]), [g2, u2] = lin(0, -70, 0, 4, [[0, SH, 0], [1, SH, 0.2]]);
  return r + `<clipPath id="${all}">${parts.map((q) => `<path d="${q.d}"/>`).join('')}</clipPath>${g1}${g2}<g clip-path="url(#${all})"><rect x="-90" y="-195" width="180" height="210" fill="${u1}"/><rect x="-90" y="-195" width="180" height="210" fill="${u2}"/></g>`;
}
const move = (x, y, s) => (s ? `<g transform="translate(${r1(x)} ${r1(y)})">${s}</g>` : '');
const mir = (h) => [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
// Rayure en pointe, comme un vrai tigré.
const stripe = (x0, y0, x1, y1, w, c, b = 2, op = 0.8) => {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, h = w / 2;
  return P(`M${x0 + nx * h} ${y0 + ny * h} Q${mx + nx * (b + h)} ${my + ny * (b + h)} ${x1} ${y1} Q${mx + nx * (b - h)} ${my + ny * (b - h)} ${x0 - nx * h} ${y0 - ny * h} Z`, c, op);
};
const bald = (x, y, r) => soft(x, y, r * 1.3, r, '#D9A99A', 0.95, 0.6) + S(`M${x - 2.5} ${y} l1 -2.2 M${x + 1} ${y + 1.4} l1 -2.2 M${x + 2.6} ${y - 1.4} l.8 -1.8`, '#6E5146', 0.7, 0.6);

// Une boule de poils au sol.
const hairball = (x, y, r, c) => soft(x, y + r * 0.8, r * 1.3, r * 0.4, '#000000', 0.35, 0.4) + S(blob(x, y, r, r * 0.86, { lumps: 9, depth: 0.12, seed: 5 }), LINE, 1.6) + P(blob(x, y, r, r * 0.86, { lumps: 9, depth: 0.12, seed: 5 }), mix(c, SH, 0.12)) + S(`M${x - r * 0.6} ${y + r * 0.1} q${r * 0.5} ${-r * 0.8} ${r} ${-r * 0.1} q${-r * 0.3} ${r * 0.6} ${-r * 0.7} ${r * 0.2}`, mix(c, SH, 0.45), 0.8, 0.9);

// ---------- Les vêtements ----------
// Un vêtement est peint À L'INTÉRIEUR de la découpe d'une partie du corps (buste, bras, jambe, queue) :
// il en suit donc exactement la forme, quels que soient le poids et la pose. Seuls l'ourlet et les détails sont tracés.
// wear : hat, hatC, hatC2 ; top (pull, tshirt, chemise, veste, costume), topC, topC2, motif ; legs (long, short), legsC ;
//        feet (baskets, bottes, pattes), feetC, feetC2 ; scarf, bow, bell, kerchief ; glasses ; bag (sacoche, dos, tote), bagC ;
//        suit : un costume entier, qui remplace tout le reste tant qu'il est porté.
export const SUITS = {
  abeille: { top: 'suit', topC: '#F2C230', stripes: '#2A2622', sleeveC: '#2A2622', legs: 'long', legsC: '#2A2622', feet: 'bottes', feetC: '#2A2622', hat: 'antennes', hatC: '#2A2622', tailC: '#F2C230', tailStripes: '#2A2622', wings: true },
  grenouille: { top: 'suit', topC: '#6FA34A', belly: '#D5E6A6', legs: 'long', legsC: '#6FA34A', feet: 'pattes', feetC: '#6FA34A', hat: 'grenouille', hatC: '#6FA34A', tailC: '#6FA34A' },
  astronaute: { top: 'suit', topC: '#ECEEF0', panel: true, legs: 'long', legsC: '#ECEEF0', feet: 'bottes', feetC: '#9AA3AE', glove: '#DCE0E4', hat: 'bulle', tailC: '#ECEEF0', pack: '#DCE0E4' },
  chevalier: { top: 'suit', topC: '#B8BEC6', tabard: '#A8433A', legs: 'long', legsC: '#B8BEC6', feet: 'bottes', feetC: '#8E959E', glove: '#9AA3AE', hat: 'heaume', hatC: '#B8BEC6' },
  dinosaure: { top: 'suit', topC: '#5E9E6E', belly: '#E8D9A0', legs: 'long', legsC: '#5E9E6E', feet: 'pattes', feetC: '#5E9E6E', claws: true, hat: 'dino', hatC: '#5E9E6E', tailC: '#5E9E6E', spikes: '#E8964A' },
  licorne: { top: 'suit', topC: '#F4F0EA', rainbow: true, legs: 'long', legsC: '#F4F0EA', feet: 'bottes', feetC: '#F2C6CC', hat: 'licorne', hatC: '#F4F0EA', tailC: '#F4F0EA' },
  // Ceux des collections Boss sont faits de morceaux, comme une tenue choisie pièce par pièce (r3d/bossWear.js ; bossFlat.js).
  opera: { top: 'queue', topC: '#1E1D23', topC2: '#F6F2E7', legs: 'long', cut: 'galon', legsC: '#1E1D23', legsC2: '#4A4653', feet: 'escarpins', feetC: '#17161A', glove: '#F6F2E7', hat: 'hautforme', hatC: '#1E1D23', cape: '#1E1D23', cape2: '#8A1233' },
  capitaine: { top: 'capitaine', topC: '#1E2A44', topC2: '#D9B05A', legs: 'long', cut: 'pli', legsC: '#F4F2EA', legsC2: '#D8D4C6', feet: 'bicolores', feetC: '#1E2A44', feetC2: '#F5F0E4', hat: 'capitaine', hatC: '#F7F4EC', hatC2: '#1E2A44' },
  palace: { top: 'palace', topC: '#1F4A3E', topC2: '#D9B05A', feet: 'mules', feetC: '#1F4A3E' },
  folles: { top: 'folles', topC: '#D0B274', topC2: '#96671F', pearls: '#F3ECDD', long: true, feet: 'babies', feetC: '#B98A38', hat: 'aigrette', hatC: '#26242B', hatC2: '#F3ECDD' },
  miniboss: { top: 'miniboss', topC: '#1D2340', topC2: '#D9B05A', legs: 'long', cut: 'pattes', legsC: '#1D2340', legsC2: '#D9B05A', feet: 'escarpins', feetC: '#17161A' },
  minirobe: { top: 'minirobe', topC: '#1D2340', topC2: '#D9B05A', feet: 'babies', feetC: '#17161A' },
};
// Les anciens pulls (pull, pull2) et les costumes, dans la forme commune.
export function dress(w = {}) {
  if (w.suit && SUITS[w.suit]) return { ...SUITS[w.suit], suit: w.suit };
  return w.pull && !w.top ? { ...w, top: 'pull', topC: w.pull, topC2: w.pull2 } : w;
}
// Est-il habillé ? Un haut, un bas, des chaussures ou un costume couchent son poil long, sauf au visage et à la queue (à plat ici, en
// volume dans r3d/wear.js) ; un chapeau, des lunettes, une écharpe ou un sac, non.
export const dressed = (w) => !!(w.top || w.legs || w.feet);
const LONG = { pull: 1, chemise: 1, veste: 1, costume: 1, suit: 1, ...BOSS_LONG, ...SKATER_LONG };
const RAINBOW = ['#F2B8C0', '#F6DC9A', '#BFE3C8', '#B9D3F0'];
// La ligne d'un membre (points sp), de la fraction a à b de sa longueur : { d, end, dir }.
function along(sp, a, b) {
  const L = [0]; for (let i = 1; i < sp.length; i++) L.push(L[i - 1] + Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]));
  const tot = L.at(-1), at = (v) => { const x = Math.max(0, Math.min(tot, v * tot)); let i = 1; while (i < sp.length - 1 && L[i] < x) i++; const k = (x - L[i - 1]) / (L[i] - L[i - 1] || 1); return [sp[i - 1][0] + (sp[i][0] - sp[i - 1][0]) * k, sp[i - 1][1] + (sp[i][1] - sp[i - 1][1]) * k, i]; };
  const p0 = at(a), p1 = at(b), pts = [p0, ...sp.filter((_, i) => L[i] > a * tot && L[i] < b * tot), p1];
  const q = sp[Math.min(sp.length - 1, p1[2])], r = sp[Math.max(0, p1[2] - 1)], len = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
  return { d: 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join(' L'), end: p1, dir: [(q[0] - r[0]) / len, (q[1] - r[1]) / len] };
}
const band = (d, c, w, cap = 'butt') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
const cuff = (e, dir, c, w = 3) => S(`M${r1(e[0] - dir[1] * 16)} ${r1(e[1] + dir[0] * 16)} L${r1(e[0] + dir[1] * 16)} ${r1(e[1] - dir[0] * 16)}`, c, w, 0.8);
// Les collections : chacune dessine ses pièces ; own demande à chacune, et rend null si la pièce est de la garde-robe de base.
const SETS = [bossFlat, skaterFlat].map((f) => f({ LINE, SH, P, S, soft, sm, mir, mix, body, band, cuff, along }));
const own = (part, ...a) => { for (const s of SETS) { const r = s[part] && s[part](...a); if (r != null) return r; } return null; };
// Une coupe ample a son propre contour : des pièces de plus, posées sur le corps (rien, le plus souvent).
const cut = (part, ...a) => own(part, ...a) || [];
// La manche sur un bras (ou une jambe de pantalon sur une jambe qui marche) : un ruban le long du membre.
function sleeve(X, sp, wide = 36) {
  const w = X.wear;
  if (!w.top) return '';
  const mine = own('sleeve', X, sp, wide); if (mine != null) return mine;
  const c = X.tint(w.sleeveC || w.topC), dk = mix(c, SH, 0.3), long = LONG[w.top];
  if (w.glove) return band(along(sp, 0, 1).d, c, wide, 'round') + cuff(along(sp, 0, 0.72).end, along(sp, 0, 0.72).dir, X.tint(w.glove), 6) + cuff(along(sp, 0, 0.74).end, along(sp, 0, 0.74).dir, dk, 1.4);
  const g = along(sp, 0, long ? 0.8 : 0.36);
  let r = band(g.d, c, wide) + cuff(g.end, g.dir, dk, 2.4);
  if (w.rainbow) RAINBOW.forEach((rc, i) => { const e = along(sp, 0, 0.8 - i * 0.035); r += cuff(e.end, e.dir, X.tint(rc), 2.6); });
  if (w.top === 'pull') r += cuff(along(sp, 0, 0.75).end, g.dir, dk, 1, 0.5);
  return r;
}
// Le haut, sur le buste. hem : l'ourlet ; cx : le milieu du ventre (de trois quarts, il glisse).
function topOf(X, hem, cx = 0) {
  const w = X.wear;
  if (!w.top) return '';
  const mine = own('top', X, hem, cx); if (mine != null) return mine;
  const c = X.tint(w.topC), c2 = w.topC2 ? X.tint(w.topC2) : null, dk = mix(c, SH, 0.3), lt = mix(c, '#FFF1DC', 0.3);
  let r = P(`M-70 -112 H70 V${hem} H-70Z`, c);
  if (w.top === 'pull') {
    let k = ''; for (let y = -88; y < hem; y += 4.6) k += `M-50 ${y} ` + 'q2 2 4 0 '.repeat(25);
    if (c2) r += P(`M-60 -74 Q${cx} -69 60 -74 V-66 Q${cx} -61 -60 -66Z M-60 -61.5 Q${cx} -56.5 60 -61.5 V-59 Q${cx} -54 -60 -59Z`, c2);
    r += S(k, '#000', 0.6, 0.12) + P(`M-70 ${hem - 5} H70 V${hem} H-70Z`, dk, 0.5);
  }
  if (w.top === 'tshirt') {
    if (c2) { let d = ''; for (let y = -84; y < hem; y += 7) d += `M-70 ${y} H70 V${y + 3} H-70Z`; r += P(d, c2, 0.9); }
    r += S(`M${cx - 12} -93 Q${cx} -84 ${cx + 12} -93`, dk, 2.2, 0.8);
  }
  if (w.top === 'chemise') {
    if (w.motif === 'carreaux' && c2) { let d = ''; for (let x = -60; x < 60; x += 9) d += `M${x} -112 V${hem}`; for (let y = -106; y < hem; y += 9) d += `M-70 ${y} H70`; r += S(d, c2, 2.4, 0.45); }
    let b = ''; for (let y = -80; y < hem - 3; y += 9) b += `<circle cx="${cx}" cy="${y}" r="1.3" fill="${mix(c, '#FFFFFF', 0.6)}"/>`;
    r += S(`M${cx} -90 V${hem}`, dk, 1, 0.45) + b + P(`M${cx - 13} -95 L${cx} -86 L${cx - 4} -80Z M${cx + 13} -95 L${cx} -86 L${cx + 4} -80Z`, w.motif ? lt : mix(c, '#FFFFFF', 0.45)) + S(`M${cx - 13} -95 L${cx} -86 L${cx + 13} -95`, dk, 1.2, 0.7);
  }
  if (w.top === 'veste' || w.top === 'costume') {
    const shirt = w.top === 'costume' ? '#F4F1EA' : X.tint(w.topC2 || '#F1EEE6');
    r += P(`M${cx - 9} -96 L${cx} -52 L${cx + 9} -96Z`, shirt) + S(`M${cx - 10} -96 L${cx - 1} -54 M${cx + 10} -96 L${cx + 1} -54`, dk, 2, 0.9);
    r += P(`M${cx - 10} -96 L${cx - 4} -72 L${cx - 13} -78Z M${cx + 10} -96 L${cx + 4} -72 L${cx + 13} -78Z`, lt, 0.6);
    if (w.top === 'costume') r += P(`M${cx - 2.4} -90 h4.8 l1.6 22 l-4 5 l-4 -5Z`, c2 || '#A8433A') + P(`M${cx - 3} -92 h6 l-1 3 h-4Z`, mix(c2 || '#A8433A', SH, 0.25)) + `<circle cx="${cx + 1.6}" cy="-50" r="1.5" fill="${dk}"/><circle cx="${cx + 1.6}" cy="-43" r="1.5" fill="${dk}"/>`;
    else r += S(`M${cx - 20} -62 h9 M${cx + 11} -62 h9`, lt, 1.2, 0.7) + S(`M-60 ${hem - 3} H60`, lt, 0.8, 0.6);
  }
  if (w.top === 'suit') {
    if (w.belly) r += soft(cx, -60, 15 + X.bw * 0.8, 24, X.tint(w.belly), 1, 0.82);
    if (w.stripes) { let d = ''; for (let y = -76; y < hem; y += 13) d += `M-70 ${y} Q${cx} ${y + 3} 70 ${y} V${y + 6} Q${cx} ${y + 9} -70 ${y + 6}Z`; r += P(d, X.tint(w.stripes)); }
    if (w.panel) r += P(`M${cx - 9} -76 h18 v12 h-18Z`, X.tint('#9AA3AE')) + ['#A8433A', '#E8B62E', '#4E8FB0'].map((b, i) => `<circle cx="${cx - 5 + i * 5}" cy="-70" r="1.8" fill="${X.tint(b)}"/>`).join('') + S(`M-60 -50 Q${cx} -46 60 -50`, dk, 1.6, 0.6);
    if (w.tabard) r += P(`M${cx - 13} -92 H${cx + 13} V${hem + 4} L${cx} ${hem + 10} L${cx - 13} ${hem + 4}Z`, X.tint(w.tabard)) + P(`M${cx - 2} -84 h4 v7 h7 v4 h-7 v14 h-4 v-14 h-7 v-4 h7Z`, X.tint('#E0B23E'));
    if (w.tabard) r += S(`M-60 -80 Q0 -74 60 -80 M-60 -62 Q0 -56 60 -62`, dk, 1.2, 0.5);
    if (w.rainbow) r += [[-12, -70], [10, -60], [-6, -50], [14, -78]].map(([x, y], i) => `<circle cx="${cx + x}" cy="${y}" r="2.2" fill="${X.tint(RAINBOW[i])}"/>`).join('');
  }
  return r + S(`M-70 ${hem} H70`, dk, 2.2, 0.75);
}
// Le bas, sur le buste : de la taille vers le bas, avec une ceinture.
function waistOf(X, waist, cx = 0) {
  const w = X.wear;
  if (!w.legs || w.legs === 'jupe') return '';
  const mine = own('waist', X, waist, cx); if (mine != null) return mine;
  const c = X.tint(w.legsC);
  return P(`M-70 ${waist} H70 V20 H-70Z`, c) + (w.suit ? '' : S(`M-70 ${waist + 2} H70`, mix(c, SH, 0.45), 3, 0.8));
}
// Une jambe debout : le pantalon jusqu'à la cheville (ou au genou), puis la chaussure.
function legOf(X, x) {
  const w = X.wear;
  const mine = own('leg', X, x); let r = mine || '';
  if (w.legs && mine == null) { const c = X.tint(w.legsC), y = w.legs === 'short' ? -27 : -9; r += P(`M${x - 30} -60 H${x + 30} V${y} H${x - 30}Z`, c) + S(`M${x - 30} ${y} H${x + 30}`, mix(c, SH, 0.35), 2.2, 0.8) + (w.suit ? '' : S(`M${x} -40 V${y - 3}`, mix(c, SH, 0.3), 0.8, 0.4)); }
  return r + shoeOf(X, x, 0);
}
function shoeOf(X, x, y0, k = 1) {
  const w = X.wear;
  if (!w.feet) return '';
  const mine = own('shoe', X, x, y0); if (mine != null) return mine;
  const c = X.tint(w.feetC), c2 = X.tint(w.feetC2 || '#F1EEE6'), top = w.feet === 'bottes' ? -24 : -10, dk = mix(c, SH, 0.4);
  let r = P(`M${x - 30} ${y0 + top * k} H${x + 30} V${y0 + 10} H${x - 30}Z`, c) + S(`M${x - 30} ${y0 + top * k} H${x + 30}`, dk, 2, 0.7);
  if (w.feet === 'baskets') r += P(`M${x - 30} ${y0 - 2} H${x + 30} V${y0 + 10} H${x - 30}Z`, X.tint('#F4F1EA')) + S(`M${x - 3} ${y0 - 8} l6 2 M${x - 3} ${y0 - 5.5} l6 2`, c2, 1.2) + S(`M${x - 9} ${y0 - 4} q5 -4 12 -2`, c2, 1.6, 0.9);
  else if (w.feet === 'bottes') r += P(`M${x - 30} ${y0 - 1.6} H${x + 30} V${y0 + 10} H${x - 30}Z`, dk) + soft(x - 3, y0 - 14, 3, 6, '#FFFFFF', 0.3, 0.2);
  else r += w.claws ? S(`M${x - 4} ${y0 + 1} l-1 3 M${x + 4} ${y0 + 1} l1 3 M${x} ${y0 + 1.5} v3`, '#F4F1EA', 1.6) : S(`M${x - 3.5} ${y0 + 1} v-3.4 M${x + 3.5} ${y0 + 1} v-3.4`, dk, 1, 0.6);
  return r;
}
// La plante d'une patte vue de dessous (assis) : la semelle.
function soleOf(X, x) {
  const w = X.wear;
  if (!w.feet) return '';
  const mine = own('sole', X, x); if (mine != null) return mine;
  const c = X.tint(w.feetC), dk = mix(c, SH, 0.35), sole = w.feet === 'baskets' ? X.tint('#F4F1EA') : dk;
  return P(`M${x - 20} -30 H${x + 20} V6 H${x - 20}Z`, c) + P(sm([[x - 7, -6], [x - 5, -14], [x, -16], [x + 5, -14], [x + 7, -6], [x + 4, -1], [x - 4, -1]]), sole) + S(`M${x - 4} -12 h8 M${x - 5} -8 h10 M${x - 4} -4 h8`, mix(sole, SH, 0.3), 1, 0.6);
}
// Ce qui se porte en bandoulière, devant le corps.
function bagOf(X, cx = 0) {
  const w = X.wear;
  if (!w.bag) return '';
  const mine = own('bag', X, cx); if (mine != null) return mine;
  const c = X.tint(w.bagC), dk = mix(c, SH, 0.35);
  if (w.bag === 'dos') return S(`M${cx - 14} -90 Q${cx - 17} -74 ${cx - 15} -58 M${cx + 14} -90 Q${cx + 17} -74 ${cx + 15} -58`, LINE, 6) + S(`M${cx - 14} -90 Q${cx - 17} -74 ${cx - 15} -58 M${cx + 14} -90 Q${cx + 17} -74 ${cx + 15} -58`, c, 3.6);
  const strap = S(`M${cx - 15} -91 L${cx + 24} -52`, LINE, 5.4) + S(`M${cx - 15} -91 L${cx + 24} -52`, dk, 3.2);
  if (w.bag === 'tote') return strap + body([{ d: sm([[cx + 14, -58], [cx + 36, -58], [cx + 38, -34], [cx + 12, -34]]), c, inner: soft(cx + 25, -46, 6, 5, X.tint('#A8433A'), 0.8, 0.6) }], { light: [cx + 10, cx + 40] });
  return strap + body([{ d: sm([[cx + 12, -58], [cx + 36, -58], [cx + 37, -38], [cx + 11, -38]]), c, inner: P(`M${cx + 11} -58 H${cx + 37} V-48 Q${cx + 24} -44 ${cx + 11} -48Z`, dk) + `<circle cx="${cx + 24}" cy="-47" r="1.6" fill="${X.tint('#C9A66B')}"/>` }], { light: [cx + 10, cx + 40] });
}
// Les ailes d'abeille et le sac de l'astronaute : derrière le chat.
function backOf(X, side = 0) {
  const w = X.wear;
  let r = SETS.map((s) => (s.back ? s.back(X, side) : '')).join('');
  if (w.wings) for (const s of side ? [-1] : [-1, 1]) { const x = side ? -6 : s * 30; r += `<g transform="rotate(${s * -28} ${x} -84)"><ellipse cx="${x}" cy="-84" rx="22" ry="11" fill="#F4FAFC" fill-opacity=".6" stroke="${LINE}" stroke-width="2"/><path d="M${x - 14} -84 H${x + 14}" stroke="${LINE}" stroke-width=".8" opacity=".4"/></g>`; }
  if (w.pack) r += body([{ d: side ? sm([[-30, -92], [-6, -94], [-4, -50], [-30, -50]]) : sm([[-31, -94], [31, -94], [33, -50], [-33, -50]]), c: X.tint(w.pack), inner: soft(0, -84, 18, 4, '#FFFFFF', 0.5, 0.2) }]);
  if (w.bag === 'dos') r += body([{ d: side ? sm([[-30, -90], [-8, -92], [-8, -56], [-30, -56]]) : sm([[-26, -94], [26, -94], [28, -58], [-28, -58]]), c: X.tint(w.bagC) }]);
  return r;
}

// look : l'apparence choisie (voir catalog.js). state : ce qui change avec les habitudes et le moment :
//   weight 0 à 3, care 0 à 1, mood happy | calm | low | closed, pose front | sit | walk | sleep,
//   step (0 à 1 : avancement du pas, pour la marche), wave (patte levée), cup (tasse à la main),
//   wear (vêtements, voir home.js), amb ([couleur, force] : la lumière de la pièce).
// Renvoie les calques { back, front } dans l'ordre d'affichage.
export function catLayers(look, state = {}) {
  const { weight: W = 0, care = 1, pose = 'front', mood = 'happy', amb } = state, wear = dress(state.wear);
  const tint = amb ? (c) => mix(c, amb[0], amb[1]) : (c) => c;
  const { pattern, eye, ears, tail, spots = [] } = look, hair = HAIR[look.hair].fur, eyes = eyesOf(look);
  const K = colorsOf(look), wild = care < 0.5 ? 0.9 : 0; // (mal soigné, son poil se hérisse)
  for (const n of ['base', 'mark', 'mark2', 'pale']) {
    if (care < 1) K[n] = mix(mute(K[n], 0.6 * (1 - care)), '#8B857B', 0.3 * (1 - care));
    K[n] = tint(K[n]);
  }
  const X = {
    K, pattern, eyes, eye, ears, hair, W, care, mood, wear, tint, spots, tail, blink: !!state.blink, flick: state.flick || 0,
    bw: 4.6 * W, T: pattern === 'tigre', fur: hair * 2.4 + wild, coat: (dressed(wear) ? 0 : hair * 2.4) + wild, bushy: tail === 'touffue' ? 1 : hair,
    G: growOf(state.stage), busy: !!state.work, seated: pose === 'sit', uid: ++u, sock: pattern === 'bicolore' || pattern === 'calico' || spots.includes('chaussettes'),
  };
  if (state.__head) return headParts(state.pose === 'walk' ? { ...X, turn: 5 } : X); // pour les tests : la tête seule, en calques
  if (pose === 'sleep') return [{ id: 'all', back: '', front: sleep(X) }];
  if (pose === 'walk') return walk(X, state.step || 0);
  return front(X, state);
}

// Les oreilles sous chaque chapeau : cachées (hide), pliées sur le côté (fold), par deux trous (holes), libres (show).
// La couleur d'une capuche quand le costume n'en donne pas.
const HOOD = { grenouille: '#6FA34A', dino: '#5E9E6E', licorne: '#F4F0EA' };
export const EARS = { bonnet: 'hide', paille: 'holes', beret: 'fold', bandeau: 'show', couronne: 'show', diplome: 'fold', fleurs: 'show', casquette: 'holes', bob: 'fold', melon: 'holes', hautforme: 'show', antennes: 'show', grenouille: 'hide', dino: 'hide', licorne: 'hide', heaume: 'hide', bulle: 'show', homburg: 'holes', fedora: 'holes', bibi: 'show', detective: 'holes', cloche: 'holes', canotier: 'holes', capeline: 'holes', capitaine: 'holes', aigrette: 'show', casque: 'holes' };
const HEAD_Y = -14; // la tête est dessinée autour de y = -100, puis remontée sur le buste

// Le bout d'un membre : extrémités foncées du siamois, chaussettes, doigts.
const tip = (X, x, y, r) => (X.pattern === 'siamois' ? soft(x, y, r * 2, r * 2.7, X.K.mark, 1, 0.45) : '') + (X.sock ? soft(x, y, r * 1.25, r * 1.2, X.K.pale, 1, 0.82) : '');
const toes = (x, y, dir = 1, w = 3) => S(`M${x - w} ${y} v${-3.4 * dir} M${x + w} ${y} v${-3.4 * dir}`, LINE, 1, 0.55);

// L'ombre portée de la tête : la même sur le buste ET sur les bras, sinon l'épaule se découpe.
const chin = (X, cx = 0) => soft(cx, -88, 27 + X.bw * 0.6, 14, SH, 0.5, 0.3);

// Les marques du buste. cx : centre du ventre ; k : largeur du buste (1 de face) ; bk : celle du ventre clair.
function torsoMarks(X, cx = 0, k = 1, bk = k) {
  const { K, pattern, W, bw, T, sock, spots, care } = X, B = (21 + bw) * k, w = 1 + W * 0.2;
  let q = '';
  if (pattern === 'uni' || pattern === 'ecaille') q += soft(cx, -60, 15 * bk + bw * 0.8, 28, mix(K.base, '#FFF0D8', 0.3), 0.7, 0.15);
  else q += soft(cx, -57.5 + W * 1.4, (13.5 + bw * 0.95) * bk, 24.5 - W * 0.8, K.pale, pattern === 'siamois' ? 0.75 : 1, sock ? 0.84 : 0.66) + soft(cx, -78, 6.4 * bk + W * 0.4, 18, K.pale, pattern === 'siamois' ? 0.5 : 1, sock ? 0.8 : 0.55); // ventre, puis poitrine plus étroite : elle ne touche pas les épaules
  if (T) for (const s of [-1, 1]) for (const [y, l] of [[-67, 7], [-57, 10], [-47, 12], [-38, 11]]) q += stripe(s * (B + 6), y - 1, s * (B - l * k), y + 3, 4.6, K.mark, s * -2);
  if (pattern === 'tachete') for (const [x, y, r] of [[-17, -64, 3.4], [-19, -51, 4.4], [-15, -38, 3.6], [17, -67, 3.4], [19, -54, 4.6], [16, -40, 4], [-10, -76, 2.8], [11, -78, 2.8]]) q += P(blob(x * w * k, y, r, r * 0.8, { lumps: 4, seed: x + 60 }), K.mark, 0.75);
  if (pattern === 'ecaille') for (const [x, y, a, b, c] of [[-7, -70, 9, 9, 1], [12, -57, 12, 11, 2], [-11, -44, 13, 9, 2], [7, -78, 7, 6, 2], [2, -50, 8, 7, 1]]) q += soft(x * w * k, y, a, b, c === 1 ? K.mark : K.mark2, 0.9, 0.72);
  if (spots.includes('plastron')) q += soft(cx, -80, 12, 15, K.pale, 1, 0.78);
  if (pattern === 'calico') q += soft((-21 - bw) * k, -60, 17, 19, K.mark, 1, 0.87) + soft((22 + bw) * k, -42, 16, 17, K.mark2, 1, 0.87);
  if (W) q += S(`M${cx - 11 - bw * 0.5} ${-35 + W * 1.1} Q${cx} ${-30 + W * 1.8} ${cx + 11 + bw * 0.5} ${-35 + W * 1.1}`, LINE, 1, 0.22);
  if (W > 1) q += S(`M${cx - 2.6} -47 q2.6 2 5.2 0`, LINE, 1, 0.35);
  if (care < 0.5) q += bald(cx - 12, -50, 5.6) + bald(cx + 10, -39, 4.8);
  return q;
}

// Ce qu'il porte autour du cou : écharpe, nœud papillon ou collier.
const hasNeck = (w) => w.scarf || w.bow || w.bell || w.kerchief || SETS.some((s) => s.hasNeck && s.hasNeck(w));
const hasGear = (w, sit) => w.wings || w.pack || w.bag === 'dos' || SETS.some((s) => s.hasBack && s.hasBack(w, sit)); // ce qui se porte derrière lui
const neckOf = (X, cx) => (own('hood', X, cx) || '') + neckwear(X, cx); // (une capuche baissée passe dessous)
function neckwear(X, cx = 0) {
  const { wear, tint, W } = X, mine = own('neck', X, cx); if (mine != null) return mine;
  if (wear.scarf) return scarfOf(X, cx);
  if (wear.kerchief) { const c = tint(wear.kerchief); return move(cx, -13, body([{ d: sm(mir([[0, -72], [18 + W * 2, -77], [21 + W * 2, -72], [10, -64], [0, -52]])), c, inner: [[-8, -68], [6, -66], [0, -60], [-3, -72], [9, -72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#F4F1EA"/>`).join('') + S('M-14 -71 Q0 -66 14 -71', mix(c, SH, 0.4), 1, 0.6) }])); }
  const band = (c) => ({ d: sm(mir([[0, -71], [18 + W * 2, -77], [21 + W * 2, -73], [14 + W, -68], [0, -65.4]])), c });
  if (wear.bell) return move(cx, -13, body([band(tint(wear.bell)), { d: blob(0, -62, 5, 5, { lumps: 3, depth: 0 }), c: tint('#D9B05A'), inner: S('M-4.6 -62.6 H4.6 M0 -61 V-57.6', LINE, 1.1, 0.7) + soft(-1.6, -64, 1.8, 1.4, '#FFF6DC', 0.8, 0.2) }]));
  if (!wear.bow) return '';
  const c = tint(wear.bow);
  return move(cx, -13, body([band(mix(c, SH, 0.2)), ...[-1, 1].map((s) => ({ d: sm([[0, -64.6], [s * 6, -69], [s * 15.6, -72], [s * 17.4, -64.4], [s * 15.6, -57], [s * 6, -60.4]]), c, inner: S(`M${s * 4} -64.6 L${s * 11} -66.4 M${s * 4} -64 L${s * 11} -62`, SH, 1, 0.4) })), { d: blob(0, -64.6, 3.8, 4.4, { lumps: 3, depth: 0 }), c: mix(c, '#FFF0D0', 0.18) }]));
}

// Le tricot du pull et ses bandes.
function knit(X, cx = 0) {
  const { wear, tint, bw } = X;
  let s = ''; for (let y = -88; y < -40; y += 4.6) s += `M-50 ${y} ` + 'q2 2 4 0 '.repeat(25);
  return (wear.pull2 ? P('M-60 -72 Q0 -67 60 -72 V-64 Q0 -59 -60 -64Z M-60 -60.5 Q0 -55.5 60 -60.5 V-58 Q0 -53 -60 -58Z', tint(wear.pull2)) : '') + S(s, '#000', 0.6, 0.12) + S(`M-50 -48 Q${cx} -42 50 -48`, '#000', 0.8, 0.2);
}

function scarfOf(X, cx = 0) {
  const { wear, tint, W } = X, a = tint(wear.scarf), b = tint(wear.scarf2 || wear.scarf);
  return move(cx, -13, body([{ d: sm([[6, -74], [17, -72], [18, -46], [12, -44], [8, -46]]), c: a, inner: S('M4 -51 h18 M4 -55.5 h18', b, 2) },
    { d: sm(mir([[0, -80], [19 + W * 2, -80], [23 + W * 2, -74], [16 + W, -67], [0, -64.5]])), c: a, inner: S('M-14 -82 l-3 18 M-5 -82 l-1 20 M6 -82 l1 20 M14 -82 l3 18', b, 2, 0.8) + soft(0, -78, 26, 8, '#1A1020', 0.4, 0.4) }]));
}

// La queue dit l'humeur : haute et le bout relevé quand il est content, basse quand il est las ;
// flick (-1 à 1) : un petit coup de queue. La base ne bouge pas, le bout bouge le plus.
function tailMood(X, tl1) {
  const [lx, ly] = tl1[0], long = X.noBend ? 1 : X.G.tail[0], tl = long === 1 ? tl1 : tl1.map(([x, y]) => [lx + (x - lx) * Math.min(1, long), ly + (y - ly) * long]); // (petit, une petite queue ; grand, elle monte plus haut)
  if (X.noBend || tl.length < 3) return tl;
  const dir = Math.sign(tl.at(-1)[0] - tl[0][0]) || 1;
  const a = dir * ((X.mood === 'low' ? 0.38 : X.mood === 'happy' ? -0.12 : 0) + X.flick * 0.22), [ox, oy] = tl[0], n = tl.length - 1;
  if (!a) return tl;
  return tl.map(([x, y], i) => { const w = Math.pow(i / n, 1.4) * a, c = Math.cos(w), sn = Math.sin(w), dx = x - ox, dy = y - oy; return [r1(ox + dx * c - dy * sn), r1(oy + dx * sn + dy * c)]; });
}
function tailPart(X, tl0) {
  const tl = tailMood(X, tl0);
  const { K, T, bushy, fur, sock, pattern, wear } = X, end = tl.at(-1), suit = wear.tailC && X.tint(wear.tailC);
  if (suit) {
    // dans un costume, la queue est habillée : lisse, à la couleur du costume
    const d = sm(taper(tl, (t) => (9.5 + bushy * 4) * (0.9 + 0.3 * Math.sin(Math.PI * Math.min(1, t))))), st = wear.tailStripes ? tl.slice(1).map(([x, y], i) => { const a = tl[i], b = tl[i + 2] || [x, y], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return band(`M${r1(x - (-(b[1] - a[1]) / L) * 14)} ${r1(y - ((b[0] - a[0]) / L) * 14)} L${r1(x + (-(b[1] - a[1]) / L) * 14)} ${r1(y + ((b[0] - a[0]) / L) * 14)}`, X.tint(wear.tailStripes), 5); }).join('') : '';
    const spikes = wear.spikes ? tl.slice(1).map(([x, y], i) => { const a = tl[i], L = Math.hypot(x - a[0], y - a[1]) || 1, nx = (y - a[1]) / L, ny = -(x - a[0]) / L, g = ny > 0 ? -1 : 1, h = 9.5 + bushy * 4; return P(`M${r1(x - (x - a[0]) / L * 5 + g * nx * h * 0.7)} ${r1(y - (y - a[1]) / L * 5 + g * ny * h * 0.7)} L${r1(x + g * nx * (h + 8))} ${r1(y + g * ny * (h + 8))} L${r1(x + (x - a[0]) / L * 5 + g * nx * h * 0.7)} ${r1(y + (y - a[1]) / L * 5 + g * ny * h * 0.7)}Z`, X.tint(wear.spikes)); }).join('') : '';
    return { d, c: suit, inner: st + soft(end[0], end[1], 8, 8, mix(suit, SH, 0.3), 0.4, 0.4), after: spikes };
  }
  return {
    d: sm(taper(tl, (t) => (9.5 + bushy * 8) * (0.82 - bushy * 0.2 + (0.42 + bushy * 0.16) * Math.sin(Math.PI * Math.min(1, t)))), { fur: Math.max(fur, bushy * 2) }), c: pattern === 'siamois' ? K.mark : K.base,
    inner: (T ? tl.slice(1).map(([x, y], i) => {
      // une rayure en travers de la queue, perpendiculaire à sa direction
      const a = tl[i], b = tl[i + 2] || [x, y], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * 13, ny = ((b[0] - a[0]) / L) * 13;
      return S(`M${r1(x - nx)} ${r1(y - ny)} Q${r1(x + ny * 0.2)} ${r1(y - nx * 0.2)} ${r1(x + nx)} ${r1(y + ny)}`, K.mark, 3.8, 0.75);
    }).join('') : '') + (sock ? soft(end[0], end[1], 13, 15, pattern === 'calico' ? K.mark2 : K.pale, 1, 0.75) : ''),
  };
}

// La tenue de ses bras à chaque étape (comme r3d/poses.js), de l'épaule à la patte : [à gauche, à droite] ; null : les bras de toujours.
const HOLD = (() => {
  const S0 = [13.4, -80.8], front2 = [S0, [21.5, -73], [22, -62], [10.5, -55]], hip = [S0, [28, -75], [33.5, -63], [22.5, -51]], down = [S0, [21, -75], [23.5, -62], [22, -47]];
  return {
    kit: [front2, front2], cur: [[S0, [23, -73], [22.5, -66], [8.5, -69.5]], null], exp: [[S0, [22.6, -76], [28.6, -64], [30, -51.5]], [S0, [22.6, -76], [28.6, -64], [30, -51.5]]],
    sly: [null, hip], tall: [down, down], boss: [hip, hip],
    kitSit: [[S0, [19.5, -73], [18, -61], [9, -49]], [S0, [19.5, -73], [18, -61], [9, -49]]], curSit: [[S0, [23, -72], [20, -72], [7.5, -77]], null], tallSit: [down, down], bossSit: [[S0, [23.4, -71.5], [22.4, -62.5], [9, -59.5], [-4, -61.5]], [S0, [24, -72.5], [23.5, -65], [13, -63], [3, -66]]],
  };
})();

// De face, debout ou assis.
function front(X, { pose, wave = false, cup = false }) {
  const { K, W, bw, T, coat, wear, tint, care, G } = X, sit = pose === 'sit', parts = [], legs = [];
  // Ses épaules et ses hanches, à la largeur de son étape.
  const broad = G === BASE ? (x) => x : (x, y) => x * (G.hips[0] + (G.chest[0] - G.hips[0]) * Math.max(0, Math.min(1, (-50 - y) / 22)));
  const tl = sit ? (X.tail === 'courte' ? [[14, -8], [30, -6], [40, -13]] : [[14, -8], [34 + bw, -5], [50 + bw, -9], [57 + bw * 0.8, -21], [51 + bw * 0.8, -33]])
    : X.tail === 'courte' ? [[12, -38], [27 + bw * 0.6, -39], [36 + bw * 0.8, -48]] : [[10, -34], [29 + bw, -23], [43 + bw, -28], [48 + bw * 0.9, -45], [43 + bw * 0.9, -60], [48 + bw * 0.8, -74]];
  const tails = [tailPart(X, tl)];

  // Jambes : cuisse bombée, genou, cheville fine, patte large. Elles partent de l'intérieur du buste.
  if (!sit) for (const s of [-1, 1]) {
    const cx = 13.4 + bw * 0.5, f = 1 + W * 0.09, x = s * cx;
    const pts = [[10.4, -46], [10.8, -34], [8, -21], [6.6, -10.5], [10, -4.6], [8.4, 1], [0.6, 2], [-6.8, 1.2], [-8.6, -3.8], [-6, -10.5], [-6.6, -21], [-8.4, -33], [-8, -46]].map(([a, y]) => [s * (cx + a * f), y]);
    legs.push({
      leg: true, // jamais sous un bras : inutile dans les ombres de contact
      d: sm(pts, { fur: coat * 0.45 }), c: K.base,
      inner: tip(X, x, -1, 11) + (T ? stripe(s * (cx + 12 * f), -29, s * (cx + 1), -26, 4.2, K.mark, 0) + stripe(s * (cx + 10 * f), -18.5, s * (cx + 0.5), -16.5, 3.8, K.mark, 0) : '')
        + soft(x - 3, -5, 7, 4, '#FFF0D0', 0.28, 0.1) + (W ? soft(x, -29 + W * 1.7, 17 + bw * 0.5, 7, SH, 0.1 + W * 0.08, 0.2) : '') + toes(x + s * 0.8, 1.2) + legOf(X, x),
    }, ...cut('legCut', X, x), ...cut('shoeCut', X, x));
  }
  parts.push(...legs);

  // Buste : de la nuque aux hanches d'un seul trait, le ventre s'arrondit avec le poids.
  const half = sit
    ? [[0, -94], [11 + W * 0.6, -91], [18 + bw * 0.4, -82], [20.5 + bw * 0.75, -69], [23 + bw, -55], [27 + bw * 1.1, -41], [26 + bw, -28], [14 + bw * 0.7, -23], [0, -22.5]]
    : [[0, -94], [11 + W * 0.6, -91], [18 + bw * 0.4, -82], [20 + bw * 0.75, -69], [20.6 + bw * 1.05, -56], [23.4 + bw * 1.15, -44], [22 + bw * 1.05, -34.5 + W * 0.9], [12.5 + bw * 0.7, -29 + W * 1.7], [0, -32 + W * 3]];
  half.forEach((p) => { p[0] = broad(...p); });
  parts.push({ d: sm(mir(half), { fur: coat * 0.8 }), c: K.base, inner: torsoMarks(X) + waistOf(X, sit ? -36 : -42 + W) + topOf(X, sit ? -36 : -38 + W) + chin(X) });
  const pull = LONG[wear.top], skirt = own('skirt', X, { sit }), over = cut('topCut', X, { sit, chin: () => chin(X) }), out = own('outer', wear); // une manche longue cache les rayures du bras
  if (!out) parts.push(...over);
  if (skirt && !sit) parts.push(skirt);
  if (out) parts.push(...over); // (il tombe par-dessus la jupe)

  // Bras : ils naissent dans l'épaule ; le trait ne commence qu'à l'aisselle.
  // (hold : ses bras à lui, selon son étape : les pattes devant lui, une patte levée, une main sur la hanche, les deux…)
  const arm = (s, up) => {
    const hold = !up && !cup && !X.busy && HOLD[sit ? G.sit : G.stand], own = hold && hold[s < 0 ? 0 : 1];
    const sp = (own ? own.map(([x, y], i) => [x + bw * [0, 0.62, 0.95, 0.9, 0.9][i] * Math.max(0, Math.min(1, x / 21)), y]) : up ? [[13, -82], [23 + bw * 0.6, -77], [33.5 + bw * 0.75, -79], [41.5 + bw * 0.75, -91], [45.5 + bw * 0.7, -104]]
      : cup ? [[13, -82], [23 + bw * 0.8, -74], [23 + bw * 0.9, -63], [8.4, -60.5]]
        : [[13.4, -80.8], [21.6 + bw * 0.62, -75.5], [25.6 + bw * 0.95, -63], [25 + bw * 1.1, -49.5]]).map(([x, y]) => [s * broad(x, y), y]);
    const [ex, ey] = sp.at(-1), fade = own ? [s * (22 + bw * 0.7), -76, ex, ey] : up ? [s * (21 + bw * 0.6), -76, s * (36 + bw * 0.7), -84] : cup ? [s * (22 + bw * 0.7), -76, s * 12, -60] : [s * 17, -73, s * 19, -56];
    const st = T && !pull ? (up ? [2, 3] : [1, 2]).map((i) => { const [x, y] = sp[i]; return up ? stripe(x + s * 8, y + 4, x - s * 1, y - 1, 4, K.mark, 0) : stripe(x + s * 9, y + 3, x - s * 2, y + 5, 4, K.mark, 0); }).join('') : '';
    const pads = up ? soft(ex, ey + 1.4, 4.4, 3.6, '#DE8F88', 0.95, 0.78) + [-4.8, 0, 4.8].map((a) => soft(ex + a, ey - 3.6 - (a ? 0 : 1.6), 2, 2.2, '#DE8F88', 0.95, 0.78)).join('') : cup ? '' : toes(ex, ey + 6.6, 1, 2.6);
    return [{ d: sm(taper(sp, (t) => (up ? 11.6 + 5.4 * t * t * t : 12 + 1.2 * t * t)), { fur: coat * 0.35 }), c: K.base, fade, inner: tip(X, ex, ey + (up ? 0 : 2), 10) + st + pads + sleeve(X, sp) + chin(X) }, ...cut('armCut', X, sp, fade, () => chin(X))];
  };
  parts.push(...arm(-1, false));
  if (!wave) parts.push(...arm(1, false));

  const hp = headParts(X), dy = sit ? 21 : 0, near = cup || hasNeck(wear);
  let mug = '';
  if (cup) {
    const m = tint('#B8554A');
    mug = move(0, -13, S('M6 -55 q7 1 -0.5 7', LINE, 3) + S('M6 -55 q7 1 -0.5 7', m, 1.6) + body([{ d: 'M-6.4 -58 H6.4 L5 -44.5 Q0 -42.4 -5 -44.5 Z', c: m }], { light: [-8, 9] }) + P('M-5.6 -57.6 Q0 -59.6 5.6 -57.6 Q0 -55.6 -5.6 -57.6Z', '#3A2318') + S('M-2 -61 q-2 -3 0 -6 M2.5 -61 q2 -3 0 -7', PAPER, 0.9, 0.5));
  }
  let back = move(0, dy, outline(parts)), front = move(0, dy, fill(parts) + bagOf(X) + (hasNeck(wear) ? neckOf(X) : '') + mug);
  if (sit) {
    // Assis : les cuisses rondes de chaque côté, les plantes de pattes vers nous.
    const big = own('knee', wear) || 1, knees = [-1, 1].map((s) => { const x = s * (21 + bw * 0.75); return { d: sm([[-13, -9], [-9, -19], [1, -23], [11, -18], [14, -8], [8, 0.6], [-6, 0.8]].map(([a, y]) => [x + s * a * big, y * big]), { fur: coat * 0.45 }), c: K.base, fade: [x, -24, x - s * 6, -9], inner: tip(X, x, -4, 12) + (wear.legs && wear.legs !== 'jupe' ? P(`M${x - 30} -40 H${x + 30} V6 H${x - 30}Z`, tint(wear.legsC)) + S(`M${x - s * 10} -3 Q${x} -1 ${x + s * 12} -6`, mix(tint(wear.legsC), SH, 0.4), 1.2, 0.5) : '') }; });
    const soles = [-1, 1].map((s) => { const x = s * (17.5 + bw * 0.7); return { d: sm([[x - 9, -7.6], [x - 6.6, -15], [x, -17.6], [x + 6.6, -15], [x + 9, -7.6], [x + 6, 0.4], [x, 1.8], [x - 6, 0.4]]), c: K.base, fade: [x, -21, x, -12], inner: tip(X, x, -7, 11) + soft(x, -5, 4.6, 3.8, '#DE8F88', 0.95, 0.78) + [-5, 0, 5].map((a) => soft(x + a, -11.4 - (a ? 0 : 1.6), 2, 2.2, '#DE8F88', 0.95, 0.78)).join('') + soleOf(X, x) }; });
    const all = [...knees, ...(skirt ? [skirt] : []), ...soles];
    back += outline(all); front += fill(all, { under: [{ d: sm(mir(half.map(([x, y]) => [x, y + dy]))) }] });
  }
  const layers = [
    ...(hasGear(wear, sit) ? [{ id: 'gear', back: '', front: move(0, dy, backOf(X)) }] : []),
    { id: 'tail', back: outline(tails), front: fill(tails) + (tails[0].after || '') },
    { id: 'body', back, front },
    // Avec une écharpe ou une tasse, la tête garde son contour devant ; sinon le menton se fond dans le cou.
    { id: 'head', back: near ? '' : move(0, HEAD_Y + dy, hp.back + outline(hp.parts)), front: move(0, HEAD_Y + dy, (near ? hp.back + outline(hp.parts) : '') + fill(hp.parts) + hp.face) },
  ];
  if (wave) { const a = arm(1, true); layers.push({ id: 'arm', back: move(0, dy, outline(a)), front: move(0, dy, fill(a, { under: parts })) }); }
  if (care < 0.4) layers.push({ id: 'hairballs', back: '', front: hairball(-36 - bw, 2.6, 4.8, K.base) + hairball(-25.5 - bw, 5, 3.2, K.base) });
  return layers;
}

// turn : la tête tournée vers la droite (les traits et les motifs glissent, la silhouette reste).
function headParts(X) {
  const { G } = X, short = G.ear[0]; // ses oreilles poussent avec lui
  const { K, pattern, eyes, eye, ears, hair, W, care, mood, wear, fur, tint, spots, turn = 0 } = X, ck = W * 2.3, T = pattern === 'tigre', parts = [];
  const flat = mood === 'low', big = ears === 'grandes' ? 1 : 0, lynx = ears === 'lynx';
  const ear = (s) => {
    const c = pattern === 'calico' || pattern === 'ecaille' ? (s < 0 ? K.mark : K.mark2) : pattern === 'siamois' ? K.mark : K.base;
    if (ears === 'pliees') return { d: sm([[s * 32, -112], [s * 34, -124], [s * 27, -134], [s * 15, -134], [s * 7, -122], [s * 18, -110]]), c };
    const t = ears === 'rondes' ? [[s * 35, -104], [s * 37.5, -126], [s * 31, -139], [s * 20, -138], [s * 7, -122]] : [[s * 31, -106], [s * (35.6 + big * 3), -124 - big * 2], [s * (38 + big * 4), -144 - big * 8], [s * (35 + big * 4), -147 - big * 8], [s * (21 + big), -138 - big * 3], [s * 6, -125]].map((p) => (short === 1 ? p : [p[0], Math.min(p[1], -118) === p[1] ? r1(-118 + (p[1] + 118) * short) : p[1]]));
    // l'intérieur de l'oreille : la même forme, réduite, plus sombre au fond
    // las, il baisse les oreilles : elles tournent vers l'extérieur autour de leur base
    const droop = flat ? s * 0.3 : 0, rot = ([x, y]) => { const ox = s * 19, oy = -106, c = Math.cos(droop), n = Math.sin(droop); return [r1(ox + (x - ox) * c - (y - oy) * n), r1(oy + (x - ox) * n + (y - oy) * c)]; };
    const cx = s * 27, cy = -121, inn = t.map(([x, y]) => [cx + (x - cx) * 0.6, cy + (y - cy) * 0.66]);
    const turnIn = (inner) => (droop ? `<g transform="rotate(${r1((droop * 180) / Math.PI)} ${s * 19} -106)">${inner}</g>` : inner); // le dedans et les touffes tournent avec
    if (droop) t.splice(0, t.length, ...t.map(rot));
    return { d: sm([...t, [s * 18, -104]], {}), c, inner: turnIn(P(sm([...inn, [s * 20, -108]]), mix(tint('#E3A196'), c, 0.12)) + soft(s * 24, -113, 13, 12, SH, 0.45, 0.1) + (hair || lynx ? P(`M${s * 19} -121 Q${s * 23} -131 ${s * 30} -135.5 Q${s * 27.5} -130 ${s * 33} -130.5 Q${s * 30} -125 ${s * 34.5} -122.5 L${s * 30} -110 Z`, K.pale, 0.8) : '')) };
  };
  // Sous un chapeau, les oreilles sont cachées, pliées sur le côté, ou passent par deux trous (voir EARS).
  const rule = EARS[wear.hat] || 'show', back = [];
  const folded = (s) => ({ d: sm([[s * 27, -117], [s * 38, -123], [s * 49, -121], [s * 46, -112], [s * 33, -106]]), c: pattern === 'siamois' ? K.mark : K.base, inner: P(sm([[s * 34, -117], [s * 44, -119], [s * 42, -114], [s * 35, -112]]), mix(tint('#E3A196'), K.base, 0.2)) });
  if (rule === 'fold') parts.push(folded(-1), folded(1));
  if (rule === 'show' || rule === 'holes') { if (lynx) for (const s of [-1, 1]) parts.push({ d: sm([[s * 31.5, -142], [s * 35, -150], [s * 40, -156], [s * 39.4, -148], [s * 38, -140]]), c: K.mark }); parts.push(ear(-1), ear(1)); }
  let q = '';
  if (pattern === 'calico') q += soft(-27, -119, 25, 22, K.mark, 1, 0.86) + soft(29, -117, 23, 24, K.mark2, 1, 0.86);
  if (pattern === 'ecaille') q += soft(-22, -118, 21, 18, K.mark, 0.95, 0.75) + soft(24, -108, 18, 20, K.mark2, 0.95, 0.75) + soft(-20, -84, 13, 9, K.mark2, 0.8, 0.6) + soft(3, -124, 9, 9, K.mark2, 0.8, 0.6);
  if (spots.includes('oeil')) q += soft(15.5, -101, 16, 17, K.mark, 1, 0.8);
  if (spots.includes('flamme')) q += P(sm([[0, -136], [4.5, -120], [6, -102], [9, -88], [-9, -88], [-6, -102], [-4.5, -120]]), K.pale);
  if (pattern === 'siamois') q += soft(0, -90, 32, 30, K.mark, 0.95, 0.3);
  if (pattern === 'bicolore') q += P(sm([[0, -126], [4, -110], [13, -98], [36 + ck, -87], [32, -64], [-32, -64], [-36 - ck, -87], [-13, -98], [-4, -110]]), K.pale);
  if (T) {
    q += stripe(0, -134, 0, -115, 4.6, K.mark, 0) + stripe(-9.5, -134, -7, -117, 4.2, K.mark, 1) + stripe(9.5, -134, 7, -117, 4.2, K.mark, -1);
    for (const s of [-1, 1]) q += stripe(s * (44 + ck), -97, s * 28, -93, 4.4, K.mark, 1) + stripe(s * (43 + ck), -87, s * 29, -86, 4, K.mark, 0);
  }
  if (pattern === 'tachete') for (const [x, y, r] of [[-9, -122, 3.2], [1, -125, 2.8], [10, -121, 3.2], [-33, -93, 3], [33, -92, 3.2], [-22, -115, 2.4], [23, -116, 2.6]]) q += P(blob(x, y, r, r * 0.8, { lumps: 4, seed: x + 50 }), K.mark, 0.75);
  if (care < 0.5) q += bald(24, -113, 5.5);
  if (spots.includes('joue')) q += P(blob(-25, -90, 5, 4.2, { lumps: 4, seed: 7 }), K.mark, 0.85);
  // museau et joues fondus dans la tête
  if (pattern !== 'siamois') q += soft(0, -83, 21, 13, pattern === 'uni' ? mix(K.base, '#FFF4DC', 0.34) : K.pale, 1, 0.45);
  if (care > 0.5) for (const s of [-1, 1]) q += soft(s * 25, -87, 8, 5.4, '#E8705F', 0.42, 0.15);
  parts.push({ d: sm(mir([[0, -135], [15 + ck * 0.3, -132.6], [28.5 + ck * 0.6, -123.5], [36.8 + ck * 0.9, -109], [39.6 + ck * 1.15, -94], [32 + ck * 1.15, -80.6 + W * 0.3], [17 + ck * 0.8, -73 + W * 0.5], [0, -70.6 + W * 0.7]]), { fur: fur * 0.85 }), c: K.base, inner: move(turn, 0, q) + soft(-13, -119, 23, 15, '#FFF0D0', 0.26, 0.05) });

  const out = [];
  if (spots.includes('nez')) out.push(P(blob(6.5, -87, 2.2, 1.9, { lumps: 3, seed: 4 }), K.mark, 0.9));
  if (flat) out.push(P('M-2.3 -82.6 Q0 -84 2.3 -82.6 Q3 -78.2 0 -77.8 Q-3 -78.2 -2.3 -82.6 Z', '#8C3B3B') + P('M-1.4 -79.4 Q0 -80.6 1.4 -79.4 Q0 -77.8 -1.4 -79.4 Z', '#E39A93'));
  if (mood === 'happy') out.push(P('M-3.6 -82.8 Q0 -75 3.6 -82.8 Z', '#8C3B3B') + P('M-1.8 -80.2 Q0 -77 1.8 -80.2 Z', '#E39A93'));
  out.push(S(flat ? 'M0 -86 V-83.6 M-5 -84 Q-2.6 -81.8 0 -83.6 Q2.6 -81.8 5 -84' : 'M0 -86 V-83 M-7.6 -84.4 Q-4.6 -80.4 0 -83 Q4.6 -80.4 7.6 -84.4', pattern === 'siamois' ? '#150C0C' : LINE, 1.3, 0.9));
  out.push(P('M-3.8 -90.4 Q0 -92.2 3.8 -90.4 Q3 -86.8 0 -85.8 Q-3 -86.8 -3.8 -90.4 Z', tint(K.nose)) + soft(-1.2, -90, 1.6, 0.9, '#FFFFFF', 0.5, 0.2));
  for (const s of [-1, 1]) { const dr = flat ? 5 : 0; out.push(S(`M${s * 20} -87 Q${s * 33} -91 ${s * (47 + ck)} ${-90 + dr} M${s * 20} -84 Q${s * 33} -84.5 ${s * (48 + ck)} ${-82 + dr} M${s * 19} -81.5 Q${s * 31} -79 ${s * (44 + ck)} ${-74.5 + dr}`, PAPER, 0.8, 0.7)); }
  const E = (s, c) => {
    const x = s * 15.8, y = -100.5, nar = turn && s > 0 ? 0.9 : 1; // nar : œil du côté qui fuit
    if (mood === 'closed' || X.blink) return S(`M${x - 6.5} ${y} Q${x} ${y + 5.4} ${x + 6.5} ${y}`, LINE, 1.9, 0.95);
    const D = eye === 'amande' ? sm([[x - s * 8, y + 1.2], [x - s * 4.6, y - 5.4], [x + s * 1.4, y - 7.2], [x + s * 8.8, y - 1.8], [x + s * 4.6, y + 5], [x - s * 3, y + 6]]) : `M${r1(x - 8.3 * nar)} ${y} a${r1(8.3 * nar)} 9.5 0 1 0 ${r1(16.6 * nar)} 0 a${r1(8.3 * nar)} 9.5 0 1 0 ${r1(-16.6 * nar)} 0Z`;
    const i = nid(), pr = eye === 'amande' ? [4.1, 6] : [r1(5.2 * nar), 7.1], C = (a, b, rx, ry, f, op = 1) => `<ellipse cx="${a}" cy="${b}" rx="${rx}" ry="${ry}" fill="${f}" opacity="${op}"/>`;
    return `<clipPath id="${i}"><path d="${D}"/></clipPath>` + P(D, c) + `<g clip-path="url(#${i})">` + soft(x, y + 6.4, 8.4, 6.6, mix(c, '#FFF4C8', 0.62), 0.95, 0.2) + S(D, mix(c, '#201418', 0.6), 3, 0.55) + C(x - s * 0.6, y, pr[0], pr[1], '#170E10') + C(x - 2.8, y - 3.6, 2.5, 2.9, '#FFFDF5') + C(x + 2.5, y + 3.4, 1.3, 1.4, '#FFFDF5', 0.85) + soft(x, y - 10, 11, 6, '#170E10', 0.6, 0.2)
      + (eye === 'endormis' && !flat ? P(`M${x - 11} ${y - 12} H${x + 11} V${y - 1.6} Q${x} ${y - 8.4} ${x - 11} ${y - 1.6} Z`, mix(K.base, SH, 0.1)) + S(`M${x - 8} ${y - 3.3} Q${x} ${y - 7} ${x + 8} ${y - 3.3}`, LINE, 1.3, 0.85) : '') + (flat ? P(`M${x - 11} ${y - 12} H${x + 11} V${y + 3} Q${x} ${y - 4.4} ${x - 11} ${y + 3} Z`, mix(K.base, SH, 0.1)) + S(`M${x - 8} ${y + 0.8} Q${x} ${y - 2.6} ${x + 8} ${y + 0.8}`, LINE, 1.4, 0.9) : '') + '</g>' + S(D, LINE, 1.3, 0.95) + (eye === 'amande' ? '' : S(`M${r1(x - 8.2 * nar)} ${y - 1.6} Q${r1(x - 7 * nar)} ${y - 9.6} ${x} ${y - 9.7} Q${r1(x + 7 * nar)} ${y - 9.6} ${r1(x + 8.2 * nar)} ${y - 1.6}`, LINE, 2.1, 0.95)) + (care < 0.5 ? S(`M${x - 5} ${y + 11} q5 2.4 10 0`, LINE, 0.9, 0.3) : '');
  };
  // ses yeux, plus grands quand il est petit : la même forme et les mêmes paupières, à une autre taille
  const eyed = (s, c) => (G === BASE ? E(s, c) : `<g transform="translate(${r1(s * (15.8 + G.eyeAt[0]))} ${r1(-100.5 - G.eyeAt[1])}) scale(${G.eye}) translate(${-s * 15.8} 100.5)">${E(s, c)}</g>`);
  out.push(eyed(-1, eyes[0]), eyed(1, eyes[1]));
  if (care < 0.5) out.push(soft(-23, -80, 3, 2.8, '#C2564C', 1, 0.6) + soft(-23.5, -80.8, 1.1, 1, '#F3E2C6', 1, 0.6) + S('M14 -75 q4 -3 8 0 t8 0 M16 -69 q4 -3 8 0 t8 0', '#A8B45C', 1.7, 0.8));
  const frame = wear.glasses && own('glasses', X); if (frame) out.push(frame);
  if (wear.glasses && !frame) { const g = tint(wear.glasses); out.push([-1, 1].map((s) => `<circle cx="${s * 15.5}" cy="-100.5" r="12.6" fill="#FFF" fill-opacity=".1" stroke="${LINE}" stroke-width="2.8"/><circle cx="${s * 15.5}" cy="-100.5" r="12.6" fill="none" stroke="${g}" stroke-width="1.6"/>`).join('') + S('M-3.2 -101.5 Q0 -103.6 3.2 -101.5 M-28 -102.5 L-37 -105 M28 -102.5 L37 -105', g, 1.8)); }
  const features = out.length; // au-delà : le chapeau, qui suit la tête et non le visage
  const hat = (pp) => out.push(body(pp, { light: [-34, 40] }));
  // Un chapeau à bord : le bord entier passe derrière les oreilles et la tête (calque arrière),
  // puis sa moitié avant (sous cy) et la calotte repassent devant (calque avant). Les oreilles sortent entre les deux.
  const brim = (b, cy, crown) => {
    back.push(body([b], { light: [-34, 40] }));
    const i = nid();
    out.push(`<clipPath id="${i}"><path d="M-90 ${cy} H90 V-40 H-90Z"/></clipPath><g clip-path="url(#${i})">${body([b], { light: [-34, 40] })}</g>`);
    hat(crown);
  };
  // Une capuche : la tête couverte, le visage dans l'ouverture.
  const hood = (c, more = '') => {
    const d = sm(mir([[0, -144], [19 + ck * 0.3, -141], [34 + ck * 0.6, -131], [44 + ck * 0.9, -112], [47 + ck * 1.15, -92], [41 + ck * 1.15, -76], [24, -70], [0, -68]])), hole = `M${-29 - ck * 0.6} -98 a${29 + ck * 0.6} 25 0 1 0 ${58 + ck * 1.2} 0 a${29 + ck * 0.6} 25 0 1 0 ${-58 - ck * 1.2} 0Z`, i = nid();
    out.push(S(d, LINE, 2.6) + S(hole, LINE, 2) + `<path d="${d} ${hole}" fill="${c}" fill-rule="evenodd"/><clipPath id="${i}"><path d="${d} ${hole}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${i})">${soft(-18, -128, 24, 14, '#FFF0D0', 0.3, 0.1)}${soft(26, -84, 18, 20, SH, 0.25, 0.1)}</g>` + more);
  };
  own('hat', X, { put: hat, brim, ink: (s) => out.push(s) });
  if (wear.hat === 'bonnet') {
    const c = tint(wear.hatC || '#A8433A'), e = tint('#EADBC0');
    let rib = ''; for (let x = -26; x <= 26; x += 5) rib += `M${x} -122 Q${x * 0.9} -142 ${x * 0.5} -154 `;
    hat([{ d: blob(0, -157, 6.8, 6.4, { lumps: 9, depth: 0.1 }), c: e }, { d: sm(mir([[0, -153.5], [14, -150], [25, -138], [29, -122], [0, -122]])), c, inner: S(rib, '#000', 1, 0.16) }, { d: sm(mir([[0, -132], [20, -129.5], [31, -123], [30, -115.5], [18, -119.5], [0, -122.5]])), c: e }]);
  }
  if (wear.hat === 'paille') {
    const c = tint(wear.hatC || '#DDB970');
    brim({ d: sm(mir([[0, -132], [26, -129], [43, -119.5], [22, -118], [0, -120.5]])), c, inner: S('M-42 -122 Q0 -131 42 -122', '#8A6A30', 0.8, 0.4) }, -125, [{ d: sm(mir([[0, -151], [13, -149], [20, -139], [21.5, -127], [0, -128.5]])), c, inner: P('M-30 -136 Q0 -139 30 -136 V-126 Q0 -129 -30 -126Z', tint(wear.hatC2 || '#8E3434')) }]);
  }
  if (wear.hat === 'beret') {
    const c = tint(wear.hatC || '#3B5079');
    out.push(S('M-2 -143 q1 -5 4 -6', LINE, 4.4), S('M-2 -143 q1 -5 4 -6', c, 2.4));
    hat([{ d: sm([[-28, -121], [-34, -133], [-17, -145], [9, -145], [30, -136], [29, -123], [12, -126], [-8, -126]]), c }]);
  }
  if (wear.hat === 'bandeau') hat([{ d: sm(mir([[0, -129], [18, -127], [33.5 + ck * 0.7, -119], [36 + ck * 0.9, -111.5], [19, -118.6], [0, -121]])), c: tint(wear.hatC || '#A8433A'), inner: S('M-40 -114 Q0 -133 40 -114', tint('#F3E6C8'), 2, 0.9) }]);
  if (wear.hat === 'couronne') hat([{ d: 'M-17 -131 L-21 -150 L-10.5 -141 L0 -155 L10.5 -141 L21 -150 L17 -131 Q0 -126 -17 -131Z', c: tint('#E0B23E'), inner: S('M-20 -134 Q0 -129 20 -134', tint('#A97F12'), 1.4, 0.7) + [[-10, '#A8433A'], [0, '#3F7A78'], [10, '#A8433A']].map(([x, c]) => soft(x, x ? -137.4 : -138.6, 2.6, 2.9, tint(c), 1, 0.85)).join('') }]);
  if (wear.hat === 'diplome') {
    const c = tint('#2B2F3E');
    hat([{ d: sm(mir([[0, -146], [16, -142], [22, -129], [0, -126.5]])), c }, { d: 'M0 -161 L32 -149.5 L0 -138 L-32 -149.5Z', c: mix(c, '#FFF0D0', 0.08) }]);
    out.push(S('M0 -149.5 L24 -146 V-133', LINE, 3), S('M0 -149.5 L24 -146 V-133', tint('#D9B05A'), 1.6), P('M21.6 -134 h4.8 l1 8 h-6.8Z', tint('#D9B05A')));
  }
  if (wear.hat === 'casquette') {
    const c = tint(wear.hatC || '#A8433A');
    hat([{ d: sm(mir([[0, -152], [17, -149], [27, -139], [30, -124], [0, -122]])), c, inner: S('M0 -152 V-124 M-15 -149 Q-18 -136 -16 -124 M15 -149 Q18 -136 16 -124', mix(c, SH, 0.35), 1, 0.6) + soft(0, -152, 3, 2, mix(c, SH, 0.3), 1, 0.6) }, { d: sm([[-30, -126], [0, -122], [30, -126], [38, -117], [0, -112], [-38, -117]]), c: mix(c, SH, 0.18) }]);
  }
  if (wear.hat === 'bob') { const c = tint(wear.hatC || '#E3BE86'); brim({ d: sm(mir([[0, -150], [16, -148], [25, -136], [27, -126], [0, -125]])), c }, -121, [{ d: sm(mir([[0, -131], [27, -128], [44, -114], [36, -110], [0, -118]])), c, inner: S('M-40 -116 Q0 -127 40 -116', mix(c, SH, 0.3), 0.9, 0.6) + S('M-27 -128 Q0 -133 27 -128', mix(c, SH, 0.3), 2.2, 0.5) }]); }
  if (wear.hat === 'melon') { const c = tint(wear.hatC || '#2E2A2A'); brim({ d: sm(mir([[0, -127], [26, -126], [37, -121], [30, -117], [0, -120]])), c }, -123, [{ d: sm(mir([[0, -156], [13, -154], [21, -144], [23, -127], [0, -126]])), c, inner: P('M-24 -134 Q0 -137 24 -134 V-128 Q0 -131 -24 -128Z', tint('#6E2E2A')) + soft(-8, -148, 6, 4, '#FFFFFF', 0.25, 0.1) }]); }
  if (wear.hat === 'hautforme') { const c = tint(wear.hatC || '#2B2F3E'); brim({ d: sm(mir([[0, -133], [20, -132], [24, -128], [0, -129]])), c }, -130.5, [{ d: 'M-12 -131 L-14 -163 Q0 -166 14 -163 L12 -131Z', c, inner: P('M-14 -142 H14 V-136 H-14Z', tint('#A8433A')) + soft(-6, -156, 3, 8, '#FFFFFF', 0.2, 0.1) }]); }
  if (wear.hat === 'antennes') {
    const c = tint(wear.hatC || '#2A2622');
    for (const s of [-1, 1]) out.push(S(`M${s * 10} -131 Q${s * 16} -150 ${s * 24} -158`, LINE, 4), S(`M${s * 10} -131 Q${s * 16} -150 ${s * 24} -158`, c, 2.2));
    hat([{ d: sm(mir([[0, -137], [18, -134], [31, -125], [32, -119], [18, -128], [0, -130]])), c }, ...[-1, 1].map((s) => ({ d: blob(s * 24, -159, 4.6, 4.6, { lumps: 3, depth: 0 }), c: tint('#F2C230') }))]);
  }
  if (wear.hat === 'grenouille') hood(tint(wear.hatC || HOOD[wear.hat]), [-1, 1].map((s) => S(blob(s * 17, -142, 10, 9.5, { lumps: 3, depth: 0 }), LINE, 2.4) + P(blob(s * 17, -142, 10, 9.5, { lumps: 3, depth: 0 }), tint(wear.hatC || HOOD[wear.hat])) + `<circle cx="${s * 17}" cy="-143" r="6.4" fill="#F7F5EE"/><circle cx="${s * 17 + s}" cy="-142" r="3.6" fill="#1E1A18"/><circle cx="${s * 17 - 1}" cy="-145" r="1.3" fill="#FFF"/>`).join('') + S('M-14 -73 Q0 -66 14 -73', mix(tint(wear.hatC || HOOD[wear.hat]), SH, 0.4), 1.4, 0.6));
  if (wear.hat === 'dino') {
    const sp = tint('#E8964A'); let d = '';
    for (const a of [-1.15, -0.62, -0.1, 0.42, 0.95]) { const x = Math.sin(a) * 40, y = -100 - Math.cos(a) * 44, nx = Math.sin(a), ny = -Math.cos(a); d += `M${r1(x - ny * 7)} ${r1(y + nx * 7)} L${r1(x + nx * 13)} ${r1(y + ny * 13)} L${r1(x + ny * 7)} ${r1(y - nx * 7)}Z`; }
    out.push(S(d, LINE, 2.4), P(d, sp));
    let teeth = ''; for (let i = -3; i <= 3; i++) { const x = i * 8, y = -122 + Math.abs(i) * 1.6 + (Math.abs(i) > 2 ? 3 : 0); teeth += `M${x - 3.4} ${y} L${x} ${y + 6} L${x + 3.4} ${y}Z`; }
    hood(tint(wear.hatC || HOOD[wear.hat]), S(teeth, LINE, 1.4) + P(teeth, '#F7F5EE'));
  }
  if (wear.hat === 'licorne') {
    const mane = [[30, -136], [39, -124], [45, -110], [47, -96]].map(([x, y], i) => S(blob(x + ck, y, 8, 7, { lumps: 4, depth: 0.2, seed: i }), LINE, 2) + P(blob(x + ck, y, 8, 7, { lumps: 4, depth: 0.2, seed: i }), tint(RAINBOW[i]))).join('');
    const ear2 = [-1, 1].map((s) => { const d = `M${s * 18} -137 L${s * 28} -158 L${s * 34} -131Z`; return S(d, LINE, 2.4) + P(d, tint(wear.hatC || HOOD[wear.hat])) + P(`M${s * 22} -137 L${s * 28} -152 L${s * 31} -134Z`, tint('#F2C6CC')); }).join('');
    hood(tint(wear.hatC || HOOD[wear.hat]), ear2 + mane + S('M-6 -142 L0 -176 L6 -142Z', LINE, 2.6) + P('M-6 -142 L0 -176 L6 -142Z', tint('#E8C25A')) + S('M-5 -150 L4 -154 M-4 -158 L3 -162 M-2 -166 L2 -168', tint('#B8902A'), 1.4));
  }
  if (wear.hat === 'heaume') {
    const c = tint(wear.hatC || '#B8BEC6');
    hood(c, S('M-29 -122 Q0 -132 29 -122', mix(c, SH, 0.4), 2.4, 0.7) + P('M-30 -126 Q0 -138 30 -126 L28 -120 Q0 -130 -28 -120Z', mix(c, '#FFFFFF', 0.25)) + S(blob(0, -152, 8, 9, { lumps: 5, depth: 0.2 }), LINE, 2.4) + P(blob(0, -152, 8, 9, { lumps: 5, depth: 0.2 }), tint('#A8433A')) + [-1, 1].map((s) => `<circle cx="${s * 40}" cy="-100" r="2" fill="${mix(c, SH, 0.4)}"/>`).join(''));
  }
  if (wear.hat === 'bulle') {
    out.push(`<circle cx="0" cy="-104" r="67" fill="#CFE8F2" fill-opacity=".16" stroke="${LINE}" stroke-width="4.4"/><circle cx="0" cy="-104" r="67" fill="none" stroke="${tint('#F4F6F8')}" stroke-width="2.4"/>` + S('M-46 -146 Q-28 -166 -2 -169', '#FFFFFF', 3, 0.6) + S('M-44 -122 Q-46 -128 -43 -134', '#FFFFFF', 2, 0.5));
  }
  if (wear.hat === 'fleurs') {
    const at = [[-28, -122, '#EFC4CB'], [-16, -129.6, '#F6EAD2'], [-1, -133, '#E0905F'], [14, -130.4, '#F6EAD2'], [27, -123, '#EFC4CB']];
    out.push(S('M-34 -117 Q0 -146 34 -117', LINE, 5), S('M-34 -117 Q0 -146 34 -117', tint('#5F8C60'), 3));
    hat(at.map(([x, y, c], i) => ({ d: blob(x, y, 6.6, 6.2, { lumps: 5, depth: 0.22, seed: i + 2 }), c: tint(c), inner: soft(x, y, 2.6, 2.4, tint('#D9A233'), 1, 0.7) })));
  }
  return { parts, back: back.join(''), face: move(turn, 0, out.slice(0, features).join('')) + out.slice(features).join('') };
}

// La marche, de trois quarts vers la droite. step : 0 à 1 pour un pas complet (deux appuis).
// Chaque jambe a une hanche, un genou et une cheville : le genou plie vers l'avant, le pied se lève au retour.
function walk(X, step) {
  const { K, W, bw, T, coat, wear, tint, care } = X, pull = LONG[wear.top];
  const dark = (c) => mix(c, SH, 0.24), sway = Math.sin(step * 2 * Math.PI), bob = -1.4 * Math.abs(Math.cos(step * 2 * Math.PI));
  const FX = { ...X, K: { ...K, base: dark(K.base), mark: dark(K.mark), pale: dark(K.pale) } };
  const leg = (Y, phase, hx) => {
    const p = ((phase % 1) + 1) % 1, st = p < 0.5, k = st ? p * 2 : (p - 0.5) * 2, e = st ? k : k * k * (3 - 2 * k);
    const fx = hx + (st ? 14 - 28 * k : -14 + 28 * e), lift = st ? 0 : 9 * Math.sin(Math.PI * k), H = [hx, -40], A = [fx - 2 - (st ? 0 : 6 * Math.sin(Math.PI * k)), -8 - lift];
    const dx = A[0] - H[0], dy = A[1] - H[1], L = Math.hypot(dx, dy), D = Math.min(33.6, L), h = Math.sqrt(Math.max(0, 16.8 ** 2 - (D / 2) ** 2));
    const N = [(H[0] + A[0]) / 2 + (dy / L) * h * 0.75, (H[1] + A[1]) / 2 - (dx / L) * h * 0.75], f = 1 + W * 0.09;
    const tilt = st ? (k > 0.8 ? (k - 0.8) * 70 : 0) : 30 * Math.sin(Math.PI * Math.min(1, k * 1.15)) - (k > 0.85 ? 8 : 0), rot = ([x, y]) => { const a = (tilt * Math.PI) / 180; return [A[0] + x * Math.cos(a) - y * Math.sin(a), A[1] + x * Math.sin(a) + y * Math.cos(a)]; };
    // d'un seul tenant : hanche, genou, cheville, puis la patte en coin
    const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, u1 = n(H, N), u2 = n(N, A), m = [(u1[0] + u2[0]) / 2, (u1[1] + u2[1]) / 2];
    const F = (Q, v, w) => [Q[0] + v[0] * w * f, Q[1] + v[1] * w * f];
    const pts = [F(H, u1, 9.6), F(N, m, 7.6), F(A, u2, 5.6), rot([10, 2.4]), rot([13.6, 6.6]), rot([10.6, 9.2]), rot([1, 9.6]), rot([-7, 8.8]), rot([-8, 4]), F(A, u2, -6), F(N, m, -6.6), F(H, u1, -10.4)];
    const toe = rot([9, 8.4]), pad = rot([3, 5]);
    // le pantalon suit hanche, genou, cheville ; la chaussure suit le pied
    const far = Y !== X, dim = (c) => (far ? mix(c, SH, 0.24) : c);
    const pants = wear.legs && wear.legs !== 'jupe' ? (() => { const g = along([[H[0], -46], H, N, A], 0, wear.legs === 'short' ? 0.5 : wear.legs === 'knickers' ? 0.72 : 0.94); return (wear.legs === 'knickers' ? band(along([H, N, A], 0.5, 1).d, dim(tint(wear.legsC2)), 24) : '') + band(g.d, dim(tint(wear.legsC)), 30) + cuff(g.end, g.dir, mix(dim(tint(wear.legsC)), SH, 0.35), 2.2); })() : '';
    const shoe = wear.feet ? (() => { const c = dim(tint(wear.feetC)), sole = wear.feet === 'baskets' ? dim(tint('#F4F1EA')) : mix(c, SH, 0.4), up = wear.feet === 'bottes' ? 16 : 6, a = [A[0] - Math.sin((tilt * Math.PI) / 180) * up, A[1] - up]; return band(`M${r1(a[0])} ${r1(a[1])} L${r1(A[0])} ${r1(A[1])} L${r1(toe[0])} ${r1(toe[1] - 3)}`, c, 24, 'round') + band(`M${r1(rot([-8, 9])[0])} ${r1(rot([-8, 9])[1])} L${r1(rot([12, 9])[0])} ${r1(rot([12, 9])[1])}`, sole, 4); })() : '';
    return [{ d: sm(pts, { fur: coat * 0.4 }), c: Y.K.base, fade: [H[0], -36, H[0], -20], inner: tip(Y, pad[0], pad[1], 12) + (T ? stripe(N[0] - 12, N[1] - 2, N[0] + 2, N[1] - 1, 4, Y.K.mark, 0) + stripe(A[0] - 11, A[1] - 6, A[0] + 1, A[1] - 5, 3.8, Y.K.mark, 0) : '') + S(`M${r1(toe[0])} ${r1(toe[1])} l-.4 -3.2 M${r1(toe[0] - 4)} ${r1(toe[1] + 0.4)} l-.4 -3.2`, LINE, 1, 0.55) + pants + shoe }, ...cut('shoeStep', X, rot, dim, { N, A }), ...cut('stepCut', X, { H, N, A, F, u1, m, u2 }, dim)];
  };
  const arm = (Y, a, sx) => {
    const g = (v) => (v * Math.PI) / 180, E = [sx + Math.sin(g(a - 6)) * 16, -81 + Math.cos(g(a - 6)) * 16], Hd = [E[0] + Math.sin(g(a + 24)) * 15, E[1] + Math.cos(g(a + 24)) * 15];
    const sp = [[sx, -83], [sx + (E[0] - sx) * 0.5 - 0.6, -83 + (E[1] + 83) * 0.5], E, Hd], fade = [sx, -74, sx + (Hd[0] - sx) * 0.4, -58];
    const Z = Y === FX ? { ...X, tint: (c) => dark(tint(c)) } : X, sl = wear.top ? sleeve(Z, sp) : '';
    return [{ d: sm(taper(sp, (t) => 12 + 1.2 * t * t), { fur: coat * 0.4 }), c: Y.K.base, fade, inner: tip(Y, Hd[0], Hd[1] + 1, 10) + (T && !pull ? stripe(E[0] - 9, E[1] - 5, E[0] + 3, E[1] - 4, 4, Y.K.mark, 0) + stripe(Hd[0] - 10, Hd[1] - 6, Hd[0] + 1, Hd[1] - 6, 3.8, Y.K.mark, 0) : '') + sl + chin(X, 4) }, ...cut('armCut', Z, sp, fade, () => chin(X, 4))];
  };
  const tl = X.tail === 'courte' ? [[-8, -40], [-24 - bw * 0.4, -42], [-33 - bw * 0.4, -50 - sway * 2]] : [[-6, -37], [-24 - bw * 0.5, -29], [-39 - bw * 0.5, -34], [-46 - bw * 0.5, -50], [-43 - bw * 0.5 + sway * 3, -65], [-49 - bw * 0.5 + sway * 6, -78]];
  const tails = [tailPart(X, tl)], far = [...arm(FX, sway * 26, 9), ...leg(FX, step + 0.5, 4)], thigh = leg(X, step, 0), arms = arm(X, -sway * 26, -3);
  const main = [{ d: sm([[2, -95], [12, -90], [18 + bw * 0.5, -78], [20 + bw * 0.95, -62], [21.5 + bw * 1.15, -47], [18 + bw * 0.9, -35 + W], [6, -30 + W * 1.6], [-8 - bw * 0.3, -31 + W], [-16.5 - bw * 0.6, -39], [-16.5 - bw * 0.55, -52], [-14 - bw * 0.35, -68], [-12, -82], [-6, -92]], { fur: coat * 0.8 }), c: K.base, inner: move(2, 0, torsoMarks(X, 9.5, 0.86, 0.56)) + waistOf(X, -43 + W, 9) + topOf(X, -40 + W, 9) + chin(X, 4) }], over = cut('topCut', X, { side: true, cx: 9, chin: () => chin(X, 4) }), out = own('outer', wear), skirt = own('skirt', X, { cx: 2 });
  main.push(...(out ? [] : over), ...(skirt ? [skirt] : []), ...(out ? over : []));
  const hp = headParts({ ...X, turn: 5 }), hx = 4, scarf = !!hasNeck(wear);
  return [
    ...(hasGear(wear) ? [{ id: 'gear', back: '', front: move(0, bob, backOf(X, 1)) }] : []),
    { id: 'tail', back: outline(tails), front: fill(tails) + (tails[0].after || '') },
    { id: 'far', back: outline(far), front: fill(far) },
    { id: 'body', back: move(0, bob, outline([...main, ...arms])) + outline(thigh), front: fill(thigh, { under: far }) + move(0, bob, fill([...main, ...arms])) }, // la jambe reste au sol pendant que le buste monte et descend
    { id: 'worn', back: '', front: move(0, bob, bagOf(X, 6)) + (scarf ? move(0, bob, neckOf(X, hx)) : '') },
    { id: 'head', back: scarf ? '' : move(hx, HEAD_Y + bob, hp.back + outline(hp.parts)), front: (scarf ? move(hx, HEAD_Y + bob, hp.back + outline(hp.parts)) : '') + move(hx, HEAD_Y + bob, fill(hp.parts) + hp.face) },
    ...(care < 0.4 ? [{ id: 'hairballs', back: '', front: hairball(-40 - bw, 3, 4.6, K.base) }] : []),
  ];
}

function sleep(X) {
  const { K, pattern, W, T, coat, wear, tint } = X, up = W * 3;
  // habillé : le haut côté tête (à gauche), le bas côté queue ; un costume couvre tout
  const gown = skirtOf(wear) && skirtOf(wear) !== 'jupe', cloth = (gown ? P('M-60 -60 H60 V10 H-60Z', tint(wear.top === 'bal' ? wear.topC2 : wear.topC)) + (wear.top === 'bal' ? P('M-60 -60 H-6 V10 H-60Z', tint(wear.topC)) : '') + S('M-6 -60 V10', mix(tint(wear.topC2 || wear.topC), SH, 0.2), 3, 0.9)
    : wear.suit && wear.top === 'suit' ? P('M-60 -60 H60 V10 H-60Z', tint(wear.topC)) + (wear.stripes ? P('M-14 -60 h8 v70 h-8Z M8 -60 h8 v70 h-8Z M30 -60 h8 v70 h-8Z', tint(wear.stripes)) : '') + (wear.belly ? soft(0, -6, 34, 10, tint(wear.belly), 1, 0.7) : '')
    : (wear.legs ? P('M14 -60 H60 V10 H14Z', tint(wear.legsC)) + S('M14 -60 V10', mix(tint(wear.legsC), SH, 0.4), 2.4, 0.8) : '') + (wear.top ? P('M-60 -60 H12 V10 H-60Z', tint(wear.topC)) + S('M12 -60 V10', mix(tint(wear.topC), SH, 0.4), 2.4, 0.8) : ''));
  const marks = T ? [[-4, -44], [9, -44], [22, -41], [34, -35]].map(([x, y]) => stripe(x, y - up, x + 3, y + 20, 5.4, K.mark, -2)).join('')
    : pattern === 'calico' ? soft(10, -34 - up, 18, 14, K.mark, 1, 0.86) + soft(36, -16, 14, 15, K.mark2, 1, 0.86)
      : pattern === 'ecaille' ? soft(4, -32 - up, 14, 11, K.mark, 0.9, 0.72) + soft(26, -26, 13, 11, K.mark2, 0.9, 0.72) + soft(-14, -14, 11, 8, K.mark2, 0.9, 0.72)
        : pattern === 'tachete' ? [[-4, -30], [8, -34], [20, -30], [30, -20], [14, -20]].map(([x, y]) => P(blob(x, y - up, 3.8, 3, { lumps: 4, seed: x + 60 }), K.mark, 0.75)).join('') : '';
  const b = body([
    { d: sm([[-40, -8], [-37, -26], [-18, -38 - up], [12, -40 - up], [36, -28 - up * 0.5], [44 + W, -10], [35, 0], [-30, 0]], { fur: coat * 0.8 }), c: K.base, inner: (pattern === 'uni' || T ? '' : soft(0, -4, 40, 12, K.pale, 0.8)) + marks + cloth },
    { ...tailPart({ ...X, noBend: 1 }, [[44, -15], [35, -5], [14, -3], [-8, -4.5]]), fade: [44, -22, 26, -4] },
  ], { light: [-40, 50] });
  const { G } = X, hk = r1((0.62 * (G.head[0] + G.head[1]) * 100) / 2) / 100; // (petit, sa grosse tête se pose un peu plus haut)
  const h = headParts({ ...X, mood: 'closed', wear: wear.hat === 'bulle' ? {} : { hat: wear.hat, hatC: wear.hatC, hatC2: wear.hatC2 }, fur: 0 }); // le casque d'astronaute s'ôte pour dormir
  return b + `<g transform="translate(-24 ${G === BASE ? -19 : r1(-19 - (hk - 0.62) * 26)}) rotate(-9) scale(${G === BASE ? '.62' : hk}) translate(0 98)">${h.back}${body(h.parts)}${h.face}</g>`;
}

const trim = (x) => x.replace(/-?\d*\.\d{3,}/g, (n) => String(Math.round(n * 100) / 100));
const wrap = (x, box) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${x}</svg>`;
const shadowOf = ({ weight = 0, pose }) => soft(2, 1, (pose === 'sit' ? 46 : 36) + weight * 5, 5.4, '#000000', 0.34, 0.35) + soft(0, 1, 27 + weight * 4, 2.8, '#000000', 0.4, 0.4);
// Le chat entier dans un seul dessin. Tous les contours d'abord, puis les remplissages.
// (son corps et sa tête, chacun à la mesure de son étape : sizesOf)
const r3 = (n) => Math.round(n * 1000) / 1000;
export function catInner(look, state = {}, fit = 'full') {
  const l = catLayers(look, state), z = sizesOf(state.stage, state.pose, fit); if (!z) return trim(l.map((x) => x.back).join('') + l.map((x) => x.front).join(''));
  const cx = state.pose === 'walk' ? 4 : 0, body = bodyAt(z), head = `<g transform="translate(${r1(cx * z.body[0])} ${r1(z.at)}) scale(${r3(z.head[0])} ${r3(z.head[1])}) translate(${-cx} ${-z.neck})">`, at = (x, k) => (x[k] ? (x.id === 'head' ? head : body) + x[k] + '</g>' : '');
  return trim(l.map((x) => at(x, 'back')).join('') + l.map((x) => at(x, 'front')).join(''));
}
const bodyAt = (z) => `<g transform="translate(0 ${r1(z.at - z.neck * z.body[1])}) scale(${r3(z.body[0])} ${r3(z.body[1])})">`;
export const catSvg = (look, state = {}, { box = BOX, shadow = true, fit = 'full' } = {}) => { const z = shadow && sizesOf(state.stage, state.pose, fit), under = shadow ? shadowOf(state) : ''; return wrap((z ? bodyAt(z) + under + '</g>' : under) + catInner(look, state, fit), box); };
