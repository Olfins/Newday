// La fenêtre de la pièce du bonsaï : une grande fenêtre en arc qui donne sur un paysage.
// Le paysage s'achète dans la boutique (catégorie « Paysages »).
// Le ciel suit l'heure du téléphone : jour (8 h – 18 h), crépuscule (6 h – 8 h et 18 h – 21 h), nuit (21 h – 6 h).
// Chaque paysage a sa petite vie (oiseaux, lucioles, moulin, bateau, neige…) et, quand on touche la fenêtre,
// une animation spéciale (vol d'oiseaux, étoile filante, feu d'artifice, traîneau…).
// Le dessin fixe est en SVG, peint en gouache lofi (ciel en trois bandes plates, collines aux bords peints,
// trait d'encre) ; ce qui bouge est une couche de Views animées posée par-dessus (comme PomoAnim).
import React, { useEffect, useId, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { blob, dry, painted, rng } from './lofi';
import { Dry, Ink } from './LofiSvg';

const native = Platform.OS !== 'web';

// Géométrie, dans les unités de la pièce (360 × 300).
export const WIN = { x0: 132, x1: 228, top: 28, bot: 198, cx: 180, R: 48 };
export const GLASS = { x: 137, y: 33, w: 86, h: 165, r: 43 };
const W = GLASS.w, H = GLASS.h, R = GLASS.r;
const GLASS_D = `M0 ${H} L0 ${R} A${R} ${R} 0 0 1 ${W} ${R} L${W} ${H} Z`;
// Le contour extérieur du cadre, en points (pour le peindre).
const ARCH_OUT = [
  [WIN.x0, WIN.bot], [WIN.x0, WIN.top + WIN.R],
  ...Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI + (Math.PI * (i + 1)) / 12;
    return [WIN.cx + WIN.R * Math.cos(a), WIN.top + WIN.R + WIN.R * Math.sin(a)];
  }),
  [WIN.x1, WIN.top + WIN.R], [WIN.x1, WIN.bot],
];

// Moment de la journée selon l'heure du téléphone.
export function phaseNow(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 21 || h < 6) return 'night';
  if (h >= 18 || h < 8) return 'dusk';
  return 'day';
}

// Petit générateur stable : les mêmes positions à chaque rendu.
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// Mélange deux couleurs hexadécimales.
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// Les couleurs du paysage passent au vert profond de la nuit ou aux tons chauds du crépuscule.
const toner = (phase) => phase === 'night' ? (c) => mix(c, '#0C1F1C', 0.66) : phase === 'dusk' ? (c) => mix(c, '#4A2A48', 0.3) : (c) => c;

// Le ciel : trois bandes plates par moment de la journée (du haut vers l'horizon).
const SKY = {
  day: ['#5E8FB8', '#86AFC9', '#B9D2DD'],
  dusk: ['#3A355E', '#B8705A', '#E2A86E'],
  night: ['#0F2626', '#16332F', '#1D3D35'],
};

// ——— Petits outils de peinture (coordonnées locales de la vitre : 86 × 165) ———

