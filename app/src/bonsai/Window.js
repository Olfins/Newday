// La fenêtre de la pièce du bonsaï : une grande fenêtre en arc qui donne sur un paysage.
// Le paysage s'achète dans la boutique (catégorie « Paysages »).
// Le ciel suit l'heure du téléphone : jour (8 h – 18 h), crépuscule (6 h – 8 h et 18 h – 21 h), nuit (21 h – 6 h).
// Chaque paysage a sa petite vie (oiseaux, lucioles, moulin, bateau, neige…) et, quand on touche la fenêtre,
// une animation spéciale (vol d'oiseaux, étoile filante, feu d'artifice, traîneau…).
// Le dessin fixe est en SVG ; ce qui bouge est une couche de Views animées posée par-dessus (comme PomoAnim).
import React, { useEffect, useId, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

const native = Platform.OS !== 'web';

// Géométrie, dans les unités de la pièce (360 × 300).
export const WIN = { x0: 132, x1: 228, top: 28, bot: 198, cx: 180, R: 48 };
export const GLASS = { x: 137, y: 33, w: 86, h: 165, r: 43 };
const W = GLASS.w, H = GLASS.h, R = GLASS.r;
const GLASS_D = `M0 ${H} L0 ${R} A${R} ${R} 0 0 1 ${W} ${R} L${W} ${H} Z`;
const OUTER_D = `M${WIN.x0} ${WIN.bot} L${WIN.x0} ${WIN.top + WIN.R} A${WIN.R} ${WIN.R} 0 0 1 ${WIN.x1} ${WIN.top + WIN.R} L${WIN.x1} ${WIN.bot} Z`;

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
// Les couleurs du paysage passent au bleu de la nuit ou aux tons chauds du crépuscule.
const toner = (phase) => phase === 'night' ? (c) => mix(c, '#0B1230', 0.68) : phase === 'dusk' ? (c) => mix(c, '#4A2A48', 0.3) : (c) => c;

const SKY = {
  day: [['0', '#4A88C7'], ['1', '#CDE6F3']],
  dusk: [['0', '#2B2F63'], ['0.55', '#D9795A'], ['1', '#F5C27E']],
  night: [['0', '#040714'], ['1', '#1A2A50']],
};

// ——— Éléments de décor réutilisés ———

const cloud = (x, y, c) => (
  <G key={'c' + x}>
    <Ellipse cx={x} cy={y} rx={9} ry={3.2} fill={c} />
    <Ellipse cx={x - 4} cy={y - 2} rx={4.5} ry={3} fill={c} />
    <Ellipse cx={x + 3} cy={y - 3} rx={5} ry={3.6} fill={c} />
  </G>
);

function Sky({ phase, uid }) {
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill={`url(#sky${uid})`} />
      {phase === 'night' ? [...Array(18)].map((_, i) => (
        <Circle key={i} cx={rnd(i, 1) * W} cy={rnd(i, 2) * 86} r={0.35 + rnd(i, 3) * 0.55} fill="#FFFFFF" opacity={0.45 + rnd(i, 4) * 0.55} />
      )) : null}
      {phase === 'day' ? (
        <G>
          <Circle cx={64} cy={22} r={15} fill="#FFE9A0" opacity={0.25} />
          <Circle cx={64} cy={22} r={10} fill="#FFE07A" opacity={0.35} />
          <Circle cx={64} cy={22} r={6.5} fill="#FFD54A" />
        </G>
      ) : null}
      {phase === 'dusk' ? <G><Circle cx={24} cy={94} r={18} fill="#FFB36B" opacity={0.3} /><Circle cx={24} cy={94} r={9} fill="#FF9A55" /></G> : null}
      {phase === 'night' ? (
        <G>
          <Circle cx={62} cy={24} r={12} fill="#DCE4FF" opacity={0.12} />
          <Circle cx={62} cy={24} r={6} fill="#F1ECD6" />
          <Circle cx={60} cy={22.5} r={1.2} fill="#D8D0B4" />
          <Circle cx={64.2} cy={26} r={0.9} fill="#D8D0B4" />
        </G>
      ) : null}
      {phase !== 'night' ? <G opacity={phase === 'day' ? 0.85 : 0.55}>{cloud(16, 34, phase === 'day' ? '#FFFFFF' : '#F7B9A0')}{cloud(58, 50, phase === 'day' ? '#FFFFFF' : '#F7B9A0')}</G> : null}
    </G>
  );
}

