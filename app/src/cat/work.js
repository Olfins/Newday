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
  agenda: { label: 'Il planifie sa journée dans son agenda.' },
  appel: { label: 'Il passe un appel.' },
  comptes: { label: 'Il fait ses comptes.' },
  signer: { label: 'Il signe des contrats.' },
  visio: { label: 'Il mène une visioconférence.' },
  echecs: { label: 'Il joue aux échecs.' },
};
export const WORK_IDS = Object.keys(WORKS);
export const FRAMES = 4;
// Ce qu'il fait à chaque âge (stages.js) : un chaton range ses jouets, un grand chat travaille à l'ordinateur.
export const WORKS_AT = {
  chaton: ['ranger', 'cubes', 'plier', 'peindre'],
  jeune: ['ecrire', 'lire', 'peindre', 'jardiner', 'coudre', 'maquette'],
  adulte: ['pc', 'lire', 'agenda', 'appel', 'comptes'],
  boss: ['signer', 'visio', 'echecs', 'appel', 'pc'],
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
  if (k === 'agenda') { // une ligne, encore une… et le billet reste collé à sa patte
    const yellow = '#F6CF55', note = (x, y, rot) => at(x, y, rot, thing(rect(-6, -6, 12, 12), yellow, 2) + S('M-3 -1.5H3M-3 1.5H1.5', '#B98A2A', 1.2, 0.8)), n = f + 1;
    o.push(thing('M-70 -29L-67 -37H-51L-52 -29Z', '#F2A0A0', 2), thing('M-68 -33L-66 -40H-50L-51 -33Z', yellow, 2), dot(56, -45, 13.4, LINE) + dot(56, -45, 12, '#C9503D') + dot(56, -45, 9.2, '#FFF8E8'), S('M56 -45L52 -49M56 -45L58 -51.5', '#3A3038', 1.8), S('M48 -56.5L45 -60M64 -56.5L67 -60', LINE, 6) + S('M48 -56.5L45 -60M64 -56.5L67 -60', '#D9A441', 3.8), S('M49 -34L46 -30M63 -34L66 -30', LINE, 3.4));
    o.push(thing('M-36 -27L-29 -43H31L38 -27Z', '#A2603F'), P('M-33 -29L-27 -41.4H-0.6V-29ZM35 -29L29 -41.4H1.6V-29Z', '#FBF5E6'), S('M0.5 -28V-42', LINE, 1.6, 0.8), S('M-2 -31H3M-2 -34.6H3M-2 -38.2H3', '#D9A441', 1.6), P('M-29.4 -34.6L-26.4 -40.4H-4V-37.6H-27.6Z', '#C9503D', 0.75));
    let g = ''; for (let i = 0; i < Math.min(3, n); i++) g += `M${6 + i * 0.4} ${-38.6 + i * 3.4}h${i === f ? 13 : 20 + i * 2}`; o.push(S(g, '#3B4F74', 1.5, 0.85)); if (f === 3) o.push(at(-16, -35, 0, thing('M-8 4.6L-5.4 -4.4H7.4L6.4 4.6Z', yellow, 2)));
    if (f < 2) { const x = [16, 26][f], y = [-38, -33][f]; o.push(S(`M${x} ${y}l11 -19`, LINE, 4.6), S(`M${x + 1.4} ${y - 2.4}l9.6 -16.6`, '#2F5E73', 2.8), paw(x + 7, y - 8, fur, 14), paw(-30, -34, fur, -8)); }
    else o.push(S('M34 -33L49 -29', LINE, 4.4), S('M35 -32.8L48 -29.3', '#2F5E73', 2.6), f === 2 ? paw(-50, -62, fur, -12) + note(-50, -56, -10) + S('M-66 -66q-3 4 0 8M-34 -66q3 4 0 8', '#F7F2E6', 1.8, 0.8) : paw(-34, -33, fur, -8), paw(33, -38, fur, 12));
  }
  if (k === 'appel') { // ça sonne ; il décroche, tire sur le cordon, et rit
    const red = '#B23A35', arch = 'M-13 1Q-11 -6 0 -6Q11 -6 13 1', horn = (x, y, rot) => at(x, y, rot, S(arch, LINE, 8.8) + S(arch, red, 5.8) + thing(disc(-13, 3, 5.6, 4), red, 2) + thing(disc(13, 3, 5.6, 4), red, 2));
    const coil = (a, m, b) => S('M' + Array.from({ length: 73 }, (_, i) => { const u = i / 72, w = 1 - u, q = u * 24 * Math.PI, r = 2.7 * Math.min(1, u * 9, w * 9); return r1(w * w * a[0] + 2 * w * u * m[0] + u * u * b[0] + r * Math.cos(q)) + ' ' + r1(w * w * a[1] + 2 * w * u * m[1] + u * u * b[1] + r * Math.sin(q)); }).join('L'), '#C96A5E', 1.6);
    o.push(thing('M-70 -29L-66 -40H-46L-47 -29Z', '#F6DC82', 2), P('M-66.4 -38.8L-66 -40H-46L-46.2 -38.8Z', '#7E3A36'), S('M-64 -35.6H-50M-65 -32.4H-54', '#54627E', 1.2, 0.8));
    o.push(thing('M39 -28Q41 -49 47 -50H63Q69 -49 71 -28Z', red), dot(55, -37.6, 8.4, LINE), dot(55, -37.6, 7.4, '#FBF3E2'), dot(55, -37.6, 2.4, '#D9A441')); for (let i = 0; i < 8; i++) o.push(dot(55 + 5 * Math.sin(0.6 + i * 0.68), -37.6 - 5 * Math.cos(0.6 + i * 0.68), 1, red));
    if (f === 0) o.push(S('M36 -58Q32 -54 33 -48M31 -62Q25 -55 27 -47M68 -65Q74 -62 74 -56', '#F7F2E6', 2, 0.85), horn(55, -54, -7), paw(24, -34, fur, 10), paw(-28, -34, fur, -8));
    else { const pull = f === 2; o.push(pull ? coil([30, -62], [-2, -46], [41, -33]) : coil([30, -62], [22, -34], [41, -33]), horn(39, -77, -62), paw(41, -70, fur, 24), pull ? paw(8, -47, fur, 30) : f === 3 ? paw(-14, -46, fur, 24) : paw(-28, -34, fur, -8)); if (f === 3) o.push(S('M54 -96l6 -5M57 -88h7M-50 -96l-6 -5M-53 -88h-7', '#F7F2E6', 2, 0.85)); }
  }
  if (k === 'comptes') { // il compte ses pièces ; il en manque une : la voilà, sous la calculette
    const gold = '#E3AE38', coin = (x, y) => thing(disc(x, y, 7.6, 3), '#B98421', 2) + P(disc(x, y - 1.8, 7, 2.7), gold) + P(disc(x, y - 1.8, 3.4, 1.2), '#B98421', 0.7), pile = (x, n) => Array.from({ length: n }, (_, i) => coin(x, -31.5 - 3.4 * i)).join('');
    const purse = (x, y, rot) => at(x, y, rot, thing('M-12 0Q-18 -10 -11 -17H11Q18 -10 12 0Z', '#7E3650') + S('M-12 -17Q0 -20.5 12 -17', LINE, 4.6) + S('M-12 -17Q0 -20.5 12 -17', '#D9A441', 2.6) + dot(-2, -21, 2.4, LINE) + dot(2.2, -21, 2.4, LINE) + dot(-2, -21, 1.6, '#D9A441') + dot(2.2, -21, 1.6, '#D9A441') + at(0, -8, 0, P(PAWS, '#D9A441')));
    const calc = (rot) => at(38, -28, rot, thing('M2 0L5 -13H31L36 0Z', '#3E4A5C') + P('M4.4 -1.4L5.2 -4.4H33.4L34.2 -1.4Z', '#CFE6CC') + [0, 1].map((r) => [0, 1, 2, 3].map((i) => P(rect(7.4 + r * -0.6 + i * (6 + 0.3 * r), -11.6 + r * 3.4, 4.4, 2.4), i === 3 ? gold : '#EFE8DA')).join('')).join(''));
    if (f === 0) o.push(purse(-50, -28, 0), pile(-12, 2), coin(12, -30), calc(0), paw(-32, -34, fur, -8), at(28, -41, -30, coin(0, 0)), paw(27, -46, fur, 20));
    else if (f === 1) o.push(purse(-50, -28, 0), pile(-12, 4), calc(0), paw(-32, -34, fur, -8), paw(50, -43, fur, 14));
    else if (f === 2) o.push(pile(-12, 4), calc(0), purse(-34, -62, 168), S('M-52 -62q-4 4 0 8M-16 -66q4 4 0 8M-36 -36v3M-30 -38v3', '#F7F2E6', 1.8, 0.8), paw(-47, -52, fur, -30), paw(28, -34, fur, 8));
    else o.push(purse(-50, -28, 0), pile(-12, 4), coin(24, -30), at(-6, 0, 0, calc(-20)), paw(-32, -34, fur, -8), paw(67, -42, fur, 20), at(23, -47, 0, P(STAR, '#FFE9A8')));
  }
  if (k === 'signer') { // il signe d'un grand geste ; il lève son tampon… boum ! Il joint ses pattes, content de lui
    const sheet = (x, done) => at(x, 0, 0, thing('M-15 -27.4L-12 -35.4H11L14 -27.4Z', '#FBF5E6', 2) + S('M-9.5 -29.2H9M-8.6 -31H4', '#A89F8C', 1, 0.8) + (done ? S('M-9 -33.6q1 -2 2 0t2 0t2 0t2 0', '#2C3E73', 1.1) + S(disc(6.4, -32.6, 3, 1.7), '#B4312C', 1.1) + dot(6.4, -32.6, 0.9, '#B4312C') : ''));
    const stamp = (x, y, rot = 0) => at(x, y, rot, thing('M-5.6 0V-3.4H5.6V0Z', '#D9A441', 2) + thing('M-2 -3.4L-1.4 -9Q-4.4 -10.4 -4 -13.4Q-3.2 -16.6 0 -16.6Q3.2 -16.6 4 -13.4Q4.4 -10.4 1.4 -9L2 -3.4Z', '#7A4430', 2) + P('M-5.6 0h11.2v1.6h-11.2Z', '#B4312C')), quill = (x, y, rot) => at(x, y, rot, thing('M0 0L-0.8 -5L0.8 -5Z', '#D9A441', 1.6) + thing('M0 -5Q-5.4 -13 -3 -23Q-1.4 -28 4 -31Q6.4 -22 4.6 -15Q3.4 -9 0 -5Z', '#FBF3E3', 2) + S('M0 -5Q0.6 -17 3.4 -28', '#CDBE9C', 1));
    o.push(sheet(-50, true), at(-50, -1.6, 0, sheet(0, true)), thing('M-24 -26.6L-20 -37H18L22 -26.6Z', '#2C5347', 2), at(62, -28, 0, thing('M-7 0L-5.6 -3H5.6L7 0Z', '#D9A441', 2) + S('M0 -3V-15', LINE, 3.4) + S('M0 -3V-15', '#D9A441', 1.8) + thing('M-12 -14.6Q-11 -23 0 -23Q11 -23 12 -14.6Z', '#2B7A58', 2) + P('M-10.6 -14.8H10.6L9.8 -13H-9.8Z', '#FFE9B0')), thing('M33 -28Q31.6 -34 36.6 -35H39.4Q44.4 -34 43 -28Z', '#33466B', 2));
    if (f === 0) o.push(sheet(-1, false), S('M-9 -33.4q1.2 -3 2.4 0t2.4 0t2.4 0', '#2C3E73', 1.2), stamp(27, -29), quill(0, -33, 34), paw(-28, -34, fur, -8), paw(12, -44, fur, 14));
    else if (f === 1) o.push(sheet(-1, false), S('M-9 -33.6q1 -2 2 0t2 0t2 0t2 0', '#2C3E73', 1.1), quill(38, -34, 14), stamp(14, -58, -8), S('M2 -62q-4 -4 -2 -9M27 -60q4 -4 2 -9', '#F7F2E6', 1.8, 0.8), paw(-28, -34, fur, -8), paw(19, -73, fur, 20));
    else if (f === 2) o.push(sheet(-1, true), quill(38, -34, 14), stamp(6, -32), S('M-8 -36l-6 -4M-6 -31h-8M20 -36l6 -4M19 -31h8', '#F7F2E6', 1.8, 0.85), paw(-28, -34, fur, -8), paw(9, -48, fur, 12));
    else o.push(sheet(-1, true), quill(38, -34, 14), stamp(27, -29), paw(-7, -42, fur, 26), paw(8, -42, fur, -26), at(-22, -56, 0, P(STAR, '#FFE9A8')));
  }
  if (k === 'visio') { // quatre petits chats sur son écran : il leur parle, ils rient ; il boit, l'un d'eux s'endort
    const cat = (x, y, c, mood) => P(`M${r1(x - 5.4)} ${r1(y - 1)}L${r1(x - 4.8)} ${r1(y - 7)}L${r1(x - 1.6)} ${r1(y - 4)}H${r1(x + 1.6)}L${r1(x + 4.8)} ${r1(y - 7)}L${r1(x + 5.4)} ${r1(y - 1)}Z`, c) + P(disc(x, y, 5.6, 4.6), c) + [-1, 1].map((s) => (mood === 'rit' ? S(`M${r1(x + s * 2.4 - 1.2)} ${r1(y - 0.2)}q1.2 -1.6 2.4 0`, LINE, 0.9) : mood === 'dort' ? S(`M${r1(x + s * 2.4 - 1.2)} ${r1(y - 0.6)}q1.2 1.4 2.4 0`, LINE, 0.9) : dot(x + s * 2.4, y - 0.5, 1, LINE))).join('') + (mood === 'rit' ? P(disc(x, y + 2.2, 1.5, 1.1), '#7E3650') : S(`M${r1(x - 1)} ${r1(y + 1.8)}q0.5 0.7 1 0q0.5 0.7 1 0`, LINE, 0.6));
    const moods = f === 1 ? ['rit', 'rit', 'rit', 'rit'] : f === 2 ? ['ok', 'ok', 'ok', 'dort'] : ['ok', 'ok', 'ok', 'ok'], mug = (x, y, rot = 0) => at(x, y, rot, S('M-6 -9.6q-5 0 -5 4t4.6 3', LINE, 4) + S('M-6 -9.6q-5 0 -5 4t4.6 3', '#D9674F', 2) + thing('M-6.6 -13H6.6L5.4 0H-5.4Z', '#D9674F', 2) + P(disc(0, -12.6, 5.6, 1.3), '#4A2A1B'));
    o.push(thing('M43 -28L47 -31.4H63L67 -28Z', '#39414F', 2), S('M55 -30V-38', '#D9A441', 3), thing(rect(34, -69, 42, 34), '#39414F', 2)); [['#D9B27A', '#8D97A6'], ['#5C8FA8', '#F3E9DA'], ['#8FB08A', '#4A4452'], ['#8C76A8', '#E59A55']].forEach(([back, c], i) => { const x = 36 + (i % 2) * 19.4, y = -67 + (i > 1 ? 15.4 : 0); o.push(P(rect(x, y, 18.6, 14.6), back), cat(x + 9.3, y + 9, c, moods[i])); });
    if (f === 2) o.push(S('M69 -51h3l-3 3.4h3', '#FFF6E4', 1)); o.push(thing('M-74 -28L-71 -33.6H-52L-49 -28Z', '#5B3426', 2), P('M-71.4 -28.8L-69.4 -32.6H-53.6L-51.6 -28.8Z', '#D9A441'), at(-61.4, -30.4, 0, `<g transform="scale(0.36)">${P(PAWS, '#4A2B20')}</g>`));
    if (f === 2) o.push(mug(-9, -64, 16), paw(-20, -66, fur, 24), paw(20, -34, fur, 8)); else o.push(mug(-32, -28), paw(-41, -36, fur, -12), f === 3 ? paw(26, -62, fur, 22) + S('M35 -73q4 -3 3 -8M15 -72q-4 -3 -3 -8', '#F7F2E6', 1.8, 0.8) : f === 1 ? paw(18, -34, fur, 8) : paw(22, -50, fur, 26)); if (f === 1) o.push(S('M50 -99l5 -6M54 -92h7M-50 -99l-5 -6M-54 -92h-7', '#F7F2E6', 2, 0.85));
  }
  if (k === 'echecs') { // il réfléchit, avance son cavalier… oh ! Et le roi se couche : gagné
    const ivory = '#F4E6C8', wine = '#7A3344', ears = (y, w) => `M${-w} ${y}L${r1(-w * 0.9)} ${r1(y - w * 1.5)}L${r1(-w * 0.15)} ${r1(y - w * 0.7)}H${r1(w * 0.15)}L${r1(w * 0.9)} ${r1(y - w * 1.5)}L${w} ${y}Z`;
    const pawn = (x, y, c) => at(x, y, 0, thing('M-3 0Q-2.6 -2 -1 -3L-0.8 -5.4H0.8L1 -3Q2.6 -2 3 0Z', c, 1.8) + thing(ears(-7, 2.4) + disc(0, -7, 2.4, 2.2), c, 1.6)), king = (x, y, c, rot = 0) => at(x, y, rot, thing('M-3.4 0Q-3 -2.2 -1.4 -3L-1 -9H-2.4V-10.6H2.4V-9H1L1.4 -3Q3 -2.2 3.4 0Z', c, 1.8) + thing('M-2 -10.6L-2.6 -14H2.6L2 -10.6Z', c, 1.6) + at(0, -16.6, 0, `<g transform="scale(0.5)">${P(FISH, '#D9A441')}</g>`)), knight = (x, y, c) => at(x, y, 0, thing('M-3.2 0Q-2.8 -2 -1.6 -2.8L-1.4 -5H1.4L1.6 -2.8Q2.8 -2 3.2 0Z', c, 1.8) + thing(ears(-8.4, 3.6) + disc(0, -8, 3.9, 3.2), c, 1.8) + dot(-1.4, -8.4, 0.6, LINE) + dot(1.4, -8.4, 0.6, LINE) + dot(0, -7, 0.5, '#D98080'));
    o.push(thing(disc(0, -30, 32, 8), '#8A4F35', 2.2) + P(disc(0, -31, 29.6, 6.8), '#5F8F77')); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) o.push(P(`M${r1((i - 2.5) * (8.6 + j * 0.7))} ${r1(-34.8 + j * 3.2)}h${r1(8.6 + j * 0.7)}l${r1((i - 1.5) * 0.7)} 3.2h${r1(-9.3 - j * 0.7)}Z`, '#F1E3C4'));
    o.push(at(56, -28, 0, thing(rect(-11, -14, 22, 14), '#6E3B28', 2) + [-5.4, 5.4].map((x) => dot(x, -7, 4.2, '#D9A441') + dot(x, -7, 3.4, '#FBF6E8') + S(`M${x} -7v-2.4M${x} -7h1.6`, LINE, 0.9)).join('') + P(rect(-7.4, -16.4, 4, 2.4) + rect(3.4, -16, 4, 2), '#D9A441')));
    const back = king(-4, -33, ivory) + pawn(-13, -32.6, ivory), front = (rot) => pawn(-17, -26.6, wine) + (rot ? king(8, -27.4, wine, rot) : king(3, -26.4, wine)) + pawn(15, -26.4, wine);
    if (f === 0) o.push(back, knight(10, -32.6, ivory), front(0), paw(-34, -34, fur, -8), paw(20, -62, fur, 24));
    else if (f === 1) o.push(back, knight(11, -44, ivory), S('M4 -40q-3 -4 -1 -8', '#F7F2E6', 1.6, 0.7), front(0), paw(-34, -34, fur, -8), paw(16, -56, fur, 16));
    else if (f === 2) o.push(back, knight(4, -29.8, ivory), front(0), paw(-34, -34, fur, -8), paw(36, -34, fur, 8), S('M45 -103v-9', '#F7F2E6', 3.2, 0.9), dot(45, -98, 1.9, '#F7F2E6'));
    else o.push(back, knight(4, -30.6, ivory), front(84), paw(-36, -58, fur, -20), paw(36, -58, fur, 20), at(-50, -72, 0, P(STAR, '#FFE9A8')), at(51, -76, 0, P(STAR, '#FFE9A8')));
  }
  return dy ? `<g transform="translate(0 ${r1(dy)})">${o.join('')}</g>` : o.join('');
}
export const workSvg = (id, frame, fur, opt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}">${workParts(id, frame, fur, opt)}</svg>`;
