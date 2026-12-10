// Le dessin du bonsaï, de son pot et de sa sellette (en SVG, sans images).
// g : croissance de 0 (graine germée) à 1 (bonsaï ancien), en continu.
// health : 0 à 1, la santé des 7 derniers jours (densité et couleur du feuillage).
// Le point (0, 0) est la surface de la terre, au centre du pot ; l'arbre pousse vers le haut.
import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DECOS, LEAVES, POTS, STANDS, shade } from './items';
import { C } from '../theme';

const mixHex = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Les branches : position sur le tronc (t), côté, longueur, montée, et à partir de quelle croissance elles apparaissent.
const BRANCHES = [
  { t: 0.36, s: -1, l: 0.62, r: 0.06, g: 0.2, p: 1 },
  { t: 0.5, s: 1, l: 0.66, r: 0.08, g: 0.3, p: 1.05 },
  { t: 0.64, s: -1, l: 0.5, r: 0.1, g: 0.42, p: 0.9 },
  { t: 0.74, s: 1, l: 0.44, r: 0.12, g: 0.52, p: 0.85 },
  { t: 0.27, s: 1, l: 0.42, r: 0.02, g: 0.64, p: 0.72 },
  { t: 0.84, s: -1, l: 0.34, r: 0.12, g: 0.74, p: 0.72 },
  { t: 0.56, s: -1, l: 0.3, r: -0.02, g: 0.86, p: 0.6 },
];

function bez(H, t) {
  const P = [[0, 0], [0.3 * H, -0.3 * H], [-0.34 * H, -0.62 * H], [0.06 * H, -H]];
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  const x = a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0];
  const y = a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1];
  const dx = 3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]);
  const dy = 3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1]);
  const L = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / L, ny: dx / L };
}

const f1 = (v) => v.toFixed(1);

// Un « nuage » de feuillage, taillé comme sur les vrais bonsaïs : des touffes arrondies,
// chacune éclairée par le haut (dégradé du clair au sombre), posées sur une ombre portée.
// Les touffes : [décalage x, décalage y, rayon], en fractions de R.
const PUFFS = [
  [-0.9, 0.08, 0.4], [0.88, 0.06, 0.4], [-0.48, -0.16, 0.5], [0.44, -0.18, 0.5],
  [-0.22, 0.14, 0.5], [0.28, 0.12, 0.5], [-0.02, -0.34, 0.55],
];
// Identifiant de dégradé propre à un jeu de couleurs (deux arbres de couleurs différentes ne se mélangent pas).
const gid = (col) => 'lf' + (col.light + col.main + col.shade).replace(/[^0-9a-fA-F]/g, '');

// Le dégradé de feuillage d'un jeu de couleurs, à poser dans un <Defs>.
function LeafGrad({ col }) {
  return (
    <RadialGradient id={gid(col)} cx="38%" cy="26%" r="80%">
      <Stop offset="0" stopColor={col.light} />
      <Stop offset="0.48" stopColor={col.main} />
      <Stop offset="1" stopColor={col.shade} />
    </RadialGradient>
  );
}

function Pad({ x, y, R, s, col }) {
  const fill = `url(#${gid(col)})`;
  return (
    <G>
      {/* ombre sous le nuage */}
      <Ellipse cx={x + s * R * 0.1} cy={y + R * 0.3} rx={R * 1.22} ry={R * 0.36} fill={col.shade} opacity={0.95} />
      {PUFFS.map(([dx, dy, r], i) => (
        <Ellipse key={i} cx={x + s * dx * R} cy={y + dy * R} rx={r * R} ry={r * R * 0.72} fill={fill} />
      ))}
      {/* reflets de lumière sur le dessus */}
      <Ellipse cx={x - s * R * 0.3} cy={y - R * 0.5} rx={R * 0.3} ry={R * 0.09} fill={col.light} opacity={0.6} />
      <Ellipse cx={x + s * R * 0.3} cy={y - R * 0.38} rx={R * 0.17} ry={R * 0.06} fill={col.light} opacity={0.45} />
    </G>
  );
}

// « Noël » : un peu de neige posée sur le dessus d'un nuage de feuillage.
function SnowPad({ x, y, R, s }) {
  return (
    <G>
      <Ellipse cx={x - s * R * 0.05} cy={y - R * 0.66} rx={R * 0.5} ry={R * 0.13} fill="#EEF4FA" />
      <Ellipse cx={x - s * R * 0.5} cy={y - R * 0.46} rx={R * 0.4} ry={R * 0.12} fill="#E4ECF4" />
      <Ellipse cx={x + s * R * 0.46} cy={y - R * 0.48} rx={R * 0.38} ry={R * 0.11} fill="#E4ECF4" />
      <Ellipse cx={x - s * R * 0.12} cy={y - R * 0.72} rx={R * 0.26} ry={R * 0.06} fill="#FFFFFF" />
    </G>
  );
}