const pine = (key, x, y, h, col, snow) => (
  <G key={key}>
    <Path d={`M${x} ${y - h} L${x + h * 0.26} ${y - h * 0.5} L${x + h * 0.15} ${y - h * 0.5} L${x + h * 0.36} ${y} L${x - h * 0.36} ${y} L${x - h * 0.15} ${y - h * 0.5} L${x - h * 0.26} ${y - h * 0.5} Z`} fill={col} />
    {snow ? <Path d={`M${x} ${y - h} L${x + h * 0.13} ${y - h * 0.75} L${x} ${y - h * 0.7} L${x - h * 0.13} ${y - h * 0.75} Z M${x - h * 0.26} ${y - h * 0.5} L${x} ${y - h * 0.6} L${x + h * 0.26} ${y - h * 0.5} L${x} ${y - h * 0.54} Z`} fill={snow} /> : null}
  </G>
);

const karst = (key, x, base, w, h, col) => (
  <Path key={key} d={`M${x - w / 2} ${base} C${x - w / 2} ${base - h * 0.85} ${x - w * 0.22} ${base - h} ${x} ${base - h} C${x + w * 0.22} ${base - h} ${x + w / 2} ${base - h * 0.85} ${x + w / 2} ${base} Z`} fill={col} />
);

const pagoda = (x, y, k, lit, sc = 1) => (
  <G transform={`translate(${x} ${y}) scale(${sc})`}>
    {[0, 1, 2].map((i) => {
      const yy = -i * 9, bw = 10 - i * 2;
      return (
        <G key={i}>
          <Rect x={-bw / 2} y={yy - 7} width={bw} height={7} fill={k('#A8463C')} />
          {i === 0 ? <Rect x={-1.2} y={yy - 4.5} width={2.4} height={4.5} fill={lit} /> : null}
          <Path d={`M${-bw / 2 - 4} ${yy - 6} Q${-bw / 2} ${yy - 8} 0 ${yy - 11} Q${bw / 2} ${yy - 8} ${bw / 2 + 4} ${yy - 6} Z`} fill={k('#3B2A2A')} />
        </G>
      );
    })}
    <Line x1={0} y1={-28} x2={0} y2={-34} stroke={k('#3B2A2A')} strokeWidth={0.8} />
  </G>
);