const f1 = (v) => Math.round(v * 10) / 10;
// Points d'une courbe quadratique de (x0, y0) à (x1, y1), sans le point de départ.
const qp = (x0, y0, cx, cy, x1, y1, n = 6) => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
});
// Points d'une courbe cubique, sans le point de départ.
const cp = (p0, p1, p2, p3, n = 5) => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t;
  return [0, 1].map((j) => u * u * u * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t * t * t * p3[j]);
});
// Une colline, une montagne ou l'eau : la ligne de crête, fermée par le bas de la vitre.
const ground = (pts, seed, amp = 1.2) => painted([...pts, [W + 3, H + 3], [-3, H + 3]], { amp, step: 7, seed });
// Un rectangle aux bords peints.
const prect = (x, y, w, h, seed, amp = 0.2) => painted([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { amp, step: 5, seed });
// Un rectangle net, à regrouper avec d'autres dans un seul chemin (fenêtres d'une ville).
const rectD = (x, y, w, h) => `M${f1(x)} ${f1(y)} h${f1(w)} v${f1(h)} h${f1(-w)} Z `;

// Les étoiles, toujours au même endroit.
const STARS = (() => {
  const r = rng('etoiles');
  return [...Array(14)].map(() => [r() * W, 4 + r() * 78, 0.4 + r() * 0.5, 0.5 + r() * 0.4]);
})();

// ——— Éléments de décor réutilisés ———

const cloud = (x, y, c, seed) => (
  <G key={'c' + x}>
    <Path d={blob(x, y, 9.5, 3.2, { lumps: 4, depth: 0.08, flatBottom: 0.5, seed })} fill={c} />
    <Path d={blob(x - 1, y - 2.4, 5, 2.8, { lumps: 3, depth: 0.08, seed: seed + 1 })} fill={c} />
  </G>
);

function Sky({ phase }) {
  const [c1, c2, c3] = SKY[phase];
  return (
    <G>
      <Path d={prect(-3, -3, W + 6, H + 6, 'ciel', 0)} fill={c1} />
      <Path d={ground([[-3, 62], [W * 0.5, 60], [W + 3, 64]], 'bande2')} fill={c2} />
      <Path d={ground([[-3, 92], [W * 0.5, 94.5], [W + 3, 90]], 'bande3')} fill={c3} />
      <Dry d={dry(4, 8, 78, 74, { n: 8, angle: -0.04, seed: 'ciel' + phase })} color={c3} w={1.4} op={0.18} />
      {phase === 'night' ? STARS.map(([x, y, r, o], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#EDE6CC" opacity={o} />) : null}
      {phase === 'day' ? (
        <G>
          <Path d={blob(64, 22, 15, 15, { lumps: 4, depth: 0.03, seed: 'soleil' })} fill="#F3DC9A" opacity={0.08} />
          <Path d={blob(64, 22, 6.5, 6.5, { lumps: 7, depth: 0.04, seed: 'soleil2' })} fill="#F2D27A" />
        </G>
      ) : null}
      {phase === 'dusk' ? (
        <G>
          <Path d={blob(24, 94, 18, 17, { lumps: 4, depth: 0.03, seed: 'couchant' })} fill="#E8A06A" opacity={0.08} />
          <Path d={blob(24, 94, 9, 9, { lumps: 7, depth: 0.04, seed: 'couchant2' })} fill="#E58E58" />
        </G>
      ) : null}
      {phase === 'night' ? (
        <G>
          <Path d={blob(62, 24, 14, 14, { lumps: 4, depth: 0.03, seed: 'lune' })} fill="#EDE6CC" opacity={0.08} />
          <Path d={blob(62, 24, 6, 6, { lumps: 7, depth: 0.04, seed: 'lune2' })} fill="#EDE6CC" />
          {/* le croissant : l'ombre du ciel posée sur la lune */}
          <Path d={blob(64.6, 22.8, 4.6, 5.2, { lumps: 5, depth: 0.05, seed: 'lune3' })} fill={c1} opacity={0.85} />
        </G>
      ) : null}
      {phase !== 'night' ? <G opacity={phase === 'day' ? 0.85 : 0.6}>{cloud(16, 34, phase === 'day' ? '#F4F1EA' : '#E7A48A', 1)}{cloud(58, 50, phase === 'day' ? '#F4F1EA' : '#E7A48A', 5)}</G> : null}
    </G>
  );
}

const pine = (key, x, y, h, col, snow) => (
  <G key={key}>
    <Path d={painted([[x, y - h], [x + h * 0.26, y - h * 0.5], [x + h * 0.15, y - h * 0.5], [x + h * 0.36, y], [x - h * 0.36, y], [x - h * 0.15, y - h * 0.5], [x - h * 0.26, y - h * 0.5]], { amp: Math.min(0.6, h * 0.025), step: 4, seed: key })} fill={col} />
    {snow ? <Path d={`M${x} ${y - h} L${x + h * 0.13} ${y - h * 0.75} L${x} ${y - h * 0.7} L${x - h * 0.13} ${y - h * 0.75} Z M${x - h * 0.26} ${y - h * 0.5} L${x} ${y - h * 0.6} L${x + h * 0.26} ${y - h * 0.5} L${x} ${y - h * 0.54} Z`} fill={snow} /> : null}
  </G>
);

const karst = (key, x, base, w, h, col) => {
  const pts = [[x - w / 2, base],
    ...cp([x - w / 2, base], [x - w / 2, base - h * 0.85], [x - w * 0.22, base - h], [x, base - h]),
    ...cp([x, base - h], [x + w * 0.22, base - h], [x + w / 2, base - h * 0.85], [x + w / 2, base])];
  return <Path key={key} d={painted(pts, { amp: 0.5, step: 5, seed: key })} fill={col} />;
};

const pagoda = (x, y, k, lit, sc = 1) => (
  <G transform={`translate(${x} ${y}) scale(${sc})`}>
    {[0, 1, 2].map((i) => {
      const yy = -i * 9, bw = 10 - i * 2;
      return (
        <G key={i}>
          <Path d={prect(-bw / 2, yy - 7, bw, 7, 'pagode' + i, 0.15)} fill={k('#A8463C')} />
          {i === 0 ? <Path d={prect(-1.2, yy - 4.5, 2.4, 4.5, 'porte', 0.1)} fill={lit} /> : null}
          <Path d={`M${-bw / 2 - 4} ${yy - 6} Q${-bw / 2} ${yy - 8} 0 ${yy - 11} Q${bw / 2} ${yy - 8} ${bw / 2 + 4} ${yy - 6} Z`} fill={k('#3B2A2A')} />
        </G>
      );
    })}
    <Line x1={0} y1={-28} x2={0} y2={-34} stroke={k('#3B2A2A')} strokeWidth={0.8} />
  </G>
);

const house = (key, x, y, w, h, k, lit, spire) => (
  <G key={key}>
    <Path d={prect(x, y - h, w, h, key, 0.2)} fill={k('#8A5A44')} />
    <Path d={painted([[x - 2, y - h + 0.5], [x + w / 2, y - h - w * 0.5], [x + w + 2, y - h + 0.5]], { amp: 0.2, step: 4, seed: key + 't' })} fill={k('#F2F5F8')} />
    {spire ? <Path d={`M${x + w / 2} ${y - h - w * 0.5} L${x + w / 2} ${y - h - w * 0.5 - 8} M${x + w / 2 - 1.6} ${y - h - w * 0.5 - 6} L${x + w / 2 + 1.6} ${y - h - w * 0.5 - 6}`} stroke={k('#8A5A44')} strokeWidth={0.9} /> : null}
    <Path d={rectD(x + w * 0.18, y - h * 0.7, w * 0.24, h * 0.32) + rectD(x + w * 0.58, y - h * 0.7, w * 0.24, h * 0.32)} fill={lit} />
  </G>
);

// Pales du moulin, centrées sur (0, 0).
const blades = (fill, line) => [0, 90, 180, 270].map((a) => (
  <G key={a} transform={`rotate(${a})`}>
    <Rect x={-1.7} y={-12.5} width={3.4} height={10.5} fill={fill} stroke={line} strokeWidth={0.4} />
    <Line x1={0} y1={-1.5} x2={0} y2={-12.5} stroke={line} strokeWidth={0.5} />
  </G>
));

// Bateaux, dessinés dans leur propre boîte (la ligne de flottaison en bas).
const sailboat = (k) => (
  <G>
    <Path d="M0 10.5 L12 10.5 L10 13.5 L2 13.5 Z" fill={k('#7A3B2E')} />
    <Line x1={6} y1={0.5} x2={6} y2={10.5} stroke={k('#3A2A20')} strokeWidth={0.6} />
    <Path d="M6.6 1 L6.6 10 L11.4 10 Z" fill={k('#F6F2E8')} />
    <Path d="M5.4 2.6 L5.4 10 L1.4 10 Z" fill={k('#E8E2D4')} />
  </G>
);
const sampan = (k) => (
  <G>
    <Path d="M4 4.2 Q7 0.8 10 4.2 Z" fill={k('#6A4A30')} />
    <Path d="M0 4 Q7 6 14 4 L12 6.6 L2 6.6 Z" fill={k('#3A2A20')} />
    <Line x1={12.5} y1={1} x2={13.6} y2={6.6} stroke={k('#3A2A20')} strokeWidth={0.5} />
  </G>
);

// ——— Les paysages (coordonnées locales : 86 × 165, l'horizon vers y = 105) ———

function Scene({ id, phase, still }) {
  // La neige reste claire la nuit : elle renvoie la lumière de la lune.
  const k = id === 'noel' && phase === 'night' ? (c) => mix(c, '#1A3036', 0.45) : toner(phase);
  const n = phase === 'night';
  const lit = n ? '#F1CF80' : phase === 'dusk' ? '#F2C46E' : k('#3A3030');

  if (id === 'ville') {
    const far = [[0, 12, 72], [11, 9, 84], [20, 12, 66], [60, 11, 76], [70, 16, 62]];
    const near = [[-2, 14, 98], [11, 12, 86], [23, 11, 104], [34, 13, 82], [63, 11, 92], [73, 15, 84]];
    const win = (i, j) => n ? (rnd(i, j) > 0.42 ? '#F1CF80' : '#14262A') : phase === 'dusk' ? (rnd(i, j) > 0.72 ? '#F2C28A' : k('#6A7890')) : '#B9D3E8';
    // Toutes les fenêtres d'une même couleur dans un seul chemin.
    const wins = {};
    const building = (key, x, w, top, col, idx) => {
      for (let yy = top + 3, r = 0; yy < 150; yy += 5, r++) {
        for (let xx = x + 2, c = 0; xx < x + w - 2.5; xx += 3.4, c++) {
          const wc = win(idx * 31 + r, c);
          wins[wc] = (wins[wc] || '') + rectD(xx, yy, 1.7, 2.2);
        }
      }
      return <Path key={key} d={prect(x, top, w, H - top + 3, key, 0.25)} fill={col} />;
    };
    return (
      <G>
        <Path d={far.map(([x, w, top], i) => prect(x, top, w, H - top + 3, 'loin' + i, 0.3)).join(' ')} fill={k('#8496AF')} opacity={0.8} />
        {/* la grande tour à flèche, façon gratte-ciel new-yorkais */}
        <Path d={prect(49.5, 48, 7, 10, 'tour2', 0.15) + ' ' + prect(51.5, 40, 3, 8, 'tour3', 0.1)} fill={k('#5A6884')} />
        <Line x1={53} y1={40} x2={53} y2={24} stroke={k('#5A6884')} strokeWidth={0.9} />
        {n ? <Circle cx={53} cy={24} r={1} fill="#E0605A" /> : null}
        {building('t', 47, 12, 58, k('#5A6884'), 9)}
        {near.map(([x, w, top], i) => building('n' + i, x, w, top, k('#46536A'), i))}
        {Object.entries(wins).map(([c, d]) => <Path key={c} d={d} fill={c} />)}
        {/* le flanc des tours à l'ombre */}
        <Path d={near.map(([x, w, top], i) => prect(x + w * 0.7, top, w * 0.3, H - top + 3, 'ombre' + i, 0.2)).join(' ')} fill="#000" opacity={0.18} />
        <Path d={prect(-3, 150, W + 6, 18, 'rue', 0.4)} fill={k('#2E3646')} />
        {n ? [...Array(7)].map((_, i) => <Circle key={i} cx={6 + i * 12.5} cy={150} r={0.9} fill="#F1DFA8" />) : null}
      </G>
    );
  }

  if (id === 'foret') {
    return (
      <G>
        <Path d={ground([[-3, 100], ...qp(-3, 100, 22, 84, 42, 96), ...qp(42, 96, 62, 82, W + 3, 93)], 'foret1')} fill={k('#8AA3AC')} />
        <Path d={painted([[W * 0.62, 84], [W + 3, 90], [W + 3, 120], [W * 0.55, 120]], { amp: 1, step: 7, seed: 'foret1o' })} fill="#000" opacity={0.1} />
        {[...Array(9)].map((_, i) => pine('f' + i, i * 10.5 + rnd(i, 1) * 4, 114, 18 + rnd(i, 2) * 8, k('#557F68')))}
        <Path d={prect(-3, 106, W + 6, 10, 'brume', 1)} fill="#F6EEDC" opacity={n ? 0.03 : 0.12} />
        {[...Array(7)].map((_, i) => pine('m' + i, i * 13 + rnd(i, 3) * 5, 130, 26 + rnd(i, 4) * 10, k('#37624A')))}
        <Path d={ground([[-3, 128], [W * 0.5, 127], [W + 3, 129]], 'foret2')} fill={k('#2B4D36')} />
        {[...Array(5)].map((_, i) => pine('n' + i, i * 20 + rnd(i, 5) * 6 - 4, 168, 44 + rnd(i, 6) * 14, k('#1E3D2C')))}
      </G>
    );
  }

  if (id === 'montagne') {
    const snow = k('#F4F7FA');
    return (
      <G>
        <Path d={ground([[-3, 98], [18, 58], [30, 74], [46, 38], [62, 70], [74, 52], [W + 3, 72]], 'mont1', 1.3)} fill={k('#7D8FAA')} />
        <Path d={painted([[46, 38], [62, 70], [50, 66]], { amp: 0.8, step: 6, seed: 'mont1o' }) + ' ' + painted([[74, 52], [W + 1, 70], [78, 66]], { amp: 0.6, step: 6, seed: 'mont1p' })} fill={k('#62738F')} />
        <Path d={painted([[40, 50], [46, 38], [52, 50], [49, 47], [46, 51], [43, 47]], { amp: 0.3, step: 3, seed: 'neige1' }) + ' ' + painted([[14, 67], [18, 58], [22, 66], [20, 64], [18, 67], [16, 64]], { amp: 0.2, step: 3, seed: 'neige2' }) + ' ' + painted([[70, 60], [74, 52], [78, 58], [76, 57], [74, 60], [72, 57]], { amp: 0.2, step: 3, seed: 'neige3' })} fill={snow} />
        <Path d={ground([[-3, 116], [20, 86], [36, 102], [58, 80], [W + 3, 108]], 'mont2', 1.4)} fill={k('#4F627A')} />
        <Path d={painted([[58, 80], [W + 2, 106], [66, 100]], { amp: 0.8, step: 6, seed: 'mont2o' })} fill={k('#3E4F66')} />
        <Path d={painted([[53, 86], [58, 80], [64, 86], [61, 85], [58, 88], [55, 85]], { amp: 0.2, step: 3, seed: 'neige4' })} fill={snow} />
        <Path d={prect(-3, 118, W + 6, 22, 'lac', 0.8)} fill={k('#7FA9C9')} />
        <Path d={[0, 1, 2, 3].map((i) => `M${10 + i * 18} ${124 + (i % 2) * 6} L${20 + i * 18} ${124 + (i % 2) * 6}`).join(' ')} stroke={k('#B6D2E4')} strokeWidth={0.6} opacity={0.7} />
        <Path d={ground([[-3, 136], ...qp(-3, 136, 40, 128, W + 3, 138)], 'mont3')} fill={k('#2F4B3B')} />
        {[...Array(6)].map((_, i) => pine('p' + i, 4 + i * 15 + rnd(i, 7) * 5, 138, 12 + rnd(i, 8) * 6, k('#1F3A2C')))}
      </G>
    );
  }

  if (id === 'ferme') {
    return (
      <G>
        <Path d={ground([[-3, 106], ...qp(-3, 106, 28, 94, 58, 104), ...qp(58, 104, 72, 98, W + 3, 102)], 'ferme1')} fill={k('#8BAE6B')} />
        <Path d={ground([[-3, 116], ...qp(-3, 116, 43, 108, W + 3, 114)], 'ferme2')} fill={k('#C9AD55')} />
        <Path d={[0, 1, 2, 3].map((i) => `M0 ${121 + i * 5} Q43 ${113 + i * 5} 86 ${119 + i * 5}`).join(' ')} stroke={k('#B0923E')} strokeWidth={0.8} fill="none" strokeDasharray="14 3 9 2" />
        <Path d={ground([[-3, 138], ...qp(-3, 138, 43, 130, W + 3, 136)], 'ferme3')} fill={k('#6E9C4A')} />
        {/* la grange rouge */}
        <Path d={prect(10, 110, 20, 14, 'grange', 0.25)} fill={k('#A83A2E')} />
        <Path d={prect(24, 110, 6, 14, 'grangeo', 0.15)} fill="#000" opacity={0.18} />
        <Path d={painted([[8, 111], [20, 100], [32, 111]], { amp: 0.3, step: 4, seed: 'toit' })} fill={k('#5C2A25')} />
        <Path d={prect(16.5, 116, 7, 8, 'porte', 0.15)} fill={k('#E8E0D0')} />
        <Path d="M16.5 116 L23.5 124 M23.5 116 L16.5 124" stroke={k('#A83A2E')} strokeWidth={0.7} />
        <Path d={prect(18.5, 104, 3, 3, 'lucarne', 0.1)} fill={lit} />
        {/* le moulin */}
        <Path d={painted([[62, 126], [63.5, 98], [66.5, 98], [68, 126]], { amp: 0.2, step: 4, seed: 'moulin' })} fill={k('#E9E3D6')} />
        <Path d="M62.5 99 Q65 93.5 67.5 99 Z" fill={k('#7A4A3A')} />
        <Path d={prect(63.8, 118, 2.4, 4, 'porte-moulin', 0.1)} fill={lit} />
        {still ? <G transform="translate(65 97) rotate(20)">{blades(k('#EDE6D6'), k('#8A6A50'))}</G> : null}
        <Circle cx={65} cy={97} r={1.3} fill={k('#5A3A2A')} />
        {/* clôture et moutons */}
        <Path d={'M0 141 L86 141 ' + [...Array(13)].map((_, i) => `M${i * 7} 138 L${i * 7} 144`).join(' ')} stroke={k('#7A5A3E')} strokeWidth={0.85} />
        {[[40, 150], [48, 154], [30, 156]].map(([x, y]) => (
          <G key={x}><Path d={blob(x, y, 3, 2, { lumps: 4, depth: 0.12, seed: 'mouton' + x })} fill={k('#F1EEE6')} /><Circle cx={x + 2.7} cy={y - 0.6} r={1} fill={k('#2A2420')} /></G>
        ))}
      </G>
    );
  }

  if (id === 'chine') {
    return (
      <G>
        <G opacity={0.75}>{[[8, 100, 18, 40], [26, 100, 14, 30], [58, 100, 20, 46], [78, 100, 14, 34]].map(([x, b, w, h], i) => karst('a' + i, x, b, w, h, k('#A7BDB8')))}</G>
        <Path d={prect(-3, 84, W + 6, 20, 'brume1', 1)} fill="#F6EEDC" opacity={n ? 0.04 : 0.2} />
        {[[16, 120, 20, 44], [44, 120, 16, 34], [70, 120, 22, 52]].map(([x, b, w, h], i) => karst('b' + i, x, b, w, h, k('#6F8F86')))}
        <Path d={prect(-3, 108, W + 6, 14, 'brume2', 1)} fill="#F6EEDC" opacity={n ? 0.03 : 0.16} />
        {[[8, 140, 20, 34], [80, 140, 20, 40]].map(([x, b, w, h], i) => karst('c' + i, x, b, w, h, k('#3F5D53')))}
        {pagoda(8, 107, k, lit, 0.5)}
        <Path d={ground([[-3, 138], ...qp(-3, 138, 43, 130, W + 3, 140)], 'riviere')} fill={k('#8DB6C2')} />
        <Path d={[0, 1, 2].map((i) => `M${12 + i * 24} ${146 + (i % 2) * 6} L${22 + i * 24} ${146 + (i % 2) * 6}`).join(' ')} stroke="#F6EEDC" strokeWidth={0.6} opacity={0.35} />
        {still ? <G transform="translate(34 140)">{sampan(k)}</G> : null}
      </G>
    );
  }

  if (id === 'mer') {
    const rx = phase === 'dusk' ? 24 : 63;
    return (
      <G>
        <Path d={ground([[-3, 104], [W + 3, 104]], 'mer', 0.6)} fill={k('#3F7EA6')} />
        <Path d={prect(-3, 104, W + 6, 7, 'mer2', 0.5)} fill={k('#79B0CF')} opacity={0.7} />
        <Path d={[...Array(6)].map((_, i) => rectD(rx - 4 + rnd(i, 1) * 2, 108 + i * 6, 6 - i * 0.6, 0.9)).join('')} fill={phase === 'dusk' ? '#E8A06A' : '#F6EEDC'} opacity={n ? 0.35 : 0.45} />
        <Path d={[...Array(9)].map((_, i) => `M${f1(rnd(i, 2) * 70)} ${116 + i * 5} q2 -1.2 4 0`).join(' ')} stroke="#F6EEDC" strokeWidth={0.6} fill="none" opacity={0.3} />
        {/* la falaise et son phare */}
        <Path d={painted([[58, H + 3], [60, 124], ...qp(60, 124, 64, 114, 72, 112, 3), [W + 3, 111], [W + 3, H + 3]], { amp: 0.8, step: 6, seed: 'falaise' })} fill={k('#6A5F50')} />
        <Path d={painted([[60, 124], ...qp(60, 124, 64, 114, 72, 112, 3), [W + 3, 111], [W + 3, 115], [72, 116], [61, 127]], { amp: 0.4, step: 5, seed: 'falaise2' })} fill={k('#6E9152')} />
        <Path d={painted([[73, 112], [74.3, 92], [77.7, 92], [79, 112]], { amp: 0.15, step: 4, seed: 'phare' })} fill={k('#F1EEE8')} />
        <Path d={rectD(73.9, 97, 4.2, 3) + rectD(73.4, 104, 5.2, 3)} fill={k('#B8372F')} />
        <Path d={prect(73, 91, 6, 1.2, 'galerie-phare', 0.1)} fill={k('#2A2A2A')} />
        <Path d={prect(74.5, 87, 3, 4, 'lanterne-phare', 0.1)} fill={phase === 'day' ? k('#CFE3EA') : '#F1DFA0'} />
        <Path d="M73.8 87 L76 84 L78.2 87 Z" fill={k('#B8372F')} />
        <Path d={painted([[-3, 149], ...qp(-3, 149, 24, 140, 44, H + 3)], { amp: 0.8, step: 6, seed: 'plage' })} fill={k('#D8C39A')} />
        {still ? <G transform="translate(24 104)">{sailboat(k)}</G> : null}
      </G>
    );
  }

  if (id === 'noel') {
    const snow = k('#F2F6FA');
    const warm = '#F1C46E';
    return (
      <G>
        <Path d={ground([[-3, 104], ...qp(-3, 104, 24, 92, 50, 102), ...qp(50, 102, 70, 94, W + 3, 100)], 'noel1')} fill={k('#DDE6EF')} />
        {[...Array(8)].map((_, i) => pine('f' + i, 3 + i * 11 + rnd(i, 1) * 4, 108, 11 + rnd(i, 2) * 4, k('#3F6A58'), snow))}
        <Path d={ground([[-3, 124], ...qp(-3, 124, 40, 114, W + 3, 122)], 'noel2')} fill={k('#EEF3F8')} />
        {house('h1', 6, 132, 13, 9, k, warm)}
        {house('h2', 38, 127, 10, 14, k, warm, true)}
        {house('h3', 62, 134, 13, 9, k, warm)}
        {pine('p1', 27, 146, 20, k('#2C5A44'), snow)}
        {pine('p2', 80, 152, 24, k('#2C5A44'), snow)}
        {[...Array(6)].map((_, i) => <Circle key={'l' + i} cx={23.5 + (i % 3) * 3.5} cy={136 + Math.floor(i / 3) * 4} r={0.7} fill={['#D9645E', '#F1CF80', '#8FC4DE'][i % 3]} />)}
      </G>
    );
  }

  // Jardin japonais (le paysage de base) : le mont, la pagode, l'étang et un érable.
  return (
    <G>
      <Path d={painted([[-3, 112], [34, 62], ...qp(34, 62, 43, 54, 52, 62, 4), [W + 3, 110]], { amp: 1.2, step: 7, seed: 'mont' })} fill={k('#7088AC')} />
      {/* le flanc du mont à l'ombre, loin du soleil */}
      <Path d={painted([[-3, 112], [34, 62], [38, 60], [24, 112]], { amp: 0.8, step: 6, seed: 'monto' })} fill={k('#5E7598')} />
      <Path d={painted([[29, 69], [34, 62], ...qp(34, 62, 43, 54, 52, 62, 4), [57, 69], [52, 67], [47, 71], [43, 66], [38, 71], [34, 67]], { amp: 0.3, step: 4, seed: 'neige' })} fill={k('#F3F6FA')} />
      <Path d={ground([[-3, 114], ...qp(-3, 114, 18, 102, 38, 111), ...qp(38, 111, 58, 101, W + 3, 108)], 'colline1')} fill={k('#5F8D5B')} />
      <Path d={ground([[-3, 128], ...qp(-3, 128, 30, 119, W + 3, 125)], 'colline2')} fill={k('#3E6A3D')} />
      <Path d={blob(34, 142, 24, 5, { lumps: 4, depth: 0.06, seed: 'etang' })} fill={k('#86B6D2')} />
      {n ? <Path d={blob(34, 142, 3, 1.1, { lumps: 3, depth: 0.05, seed: 'reflet' })} fill="#EDE6CC" opacity={0.6} /> : null}
      {pagoda(70, 125, k, lit)}
      <Line x1={10} y1={130} x2={10} y2={118} stroke={k('#4A3428')} strokeWidth={1.4} />
      <Path d={blob(6, 116, 5, 4.6, { lumps: 5, depth: 0.12, seed: 'erable1' })} fill={k('#A84A3A')} />
      <Path d={blob(13, 114, 5.5, 5, { lumps: 5, depth: 0.12, seed: 'erable2' })} fill={k('#A84A3A')} />
      <Path d={blob(10, 110, 4.5, 4, { lumps: 5, depth: 0.12, seed: 'erable3' })} fill={k('#C8664C')} />
    </G>
  );
}

// La fenêtre (cadre + paysage), à placer dans un SVG en unités de la pièce.
export function WindowArt({ id, phase, still, uid, frame }) {
  const outer = painted(ARCH_OUT, { amp: 0.4, step: 6, seed: 'cadre' });
  return (
    <G>
      <Defs>
        <ClipPath id={'gl' + uid}><Path d={GLASS_D} /></ClipPath>
      </Defs>
      <Path d={outer} fill={frame} />
      <G transform={`translate(${GLASS.x} ${GLASS.y})`}>
        <G clipPath={`url(#gl${uid})`}>
          <Sky phase={phase} />
          <Scene id={id} phase={phase} still={still} />
          <Dry d={dry(2, 114, 82, 44, { n: 8, seed: 'sol' + id })} color="#0A100E" w={1.4} op={0.14} />
        </G>
        <Path d={GLASS_D} fill="none" stroke="#0A100E" strokeOpacity={0.4} strokeWidth={1.6} />
      </G>
      <Ink d={outer} w={1} op={0.7} />
    </G>
  );
}

// Les croisillons et l'appui de fenêtre (posés au-dessus des animations).
export function WindowBars({ frame, edge }) {
  const sill = prect(WIN.x0 - 6, WIN.bot, WIN.x1 - WIN.x0 + 12, 6, 'appui', 0.4);
  return (
    <G>
      <Path d={prect(WIN.cx - 1.2, GLASS.y, 2.4, WIN.bot - GLASS.y, 'meneau', 0.25) + ' ' + prect(GLASS.x, GLASS.y + R - 1.2, W, 2.4, 'traverse', 0.25)} fill={frame} />
      <Path d={prect(WIN.x0 - 4, WIN.bot + 6, WIN.x1 - WIN.x0 + 8, 4, 'appui-ombre', 0.3)} fill="#000" opacity={0.25} />
      <Path d={sill} fill={edge} />
      <Path d={prect(WIN.x0 - 6, WIN.bot, (WIN.x1 - WIN.x0 + 12) * 0.6, 1.2, 'appui-lit', 0.15)} fill="#FFFFFF" opacity={0.12} />
      <Ink d={sill} w={0.8} op={0.65} />
    </G>
  );
}

// Aperçu de la boutique : la fenêtre seule.
export const LandscapeArt = React.memo(function LandscapeArt({ id, phase, width = 58 }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const vx = WIN.x0 - 7, vy = WIN.top - 2, vw = WIN.x1 - WIN.x0 + 14, vh = WIN.bot - WIN.top + 14;
  return (
    <Svg width={width} height={(width * vh) / vw} viewBox={`${vx} ${vy} ${vw} ${vh}`}>
      <WindowArt id={id} phase={phase} still uid={uid} frame="#4A3423" />
      <WindowBars frame="#4A3423" edge="#5C412D" />
    </Svg>
  );
});

// Le paysage nu, sans cadre ni barreaux : derrière la baie vitrée du chat (src/cat/Room.js).
export const Landscape = React.memo(function Landscape({ id, phase, width, still }) {
  return (
    <Svg width={width} height={(width * 165) / 86} viewBox="0 0 86 165">
      <Sky phase={phase} />
      <Scene id={id} phase={phase} still={still} />
    </Svg>
  );
});

// ——— La vie du paysage (couche animée, coordonnées locales × s) ———
// Tout y va lentement (durées ×1,5 par rapport à la première version) et rien ne pulse.

// Le hasard des animations spéciales (feux d'artifice, étoile filante) : une suite fixe.
const burstRnd = rng('surprise');

// Une valeur qui va de 0 à 1, en boucle (avec une pause avant chaque passage) ou une seule fois.
function useRun(dur, { delay = 0, loop = true, onDone, easing = Easing.linear } = {}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    const t = Animated.timing(v, { toValue: 1, duration: dur, easing, useNativeDriver: native });
    const seq = Animated.sequence([Animated.delay(delay), t]);
    const a = loop ? Animated.loop(seq) : seq;
    a.start(({ finished }) => { if (!loop && finished && onDone) onDone(); });
    return () => a.stop();
  }, []);
  return v;
}

function Bird({ s, y, dur, delay = 0, color, size = 7, loop = true, onDone, dx = 0, dy = 0, flap = 420 }) {
  const v = useRun(dur, { delay, loop, onDone });
  const f = useRun(flap);
  const w = size * s;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: 0, top: (y + dy) * s, width: w, height: w / 2,
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [(dx - size - 4) * s, (W + 20 + dx) * s] }) },
        { translateY: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -3 * s, 0, 3 * s, 0] }) },
      ],
    }}>
      <Animated.View style={{ transform: [{ scaleY: f.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.25, 1] }) }] }}>
        <Svg width={w} height={w / 2} viewBox="0 0 12 6"><Path d="M0 2.2 Q3 -0.4 6 3 Q9 -0.4 12 2.2" stroke={color} strokeWidth={1.3} fill="none" strokeLinecap="round" /></Svg>
      </Animated.View>
    </Animated.View>
  );
}