// Une branche effilée (forme pleine, plus large à la base).
function limb(x0, y0, cx, cy, x1, y1, w0, w1) {
  const n = 8, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
    const l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2;
    L.push([x - (dy / l) * w, y + (dx / l) * w]);
    R.push([x + (dy / l) * w, y - (dx / l) * w]);
  }
  return 'M' + L.map((q) => f1(q[0]) + ' ' + f1(q[1])).join(' L') + ' L' + R.reverse().map((q) => f1(q[0]) + ' ' + f1(q[1])).join(' L') + ' Z';
}

// Le tronc part bien droit de la terre, puis dessine une courbe en S typique des bonsaïs.
function trunkAt(H, t) {
  const P = [[0, 0], [0.04 * H, -0.36 * H], [-0.4 * H, -0.56 * H], [0.04 * H, -H]];
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  const x = a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0];
  const y = a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1];
  const dx = 3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]);
  const dy = 3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1]);
  const L = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / L, ny: dx / L };
}

// Couleurs du feuillage : la couleur choisie en boutique, qui pâlit vers un jaune sec quand l'arbre est délaissé.
export function leafColors(leaf, health = 0.8) {
  const L = LEAVES[leaf] || LEAVES.vert;
  const h = Math.max(0, Math.min(1, health));
  return {
    main: mixHex('#9A9550', L.main, h),
    shade: mixHex('#6E6A37', L.shade, h),
    light: mixHex('#B8B26C', L.light, h),
    petals: L.petals || mixHex('#B8B26C', L.light, h),
  };
}

// Petites lumières de la guirlande, posées sur un coussin de feuillage.
function Lights({ x, y, R }) {
  const pts = [[-0.7, 0.1], [-0.2, -0.25], [0.35, 0.05], [0.8, -0.1]];
  return (
    <G>
      {pts.map(([a, b], i) => (
        <G key={i}>
          <Circle cx={x + a * R} cy={y + b * R} r={2.6} fill="#FFD97A" opacity={0.28} />
          <Circle cx={x + a * R} cy={y + b * R} r={1.05} fill={i % 2 ? '#FFE9A8' : '#FFC75A'} />
        </G>
      ))}
    </G>
  );
}