const house = (key, x, y, w, h, k, lit, spire) => (
  <G key={key}>
    <Rect x={x} y={y - h} width={w} height={h} fill={k('#8A5A44')} />
    <Path d={`M${x - 2} ${y - h + 0.5} L${x + w / 2} ${y - h - w * 0.5} L${x + w + 2} ${y - h + 0.5} Z`} fill={k('#F2F5F8')} />
    {spire ? <Path d={`M${x + w / 2} ${y - h - w * 0.5} L${x + w / 2} ${y - h - w * 0.5 - 8} M${x + w / 2 - 1.6} ${y - h - w * 0.5 - 6} L${x + w / 2 + 1.6} ${y - h - w * 0.5 - 6}`} stroke={k('#8A5A44')} strokeWidth={0.9} /> : null}
    <Rect x={x + w * 0.18} y={y - h * 0.7} width={w * 0.24} height={h * 0.32} fill={lit} />
    <Rect x={x + w * 0.58} y={y - h * 0.7} width={w * 0.24} height={h * 0.32} fill={lit} />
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
  const k = id === 'noel' && phase === 'night' ? (c) => mix(c, '#1A2650', 0.45) : toner(phase);
  const n = phase === 'night';
  const lit = n ? '#FFD27A' : phase === 'dusk' ? '#F2C46E' : k('#3A3030');

  if (id === 'ville') {
    const far = [[0, 12, 72], [11, 9, 84], [20, 12, 66], [60, 11, 76], [70, 16, 62]];
    const near = [[-2, 14, 98], [11, 12, 86], [23, 11, 104], [34, 13, 82], [63, 11, 92], [73, 15, 84]];
    const win = (i, j) => n ? (rnd(i, j) > 0.42 ? '#FFD27A' : '#1B2438') : phase === 'dusk' ? (rnd(i, j) > 0.72 ? '#FFCF8A' : k('#6A7890')) : '#B9D3E8';
    const building = (key, x, w, top, col, idx) => {
      const rows = [];
      for (let yy = top + 3, r = 0; yy < 150; yy += 5, r++) {
        for (let xx = x + 2, c = 0; xx < x + w - 2.5; xx += 3.4, c++) rows.push(<Rect key={r + '-' + c} x={xx} y={yy} width={1.7} height={2.2} fill={win(idx * 31 + r, c)} />);
      }
      return <G key={key}><Rect x={x} y={top} width={w} height={H - top} fill={col} />{rows}</G>;
    };
    return (
      <G>
        {far.map(([x, w, top], i) => <Rect key={'f' + i} x={x} y={top} width={w} height={H - top} fill={k('#8496AF')} opacity={0.8} />)}
        {/* la grande tour à flèche, façon gratte-ciel new-yorkais */}
        <Rect x={47} y={58} width={12} height={H - 58} fill={k('#5A6884')} />
        <Rect x={49.5} y={48} width={7} height={10} fill={k('#5A6884')} />
        <Rect x={51.5} y={40} width={3} height={8} fill={k('#5A6884')} />
        <Line x1={53} y1={40} x2={53} y2={24} stroke={k('#5A6884')} strokeWidth={0.9} />
        {n ? <Circle cx={53} cy={24} r={1} fill="#FF5A5A" /> : null}
        {building('t', 47, 12, 58, k('#5A6884'), 9)}
        {near.map(([x, w, top], i) => building('n' + i, x, w, top, k('#46536A'), i))}
        <Rect x={0} y={150} width={W} height={15} fill={k('#2E3646')} />
        {n ? [...Array(7)].map((_, i) => <Circle key={i} cx={6 + i * 12.5} cy={150} r={0.9} fill="#FFE7A8" />) : null}
      </G>
    );
  }

  if (id === 'foret') {
    return (
      <G>
        <Path d="M0 100 Q22 84 42 96 Q62 82 86 93 L86 165 L0 165 Z" fill={k('#8AA3AC')} />
        {[...Array(9)].map((_, i) => pine('f' + i, i * 10.5 + rnd(i, 1) * 4, 114, 18 + rnd(i, 2) * 8, k('#557F68')))}
        <Rect x={0} y={106} width={W} height={10} fill="#FFFFFF" opacity={n ? 0.03 : 0.12} />
        {[...Array(7)].map((_, i) => pine('m' + i, i * 13 + rnd(i, 3) * 5, 130, 26 + rnd(i, 4) * 10, k('#37624A')))}
        <Rect x={0} y={128} width={W} height={37} fill={k('#2B4D36')} />
        {[...Array(5)].map((_, i) => pine('n' + i, i * 20 + rnd(i, 5) * 6 - 4, 168, 44 + rnd(i, 6) * 14, k('#1E3D2C')))}
      </G>
    );
  }

  if (id === 'montagne') {
    const snow = k('#F4F7FA');
    return (
      <G>
        <Path d="M0 98 L18 58 L30 74 L46 38 L62 70 L74 52 L86 70 L86 165 L0 165 Z" fill={k('#7D8FAA')} />
        <Path d="M46 38 L62 70 L50 66 Z M74 52 L86 70 L78 66 Z" fill={k('#62738F')} />
        <Path d="M40 50 L46 38 L52 50 L49 47 L46 51 L43 47 Z M14 67 L18 58 L22 66 L20 64 L18 67 L16 64 Z M70 60 L74 52 L78 58 L76 57 L74 60 L72 57 Z" fill={snow} />
        <Path d="M0 114 L20 86 L36 102 L58 80 L86 106 L86 165 L0 165 Z" fill={k('#4F627A')} />
        <Path d="M58 80 L86 106 L66 100 Z" fill={k('#3E4F66')} />
        <Path d="M53 86 L58 80 L64 86 L61 85 L58 88 L55 85 Z" fill={snow} />
        <Rect x={0} y={118} width={W} height={22} fill={k('#7FA9C9')} />
        {[0, 1, 2, 3].map((i) => <Line key={i} x1={10 + i * 18} y1={124 + (i % 2) * 6} x2={20 + i * 18} y2={124 + (i % 2) * 6} stroke={k('#B6D2E4')} strokeWidth={0.6} opacity={0.7} />)}
        <Path d="M0 136 Q40 128 86 138 L86 165 L0 165 Z" fill={k('#2F4B3B')} />
        {[...Array(6)].map((_, i) => pine('p' + i, 4 + i * 15 + rnd(i, 7) * 5, 138, 12 + rnd(i, 8) * 6, k('#1F3A2C')))}
      </G>
    );
  }

  if (id === 'ferme') {
    return (
      <G>
        <Path d="M0 106 Q28 94 58 104 Q72 98 86 102 L86 165 L0 165 Z" fill={k('#8BAE6B')} />
        <Path d="M0 116 Q43 108 86 114 L86 165 L0 165 Z" fill={k('#C9AD55')} />
        {[0, 1, 2, 3].map((i) => <Path key={i} d={`M0 ${121 + i * 5} Q43 ${113 + i * 5} 86 ${119 + i * 5}`} stroke={k('#B0923E')} strokeWidth={0.8} fill="none" />)}
        <Path d="M0 138 Q43 130 86 136 L86 165 L0 165 Z" fill={k('#6E9C4A')} />
        {/* la grange rouge */}
        <Rect x={10} y={110} width={20} height={14} fill={k('#A83A2E')} />
        <Path d="M8 111 L20 100 L32 111 Z" fill={k('#5C2A25')} />
        <Rect x={16.5} y={116} width={7} height={8} fill={k('#E8E0D0')} />
        <Path d="M16.5 116 L23.5 124 M23.5 116 L16.5 124" stroke={k('#A83A2E')} strokeWidth={0.7} />
        <Rect x={18.5} y={104} width={3} height={3} fill={lit} />
        {/* le moulin */}
        <Path d="M62 126 L63.5 98 L66.5 98 L68 126 Z" fill={k('#E9E3D6')} />
        <Path d="M62.5 99 Q65 93.5 67.5 99 Z" fill={k('#7A4A3A')} />
        <Rect x={63.8} y={118} width={2.4} height={4} fill={lit} />
        {still ? <G transform="translate(65 97) rotate(20)">{blades(k('#EDE6D6'), k('#8A6A50'))}</G> : null}
        <Circle cx={65} cy={97} r={1.3} fill={k('#5A3A2A')} />
        {/* clôture et moutons */}
        <Line x1={0} y1={141} x2={86} y2={141} stroke={k('#7A5A3E')} strokeWidth={0.8} />
        {[...Array(13)].map((_, i) => <Line key={i} x1={i * 7} y1={138} x2={i * 7} y2={144} stroke={k('#7A5A3E')} strokeWidth={0.9} />)}
        {[[40, 150], [48, 154], [30, 156]].map(([x, y]) => (
          <G key={x}><Ellipse cx={x} cy={y} rx={3} ry={2} fill={k('#F1EEE6')} /><Circle cx={x + 2.7} cy={y - 0.6} r={1} fill={k('#2A2420')} /></G>
        ))}
      </G>
    );
  }

  if (id === 'chine') {
    return (
      <G>
        <G opacity={0.75}>{[[8, 100, 18, 40], [26, 100, 14, 30], [58, 100, 20, 46], [78, 100, 14, 34]].map(([x, b, w, h], i) => karst('a' + i, x, b, w, h, k('#A7BDB8')))}</G>
        <Rect x={0} y={84} width={W} height={20} fill="#FFFFFF" opacity={n ? 0.04 : 0.2} />
        {[[16, 120, 20, 44], [44, 120, 16, 34], [70, 120, 22, 52]].map(([x, b, w, h], i) => karst('b' + i, x, b, w, h, k('#6F8F86')))}
        <Rect x={0} y={108} width={W} height={14} fill="#FFFFFF" opacity={n ? 0.03 : 0.16} />
        {[[8, 140, 20, 34], [80, 140, 20, 40]].map(([x, b, w, h], i) => karst('c' + i, x, b, w, h, k('#3F5D53')))}
        {pagoda(8, 107, k, lit, 0.5)}
        <Path d="M0 138 Q43 130 86 140 L86 165 L0 165 Z" fill={k('#8DB6C2')} />
        {[0, 1, 2].map((i) => <Line key={i} x1={12 + i * 24} y1={146 + (i % 2) * 6} x2={22 + i * 24} y2={146 + (i % 2) * 6} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.35} />)}
        {still ? <G transform="translate(34 140)">{sampan(k)}</G> : null}
      </G>
    );
  }

  if (id === 'mer') {
    const rx = phase === 'dusk' ? 24 : 63;
    return (
      <G>
        <Rect x={0} y={104} width={W} height={61} fill={k('#3F7EA6')} />
        <Rect x={0} y={104} width={W} height={7} fill={k('#79B0CF')} opacity={0.7} />
        {[...Array(6)].map((_, i) => <Rect key={'r' + i} x={rx - 4 + rnd(i, 1) * 2} y={108 + i * 6} width={6 - i * 0.6} height={0.9} fill={phase === 'dusk' ? '#FFB36B' : '#FFFFFF'} opacity={n ? 0.35 : 0.45} />)}
        {[...Array(9)].map((_, i) => <Path key={'w' + i} d={`M${rnd(i, 2) * 70} ${116 + i * 5} q2 -1.2 4 0`} stroke="#FFFFFF" strokeWidth={0.6} fill="none" opacity={0.3} />)}
        {/* la falaise et son phare */}
        <Path d="M58 165 L60 124 Q64 114 72 112 L86 111 L86 165 Z" fill={k('#6A5F50')} />
        <Path d="M60 124 Q64 114 72 112 L86 111 L86 115 L72 116 Q65 118 61 127 Z" fill={k('#6E9152')} />
        <Path d="M73 112 L74.3 92 L77.7 92 L79 112 Z" fill={k('#F1EEE8')} />
        <Rect x={73.9} y={97} width={4.2} height={3} fill={k('#B8372F')} />
        <Rect x={73.4} y={104} width={5.2} height={3} fill={k('#B8372F')} />
        <Rect x={73} y={91} width={6} height={1.2} fill={k('#2A2A2A')} />
        <Rect x={74.5} y={87} width={3} height={4} fill={phase === 'day' ? k('#CFE3EA') : '#FFE9A0'} />
        <Path d="M73.8 87 L76 84 L78.2 87 Z" fill={k('#B8372F')} />
        <Path d="M0 148 Q24 140 44 165 L0 165 Z" fill={k('#D8C39A')} />
        {still ? <G transform="translate(24 104)">{sailboat(k)}</G> : null}
      </G>
    );
  }

  if (id === 'noel') {
    const snow = k('#F2F6FA');
    const warm = '#FFCF6E';
    return (
      <G>
        <Path d="M0 104 Q24 92 50 102 Q70 94 86 100 L86 165 L0 165 Z" fill={k('#DDE6EF')} />
        {[...Array(8)].map((_, i) => pine('f' + i, 3 + i * 11 + rnd(i, 1) * 4, 108, 11 + rnd(i, 2) * 4, k('#3F6A58'), snow))}
        <Path d="M0 124 Q40 114 86 122 L86 165 L0 165 Z" fill={k('#EEF3F8')} />
        {house('h1', 6, 132, 13, 9, k, warm)}
        {house('h2', 38, 127, 10, 14, k, warm, true)}
        {house('h3', 62, 134, 13, 9, k, warm)}
        {pine('p1', 27, 146, 20, k('#2C5A44'), snow)}
        {pine('p2', 80, 152, 24, k('#2C5A44'), snow)}
        {[...Array(6)].map((_, i) => <Circle key={'l' + i} cx={23.5 + (i % 3) * 3.5} cy={136 + Math.floor(i / 3) * 4} r={0.7} fill={['#FF6B6B', '#FFD27A', '#7FD4FF'][i % 3]} />)}
      </G>
    );
  }

  // Jardin japonais (le paysage de base) : le mont, la pagode, l'étang et un érable.
  return (
    <G>
      <Path d="M0 108 L34 62 Q43 54 52 62 L86 108 Z" fill={k('#7088AC')} />
      <Path d="M29 69 L34 62 Q43 54 52 62 L57 69 L52 67 L47 71 L43 66 L38 71 L34 67 Z" fill={k('#F3F6FA')} />
      <Path d="M0 114 Q18 102 38 111 Q58 101 86 108 L86 165 L0 165 Z" fill={k('#5F8D5B')} />
      <Path d="M0 128 Q30 119 86 125 L86 165 L0 165 Z" fill={k('#3E6A3D')} />
      <Ellipse cx={34} cy={142} rx={24} ry={5} fill={k('#86B6D2')} />
      {n ? <Ellipse cx={34} cy={142} rx={3} ry={1.1} fill="#F1ECD6" opacity={0.6} /> : null}
      {pagoda(70, 125, k, lit)}
      <Line x1={10} y1={130} x2={10} y2={118} stroke={k('#4A3428')} strokeWidth={1.4} />
      <Circle cx={6} cy={116} r={5} fill={k('#B8493A')} />
      <Circle cx={13} cy={114} r={5.5} fill={k('#B8493A')} />
      <Circle cx={10} cy={110} r={4.5} fill={k('#D46A4E')} />
    </G>
  );
}