const FLOCK = [[0, 0], [-7, -3], [-7, 3], [-14, -6], [-14, 6]];
function Flock({ s, color, size = 6, dur = 10500, y = 36, onDone }) {
  return <>{FLOCK.map(([dx, dy], i) => <Bird key={i} s={s} y={y} dur={dur} loop={false} onDone={i === 0 ? onDone : undefined} dx={dx} dy={dy} color={color} size={size} />)}</>;
}

function Firefly({ s, i, a }) {
  const v = useRun(3600 + rnd(i, 7) * 3300, { delay: rnd(i, 8) * 4500 });
  const x = a.x0 + rnd(i, 5) * (a.x1 - a.x0), y = a.y0 + rnd(i, 6) * (a.y1 - a.y0), d = 2 * s;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: x * s, top: y * s, width: d, height: d, borderRadius: d, backgroundColor: '#DCE6A0',
      opacity: 0.8,
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (rnd(i, 9) - 0.5) * 8 * s, 0] }) },
        { translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -(2 + rnd(i, 10) * 4) * s, 0] }) },
      ],
    }} />
  );
}

function ShootingStar({ s, loop = true, delay = 0, onDone, x = 70, y = 12 }) {
  const v = useRun(1650, { delay, loop, onDone, easing: Easing.out(Easing.quad) });
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: x * s, top: y * s, width: 16 * s, height: Math.max(1, 1.2 * s), borderRadius: 2, backgroundColor: '#FFFFFF',
      opacity: v.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -40 * s] }) },
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 18 * s] }) },
        { rotate: '-24deg' },
      ],
    }} />
  );
}

