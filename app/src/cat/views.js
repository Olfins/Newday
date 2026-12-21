// Les paysages vus par la fenêtre de la pièce, au format de la fenêtre (86 × 133). Module pur : du texte SVG.
// Jour, crépuscule ou nuit : la même scène, avec sa lumière ; la nuit, les fenêtres s'allument.
// La vie animée (oiseaux, moulin, bateaux, neige…) vient de src/bonsai/Window.js (WindowLife, en 86 × 165) :
// elle est centrée sur ce dessin, décalé de 16 vers le bas. Le moulin y tourne en (65, 81), la mer commence vers 100.
import { mix, P, S, sm, soft, lin } from './draw.js';

export const VW = 86, VH = 133, VY = 16; // VY : le décalage vertical par rapport à la vie animée
const f1 = (n) => String(Math.round(n * 10) / 10);
const LN = '#2A2230';

const SKY = {
  day: ['#7FB6DA', '#CFE6EE'], dusk: ['#5D5C8C', '#F2A66B'], night: ['#0E1A33', '#2A3B63'],
};
// Une rangée de collines ou de montagnes : y de base, amplitude, graine.
const ridge = (y, amp, seed, n = 7, sharp = 0) => {
  const pts = [[-4, VH + 4], [-4, y]];
  for (let i = 0; i <= n; i++) { const x = (i * (VW + 8)) / n - 4, r = Math.sin(seed * 9.1 + i * 2.3) * 0.5 + 0.5; pts.push([x, y - amp * (sharp ? (i % 2 ? r : 0.25 * r) : 0.4 + 0.6 * r)]); }
  pts.push([VW + 4, y], [VW + 4, VH + 4]);
  return sharp ? 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + 'Z' : sm(pts);
};
const rect = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const tri = (x, y, w, h) => `M${f1(x - w / 2)} ${f1(y)} L${f1(x)} ${f1(y - h)} L${f1(x + w / 2)} ${f1(y)}Z`;