// bud : 0 à 1, une jeune pousse qui grandit au sommet pendant un temps de travail (pomodoro).
export function Tree({ g = 0.5, health = 0.7, leaf = 'vert', lights = false, bud = 0 }) {
  const h = Math.max(0, Math.min(1, health));
  const col = leafColors(leaf, h);
  const bark = '#6E5240', barkDark = '#3E2D21', barkLight = '#A3866C';

  // Graine germée : une tige et deux feuilles, plantées dans la mousse.
  if (g < 0.1) {
    const H = 10 + 60 * g;
    const leaf = 4 + 40 * g;
    return (
      <G>
        <Path d={`M0 2 Q${-H * 0.15} ${-H * 0.5} 0 ${-H}`} stroke="#5C7A3E" strokeWidth={1.6 + 6 * g} fill="none" strokeLinecap="round" />
        <Ellipse cx={-leaf * 0.7} cy={-H - 1} rx={leaf} ry={leaf * 0.42} fill={col.main} transform={`rotate(-24 ${-leaf * 0.7} ${-H - 1})`} />
        <Ellipse cx={leaf * 0.7} cy={-H - 2} rx={leaf * 0.9} ry={leaf * 0.38} fill={col.light} transform={`rotate(22 ${leaf * 0.7} ${-H - 2})`} />
        {C.snow ? <Ellipse cx={-leaf * 0.75} cy={-H - 1 - leaf * 0.32} rx={leaf * 0.55} ry={leaf * 0.16} fill="#EEF4FA" transform={`rotate(-24 ${-leaf * 0.7} ${-H - 1})`} /> : null}
      </G>
    );
  }

  const H = 22 + 118 * Math.pow(g, 0.85);
  const w0 = 4 + 16 * g;
  const N = 18, Ls = [], Rs = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = trunkAt(H, t);
    let w = w0 * (1 - 0.72 * t) + 1.4;
    w *= 1 + 0.55 * Math.pow(1 - t, 6); // pied légèrement évasé
    Ls.push([p.x - (p.nx * w) / 2, p.y - (p.ny * w) / 2]);
    Rs.push([p.x + (p.nx * w) / 2, p.y + (p.ny * w) / 2]);
  }
  // Le tronc descend un peu sous la terre : il est vraiment planté dans le pot.
  const base = w0 * 1.55 / 2;
  const trunk = `M${f1(-base)} 3 L` + Ls.map((q) => f1(q[0]) + ' ' + f1(q[1])).join(' L') + ' L' + [...Rs].reverse().map((q) => f1(q[0]) + ' ' + f1(q[1])).join(' L') + ` L${f1(base)} 3 Z`;
  const side = (k, f) => 'M' + [0.06, 0.2, 0.36, 0.52, 0.66].map((t) => { const p = trunkAt(H, t); const w = w0 * (1 - 0.72 * t) + 1.4; return f1(p.x + p.nx * w * f) + ' ' + f1(p.y + p.ny * w * f); }).join(' L');

  const branches = BRANCHES.filter((b) => g >= b.g).map((b) => {
    const grow = 0.45 + 0.55 * Math.min(1, (g - b.g) / 0.18);
    const p = trunkAt(H, b.t);
    const len = b.l * H * 0.6 * grow;
    const ex = p.x + b.s * len, ey = p.y - b.r * H - len * 0.1;
    const mx = p.x + b.s * len * 0.45, my = p.y + 3;
    const wTrunk = w0 * (1 - 0.72 * b.t) + 1.4;
    const R = (8 + 15 * g) * b.p * (0.55 + 0.45 * grow) * (0.8 + 0.2 * h);
    return { b, d: limb(p.x, p.y, mx, my, ex, ey, Math.max(1.6, wTrunk * 0.55), 1.1), ex, ey, R };
  });
  const top = trunkAt(H, 1);
  const apexR = (9 + 14 * g) * (0.8 + 0.2 * h);
  // La jeune pousse du pomodoro : une tige fine qui monte du sommet, puis un petit coussin tendre.
  const b = Math.max(0, Math.min(1, bud));
  const budTip = { x: top.x + 6 + 8 * b, y: top.y - apexR * 0.5 - 4 - 12 * b };

  // Racines visibles (nebari) qui s'enfoncent dans la mousse ; une troisième, vers l'avant, quand l'arbre a mûri.
  const roots = g > 0.3 ? [
    limb(-base * 0.5, 0, -base * 1.2, 0.5, -base * 2.1, 2.5, 3 + 3 * g, 1),
    limb(base * 0.5, 0, base * 1.3, 0.2, base * 2.2, 2.2, 3 + 3 * g, 1),
    ...(g > 0.6 ? [limb(-base * 0.1, 0.5, -base * 0.3, 1.8, -base * 0.9, 3.2, 2 + 2.5 * g, 0.8)] : []),
  ] : [];
  // Jin : une branche morte, polie et blanchie par le temps, signe des bonsaïs très anciens.
  const jinAt = trunkAt(H, 0.9);
  const jin = g > 0.82 ? limb(jinAt.x, jinAt.y, jinAt.x + 0.1 * H, jinAt.y - 0.02 * H, jinAt.x + 0.17 * H, jinAt.y - 0.1 * H, 2.6, 0.6) : null;
  const budCol = { main: col.light, shade: col.main, light: mixHex(col.light, '#FFFFFF', 0.35) };
  // Écorce : éclairée côté gauche (la lumière vient de la niche), sombre côté droit.
  const barkFill = 'url(#barkGrad)';

  return (
    <G>
      <Defs>
        <LinearGradient id="barkGrad" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={barkLight} />
          <Stop offset="0.45" stopColor={bark} />
          <Stop offset="1" stopColor={barkDark} />
        </LinearGradient>
        <LeafGrad col={col} />
        {b > 0 ? <LeafGrad col={budCol} /> : null}
      </Defs>
      {branches.map(({ b, d }) => <Path key={'b' + b.t} d={d} fill={barkFill} />)}
      {roots.map((d, i) => <Path key={'r' + i} d={d} fill={barkDark} />)}
      <Path d={trunk} fill={barkFill} />
      {jin ? <Path d={jin} fill="#D9D0BE" stroke="#A89C86" strokeWidth={0.5} /> : null}
      <Path d={side(0, 0.32)} stroke={barkDark} strokeWidth={Math.max(0.8, w0 * 0.14)} fill="none" strokeLinecap="round" opacity={0.75} />
      <Path d={side(0, -0.3)} stroke={barkLight} strokeWidth={Math.max(0.6, w0 * 0.09)} fill="none" strokeLinecap="round" opacity={0.7} />
      {branches.map(({ b, ex, ey, R }) => <Pad key={'p' + b.t} x={ex} y={ey} R={R} s={b.s} col={col} />)}
      {b > 0 ? (
        <G>
          <Path d={limb(top.x + 2, top.y - apexR * 0.3, top.x + 8, top.y - apexR * 0.5, budTip.x, budTip.y, 2.2, 0.8)} fill={barkFill} />
          <Pad x={budTip.x} y={budTip.y} R={2 + 6 * b} s={1} col={budCol} />
        </G>
      ) : null}
      <Pad x={top.x} y={top.y - apexR * 0.15} R={apexR} s={1} col={col} />
      {C.snow ? (
        <G>
          {branches.map(({ b: br, ex, ey, R }) => <SnowPad key={'s' + br.t} x={ex} y={ey} R={R} s={br.s} />)}
          <SnowPad x={top.x} y={top.y - apexR * 0.15} R={apexR} s={1} />
        </G>
      ) : null}
      {lights ? (
        <G>
          {branches.map(({ b: br, ex, ey, R }) => <Lights key={'l' + br.t} x={ex} y={ey} R={R} />)}
          <Lights x={top.x} y={top.y - apexR * 0.15} R={apexR} />
        </G>
      ) : null}
    </G>
  );
}