function Plane({ s, night, loop = true, delay = 2000, dur = 30000, onDone }) {
  const v = useRun(dur, { delay, loop, onDone });
  const b = useRun(1650);
  const w = 14 * s, body = night ? '#9AA6BD' : '#F4F6F8', wing = night ? '#7E8AA3' : '#D7DDE4';
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: 0, top: 16 * s, width: w, height: w * 0.45,
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-w - 4 * s, (W + 4) * s] }) },
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6 * s, 0] }) },
      ],
    }}>
      <Svg width={w} height={w * 0.45} viewBox="0 0 14 6.3">
        <Path d="M1 3 L12 2.4 Q13.6 2.6 12 3.6 L1 3.6 Z" fill={body} />
        <Path d="M5 3 L8.5 0.4 L9.6 0.4 L7.6 3 Z M5.4 3.4 L8 6 L9 6 L7.4 3.4 Z" fill={wing} />
        <Path d="M1 3 L1.2 0.6 L2.2 0.6 L3.6 3 Z" fill={wing} />
      </Svg>
      {night ? <Animated.View style={{ position: 'absolute', left: 0, top: 1.2 * s, width: 2 * s, height: 2 * s, borderRadius: 2 * s, backgroundColor: '#FF5A5A', opacity: b.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [1, 1, 0, 0] }) }} /> : null}
    </Animated.View>
  );
}