// La fenêtre (cadre + paysage), à placer dans un SVG en unités de la pièce.
export function WindowArt({ id, phase, still, uid, frame }) {
  return (
    <G>
      <Defs>
        <LinearGradient id={'sky' + uid} x1="0" y1="0" x2="0" y2="1">
          {SKY[phase].map(([o, c]) => <Stop key={o} offset={o} stopColor={c} />)}
        </LinearGradient>
        <ClipPath id={'gl' + uid}><Path d={GLASS_D} /></ClipPath>
      </Defs>
      <Path d={OUTER_D} fill={frame} />
      <G transform={`translate(${GLASS.x} ${GLASS.y})`}>
        <G clipPath={`url(#gl${uid})`}>
          <Sky phase={phase} uid={uid} />
          <Scene id={id} phase={phase} still={still} />
        </G>
        <Path d={GLASS_D} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={2} />
      </G>
    </G>
  );
}

// Les croisillons, un reflet sur la vitre et l'appui de fenêtre (posés au-dessus des animations).
export function WindowBars({ frame, edge }) {
  return (
    <G>
      <Line x1={WIN.cx} y1={GLASS.y} x2={WIN.cx} y2={WIN.bot} stroke={frame} strokeWidth={2.2} />
      <Line x1={GLASS.x} y1={GLASS.y + R} x2={GLASS.x + W} y2={GLASS.y + R} stroke={frame} strokeWidth={2.2} />
      <Polygon points="141,192 147,192 171,82 165,82" fill="#FFFFFF" opacity={0.05} />
      <Polygon points="187,192 190,192 214,82 211,82" fill="#FFFFFF" opacity={0.04} />
      <Rect x={WIN.x0 - 6} y={WIN.bot} width={WIN.x1 - WIN.x0 + 12} height={6} rx={1} fill={edge} />
      <Rect x={WIN.x0 - 6} y={WIN.bot} width={WIN.x1 - WIN.x0 + 12} height={1} fill="#FFFFFF" opacity={0.15} />
      <Rect x={WIN.x0 - 4} y={WIN.bot + 6} width={WIN.x1 - WIN.x0 + 8} height={4} fill="#000" opacity={0.25} />
    </G>
  );
}