// Les accessoires posés dans le pot (sur la mousse). Origine : centre de la terre.
export function PotDeco({ id, g = 0.5 }) {
  const { w } = potSize(g);
  if (id === 'galets') {
    return (
      <G>
        <Ellipse cx={w * 0.26} cy={0.2} rx={3.4} ry={2} fill="#A8A39A" />
        <Ellipse cx={w * 0.33} cy={0.9} rx={2.6} ry={1.6} fill="#8C8780" />
        <Ellipse cx={w * 0.21} cy={1.2} rx={2} ry={1.3} fill="#C4BFB5" />
        <Ellipse cx={-w * 0.3} cy={0.8} rx={3} ry={1.8} fill="#9A958C" />
        <Ellipse cx={-w * 0.36} cy={0.3} rx={2} ry={1.3} fill="#BDB8AE" />
      </G>
    );
  }
  if (id === 'champignons') {
    const one = (x, s, k) => (
      <G key={k}>
        <Rect x={x - 0.9 * s} y={-4 * s} width={1.8 * s} height={4.4 * s} rx={0.8} fill="#EFE6D6" />
        <Path d={`M${x - 3.4 * s} ${-3.6 * s} Q${x} ${-8.6 * s} ${x + 3.4 * s} ${-3.6 * s} Z`} fill="#B8382C" />
        <Circle cx={x - 1.2 * s} cy={-5.2 * s} r={0.6 * s} fill="#FFF" />
        <Circle cx={x + 1.3 * s} cy={-4.6 * s} r={0.5 * s} fill="#FFF" />
      </G>
    );
    return <G>{[one(w * 0.28, 1, 0), one(w * 0.35, 0.7, 1), one(-w * 0.33, 0.8, 2)]}</G>;
  }
  if (id === 'fleurs') {
    const one = (x, hh, c, k) => (
      <G key={k}>
        <Line x1={x} y1={1} x2={x} y2={-hh} stroke="#5C7A3E" strokeWidth={0.8} />
        {[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={x + 1.4 * Math.cos((a * Math.PI) / 180)} cy={-hh + 1.4 * Math.sin((a * Math.PI) / 180)} r={1} fill={c} />)}
        <Circle cx={x} cy={-hh} r={0.7} fill="#E8B830" />
      </G>
    );
    return <G>{[one(-w * 0.34, 5, '#FFFFFF', 0), one(-w * 0.26, 3.5, '#F4D35E', 1), one(w * 0.27, 4.5, '#FFFFFF', 2), one(w * 0.35, 3, '#C9A8E8', 3)]}</G>;
  }
  if (id === 'lanterne') {
    const x = w * 0.3;
    return (
      <G>
        <Rect x={x - 3.5} y={-2} width={7} height={2.5} rx={0.6} fill="#8A857C" />
        <Rect x={x - 1.3} y={-7} width={2.6} height={5} fill="#9A958C" />
        <Rect x={x - 3.6} y={-12} width={7.2} height={5} rx={0.6} fill="#A8A39A" />
        <Rect x={x - 1.8} y={-11} width={3.6} height={3} fill="#FFD27A" />
        <Circle cx={x} cy={-9.5} r={5} fill="#FFD27A" opacity={0.18} />
        <Path d={`M${x - 6} -12 L${x} -16.5 L${x + 6} -12 Z`} fill="#8A857C" />
        <Circle cx={x} cy={-17.2} r={1} fill="#8A857C" />
      </G>
    );
  }
  return null;
}