function Windmill({ s, k }) {
  const v = useRun(12000);
  const d = 26 * s;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: (65 - 13) * s, top: (97 - 13) * s, width: d, height: d,
      transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
    }}>
      <Svg width={d} height={d} viewBox="-13 -13 26 26">{blades(k('#EDE6D6'), k('#8A6A50'))}<Circle cx={0} cy={0} r={1.3} fill={k('#5A3A2A')} /></Svg>
    </Animated.View>
  );
}

function Lantern({ s, i, loop = true, delay, onDone }) {
  const v = useRun(13500 + rnd(i, 3) * 4500, { delay: delay == null ? i * 2200 : delay, loop, onDone, easing: Easing.out(Easing.quad) });
  const x = 10 + rnd(i, 4) * 66;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: x * s, top: 140 * s, width: 3 * s, height: 3.8 * s, borderRadius: 1.2 * s, backgroundColor: '#E8954A',
      opacity: v.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 0.8, 0.8, 0] }),
      transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -120 * s] }) },
        { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (rnd(i, 5) - 0.5) * 12 * s, (rnd(i, 6) - 0.5) * 16 * s] }) },
      ],
    }} />
  );
}

// Un bateau qui dérive doucement d'un côté à l'autre en se balançant.
function Drift({ s, x0, x1, y, dur, w, h, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const e = Easing.inOut(Easing.sin);
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: dur, easing: e, useNativeDriver: native }),
      Animated.timing(v, { toValue: 0, duration: dur, easing: e, useNativeDriver: native }),
    ]));
    a.start();
    return () => a.stop();
  }, []);
  const bob = useRun(3900);
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: 0, top: (y - h) * s, width: w * s, height: h * s,
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [x0 * s, x1 * s] }) },
        { translateY: bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.6 * s, 0] }) },
      ],
    }}>
      <Svg width={w * s} height={h * s} viewBox={`0 0 ${w} ${h}`}>{children}</Svg>
    </Animated.View>
  );
}