// Aperçu de la boutique : la fenêtre seule.
export function LandscapeArt({ id, phase, width = 58 }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const vx = WIN.x0 - 7, vy = WIN.top - 2, vw = WIN.x1 - WIN.x0 + 14, vh = WIN.bot - WIN.top + 14;
  return (
    <Svg width={width} height={(width * vh) / vw} viewBox={`${vx} ${vy} ${vw} ${vh}`}>
      <WindowArt id={id} phase={phase} still uid={uid} frame="#4A3423" />
      <WindowBars frame="#4A3423" edge="#5C412D" />
    </Svg>
  );
}

// ——— La vie du paysage (couche animée, coordonnées locales × s) ———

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

function Bird({ s, y, dur, delay = 0, color, size = 7, loop = true, onDone, dx = 0, dy = 0, flap = 280 }) {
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
function Flock({ s, color, size = 6, dur = 7000, y = 36, onDone }) {
  return <>{FLOCK.map(([dx, dy], i) => <Bird key={i} s={s} y={y} dur={dur} loop={false} onDone={i === 0 ? onDone : undefined} dx={dx} dy={dy} color={color} size={size} />)}</>;
}

function Firefly({ s, i, a }) {
  const v = useRun(2400 + rnd(i, 7) * 2200, { delay: rnd(i, 8) * 3000 });
  const x = a.x0 + rnd(i, 5) * (a.x1 - a.x0), y = a.y0 + rnd(i, 6) * (a.y1 - a.y0), d = 2 * s;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: x * s, top: y * s, width: d, height: d, borderRadius: d, backgroundColor: '#E6F59A',
      shadowColor: '#D8F07A', shadowOpacity: 1, shadowRadius: 3 * s, shadowOffset: { width: 0, height: 0 },
      opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] }),
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, (rnd(i, 9) - 0.5) * 8 * s] }) },
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -(2 + rnd(i, 10) * 4) * s] }) },
      ],
    }} />
  );
}

