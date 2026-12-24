// Le chat au travail, pendant le pomodoro (et à sa table, dans la pièce) : un pupitre devant lui, ses deux pattes
// posées dessus, et ce qu'il fait. Module pur : du texte SVG dans le cadre du chat (draw.js BOX), à poser par-dessus
// le chat assis. Quatre images par activité : le stylo court, les touches s'allument, les pages tournent…
import { BOX, LINE, mix, P, S, sm, soft } from './draw.js';

export const WORKS = {
  ecrire: { label: 'Il écrit dans son carnet.' },
  pc: { label: 'Il tape à l’ordinateur.' },
  lire: { label: 'Il lit un gros livre.' },
  peindre: { label: 'Il peint une toile.' },
  jardiner: { label: 'Il arrose sa plante.' },
  coudre: { label: 'Il coud un petit cœur.' },
  ranger: { label: 'Il range ses jouets dans le coffre.' },
  cubes: { label: 'Il empile ses cubes.' },
  plier: { label: 'Il plie sa petite couverture.' },
  maquette: { label: 'Il construit une maquette de bateau.' },
};
export const WORK_IDS = Object.keys(WORKS);
export const FRAMES = 4;
// Ce qu'il fait à chaque âge (stages.js) : un chaton range ses jouets, un grand chat travaille à l'ordinateur.
export const WORKS_AT = {
  chaton: ['ranger', 'cubes', 'plier', 'peindre'],
  jeune: ['ecrire', 'lire', 'peindre', 'jardiner', 'coudre', 'maquette'],
  adulte: ['pc', 'lire'],
  boss: ['pc', 'lire'],
};
// Une nouvelle activité de son âge à chaque séance, jamais deux fois de suite la même.
export function nextWork(prev, age, rnd = Math.random) {
  const pool = WORKS_AT[age].filter((w) => w !== prev);
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}
export const workOf = (id) => (WORKS[id] ? id : 'ecrire');

const r1 = (n) => Math.round(n * 10) / 10;
const SH = '#2A1A22';
// Un objet : son contour d'abord, puis sa couleur (pas de couture visible).
const thing = (d, c, w = 2.4) => S(d, LINE, w) + P(d, c);
const rect = (x, y, w, h) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}Z`;
// Une patte posée, vue de dessus : un coussinet ovale et trois doigts.
function paw(x, y, fur, rot = 0) {
  const d = sm([[x - 9, y + 3], [x - 8, y - 5], [x - 3, y - 8.5], [x + 3, y - 8.5], [x + 8, y - 5], [x + 9, y + 3], [x + 4, y + 7], [x - 4, y + 7]]);
  const g = `<g transform="rotate(${rot} ${x} ${y})">`;
  return g + S(d, LINE, 2.6) + P(d, fur) + soft(x - 2, y - 3, 5, 3, '#FFFFFF', 0.25, 0.1) + S(`M${x - 3} ${y - 8} v3 M${x + 3} ${y - 8} v3`, mix(fur, SH, 0.45), 1, 0.6) + '</g>';
}
const dot = (x, y, r, c) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${c}"/>`;
const disc = (x, y, rx, ry = rx) => `M${r1(x - rx)} ${r1(y)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
// Les images de ses cubes, de son coffre, de sa couverture : au milieu, zéro.
const STAR = 'M' + Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 2.6 : 5.4; return `${r1(r * Math.sin(a))} ${r1(-r * Math.cos(a))}`; }).join('L') + 'Z';
const HEART = 'M0 5C-9 -1 -5 -7.5 0 -2.8C5 -7.5 9 -1 0 5Z', FISH = 'M-6 0Q-1.5 -5 3 -0.6L6.4 -3.6V3.6L3 0.6Q-1.5 5 -6 0Z', PAWS = disc(0, 1.6, 2.9, 2.4) + disc(-3.4, -2.2, 1.3) + disc(0, -3.4, 1.3) + disc(3.4, -2.2, 1.3);
const at = (x, y, rot, s) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${rot})">${s}</g>`;
const CUBES = [['#4C97A0', PAWS], ['#E3AE38', STAR], ['#C9503D', HEART], ['#6E9A5C', FISH]], cube = (i, x, y, rot = 0) => at(x, y, rot, thing(rect(-8, -8, 16, 16), CUBES[i][0]) + P('M-8 -8h16l-3 3h-10Z', '#FFFFFF', 0.22) + P(CUBES[i][1], '#FFF3DC'));
// Le pupitre : un plateau vu un peu d'en haut, qui cache le bas du chat assis.
const DESK = (wood) => thing('M-76 -26 L76 -26 L72 -36 L-72 -36Z', mix(wood, '#FFF1DC', 0.18)) + thing('M-76 -26 H76 V12 H-76Z', wood) + S('M-76 -22 H76', mix(wood, SH, 0.35), 1.6, 0.6) + soft(0, -2, 60, 10, SH, 0.18, 0.2);