// Le faisceau du phare, qui balaie la mer la nuit.
function Beam({ s }) {
  const v = useRun(10500, { easing: Easing.inOut(Easing.sin) });
  const L = 46;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: (76 - L) * s, top: (89 - 5) * s, width: 2 * L * s, height: 10 * s,
      transform: [{ scaleX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, -1, 1] }) }],
    }}>
      <Svg width={2 * L * s} height={10 * s} viewBox={`0 0 ${2 * L} 10`}><Polygon points={`${L},5 0,0 0,10`} fill="#F1DFA0" opacity={0.2} /></Svg>
    </Animated.View>
  );
}

function Flake({ s, i }) {
  const v = useRun(7800 + rnd(i, 1) * 6300, { delay: rnd(i, 2) * 5000 });
  const d = (1 + rnd(i, 3) * 1.4) * s;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: rnd(i, 4) * W * s, top: -4 * s, width: d, height: d, borderRadius: d, backgroundColor: '#FFFFFF', opacity: 0.9,
      transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, (H + 8) * s] }) },
        { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 4 * s, -2 * s] }) },
      ],
    }} />
  );
}

const SPARK = ['#F1CF80', '#D9707A', '#8FC4DE', '#B9A2D6', '#9CCFA6'];
function Fireworks({ s, delay = 0, onDone }) {
  const v = useRun(3300, { loop: false, delay, onDone });
  const p = useRef({ x: 16 + burstRnd() * 54, y: 18 + burstRnd() * 30, c: SPARK[Math.floor(burstRnd() * SPARK.length)] }).current;
  const d = 2 * s;
  return (
    <>
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', left: p.x * s, top: 150 * s, width: 1.4 * s, height: 4 * s, borderRadius: s, backgroundColor: '#FFE7B0',
        opacity: v.interpolate({ inputRange: [0, 0.05, 0.28, 0.3, 1], outputRange: [0, 1, 1, 0, 0] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, (p.y - 150) * s, (p.y - 150) * s] }) }],
      }} />
      {[...Array(14)].map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <Animated.View key={i} pointerEvents="none" style={{
            position: 'absolute', left: p.x * s - d / 2, top: p.y * s - d / 2, width: d, height: d, borderRadius: d, backgroundColor: p.c,
            opacity: v.interpolate({ inputRange: [0, 0.29, 0.31, 0.75, 1], outputRange: [0, 0, 1, 0.8, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0, Math.cos(a) * 16 * s] }) },
              { translateY: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0, Math.sin(a) * 16 * s + 5 * s] }) },
            ],
          }} />
        );
      })}
    </>
  );
}

