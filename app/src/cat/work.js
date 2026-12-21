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
};
export const WORK_IDS = Object.keys(WORKS);
export const FRAMES = 4;
// Une nouvelle activité à chaque séance, jamais deux fois de suite la même.
export function nextWork(prev, rnd = Math.random) {
  const pool = WORK_IDS.filter((w) => w !== prev);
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
  return dy ? `<g transform="translate(0 ${r1(dy)})">${o.join('')}</g>` : o.join('');
}
export const workSvg = (id, frame, fur, opt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}">${workParts(id, frame, fur, opt)}</svg>`;