function ShootingStar({ s, loop = true, delay = 0, onDone, x = 70, y = 12 }) {
  const v = useRun(1100, { delay, loop, onDone, easing: Easing.out(Easing.quad) });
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

function Plane({ s, night, loop = true, delay = 2000, dur = 20000, onDone }) {
  const v = useRun(dur, { delay, loop, onDone });
  const b = useRun(1100);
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
  const v = useRun(8000);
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
  const v = useRun(9000 + rnd(i, 3) * 3000, { delay: delay == null ? i * 2200 : delay, loop, onDone, easing: Easing.out(Easing.quad) });
  const x = 10 + rnd(i, 4) * 66;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: x * s, top: 140 * s, width: 3 * s, height: 3.8 * s, borderRadius: 1.2 * s, backgroundColor: '#FF9A3C',
      shadowColor: '#FFB25A', shadowOpacity: 1, shadowRadius: 4 * s, shadowOffset: { width: 0, height: 0 },
      opacity: v.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 0.9, 0] }),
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
  const bob = useRun(2600);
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
  const v = useRun(7000, { easing: Easing.inOut(Easing.sin) });
  const L = 46;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: (76 - L) * s, top: (89 - 5) * s, width: 2 * L * s, height: 10 * s,
      transform: [{ scaleX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, -1, 1] }) }],
    }}>
      <Svg width={2 * L * s} height={10 * s} viewBox={`0 0 ${2 * L} 10`}><Polygon points={`${L},5 0,0 0,10`} fill="#FFF0B0" opacity={0.3} /></Svg>
    </Animated.View>
  );
}