// Le traîneau du père Noël, qui traverse le ciel.
function Sleigh({ s, loop = false, delay = 0, onDone }) {
  const v = useRun(16500, { loop, delay, onDone });
  const w = 30 * s, h = 9 * s, col = '#F3D58A';
  const deer = (x) => (
    <G key={x}>
      <Ellipse cx={x + 3} cy={5} rx={3} ry={1.3} fill={col} />
      <Path d={`M${x + 5.4} 4.6 L${x + 6.6} 3.2`} stroke={col} strokeWidth={0.9} />
      <Circle cx={x + 6.9} cy={3} r={0.9} fill={col} />
      <Path d={`M${x + 6.6} 2.3 l-0.4 -1.4 M${x + 7.1} 2.3 l0.5 -1.3`} stroke={col} strokeWidth={0.4} />
      <Path d={`M${x + 1} 6 l-1 1.6 M${x + 2} 6 l0.4 1.8 M${x + 4} 6 l-0.8 1.7 M${x + 5} 6 l0.8 1.6`} stroke={col} strokeWidth={0.45} />
    </G>
  );
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: 0, top: 18 * s, width: w, height: h,
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-w, (W + 2) * s] }) },
        { translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [14 * s, 0, 10 * s] }) },
      ],
    }}>
      <Svg width={w} height={h} viewBox="0 0 30 9">
        <Path d="M1 5 L8 5 L9 3 L10 3 L9 6 Q8 7.5 6 7.5 L1 7.5 Q0 7.5 0.5 6.8 Z" fill={col} />
        <Circle cx={4} cy={3.6} r={1.6} fill={col} />
        <Line x1={9} y1={4.6} x2={22} y2={4.8} stroke={col} strokeWidth={0.4} />
        {deer(14)}{deer(21)}
      </Svg>
    </Animated.View>
  );
}