export function viewSvg(id, phase = 'day') {
  const night = phase === 'night', dusk = phase === 'dusk';
  const T = (c) => (night ? mix(c, '#16223F', 0.58) : dusk ? mix(mix(c, '#E27B4E', 0.16), '#3B2A4A', 0.12) : c);
  const lit = (c) => (night || dusk ? '#FFD98A' : T(c)); // une fenêtre, allumée le soir
  const o = [];
  const [s0, s1] = SKY[phase] || SKY.day, [g, u] = lin(0, 0, 0, VH, [[0, s0, 1], [0.75, s1, 1]]);
  o.push(g, P(rect(0, 0, VW, VH), u));
  // soleil, lune, étoiles, nuages
  if (night) {
    let st = ''; for (let i = 0; i < 28; i++) { const x = (i * 37.3) % VW, y = (i * 23.7) % 70; st += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${i % 5 ? 0.35 : 0.6}" fill="#F3EBD2" opacity="${0.5 + (i % 3) * 0.2}"/>`; }
    o.push(st, soft(66, 18, 12, 12, '#F7E9B8', 0.25, 0.1), `<circle cx="66" cy="18" r="6" fill="#F4E8C4"/><circle cx="69" cy="16" r="5.4" fill="${s0}"/>`);
  } else {
    o.push(soft(dusk ? 22 : 68, dusk ? 62 : 18, 16, 16, dusk ? '#FFC27A' : '#FFF4C8', 0.5, 0.15), `<circle cx="${dusk ? 22 : 68}" cy="${dusk ? 62 : 18}" r="${dusk ? 7 : 5.5}" fill="${dusk ? '#FFB46A' : '#FFF3C4'}"/>`);
    for (const [x, y, w] of [[18, 22, 14], [52, 36, 11]]) o.push(P(sm([[x - w, y], [x - w * 0.5, y - 4], [x, y - 6], [x + w * 0.6, y - 4], [x + w, y], [x, y + 1.5]]), dusk ? '#F6C7A6' : '#FFFFFF', 0.85));
  }
  const add = (d, c, line = 0.8) => o.push(line ? S(d, LN, line, 0.5) : '', P(d, T(c)));

  if (id === 'foret' || id === 'jardin' || id === 'chine' || id === 'ferme') add(ridge(70, 16, 2), id === 'chine' ? '#8FA8A0' : '#7E9F8E', 0);
  if (id === 'jardin') {
    add(ridge(92, 12, 4), '#6E9A6A', 0);
    add(`M0 133 V104 Q43 96 86 104 V133Z`, '#88AE6E', 0);
    add('M18 116 Q43 108 70 116 Q43 124 18 116Z', '#7FB3C8', 0.6); // l'étang
    o.push(S('M24 116 Q43 112 64 116', '#FFFFFF', 0.6, 0.6));
    add('M8 133 Q10 104 13 96 L16 96 Q18 110 22 133Z', '#5A3A2A'); // l'érable
    for (const [x, y, r, c] of [[4, 80, 13, '#B8473A'], [20, 74, 14, '#C9573F'], [12, 64, 11, '#D9714A'], [28, 88, 9, '#B8473A']]) add(`M${x - r} ${y} a${r} ${r * 0.82} 0 1 0 ${2 * r} 0 a${r} ${r * 0.82} 0 1 0 ${-2 * r} 0Z`, c, 0.6);
    add('M70 120 h6 v-10 h-6Z M67 110 h12 l-2 -4 h-8Z M69 106 h8 v-5 h-8Z M66 101 h14 l-7 -5Z', '#B8B0A0', 0.6); // la lanterne
    o.push(P(rect(70.5, 102, 5, 3), lit('#6E665C')));
    add('M44 128 q6 -5 12 0Z M30 130 q4 -3 8 0Z', '#8C8A84', 0.5);
  }
  if (id === 'foret') {
    const firs = (y, h, n, c, seed) => { let d = ''; for (let i = 0; i < n; i++) { const x = ((i + (seed % 2) * 0.5) * VW) / (n - 1), hh = h * (0.8 + 0.3 * Math.abs(Math.sin(i * 3.1 + seed))); d += tri(x, y, hh * 0.55, hh) + tri(x, y - hh * 0.35, hh * 0.45, hh * 0.85); } add(d, c, 0.6); };
    firs(98, 26, 9, '#4F7A63', 1); add(rect(0, 96, VW, 40), '#3E6650', 0); firs(118, 34, 7, '#3C6451', 2); add(rect(0, 116, VW, 20), '#355A45', 0); firs(136, 40, 5, '#2E5040', 3);
  }
  if (id === 'ferme') {
    add('M0 133 V92 Q30 84 86 90 V133Z', '#9DBA6A', 0);
    for (let i = 0; i < 6; i++) o.push(S(`M0 ${f1(98 + i * 6)} Q43 ${f1(92 + i * 6)} 86 ${f1(97 + i * 6)}`, T(i % 2 ? '#C9B25E' : '#8AAE5C'), 3, 0.7));
    add('M14 104 h18 v-12 h-18Z', '#E8DCC6'); add('M12 92 L23 83 L34 92Z', '#A8433A');
    o.push(P(rect(17, 96, 4, 4), lit('#6E665C')), P(rect(25, 96, 4, 8), T('#6E4A33')));
    add('M62 104 L63.4 81 h3.2 L68 104Z', '#E8DCC6'); add('M61.6 82 L65 76 L68.4 82Z', '#6E4A33'); // le moulin (ses ailes tournent par-dessus)
  }
  if (id === 'montagne' || id === 'neige') {
    const snow = id === 'neige';
    add(ridge(82, 46, 7, 6, 1), snow ? '#9FB2C8' : '#7D8FA6', 0.7);
    let caps = ''; // la neige, posée sur les vrais sommets de la crête
    for (let i = 1; i <= 6; i += 2) { const x = (i * (VW + 8)) / 6 - 4, y = 82 - 46 * (Math.sin(7 * 9.1 + i * 2.3) * 0.5 + 0.5), L = (VW + 8) / 6, yl = 82 - 46 * 0.25 * (Math.sin(7 * 9.1 + (i - 1) * 2.3) * 0.5 + 0.5), dy = 7, k1 = dy / (yl - y) * L; caps += `M${f1(x - k1)} ${f1(y + dy)} L${f1(x)} ${f1(y)} L${f1(x + k1)} ${f1(y + dy)} q${f1(-k1 / 2)} -2 ${f1(-k1)} 1 q${f1(-k1 / 2)} -3 ${f1(-k1)} -1Z`; }
    o.push(P(caps, T('#F4F6F8'), 0.9));
    add(ridge(100, 18, 3), snow ? '#DCE6EE' : '#6E8F6E', 0);
    add('M0 133 V110 Q43 102 86 112 V133Z', snow ? '#F1F5F8' : '#86A86A', 0);
    if (snow) {
      add('M44 118 h20 v-11 h-20Z', '#8A5A3A'); add('M41 108 L54 98 L67 108Z', '#F4F6F8', 0.7);
      o.push(P(rect(48, 110, 4, 4), lit('#6E665C')), P(rect(56, 110, 4, 4), lit('#6E665C')), P(rect(61, 94, 2.4, 6), T('#6E4A33')));
      for (const x of [10, 22, 74]) add(tri(x, 124, 10, 18) + tri(x, 114, 8, 12), '#3F6A58', 0.5), o.push(P(tri(x, 106, 6, 6), '#F4F6F8', 0.9));
    } else for (const x of [8, 18, 72, 80]) add(tri(x, 126, 9, 18), '#3F6A58', 0.5);
  }
  if (id === 'mer') {
    add('M0 100 H86 V133 H0Z', '#4E8FB0', 0);
    o.push(S('M4 106 q4 -2 8 0 M30 112 q4 -2 8 0 M56 104 q4 -2 8 0 M14 120 q5 -2 10 0 M60 122 q5 -2 10 0', '#E8F4F8', 0.8, 0.7));
    add('M60 100 Q70 90 86 92 V100Z', '#8AA06A', 0.6);
    add('M74 94 h4 v-14 h-4Z', '#F4F1EA', 0.6); add('M73 80 h6 l-3 -4Z', '#A8433A', 0.6); // le phare
    o.push(P(rect(74.6, 82, 2.8, 2.4), lit('#6E665C')));
    add('M0 133 V124 Q20 118 40 126 Q60 132 86 126 V133Z', '#E3CFA0', 0);
  }
  if (id === 'chine') {
    add(ridge(84, 26, 5, 5, 1), '#A3B5AE', 0);
    o.push(soft(43, 88, 50, 8, '#F4F1EA', 0.55, 0.2));
    add('M56 96 v-6 h12 v6Z M53 90 L62 85 L71 90Z M57 85 v-4 h10 v4Z M54 81 L62 76 L70 81Z M59 76 v-3 h6 v3Z M56 73 L62 68 L68 73Z', '#A8433A', 0.6); // la pagode
    add('M0 133 V112 Q30 104 86 110 V133Z', '#6E9A86', 0);
    add('M0 133 V126 H86 V133Z', '#7FAAB8', 0);
    o.push(S('M8 0 q-6 30 4 60', T('#4F4A40'), 1.2), P('M2 24 q6 -3 9 2 M5 40 q7 -2 9 3 M0 54 q6 -1 9 4', T('#5F8C60')));
  }
  if (id === 'noel') {
    add(ridge(90, 14, 6), '#DCE6EE', 0);
    const house = (x, w, h, c, roof) => { add(rect(x, 118 - h, w, h), c, 0.6); add(`M${x - 2} ${118 - h} L${x + w / 2} ${118 - h - w * 0.45} L${x + w + 2} ${118 - h}Z`, roof, 0.6); o.push(P(`M${x - 2} ${118 - h} L${x + w / 2} ${118 - h - w * 0.45} L${x + w + 2} ${118 - h} q${-w / 2 - 2} -2 ${-w - 4} 0Z`, T('#F6F8FA'))); o.push(P(rect(x + w * 0.3, 118 - h * 0.6, w * 0.25, h * 0.28), lit('#6E665C'))); };
    house(6, 16, 12, '#B8473A', '#6E4A33'); house(30, 20, 16, '#E3BE86', '#5A3A2A'); house(60, 18, 12, '#4F7A63', '#6E4A33');
    add('M0 133 V118 Q43 114 86 118 V133Z', '#F1F5F8', 0);
    for (const x of [26, 54, 82]) add(tri(x, 120, 8, 14), '#3F6A58', 0.5);
  }
  if (id === 'ville') {
    const tower = (x, w, h, c, rows) => { add(rect(x, 133 - h, w, h), c, 0.5); let d = ''; for (let r = 0; r < rows; r++) for (let i = 0; i < Math.floor(w / 4); i++) if ((r * 3 + i + x) % 4) d += rect(x + 1.2 + i * 4, 133 - h + 3 + r * 5, 2, 2.6); o.push(P(d, lit('#9FC0D8'), night || dusk ? 0.9 : 0.6)); };
    add(rect(0, 90, VW, 43), '#8FA7B8', 0);
    tower(2, 14, 60, '#6E7F96', 10); tower(18, 12, 76, '#5A6A80', 13); tower(32, 18, 52, '#7D8EA2', 9); tower(52, 12, 88, '#4F5E74', 15); o.push(P('M57 45 h2 v-8 h-2Z', T('#4F5E74'))); tower(66, 18, 64, '#6A7B92', 11);
  }
  if (id === 'paris') {
    add(rect(0, 96, VW, 40), '#B9A99A', 0);
    // la tour, au loin
    o.push(S('M58 96 L63 52 L68 96 M59.5 84 h7 M61 70 h4 M63 52 v-6', T('#6E665C'), 1.2, 0.9), P('M57 96 Q63 86 69 96Z', T('#6E665C'), 0.5));
    const roofs = (y, c, seed) => { let d = `M-2 133 V${y}`; for (let i = 0; i < 6; i++) { const x = i * 16 + (seed % 2) * 6, h = 6 + ((i * 7 + seed) % 4) * 2; d += ` L${x} ${y} L${x + 3} ${y - h} L${x + 12} ${y - h} L${x + 15} ${y}`; } return d + ` L88 ${y} V133Z`; };
    add(roofs(108, '#7E8A96', 1), '#7E8A96', 0.5);
    let ch = ''; for (const x of [6, 30, 52, 76]) ch += rect(x, 92, 3, 7); add(ch, '#A8634A', 0.5);
    add(roofs(124, '#5F6B78', 2), '#5F6B78', 0.5);
    let w = ''; for (const x of [4, 20, 38, 54, 70]) w += rect(x, 112, 3, 4) + rect(x + 6, 112, 3, 4); o.push(P(w, lit('#C9C2B4')));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${o.join('')}</svg>`;
}