function Flake({ s, i }) {
  const v = useRun(5200 + rnd(i, 1) * 4200, { delay: rnd(i, 2) * 5000 });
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

const SPARK = ['#FFD27A', '#FF7A8A', '#8AD4FF', '#C6A6FF', '#9CF0B0'];
function Fireworks({ s, delay = 0, onDone }) {
  const v = useRun(2200, { loop: false, delay, onDone });
  const p = useRef({ x: 16 + Math.random() * 54, y: 18 + Math.random() * 30, c: SPARK[Math.floor(Math.random() * SPARK.length)] }).current;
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
            shadowColor: p.c, shadowOpacity: 1, shadowRadius: 3 * s, shadowOffset: { width: 0, height: 0 },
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
  const v = useRun(11000, { loop, delay, onDone });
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
  day: { jardin: 'flock', ville: 'plane', foret: 'flock', montagne: 'eagle', ferme: 'flock', chine: 'cranes', mer: 'flock', noel: 'sleigh' },
  night: { jardin: 'star', ville: 'fireworks', foret: 'star', montagne: 'star', ferme: 'star', chine: 'lanterns', mer: 'star', noel: 'sleigh' },
};
export const specialOf = (id, phase) => SPECIAL[phase === 'night' ? 'night' : 'day'][id] || 'flock';

function Burst({ type, s, phase, onDone }) {
  const bc = phase === 'dusk' ? '#2A1E2E' : '#2B323A';
  if (type === 'flock') return <Flock s={s} color={bc} onDone={onDone} />;
  if (type === 'cranes') return <Flock s={s} color="#F4F1EA" size={8} dur={9000} y={30} onDone={onDone} />;
  if (type === 'eagle') return <Bird s={s} y={30} dur={9000} size={12} flap={900} loop={false} color={bc} onDone={onDone} />;
  if (type === 'plane') return <Plane s={s} night={false} loop={false} delay={0} dur={8000} onDone={onDone} />;
  if (type === 'fireworks') return <><Fireworks s={s} /><Fireworks s={s} delay={600} onDone={onDone} /></>;
  if (type === 'lanterns') return <>{[0, 1, 2, 3, 4, 5].map((i) => <Lantern key={i} s={s} i={i + 10} loop={false} delay={i * 350} onDone={i === 5 ? onDone : undefined} />)}</>;
  if (type === 'sleigh') return <Sleigh s={s} onDone={onDone} />;
  return <ShootingStar s={s} loop={false} onDone={onDone} x={56 + Math.random() * 24} y={6 + Math.random() * 20} />;
}

// La vie permanente du paysage + l'animation spéciale en cours (burst).
export function WindowLife({ id, phase, s, burst, onBurstEnd }) {
  const n = phase === 'night';
  const k = toner(phase);
  const bc = phase === 'dusk' ? '#2A1E2E' : '#2B323A';
  const birds = (c = bc, size = 7) => [
    <Bird key="b1" s={s} y={40} dur={14000} delay={2000} color={c} size={size} />,
    <Bird key="b2" s={s} y={54} dur={17000} delay={8000} color={c} size={size * 0.8} />,
  ];
  const flies = (count, a) => [...Array(count)].map((_, i) => <Firefly key={'f' + i} s={s} i={i} a={a} />);
  let life = null;
  if (id === 'ville') life = <Plane s={s} night={n} />;
  else if (id === 'foret') life = n ? flies(9, { x0: 4, x1: 82, y0: 116, y1: 160 }) : birds();
  else if (id === 'montagne') life = n ? <ShootingStar s={s} delay={6000} /> : <Bird s={s} y={34} dur={16000} delay={3000} size={11} flap={900} color={bc} />;
  else if (id === 'ferme') life = <><Windmill s={s} k={k} />{n ? flies(4, { x0: 4, x1: 82, y0: 128, y1: 160 }) : birds()}</>;
  else if (id === 'chine') {
    life = (
      <>
        <Drift s={s} x0={8} x1={62} y={147} dur={16000} w={14} h={7}>{sampan(k)}</Drift>
        {n ? [0, 1, 2, 3].map((i) => <Lantern key={i} s={s} i={i} />) : birds('#F4F1EA', 9)}
      </>
    );
  } else if (id === 'mer') {
    life = (
      <>
        {n ? <><Beam s={s} /><ShootingStar s={s} delay={9000} /></> : birds('#3A4450')}
        <Drift s={s} x0={4} x1={44} y={118} dur={20000} w={12} h={14}>{sailboat(k)}</Drift>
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