// L'animation spéciale quand on touche la fenêtre.
const SPECIAL = {
  day: { paris: 'plane', neige: 'eagle', jardin: 'flock', ville: 'plane', foret: 'flock', montagne: 'eagle', ferme: 'flock', chine: 'cranes', mer: 'flock', noel: 'sleigh' },
  night: { paris: 'fireworks', neige: 'star', jardin: 'star', ville: 'fireworks', foret: 'star', montagne: 'star', ferme: 'star', chine: 'lanterns', mer: 'star', noel: 'sleigh' },
};
export const specialOf = (id, phase) => SPECIAL[phase === 'night' ? 'night' : 'day'][id] || 'flock';

function Burst({ type, s, phase, onDone }) {
  // Position de l'étoile filante, tirée une seule fois (un nouveau rendu ne la déplace pas).
  const star = useRef(null);
  if (!star.current) star.current = { x: 56 + burstRnd() * 24, y: 6 + burstRnd() * 20 };
  const bc = phase === 'dusk' ? '#2A1E2E' : '#2B323A';
  if (type === 'flock') return <Flock s={s} color={bc} onDone={onDone} />;
  if (type === 'cranes') return <Flock s={s} color="#F4F1EA" size={8} dur={13500} y={30} onDone={onDone} />;
  if (type === 'eagle') return <Bird s={s} y={30} dur={13500} size={12} flap={1350} loop={false} color={bc} onDone={onDone} />;
  if (type === 'plane') return <Plane s={s} night={false} loop={false} delay={0} dur={12000} onDone={onDone} />;
  if (type === 'fireworks') return <><Fireworks s={s} /><Fireworks s={s} delay={600} onDone={onDone} /></>;
  if (type === 'lanterns') return <>{[0, 1, 2, 3, 4, 5].map((i) => <Lantern key={i} s={s} i={i + 10} loop={false} delay={i * 350} onDone={i === 5 ? onDone : undefined} />)}</>;
  if (type === 'sleigh') return <Sleigh s={s} onDone={onDone} />;
  return <ShootingStar s={s} loop={false} onDone={onDone} x={star.current.x} y={star.current.y} />;
}

// La vie permanente du paysage + l'animation spéciale en cours (burst).
// painted : le paysage est une image peinte (src/cat/pics.js), qui a déjà son moulin et son voilier.
export function WindowLife({ id, phase, s, burst, onBurstEnd, painted: pic }) {
  const n = phase === 'night';
  const k = toner(phase);
  const bc = phase === 'dusk' ? '#2A1E2E' : '#2B323A';
  const birds = (c = bc, size = 7) => [
    <Bird key="b1" s={s} y={40} dur={21000} delay={2000} color={c} size={size} />,
    <Bird key="b2" s={s} y={54} dur={25500} delay={8000} color={c} size={size * 0.8} />,
  ];
  const flies = (count, a) => [...Array(count)].map((_, i) => <Firefly key={'f' + i} s={s} i={i} a={a} />);
  let life = null;
  if (id === 'ville') life = <Plane s={s} night={n} />;
  else if (id === 'paris') life = n ? <ShootingStar s={s} delay={7000} /> : <>{birds()}<Plane s={s} night={n} delay={12000} /></>;
  else if (id === 'neige') life = <>{[...Array(12)].map((_, i) => <Flake key={i} s={s} i={i} />)}{n ? <ShootingStar s={s} delay={8000} /> : null}</>;
  else if (id === 'foret') life = n ? flies(9, { x0: 4, x1: 82, y0: 116, y1: 160 }) : birds();
  else if (id === 'montagne') life = n ? <ShootingStar s={s} delay={6000} /> : <Bird s={s} y={34} dur={24000} delay={3000} size={11} flap={1350} color={bc} />;
  else if (id === 'ferme') life = <>{pic ? null : <Windmill s={s} k={k} />}{n ? flies(4, { x0: 4, x1: 82, y0: 128, y1: 160 }) : birds()}</>;
  else if (id === 'chine') {
    life = (
      <>
        <Drift s={s} x0={8} x1={62} y={147} dur={24000} w={14} h={7}>{sampan(k)}</Drift>
        {n ? [0, 1, 2, 3].map((i) => <Lantern key={i} s={s} i={i} />) : birds('#F4F1EA', 9)}
      </>
    );
  } else if (id === 'mer') {
    life = (
      <>
        {n ? <>{pic ? null : <Beam s={s} />}<ShootingStar s={s} delay={9000} /></> : birds('#3A4450')}
        {pic ? null : <Drift s={s} x0={4} x1={44} y={118} dur={30000} w={12} h={14}>{sailboat(k)}</Drift>}
      </>
    );
  } else if (id === 'noel') life = <>{[...Array(16)].map((_, i) => <Flake key={i} s={s} i={i} />)}{n ? <Sleigh s={s} loop delay={14000} /> : null}</>;
  else life = n ? <>{flies(6, { x0: 4, x1: 82, y0: 112, y1: 150 })}<ShootingStar s={s} delay={9000} /></> : birds();
  return (
    <>
      {life}
      {burst ? <Burst key={burst.key} type={burst.type} s={s} phase={phase} onDone={onBurstEnd} /> : null}
    </>
  );
}