// Un chat roux qui dort, roulé en boule. Origine : sous le chat, au milieu.
export function SleepingCat() {
  return (
    <G>
      <Ellipse cx={0} cy={-0.5} rx={13} ry={2} fill="#000" opacity={0.18} />
      <Path d={`M-11 -1 Q-15 -6 -9 -8 Q-12 -4 -8 -3`} fill="#C9783C" />
      <Ellipse cx={-1} cy={-6} rx={11} ry={6.2} fill="#D98B48" />
      <Path d={`M-6 -11 Q-4 -6 -6 -1 M-1 -12 Q1 -7 -1 -0.5 M4 -11.5 Q5.5 -7 4 -1`} stroke="#B8682F" strokeWidth={1.2} fill="none" opacity={0.8} />
      <Circle cx={8} cy={-5.2} r={4.8} fill="#E09553" />
      <Path d={`M4.6 -8.4 L5.2 -12.6 L8 -9.6 Z M8.6 -9.8 L11.6 -12.2 L11.8 -7.6 Z`} fill="#E09553" />
      <Path d={`M6 -5.2 Q7 -4.4 8 -5.2 M9.4 -5.4 Q10.4 -4.6 11.4 -5.4`} stroke="#5A3420" strokeWidth={0.7} fill="none" strokeLinecap="round" />
      <Path d={`M-10 -1.2 Q-2 1 9 -1.2`} stroke="#C9783C" strokeWidth={3} fill="none" strokeLinecap="round" />
    </G>
  );
}

// La mousse posée sur la terre, devant le pied du tronc.
export function Moss({ g = 0.5 }) {
  const { w } = potSize(g);
  const b = (4 + 16 * g) * 0.9;
  return (
    <G>
      <Ellipse cx={-b * 1.3} cy={0.6} rx={b * 1.1 + 3} ry={2.2} fill="#5A7642" />
      <Ellipse cx={b * 1.25} cy={0.8} rx={b + 3} ry={2} fill="#4F6B3B" />
      <Ellipse cx={0} cy={1.4} rx={b * 1.6 + 2} ry={1.8} fill="#62804A" />
      <Ellipse cx={-w * 0.3} cy={0.4} rx={w * 0.1} ry={1.4} fill="#6C8A50" opacity={0.9} />
      <Ellipse cx={w * 0.3} cy={0.5} rx={w * 0.08} ry={1.3} fill="#5A7642" opacity={0.9} />
    </G>
  );
}

// Largeur du pot selon la croissance (un bonsaï plus grand est rempoté dans un pot plus grand).
export const potSize = (g) => ({ w: 58 + 56 * g, h: 16 + 11 * g });

export function Pot({ id = 'terre', g = 0.5 }) {
  const P = POTS[id] || POTS.terre;
  const { w, h } = potSize(g);
  const x = -w / 2;
  // Corps du pot modelé par la lumière : clair à gauche, sombre à droite (comme le tronc).
  const gp = 'potGrad' + id;
  const fill = `url(#${gp})`;
  let body;
  if (P.shape === 'rect') {
    body = <Path d={`M${x} 2 L${x + w} 2 L${x + w - 5} ${h} L${x + 5} ${h} Z`} fill={fill} />;
  } else if (P.shape === 'oval') {
    body = <Path d={`M${x} 2 L${x + w} 2 Q${x + w - 2} ${h} ${x + w - 14} ${h} L${x + 14} ${h} Q${x + 2} ${h} ${x} 2 Z`} fill={fill} />;
  } else {
    body = <Path d={`M${x + 3} 2 L${x + w - 3} 2 Q${x + w} ${h * 1.15} ${w * 0.18} ${h + 2} L${-w * 0.18} ${h + 2} Q${x} ${h * 1.15} ${x + 3} 2 Z`} fill={fill} />;
  }
  const crack = P.crack || P.dark;
  const bottom = P.shape === 'round' ? h + 2 : h;
  return (
    <G>
      <Defs>
        <LinearGradient id={gp} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(P.body, 22)} />
          <Stop offset="0.35" stopColor={P.body} />
          <Stop offset="1" stopColor={P.dark} />
        </LinearGradient>
      </Defs>
      {/* pieds */}
      <Rect x={x + 8} y={bottom - 1} width={7} height={4} rx={1} fill={P.dark} />
      <Rect x={x + w - 15} y={bottom - 1} width={7} height={4} rx={1} fill={P.dark} />
      {body}
      {/* ombre portée par le bord du pot */}
      <Rect x={x + 1} y={3} width={w - 2} height={2.2} fill="#000" opacity={0.22} />
      <Path d={`M${x + 4} ${h * 0.55} L${x + w - 4} ${h * 0.55}`} stroke={P.dark} strokeWidth={0.8} opacity={0.5} />
      {P.glaze ? <Path d={`M${x + 6} 5 L${x + w * 0.35} 5`} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.35} strokeLinecap="round" /> : null}
      {P.band ? (
        <G>
          <Rect x={x + 4} y={h * 0.3} width={w - 8} height={2.2} fill={P.band} opacity={0.9} />
          {[0.2, 0.35, 0.5, 0.65, 0.8].map((f) => <Circle key={f} cx={x + w * f} cy={h * 0.62} r={1.3} fill={P.band} opacity={0.75} />)}
        </G>
      ) : null}
      {P.crackle ? (
        <G stroke={crack} strokeWidth={P.crack ? 0.9 : 0.6} fill="none" opacity={0.9}>
          <Path d={`M${x + 10} 4 L${x + 16} 9 L${x + 13} 14`} />
          <Path d={`M${x + w * 0.5} 3 L${x + w * 0.46} 8 L${x + w * 0.54} 12`} />
          <Path d={`M${x + w - 14} 5 L${x + w - 20} 10`} />
        </G>
      ) : null}
      {/* bord du pot (avec son reflet) et terre couverte de mousse */}
      <Rect x={x - 2} y={-1} width={w + 4} height={4} rx={1.5} fill={P.rim} />
      <Rect x={x - 1} y={-1} width={w * 0.55} height={1} rx={0.5} fill="#FFFFFF" opacity={0.22} />
      <Ellipse cx={0} cy={0.5} rx={w / 2 - 3} ry={2.6} fill="#3E3126" />
    </G>
  );
}