// frame : 0 à 3 ; fur : la couleur du pelage ; desk : false dans la pièce (la table y est déjà).
// dy : décale le tout vers le bas (dans la pièce, pour poser la feuille sur la vraie table).
export function workParts(id, frame = 0, fur = '#D9874A', { desk = true, dy = 0 } = {}) {
  const f = ((frame % FRAMES) + FRAMES) % FRAMES, o = [];
  if (desk) o.push(DESK('#A8744A'));
  const k = id === 'pc' ? 'pc' : workOf(id);
  if (k === 'ecrire') {
    o.push(thing('M-30 -30 L26 -30 L22 -44 L-26 -44Z', '#F7F2E6', 2));
    let lines = ''; for (let i = 0; i <= f; i++) lines += `M-20 ${-41 + i * 3} h${i === f ? 10 + f * 5 : 36}`;
    o.push(S(lines, '#3B5079', 1.1, 0.8));
    const px = -12 + f * 7;
    o.push(paw(-30, -32, fur), S(`M${px} -40 L${px + 12} -62`, LINE, 4.4) + S(`M${px} -40 L${px + 12} -62`, '#C9A66B', 2.6) + P(`M${px - 1} -38.6 l1.8 -3.6 l1.4 1.2Z`, LINE), paw(px + 6, -42, fur, 10));
  }
  if (k === 'pc') {
    o.push(thing('M-30 -28 L30 -28 L27 -36 L-27 -36Z', '#B8BEC6', 2), thing(rect(-26, -72, 52, 38), '#9AA3AE'), soft(0, -54, 22, 14, '#FFFFFF', 0.25, 0.2), `<circle cx="0" cy="-54" r="4" fill="#DCE0E4"/>`);
    const up = [f % 2 ? -2.4 : 0, f % 2 ? 0 : -2.4];
    o.push(paw(-16, -30 + up[0], fur), paw(16, -30 + up[1], fur));
    o.push(soft(f % 2 ? 0 : -6, -76, 20, 4, '#BFE3F2', 0.35, 0.2)); // la lueur de l'écran, sur son visage
  }
  if (k === 'lire') {
    const turn = f === 3 ? 1 : 0;
    o.push(thing('M-36 -32 L0 -28 L36 -32 L36 -70 L0 -66 L-36 -70Z', '#8E3434'), P('M-34 -34 L0 -30 L34 -34 L34 -67 L0 -63 L-34 -67Z', '#7A2C2C'));
    o.push(S('M0 -28 V-66', LINE, 1.6, 0.7), S('M-28 -60 L-8 -58 M-28 -52 L-8 -50', '#E0B23E', 1.6, 0.8));
    if (turn) o.push(thing('M0 -30 Q14 -48 6 -66 L0 -66Z', '#F4EEDC', 1.6));
    o.push(paw(-36, -46 - (f % 2), fur, -20), paw(36, -46 - (f === 2 ? 1 : 0), fur, 20));
  }
  if (k === 'peindre') {
    o.push(S('M34 12 L44 -80 M66 12 L56 -80', LINE, 4) + S('M34 12 L44 -80 M66 12 L56 -80', '#8A5A3A', 2.4));
    o.push(thing(rect(28, -86, 44, 40), '#F7F2E6'));
    const strokes = ['M34 -54 Q44 -60 52 -56 Q60 -52 66 -58', 'M36 -70 Q46 -78 58 -72', 'M44 -64 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0'];
    const cols = ['#4F8A6A', '#4E8FB0', '#E0B23E'];
    strokes.slice(0, f).forEach((d, i) => o.push(S(d, cols[i], 3, 0.9)));
    const bx = 40 + (f % 2) * 10, by = -62 - (f === 2 ? 6 : 0);
    o.push(thing('M-38 -30 a14 6 0 1 0 28 0 a14 6 0 1 0 -28 0Z', '#F1EEE6', 2), `<circle cx="-30" cy="-31" r="2.6" fill="#4F8A6A"/><circle cx="-23" cy="-29" r="2.6" fill="#4E8FB0"/><circle cx="-16" cy="-31" r="2.6" fill="#E0B23E"/>`);
    o.push(S(`M${bx} ${by} L${bx - 22} ${by + 22}`, LINE, 4) + S(`M${bx} ${by} L${bx - 22} ${by + 22}`, '#C9A66B', 2.4) + P(`M${bx - 2} ${by + 2} l4 -5 l2 2Z`, cols[Math.max(0, f - 1)]), paw(bx - 18, by + 20, fur, 30), paw(-26, -34, fur));
  }
  if (k === 'jardiner') {
    o.push(thing('M10 -30 L40 -30 L44 -50 L6 -50Z', '#C26A44'), thing(rect(4, -54, 42, 5), '#D9874A', 2));
    const leaves = ['M25 -54 Q14 -64 12 -76 Q24 -70 25 -54Z', 'M25 -54 Q36 -66 40 -78 Q28 -72 25 -54Z', 'M25 -56 Q22 -74 26 -90 Q32 -74 25 -56Z', 'M25 -64 Q12 -80 10 -92 Q24 -84 26 -66Z'];
    leaves.slice(0, 2 + (f >= 2 ? 1 : 0) + (f === 3 ? 1 : 0)).forEach((d) => o.push(thing(d, '#5F9E5A', 1.8)));
    o.push(thing('M-48 -60 h26 l4 18 h-34Z', '#4E8FB0'), S('M-22 -56 L-4 -68', LINE, 5) + S('M-22 -56 L-4 -68', '#4E8FB0', 3), S('M-48 -56 q-10 6 -2 14', LINE, 2.4));
    if (f % 2 === 0) o.push(`<circle cx="2" cy="-64" r="1.6" fill="#7FB6DA"/><circle cx="6" cy="-58" r="1.6" fill="#7FB6DA"/><circle cx="10" cy="-62" r="1.4" fill="#7FB6DA"/>`);
    else o.push(`<circle cx="4" cy="-60" r="1.6" fill="#7FB6DA"/><circle cx="9" cy="-55" r="1.6" fill="#7FB6DA"/>`);
    o.push(paw(-44, -48, fur, -10), paw(-26, -58, fur, 20));
  }
  if (k === 'coudre') {
    o.push(thing('M-26 -44 a26 12 0 1 0 52 0 a26 12 0 1 0 -52 0Z', '#C9A66B', 2.6), P('M-22 -44 a22 9 0 1 0 44 0 a22 9 0 1 0 -44 0Z', '#F4F1EA'));
    // le cœur se dessine point par point
    const pts = [[0, -38], [-10, -44], [-8, -50], [-2, -49], [0, -46], [2, -49], [8, -50], [10, -44], [0, -38]];
    const n = 3 + f * 2, d = 'M' + pts.slice(0, n).map(([x, y]) => x + ' ' + y).join(' L');
    o.push(S(d, '#A8433A', 1.6, 0.95));
    const [nx, ny] = pts[Math.min(n, pts.length) - 1], up = f % 2 ? -12 : -4;
    o.push(S(`M${nx} ${ny} Q${nx + 8} ${ny + up - 10} ${nx + 14} ${ny + up}`, '#A8433A', 1, 0.8), S(`M${nx + 14} ${ny + up} l6 -8`, '#8E959E', 1.6));
    o.push(paw(nx + 18, ny + up - 6, fur, 20), paw(-30, -40, fur, -10));
  }
  if (k === 'ranger') { // sa balle va dans le coffre ; puis il referme le couvercle, et garde son doudou
    const [x, y] = [[6, -38], [40, -78], [42, -57]][f] || [0, 0], ball = f < 3 ? thing(disc(x, y, 8.5), '#D2503E') + P(`M${x - 8.2} ${y - 2}Q${x} ${y - 9} ${x + 8.2} ${y - 2}L${x + 8.2} ${y + 2}Q${x} ${y - 4} ${x - 8.2} ${y + 2}Z`, '#FBF1DC') : '', teal = '#4F8C8E';
    o.push(thing('M-50 -28Q-48 -46 -41 -47H-33Q-26 -46 -24 -28Z', '#86AFA9'), thing('M-43 -62Q-56 -64 -55 -47Q-48 -44 -43 -55Z', '#EBD9C3', 2), thing('M-31 -62Q-18 -64 -19 -47Q-26 -44 -31 -55Z', '#EBD9C3', 2), thing(disc(-37, -56, 10, 9), '#EBD9C3'), dot(-40.5, -57, 1.3, LINE), dot(-33.5, -57, 1.3, LINE), P('M-38.4 -53.6h2.8l-1.4 1.8Z', '#B3565A'));
    if (f < 3) o.push(thing('M25 -52L29 -72H66L70 -52Z', mix(teal, SH, 0.28)), S('M35 -53L37 -71M60 -53L58 -71', '#C99A3E', 2), thing(rect(53, -61, 11, 11), '#E3AE38', 2)); if (f === 2) o.push(ball);
    o.push(thing(rect(24, -53, 47, 26), teal), S('M32 -52V-28M63 -52V-28', '#C99A3E', 3.4), at(47.5, -40, 0, P(STAR, '#F4E3B4'))); if (f < 2) o.push(ball);
    if (f === 3) o.push(thing('M22 -52Q22 -67 47.5 -67Q73 -67 73 -52Z', mix(teal, '#FFFFFF', 0.12)), S('M32 -53Q32 -63 35 -65M63 -53Q63 -63 60 -65', '#C99A3E', 3.4));
    o.push(paw(-52, -38, fur, -14), f === 3 ? paw(50, -71, fur, 6) : f === 2 ? paw(60, -76, fur, 20) : paw(x + 10, y - 6, fur, 24));
  }
  if (k === 'cubes') { // la tour monte, il lève les pattes… et elle s'écroule
    const pile = [2, 3, 4, 0][f], X = 44; if (f === 3) o.push(cube(0, X, -35), cube(1, 22, -34, 90), cube(2, -2, -37, 24), cube(3, -26, -34, 180)); else { for (let i = 0; i < pile; i++) o.push(cube(i, X + (f === 2 ? i * i * 0.5 : 0), -35 - 16.4 * i)); if (f === 0) o.push(cube(3, -40, -34, 180)); }
    if (f < 2) { const y = -72 - 16.4 * f; o.push(cube(f + 2, X - 3, y, -9), paw(X + 10, y - 6, fur, 24), f ? paw(-34, -34, fur, -8) : paw(-50, -38, fur, -10)); } else o.push(paw(-56, f === 2 ? -80 : -64, fur, -24), paw(64, f === 2 ? -76 : -62, fur, 24));
  }
  if (k === 'plier') { // un côté, l'autre, puis en deux : un petit paquet, avec un poisson
    const [a, b] = [[-50, 50], [-24, 50], [-24, 24], [-24, 24]][f], edge = '#D9705E', cream = '#F7DFA4', sheet = (x0, x1, c) => thing(`M${x0} -27L${x0 + 4} -40H${x1 - 4}L${x1} -27Z`, edge) + P(`M${x0 + 3} -29L${x0 + 6} -38H${x1 - 6}L${x1 - 3} -29Z`, c);
    o.push(thing('M-62 -66A12 12 0 1 0 -54 -46A14 14 0 0 1 -62 -66Z', '#F6C54E', 2), thing(rect(-70, -45, 16, 5), '#C39A66', 2), S('M66 -54L70 -66', '#D9584A', 2.2), thing('M58 -54H72L70 -30H60Z', '#FBF6EA', 2));
    if (f < 3) { o.push(sheet(a, b, '#8FC2C2')); let g = ''; for (let x = a + 9; x < b - 5; x += 9) g += `M${x} -29.4V-37.6`; o.push(S(g, '#2C7C86', 3.4, 0.55), S(`M${a + 5} -33.4H${b - 5}`, '#2C7C86', 3, 0.5)); if (f > 0) o.push(sheet(-24, 1, cream)); if (f > 1) o.push(sheet(-1, 24, cream)); }
    else o.push(sheet(-24, 24, cream), at(0, -6, 0, sheet(-24, 24, cream)), at(0, -39.4, 0, P(FISH, edge)));
    o.push(paw([-48, 4, -16, -33][f], [-36, -39, -40, -36][f], fur, [-10, 14, 10, -6][f]), paw([48, 48, 16, 33][f], [-36, -36, -40, -36][f], fur, [10, 10, -10, 6][f]));
  }
  if (k === 'maquette') { // le mât, les voiles, le fanion… et il la fait voguer
    const wood = '#D8B27C', boat = [S('M0 -8V-48', LINE, 4) + S('M0 -8V-48', wood, 2.2), thing('M-2.4 -45Q-13 -30 -19 -13H-2.4Z', '#FFF6E4', 2) + P('M-4 -41.6L-7.8 -36H-3.2V-41.6ZM-10.6 -31.6L-14 -25.6H-3.2V-31.6ZM-16.4 -21L-18.4 -15H-3.2V-21Z', '#DB5B4B') + thing('M2.6 -43Q15 -28 20 -12H2.6Z', '#F6CD6A', 2), thing('M0 -48L-11 -52L0 -56Z', '#D2503E', 1.8)];
    const ship = (x, y, rot, n) => at(x, y, rot, boat.slice(0, n).join('') + thing(rect(-18, -15, 11, 8), '#FFF6E4', 2) + dot(-12.5, -11, 1.9, '#6FB4C6') + thing('M-26 -9Q-25 4 -15 5H14Q24 4 29 -12Q2 -5 -26 -9Z', '#C2503E') + S('M-24.4 -5.6Q2 -1.6 27 -8.2', '#FFF6E4', 2.6));
    o.push(thing('M-64 -50L-70 -57L-52 -59L-46 -51L-40 -58L-26 -53L-33 -48Z', '#E9C67E', 2), S('M-56 -50L-46 -66M-44 -50L-52 -64', LINE, 4) + S('M-56 -50L-46 -66M-44 -50L-52 -64', wood, 2.2), thing(rect(-64, -52, 31, 23), '#E2B566'), P(rect(-59, -47, 21, 14), '#4C97A0'), P('M-56 -39H-41L-44 -35.4H-53Z', '#D2503E'), P('M-49 -46V-40.4H-55Z', '#FFF6E4'));
    o.push(thing('M-26 -29L-22 -38H8L10 -29Z', '#3F6E9E', 2), S('M-15 -31.6H-1M-8 -32V-36.6L-14 -33', '#DCEBF5', 1.2, 0.9)); if (f < 3) o.push(S('M31 -28V-35M53 -28V-35M27 -28H57', LINE, 4.4), S('M31 -28V-35M53 -28V-35M27 -28H57', '#B98550', 2.6));
    if (f === 3) o.push(S('M8 -33Q14 -38 20 -33T32 -33T44 -33T56 -33T68 -33', '#8FC4DE', 2.6, 0.9), ship(42, -48, -9, 3)); else o.push(ship(42, -40, 0, f + 1));
    o.push(paw([-20, -50, -20, -20][f], [-36, -50, -36, -37][f], fur, -8), f === 0 ? paw(49, -72, fur, 20) : f === 1 ? paw(65, -50, fur, 20) : f === 2 ? paw(52, -94, fur, 20) : paw(17, -52, fur, -16));
  }
  return dy ? `<g transform="translate(0 ${r1(dy)})">${o.join('')}</g>` : o.join('');
}
export const workSvg = (id, frame, fur, opt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}">${workParts(id, frame, fur, opt)}</svg>`;