// Le bord avant du pot, dessiné devant le pied du tronc.
export function PotLip({ id = 'terre', g = 0.5 }) {
  const P = POTS[id] || POTS.terre;
  const { w } = potSize(g);
  return <Rect x={-w / 2 - 2} y={2} width={w + 4} height={2.4} rx={1} fill={P.rim} />;
}

// La sellette : de y = 0 (dessus) jusqu'à y = h (le sol).
export function Stand({ id = 'table', w = 100, dark }) {
  const s = STANDS[id] || STANDS.table;
  const h = s.h;
  const wood = dark ? '#4A3423' : '#8A6644', woodDark = dark ? '#33241A' : '#6B4E33';
  if (id === 'tranche') {
    return (
      <G>
        <Rect x={-w * 0.55} y={0} width={w * 1.1} height={h} rx={6} fill="#7A5A3E" />
        <Ellipse cx={0} cy={1} rx={w * 0.55} ry={5} fill="#B08A62" />
        <Ellipse cx={0} cy={1} rx={w * 0.38} ry={3.2} fill="none" stroke="#8A6A48" strokeWidth={0.8} />
        <Ellipse cx={0} cy={1} rx={w * 0.2} ry={1.8} fill="none" stroke="#8A6A48" strokeWidth={0.8} />
        <Path d={`M${-w * 0.4} 8 L${-w * 0.4} ${h - 3} M${w * 0.1} 9 L${w * 0.1} ${h - 2} M${w * 0.35} 7 L${w * 0.35} ${h - 4}`} stroke="#5F452F" strokeWidth={1} />
      </G>
    );
  }
  if (id === 'sellette') {
    return (
      <G>
        <Rect x={-w * 0.48} y={0} width={w * 0.96} height={6} rx={1.5} fill={wood} />
        <Rect x={-w * 0.4} y={6} width={w * 0.8} height={5} fill={woodDark} />
        <Rect x={-w * 0.36} y={11} width={5} height={h - 11} fill={wood} />
        <Rect x={w * 0.36 - 5} y={11} width={5} height={h - 11} fill={wood} />
        <Rect x={-w * 0.36} y={h * 0.62} width={w * 0.72} height={4} fill={woodDark} />
      </G>
    );
  }
  if (id === 'pierre') {
    return (
      <G>
        <Rect x={-w * 0.5} y={0} width={w} height={8} rx={2} fill="#9A958C" />
        <Rect x={-w * 0.4} y={8} width={w * 0.8} height={h - 8} fill="#86817A" />
        <Path d={`M${-w * 0.3} 16 L${-w * 0.18} 24 M${w * 0.2} 20 L${w * 0.28} ${h - 8}`} stroke="#6E6A64" strokeWidth={0.8} />
        <Rect x={-w * 0.46} y={h - 5} width={w * 0.92} height={5} rx={1} fill="#77726B" />
      </G>
    );
  }
  if (id === 'marbre') {
    return (
      <G>
        <Rect x={-w * 0.42} y={0} width={w * 0.84} height={7} rx={1.5} fill="#EFEBE4" />
        <Rect x={-w * 0.3} y={7} width={w * 0.6} height={h - 15} fill="#E2DDD3" />
        {[-0.18, -0.06, 0.06, 0.18].map((f) => <Line key={f} x1={w * f} y1={10} x2={w * f} y2={h - 10} stroke="#CFC8BB" strokeWidth={1.4} />)}
        <Path d={`M${-w * 0.22} 20 Q${-w * 0.05} 40 ${-w * 0.15} 60`} stroke="#B8B0A3" strokeWidth={0.7} fill="none" />
        <Rect x={-w * 0.4} y={h - 8} width={w * 0.8} height={8} rx={1} fill="#EFEBE4" />
      </G>
    );
  }
  // Plateau en bois (de base) : une petite table basse.
  return (
    <G>
      <Rect x={-w * 0.55} y={0} width={w * 1.1} height={7} rx={2} fill={wood} />
      <Rect x={-w * 0.5} y={7} width={6} height={h - 7} fill={woodDark} />
      <Rect x={w * 0.5 - 6} y={7} width={6} height={h - 7} fill={woodDark} />
      <Rect x={-w * 0.5} y={9} width={w} height={3} fill={woodDark} opacity={0.6} />
    </G>
  );
}

// Pot + arbre + sellette, regroupés. Origine : centre du sol sous la sellette.
export function Bonsai({ g, health, pot, stand, dark, fallen = 0, leaf = 'vert', deco = 'none', bud = 0 }) {
  const ps = potSize(g);
  const sh = (STANDS[stand] || STANDS.table).h;
  const soil = -sh - ps.h - 3;
  const sw = Math.max(70, ps.w + 18);
  const d = DECOS[deco] ? deco : 'none';
  return (
    <G>
      <Ellipse cx={0} cy={0} rx={ps.w * 0.7} ry={4} fill="#000" opacity={0.18} />
      <G transform={`translate(0 ${-sh})`}><Stand id={stand} w={sw} dark={dark} /></G>
      {/* feuilles tombées quand le bonsaï manque d'attention */}
      {[...Array(fallen)].map((_, i) => (
        <Ellipse key={i} cx={(i % 2 ? 1 : -1) * (ps.w * 0.55 + 4 + i * 3)} cy={-sh - 1} rx={2.4} ry={1.1} fill="#A89A5A" transform={`rotate(${i * 37 - 30} ${(i % 2 ? 1 : -1) * (ps.w * 0.55 + 4 + i * 3)} ${-sh - 1})`} />
      ))}
      <G transform={`translate(0 ${soil})`}>
        <Pot id={pot} g={g} />
        <Tree g={g} health={health} leaf={leaf} lights={d === 'guirlande'} bud={bud} />
        <PotLip id={pot} g={g} />
        <Moss g={g} />
        <G transform="scale(1.3)"><PotDeco id={d} g={g} /></G>
        {C.snow ? <PotSnow g={g} /> : null}
      </G>
      {C.snow ? (
        <G>
          {/* « Noël » : de la neige sur la sellette et un petit tas au pied. */}
          <Ellipse cx={-sw * 0.28} cy={-sh - 0.6} rx={sw * 0.16} ry={1.6} fill="#EEF4FA" />
          <Ellipse cx={sw * 0.33} cy={-sh - 0.5} rx={sw * 0.12} ry={1.4} fill="#E4ECF4" />
          <Ellipse cx={ps.w * 0.5} cy={-0.6} rx={ps.w * 0.3} ry={2.6} fill="#E8EFF6" opacity={0.9} />
          <Ellipse cx={-ps.w * 0.55} cy={-0.4} rx={ps.w * 0.2} ry={2} fill="#E8EFF6" opacity={0.85} />
        </G>
      ) : null}
      {d === 'chat' ? <G transform={`translate(${-(sw * 0.55 + 16)} 0)`}><SleepingCat /></G> : null}
    </G>
  );
}

// « Noël » : de la neige sur la mousse et sur le bord du pot. Origine : centre de la terre.
function PotSnow({ g = 0.5 }) {
  const { w } = potSize(g);
  return (
    <G>
      <Ellipse cx={-w * 0.22} cy={-0.4} rx={w * 0.16} ry={1.8} fill="#EEF4FA" />
      <Ellipse cx={w * 0.2} cy={-0.2} rx={w * 0.13} ry={1.6} fill="#E4ECF4" />
      <Rect x={-w / 2 - 2} y={-1.8} width={w * 0.38} height={2} rx={1} fill="#F4F8FC" />
      <Rect x={w * 0.12} y={-1.6} width={w * 0.34} height={1.8} rx={0.9} fill="#F4F8FC" />
    </G>
  );
}

// La zone du feuillage, dans le repère de <Bonsai> (origine : sol sous la sellette).
// Sert à placer les feuilles qui tombent pendant un pomodoro.
export function canopyBox(g, stand) {
  const sh = (STANDS[stand] || STANDS.table).h;
  const soil = -sh - potSize(g).h - 3;
  const H = g < 0.1 ? 10 + 60 * g : 22 + 118 * Math.pow(g, 0.85);
  return { x0: -0.42 * H, x1: 0.34 * H, y0: soil - H * 1.02, y1: soil - H * 0.45, stand: -sh };
}

// Un trait de pinceau en arc de cercle : épais au départ, il s'affine jusqu'à la fin du geste.
// Angles en degrés (0 = à droite, sens des aiguilles d'une montre à l'écran).
function brushArc(cx, cy, r, a0, a1, w0, w1) {
  const n = 48, out = [], inn = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = ((a0 + (a1 - a0) * t) * Math.PI) / 180;
    // le trait gonfle un peu après l'attaque, puis s'effile
    const w = (w0 + (w1 - w0) * t) * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, t * 2.2))) / 2;
    out.push([cx + (r + w) * Math.cos(a), cy + (r + w) * Math.sin(a)]);
    inn.push([cx + (r - w) * Math.cos(a), cy + (r - w) * Math.sin(a)]);
  }
  const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  return 'M' + out.map(f).join(' L') + ' L' + inn.reverse().map(f).join(' L') + ' Z';
}

// L'ensō : le cercle zen, tracé d'un seul geste (signature du monde du bonsaï).
// Il encadre l'arbre comme une lune : le bonsaï grandit à l'intérieur du cercle.
// Ouvert en haut à droite (le geste ne se referme pas), avec quelques traces de pinceau sec.
// La taille du trait suit le rayon, pour rester élégant en grand comme en petit.
export function Enso({ cx, cy, r, color, opacity = 0.5 }) {
  const k = r / 44;
  const a0 = (112 * Math.PI) / 180;
  return (
    <G opacity={opacity}>
      <Path d={brushArc(cx, cy, r, 112, 418, 7.5 * k, 1.2 * k)} fill={color} />
      {/* pinceau sec : deux filets plus fins le long du départ du trait */}
      <Path d={brushArc(cx, cy, r + 3.6 * k, 118, 200, 1.1 * k, 0.3 * k)} fill={color} opacity={0.55} />
      <Path d={brushArc(cx, cy, r - 3.4 * k, 126, 230, 0.9 * k, 0.2 * k)} fill={color} opacity={0.45} />
      {/* une goutte à l'attaque du pinceau */}
      <Circle cx={cx + r * Math.cos(a0)} cy={cy + r * Math.sin(a0)} r={3.4 * k} fill={color} />
    </G>
  );
}

// Le bonsaï seul, dans son propre cadre (aperçus de la boutique, jour off, pomodoro).
// enso : un ensō discret derrière l'arbre, comme dans l'alcôve.
export const artBox = (g, stand, deco, bud = 0) => {
  const sh = (STANDS[stand] || STANDS.table).h;
  const H = 30 + 118 * Math.pow(g, 0.85) + sh + 34 + 14 * bud;
  let W = Math.max(H * 0.95, 140);
  if (deco === 'chat') W = Math.max(W, 2 * (Math.max(70, potSize(g).w + 18) * 0.55 + 34));
  return { H, W };
};

export function TreeArt({ g = 0.55, health = 0.85, pot = 'terre', stand = 'table', leaf, deco, bud = 0, size = 120, dark, enso = false }) {
  const { H, W } = artBox(g, stand, deco, bud);
  const sh = (STANDS[stand] || STANDS.table).h;
  // Centre du cercle : au milieu de la hauteur au-dessus de la sellette.
  const er = Math.min(W * 0.4, (H - sh) * 0.46);
  return (
    <Svg width={size} height={size * ((H + 6) / W)} viewBox={`${-W / 2} ${-H} ${W} ${H + 6}`}>
      {enso ? <Enso cx={0} cy={-sh - (H - sh) * 0.5} r={er} color={C.hi} opacity={0.4} /> : null}
      <Bonsai g={g} health={health} pot={pot} stand={stand} dark={dark} leaf={leaf} deco={deco} bud={bud} />
    </Svg>
  );
}

export { shade };
