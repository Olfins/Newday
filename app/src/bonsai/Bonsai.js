// Le dessin du bonsaï, de son pot et de sa sellette (en SVG, sans images), en gouache lofi :
// aplats mats, bords peints, trait d'encre décalé (voir lofi.js et LofiSvg.js).
// g : croissance de 0 (graine germée) à 1 (bonsaï ancien), en continu.
// health : 0 à 1, la santé des 7 derniers jours (densité et couleur du feuillage).
// Le point (0, 0) est la surface de la terre, au centre du pot ; l'arbre pousse vers le haut.
// La lumière vient d'en haut à gauche : côtés gauches éclairés, côtés droits dans l'ombre.
import React from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { DECOS, LEAVES, POTS, STANDS, shade } from './items';
import { C } from '../theme';
import { blob, dry, mute, painted, rng, taper } from './lofi';
import { Dry, Ink } from './LofiSvg';
import { treeHead } from './layout';

const mixHex = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Écorce : aplat, pan d'ombre à droite, filet éclairé à gauche.
const BARK = { body: '#4E3A28', dark: '#33261B', lit: '#6E5236', jin: '#D9D0BE' };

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

// Un coussin de feuillage, taillé comme sur les vrais bonsaïs : dessous plat, trois tons posés
// du sombre au clair (ombre, corps, dessus éclairé), des touffes d'aiguilles sur le bord éclairé,
// puis le contour à l'encre. seed : stable pour chaque coussin (les touffes ne bougent pas).
function Pad({ x, y, R, s, col, seed }) {
  const rx = R * 1.6, ry = R * 0.74;
  const outline = blob(x + s * R * 0.05, y + R * 0.05, rx, ry, { lumps: 6, depth: 0.14, flatBottom: 0.45, seed });
  const rnd = rng(seed + 3);
  const n = Math.min(9, 4 + Math.round(R / 5));
  let tufts = '';
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.15 + rnd() * 0.6);
    const tx = x - R * 0.12 + Math.cos(a) * rx * 0.82 * (0.75 + rnd() * 0.2), ty = y - ry * 0.22 + Math.sin(a) * ry * 0.72 * (0.8 + rnd() * 0.15);
    tufts += `M${tx.toFixed(1)} ${ty.toFixed(1)} l${((rnd() - 0.5) * 2).toFixed(1)} ${(-0.8 - rnd() * 1).toFixed(1)} `;
  }
  return (
    <G>
      <Path d={outline} fill={col.shade} />
      <Path d={blob(x - R * 0.12, y - ry * 0.22, rx * 0.86, ry * 0.72, { lumps: 7, depth: 0.16, flatBottom: 0.3, seed: seed + 1 })} fill={col.main} />
      <Path d={blob(x - rx * 0.3, y - ry * 0.42, rx * 0.48, ry * 0.38, { lumps: 5, depth: 0.2, seed: seed + 2 })} fill={col.light} opacity={0.9} />
      <Path d={tufts} stroke={mixHex(col.light, '#FFFFFF', 0.12)} strokeWidth={Math.max(0.6, R * 0.05)} strokeLinecap="round" opacity={0.5} />
      <Ink d={outline} w={0.7} op={0.55} />
    </G>
  );
}

// « Noël » : une calotte de neige posée sur le dessus d'un coussin.
function SnowPad({ x, y, R, s, seed }) {
  return (
    <G>
      <Path d={blob(x - s * R * 0.08, y - R * 0.5, R * 1.05, R * 0.2, { lumps: 5, depth: 0.12, flatBottom: 0.3, seed: seed + 7 })} fill="#E4EAEE" />
      <Path d={blob(x - R * 0.3, y - R * 0.58, R * 0.5, R * 0.1, { lumps: 4, depth: 0.1, seed: seed + 8 })} fill="#F4F6F8" />
    </G>
  );
}

// Une branche effilée (points du contour, plus large à la base).
function limbPts(x0, y0, cx, cy, x1, y1, w0, w1) {
  const spine = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6, u = 1 - t;
    spine.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]);
  }
  return taper(spine, (t) => w0 + (w1 - w0) * t);
}
const limb = (x0, y0, cx, cy, x1, y1, w0, w1, seed = 1) => painted(limbPts(x0, y0, cx, cy, x1, y1, w0, w1), { amp: 0.25, step: 4, seed });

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

// Couleurs du feuillage : la couleur choisie en boutique, un peu désaturée (gouache),
// qui pâlit vers un jaune sec quand l'arbre est délaissé.
export function leafColors(leaf, health = 0.8) {
  const L = LEAVES[leaf] || LEAVES.vert;
  const h = Math.max(0, Math.min(1, health));
  return {
    main: mute(mixHex('#9A9550', L.main, h)),
    shade: mute(mixHex('#6E6A37', L.shade, h)),
    light: mute(mixHex('#B8B26C', L.light, h)),
    petals: L.petals || mute(mixHex('#B8B26C', L.light, h)),
  };
}

// Petites lumières de la guirlande, posées sur un coussin de feuillage (halo plat, discret).
function Lights({ x, y, R }) {
  const pts = [[-0.7, 0.1], [-0.2, -0.25], [0.35, 0.05], [0.8, -0.1]];
  return (
    <G>
      {pts.map(([a, b], i) => (
        <G key={i}>
          <Circle cx={x + a * R} cy={y + b * R} r={2.4} fill="#F5DDA2" opacity={0.12} />
          <Circle cx={x + a * R} cy={y + b * R} r={1.05} fill={i % 2 ? '#F3DFA8' : '#E8B860'} />
        </G>
      ))}
    </G>
  );
}

// bud : 0 à 1, une jeune pousse qui grandit au sommet pendant un temps de travail (pomodoro).
export function Tree({ g = 0.5, health = 0.7, leaf = 'vert', lights = false, bud = 0 }) {
  const h = Math.max(0, Math.min(1, health));
  const col = leafColors(leaf, h);

  // Graine germée : une tige et deux feuilles, plantées dans la mousse.
  if (g < 0.1) {
    const H = 10 + 60 * g;
    const lf = 4 + 40 * g;
    const left = blob(-lf * 0.7, -H - 1, lf, lf * 0.42, { lumps: 3, depth: 0.08, seed: 11 });
    const right = blob(lf * 0.7, -H - 2, lf * 0.9, lf * 0.38, { lumps: 3, depth: 0.08, seed: 12 });
    return (
      <G>
        <Path d={`M0 2 Q${-H * 0.15} ${-H * 0.5} 0 ${-H}`} stroke="#56703C" strokeWidth={1.6 + 6 * g} fill="none" strokeLinecap="round" />
        <G transform={`rotate(-24 ${-lf * 0.7} ${-H - 1})`}><Path d={left} fill={col.main} /><Ink d={left} w={0.5} op={0.5} /></G>
        <G transform={`rotate(22 ${lf * 0.7} ${-H - 2})`}><Path d={right} fill={col.light} /><Ink d={right} w={0.5} op={0.5} /></G>
        {C.snow ? <G transform={`rotate(-24 ${-lf * 0.7} ${-H - 1})`}><Path d={blob(-lf * 0.75, -H - 1 - lf * 0.32, lf * 0.55, lf * 0.16, { lumps: 3, depth: 0.08, seed: 13 })} fill="#E4EAEE" /></G> : null}
      </G>
    );
  }

  const H = 22 + 118 * Math.pow(g, 0.85);
  const w0 = 4 + 16 * g;
  const N = 18, Ls = [], Rs = [], spine = [];
  const wAt = (t) => (w0 * (1 - 0.72 * t) + 1.4) * (1 + 0.55 * Math.pow(1 - t, 6)); // pied légèrement évasé
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = trunkAt(H, t), w = wAt(t);
    Ls.push([p.x - (p.nx * w) / 2, p.y - (p.ny * w) / 2]);
    Rs.push([p.x + (p.nx * w) / 2, p.y + (p.ny * w) / 2]);
    spine.push(p);
  }
  // Le tronc descend un peu sous la terre : il est vraiment planté dans le pot.
  const base = w0 * 1.55 / 2;
  const trunk = painted([[-base, 3], ...Ls, ...[...Rs].reverse(), [base, 3]], { amp: 0.35, step: 5, seed: 21 });
  // Pan d'ombre (côté droit) et filet éclairé (côté gauche), le long du tronc.
  const band = (off, k, upto) => {
    const sp = spine.filter((_, i) => i / N <= upto).map((p, i) => { const w = wAt(i / N); return [p.x + p.nx * w * off, p.y + p.ny * w * off]; });
    return painted(taper(sp, (t) => wAt(t * upto) * k), { amp: 0.2, step: 5, seed: 22 + off });
  };
  const rb = rng(23);
  let barkMarks = '';
  for (let i = 0; i < 5; i++) {
    const p = trunkAt(H, 0.12 + i * 0.13), w = wAt(0.12 + i * 0.13);
    barkMarks += `M${(p.x + p.nx * w * (rb() * 0.3 - 0.05)).toFixed(1)} ${(p.y + 2).toFixed(1)} q${((rb() - 0.5) * 2).toFixed(1)} -3 ${((rb() - 0.5) * 2).toFixed(1)} ${(-4 - rb() * 3).toFixed(1)} `;
  }

  const branches = BRANCHES.filter((b) => g >= b.g).map((b, i) => {
    const grow = 0.45 + 0.55 * Math.min(1, (g - b.g) / 0.18);
    const p = trunkAt(H, b.t);
    const len = b.l * H * 0.6 * grow;
    const ex = p.x + b.s * len, ey = p.y - b.r * H - len * 0.1;
    const mx = p.x + b.s * len * 0.45, my = p.y + 3;
    const wTrunk = w0 * (1 - 0.72 * b.t) + 1.4;
    const R = (8 + 15 * g) * b.p * (0.55 + 0.45 * grow) * (0.8 + 0.2 * h);
    return { b, d: limb(p.x, p.y, mx, my, ex, ey, Math.max(1.6, wTrunk * 0.55), 1.1, 30 + i), ex, ey, R, seed: 100 + Math.round(b.t * 100) };
  });
  const top = trunkAt(H, 1);
  const apexR = (9 + 14 * g) * (0.8 + 0.2 * h);
  // La jeune pousse du pomodoro : une tige fine qui monte du sommet, puis un petit coussin tendre.
  const bb = Math.max(0, Math.min(1, bud));
  const budTip = { x: top.x + 6 + 8 * bb, y: top.y - apexR * 0.5 - 4 - 12 * bb };

  // Racines visibles (nebari) qui s'enfoncent dans la mousse ; une troisième, vers l'avant, quand l'arbre a mûri.
  const roots = g > 0.3 ? [
    limb(-base * 0.5, 0, -base * 1.2, 0.5, -base * 2.1, 2.5, 3 + 3 * g, 1, 41),
    limb(base * 0.5, 0, base * 1.3, 0.2, base * 2.2, 2.2, 3 + 3 * g, 1, 42),
    ...(g > 0.6 ? [limb(-base * 0.1, 0.5, -base * 0.3, 1.8, -base * 0.9, 3.2, 2 + 2.5 * g, 0.8, 43)] : []),
  ] : [];
  // Jin : une branche morte, polie et blanchie par le temps, signe des bonsaïs très anciens.
  const jinAt = trunkAt(H, 0.9);
  const jin = g > 0.82 ? limb(jinAt.x, jinAt.y, jinAt.x + 0.1 * H, jinAt.y - 0.02 * H, jinAt.x + 0.17 * H, jinAt.y - 0.1 * H, 2.6, 0.6, 44) : null;
  const budCol = { main: col.light, shade: col.main, light: mixHex(col.light, '#FFFFFF', 0.35) };

  return (
    <G>
      {branches.map(({ b, d }) => <G key={'b' + b.t}><Path d={d} fill={BARK.body} /><Ink d={d} w={0.5} op={0.45} /></G>)}
      {roots.map((d, i) => <Path key={'r' + i} d={d} fill={BARK.dark} />)}
      <Path d={trunk} fill={BARK.body} />
      <Path d={band(0.22, 0.55, 0.85)} fill={BARK.dark} />
      <Path d={band(-0.3, 0.18, 0.7)} fill={BARK.lit} opacity={0.75} />
      <Path d={barkMarks} stroke={BARK.dark} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.55} />
      <Ink d={trunk} w={0.8} op={0.7} />
      {jin ? <G><Path d={jin} fill={BARK.jin} /><Ink d={jin} w={0.5} op={0.6} /></G> : null}
      {branches.map(({ b, ex, ey, R, seed }) => <Pad key={'p' + b.t} x={ex} y={ey} R={R} s={b.s} col={col} seed={seed} />)}
      {bb > 0 ? (
        <G>
          <Path d={limb(top.x + 2, top.y - apexR * 0.3, top.x + 8, top.y - apexR * 0.5, budTip.x, budTip.y, 2.2, 0.8, 45)} fill={BARK.body} />
          <Pad x={budTip.x} y={budTip.y} R={2 + 6 * bb} s={1} col={budCol} seed={190} />
        </G>
      ) : null}
      <Pad x={top.x} y={top.y - apexR * 0.15} R={apexR} s={1} col={col} seed={200} />
      {C.snow ? (
        <G>
          {branches.map(({ b: br, ex, ey, R, seed }) => <SnowPad key={'s' + br.t} x={ex} y={ey} R={R} s={br.s} seed={seed} />)}
          <SnowPad x={top.x} y={top.y - apexR * 0.15} R={apexR} s={1} seed={200} />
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

// Un rectangle aux bords peints (coins gardés).
const prect = (x, y, w, h, seed, amp = 0.35) => painted([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { amp, step: 6, seed });
// Un petit galet, une tache de mousse… : une forme organique, sans ellipse.
const pebble = (cx, cy, rx, ry, seed, fill, extra) => <Path d={blob(cx, cy, rx, ry, { lumps: 3, depth: 0.08, seed })} fill={fill} {...extra} />;

// Les accessoires posés dans le pot (sur la mousse). Origine : centre de la terre.
export function PotDeco({ id, g = 0.5 }) {
  const { w } = potSize(g);
  if (id === 'galets') {
    return (
      <G>
        {pebble(w * 0.26, 0.2, 3.4, 2, 51, '#A39E94')}
        {pebble(w * 0.33, 0.9, 2.6, 1.6, 52, '#86817A')}
        {pebble(w * 0.21, 1.2, 2, 1.3, 53, '#BDB8AE')}
        {pebble(-w * 0.3, 0.8, 3, 1.8, 54, '#948F86')}
        {pebble(-w * 0.36, 0.3, 2, 1.3, 55, '#B6B1A7')}
      </G>
    );
  }
  if (id === 'champignons') {
    const one = (x, s, k) => (
      <G key={k}>
        <Path d={prect(x - 0.9 * s, -4 * s, 1.8 * s, 4.4 * s, 60 + k, 0.15)} fill="#E6DCCB" />
        <Path d={blob(x, -4.4 * s, 3.4 * s, 2.6 * s, { lumps: 3, depth: 0.06, flatBottom: 0.15, seed: 63 + k })} fill="#A63A2F" />
        <Circle cx={x - 1.2 * s} cy={-5.2 * s} r={0.6 * s} fill="#F1E9DA" />
        <Circle cx={x + 1.3 * s} cy={-4.6 * s} r={0.5 * s} fill="#F1E9DA" />
      </G>
    );
    return <G>{[one(w * 0.28, 1, 0), one(w * 0.35, 0.7, 1), one(-w * 0.33, 0.8, 2)]}</G>;
  }
  if (id === 'fleurs') {
    const one = (x, hh, c, k) => (
      <G key={k}>
        <Path d={`M${x} 1 Q${x - 0.6} ${-hh / 2} ${x} ${-hh}`} stroke="#56703C" strokeWidth={0.8} fill="none" />
        {[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={x + 1.4 * Math.cos((a * Math.PI) / 180)} cy={-hh + 1.4 * Math.sin((a * Math.PI) / 180)} r={1} fill={c} />)}
        <Circle cx={x} cy={-hh} r={0.7} fill="#D9A838" />
      </G>
    );
    return <G>{[one(-w * 0.34, 5, '#EFE8DA', 0), one(-w * 0.26, 3.5, '#E6C65E', 1), one(w * 0.27, 4.5, '#EFE8DA', 2), one(w * 0.35, 3, '#B9A2D6', 3)]}</G>;
  }
  if (id === 'lanterne') {
    const x = w * 0.3;
    return (
      <G>
        <Path d={prect(x - 3.5, -2, 7, 2.5, 71, 0.15)} fill="#86817A" />
        <Path d={prect(x - 1.3, -7, 2.6, 5, 72, 0.15)} fill="#948F86" />
        <Circle cx={x} cy={-9.5} r={5} fill="#F5DDA2" opacity={0.1} />
        <Path d={prect(x - 3.6, -12, 7.2, 5, 73, 0.2)} fill="#A39E94" />
        <Path d={prect(x - 1.8, -11, 3.6, 3, 74, 0.1)} fill="#F1CF80" />
        <Path d={painted([[x - 6, -12], [x, -16.5], [x + 6, -12]], { amp: 0.2, step: 3, seed: 75 })} fill="#86817A" />
        <Ink d={painted([[x - 6, -12], [x, -16.5], [x + 6, -12], [x + 3.6, -12], [x + 3.6, -7], [x + 1.3, -7], [x + 1.3, -2], [x - 1.3, -2], [x - 1.3, -7], [x - 3.6, -7], [x - 3.6, -12]], { amp: 0.1, step: 3, seed: 76 })} w={0.4} op={0.6} />
      </G>
    );
  }
  return null;
}

// Un chat roux qui dort, roulé en boule. Origine : sous le chat, au milieu.
export function SleepingCat() {
  const body = blob(-1, -6, 11, 6.2, { lumps: 3, depth: 0.05, flatBottom: 0.6, seed: 81 });
  const head = blob(8, -5.2, 4.8, 4.6, { lumps: 3, depth: 0.04, seed: 82 });
  return (
    <G>
      <Path d={blob(1, -0.5, 13, 2, { lumps: 3, depth: 0.05, seed: 80 })} fill="#000" opacity={0.2} />
      <Path d="M-11 -1 Q-15 -6 -9 -8 Q-12 -4 -8 -3" fill="#B86E38" />
      <Path d={body} fill="#C9814A" />
      <Path d="M-6 -11 Q-4 -6 -6 -1 M-1 -12 Q1 -7 -1 -0.5 M4 -11.5 Q5.5 -7 4 -1" stroke="#A3602E" strokeWidth={1.2} fill="none" opacity={0.8} />
      <Path d={head} fill="#D08B52" />
      <Path d="M4.6 -8.4 L5.2 -12.6 L8 -9.6 Z M8.6 -9.8 L11.6 -12.2 L11.8 -7.6 Z" fill="#D08B52" />
      <Path d="M6 -5.2 Q7 -4.4 8 -5.2 M9.4 -5.4 Q10.4 -4.6 11.4 -5.4" stroke="#4A2C1C" strokeWidth={0.7} fill="none" strokeLinecap="round" />
      <Path d="M-10 -1.2 Q-2 1 9 -1.2" stroke="#B86E38" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Ink d={body} w={0.5} op={0.55} />
      <Ink d={head} w={0.5} op={0.55} />
    </G>
  );
}

// La mousse posée sur la terre, devant le pied du tronc.
export function Moss({ g = 0.5 }) {
  const { w } = potSize(g);
  const b = (4 + 16 * g) * 0.9;
  return (
    <G>
      {pebble(-b * 1.3, 0.6, b * 1.1 + 3, 2.2, 91, '#56703F')}
      {pebble(b * 1.25, 0.8, b + 3, 2, 92, '#4B6639')}
      {pebble(0, 1.4, b * 1.6 + 2, 1.8, 93, '#5E7A47')}
      {pebble(-w * 0.3, 0.4, w * 0.1, 1.4, 94, '#67844D', { opacity: 0.9 })}
      {pebble(w * 0.3, 0.5, w * 0.08, 1.3, 95, '#56703F', { opacity: 0.9 })}
    </G>
  );
}

// Largeur du pot selon la croissance (un bonsaï plus grand est rempoté dans un pot plus grand).
export const potSize = (g) => ({ w: 58 + 56 * g, h: 16 + 11 * g });

// Points d'une courbe quadratique (pour les pots ovales et ronds).
const qpts = (p0, c, p1, n = 5) => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
});
// Contour du corps du pot, selon sa forme (rect, oval, round).
function potOutline(shape, x, w, h) {
  if (shape === 'rect') return [[x, 2], [x + w, 2], [x + w - 5, h], [x + 5, h]];
  if (shape === 'oval') return [[x, 2], [x + w, 2], ...qpts([x + w, 2], [x + w - 2, h], [x + w - 14, h]), [x + 14, h], ...qpts([x + 14, h], [x + 2, h], [x, 2]).slice(0, -1)];
  return [[x + 3, 2], [x + w - 3, 2], ...qpts([x + w - 3, 2], [x + w, h * 1.15], [w * 0.18, h + 2]), [-w * 0.18, h + 2], ...qpts([-w * 0.18, h + 2], [x, h * 1.15], [x + 3, 2]).slice(0, -1)];
}

// Le pot : aplat de sa couleur, pan d'ombre sur le quart droit, brosse sèche claire à gauche,
// lèvre, terre, puis le contour à l'encre. Graine : l'identifiant du pot (le dessin ne bouge pas).
export function Pot({ id = 'terre', g = 0.5 }) {
  const P = POTS[id] || POTS.terre;
  const { w, h } = potSize(g);
  const x = -w / 2;
  const pts = potOutline(P.shape, x, w, h);
  const body = painted(pts, { amp: 0.4, step: 6, seed: 'pot' + id });
  // Le pan d'ombre : le même contour, rabattu à droite de la coupure (le pot est convexe).
  const cut = x + w * 0.72;
  const shadeD = painted(pts.map(([px, py]) => [Math.max(px, cut), py]), { amp: 0.3, step: 6, seed: 'ombre' + id });
  const crack = P.crack || P.dark;
  const bottom = P.shape === 'round' ? h + 2 : h;
  return (
    <G>
      {/* pieds */}
      <Path d={prect(x + 8, bottom - 1, 7, 4, 'pied1' + id, 0.2)} fill={P.dark} />
      <Path d={prect(x + w - 15, bottom - 1, 7, 4, 'pied2' + id, 0.2)} fill={P.dark} />
      <Path d={body} fill={P.body} />
      <Path d={shadeD} fill={P.dark} />
      <Dry d={dry(x + 4, 5, w * 0.42, h - 8, { n: 6, seed: 'brosse' + id })} color={shade(P.body, 28)} w={1} op={0.35} />
      {/* ombre portée par le bord du pot */}
      <Path d={prect(x + 1, 3, w - 2, 2.2, 'bord' + id, 0.15)} fill="#000" opacity={0.22} />
      <Path d={`M${x + 4} ${h * 0.55} L${x + w - 4} ${h * 0.55}`} stroke={P.dark} strokeWidth={0.8} opacity={0.5} />
      {P.glaze ? <Path d={`M${x + 6} 5.5 L${x + w * 0.35} 5.5`} stroke="#FFFFFF" strokeWidth={1.4} opacity={0.22} strokeLinecap="round" /> : null}
      {P.band ? (
        <G>
          <Path d={prect(x + 4, h * 0.3, w - 8, 2.2, 'bande' + id, 0.2)} fill={P.band} opacity={0.9} />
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
      <Ink d={body} w={0.8} op={0.7} />
      {/* lèvre du pot et terre couverte de mousse */}
      <Path d={prect(x - 2, -1, w + 4, 4, 'levre' + id, 0.25)} fill={P.rim} />
      <Path d={blob(0, 0.5, w / 2 - 3, 2.6, { lumps: 4, depth: 0.04, seed: 'terre' + id })} fill="#3A2D22" />
    </G>
  );
}

// Le bord avant du pot, dessiné devant le pied du tronc.
export function PotLip({ id = 'terre', g = 0.5 }) {
  const P = POTS[id] || POTS.terre;
  const { w } = potSize(g);
  const d = prect(-w / 2 - 2, 2, w + 4, 2.4, 'levre2' + id, 0.25);
  return <G><Path d={d} fill={P.rim} /><Ink d={d} w={0.6} op={0.55} /></G>;
}

// La sellette : de y = 0 (dessus) jusqu'à y = h (le sol). Lumière à gauche : chant éclairé
// à gauche, pan d'ombre à droite, contour à l'encre.
export function Stand({ id = 'table', w = 100, dark }) {
  const s = STANDS[id] || STANDS.table;
  const h = s.h;
  const wood = dark ? '#4A3423' : '#8A6644', woodDark = dark ? '#33241A' : '#6B4E33', woodLit = dark ? '#5E4430' : '#A3805A';
  const R = (k, x, y, ww, hh, fill, extra) => <Path key={k} d={prect(x, y, ww, hh, id + k)} fill={fill} {...extra} />;
  if (id === 'tranche') {
    const top = blob(0, 1, w * 0.55, 5, { lumps: 4, depth: 0.03, seed: 'tranche' });
    return (
      <G>
        {R('c', -w * 0.55, 0, w * 1.1, h, '#6E5038')}
        {R('o', w * 0.3, 2, w * 0.25, h - 2, '#5A412D')}
        <Path d={`M${-w * 0.4} 8 L${-w * 0.4} ${h - 3} M${w * 0.1} 9 L${w * 0.1} ${h - 2} M${w * 0.35} 7 L${w * 0.35} ${h - 4}`} stroke="#4F3A28" strokeWidth={1} />
        <Path d={top} fill="#A6825C" />
        <Path d={blob(0, 1, w * 0.38, 3.2, { lumps: 3, depth: 0.04, seed: 'cerne1' })} fill="none" stroke="#86664A" strokeWidth={0.8} />
        <Path d={blob(0, 1, w * 0.2, 1.8, { lumps: 3, depth: 0.04, seed: 'cerne2' })} fill="none" stroke="#86664A" strokeWidth={0.8} />
        <Ink d={prect(-w * 0.55, 0, w * 1.1, h, id + 'c')} w={0.7} op={0.6} />
      </G>
    );
  }
  if (id === 'sellette') {
    // Sellette basse : plateau épais, ceinture, quatre pieds courts légèrement évasés.
    return (
      <G>
        {R('l1', -w * 0.44, 12, 6, h - 12, wood)}
        {R('l3', -w * 0.2, 12, 5, h - 14, woodDark, { opacity: 0.8 })}
        {R('l4', w * 0.2 - 5, 12, 5, h - 14, woodDark, { opacity: 0.8 })}
        {R('l2', w * 0.44 - 6, 12, 6, h - 12, woodDark)}
        {R('ce', -w * 0.46, 7, w * 0.92, 6, woodDark)}
        {R('pl', -w * 0.52, 0, w * 1.04, 8, wood)}
        {R('li', -w * 0.52, 0, w * 0.34, 1.6, woodLit)}
        <Ink d={prect(-w * 0.52, 0, w * 1.04, 8, id + 'pl')} w={0.7} op={0.6} />
      </G>
    );
  }
  if (id === 'pierre') {
    return (
      <G>
        {R('co', -w * 0.4, 8, w * 0.8, h - 8, '#7E7A73')}
        {R('om', w * 0.18, 8, w * 0.22, h - 8, '#6A6660')}
        <Path d={`M${-w * 0.3} 16 L${-w * 0.18} 24 M${w * 0.2} 20 L${w * 0.28} ${h - 8}`} stroke="#5F5B55" strokeWidth={0.8} />
        {R('ba', -w * 0.46, h - 5, w * 0.92, 5, '#706C65')}
        {R('ha', -w * 0.5, 0, w, 8, '#928D84')}
        <Ink d={prect(-w * 0.5, 0, w, 8, id + 'ha')} w={0.7} op={0.6} />
      </G>
    );
  }
  if (id === 'marbre') {
    // Socle de marbre : un bloc bas et large, veiné de gris-vert, sur une plinthe qui déborde.
    // Couleurs assourdies (pas de blanc pur) pour rester dans la nuit de la pièce.
    const veins = [
      painted([[-w * 0.44, 9], [-w * 0.2, 16], [-w * 0.05, 13], [w * 0.12, h - 8]], { amp: 0.8, step: 5, closed: false, seed: 'veine1' }),
      painted([[w * 0.05, 7], [w * 0.22, 14], [w * 0.4, 12]], { amp: 0.6, step: 5, closed: false, seed: 'veine2' }),
      painted([[-w * 0.3, h - 7], [-w * 0.12, h - 12], [-w * 0.02, h - 9]], { amp: 0.5, step: 4, closed: false, seed: 'veine3' }),
    ].join(' ');
    return (
      <G>
        {R('bl', -w * 0.5, 5, w, h - 10, '#CFC8BA')}
        {R('om', w * 0.3, 5, w * 0.2, h - 10, '#B3AC9F')}
        <Path d={veins} stroke="#8F948A" strokeWidth={0.8} fill="none" opacity={0.75} />
        {R('ha', -w * 0.53, 0, w * 1.06, 6, '#DDD7CB')}
        {R('li', -w * 0.53, 0, w * 0.4, 1.4, '#ECE7DD')}
        {R('ba', -w * 0.56, h - 5, w * 1.12, 5, '#BDB6A8')}
        <Ink d={prect(-w * 0.53, 0, w * 1.06, 6, id + 'ha')} w={0.6} op={0.5} />
        <Ink d={prect(-w * 0.5, 5, w, h - 10, id + 'bl')} w={0.6} op={0.45} />
      </G>
    );
  }
  // Plateau en bois (de base) : une petite table basse.
  return (
    <G>
      {R('l1', -w * 0.5, 7, 6, h - 7, wood)}
      {R('l2', w * 0.5 - 6, 7, 6, h - 7, woodDark)}
      {R('tr', -w * 0.5, 9, w, 3, woodDark, { opacity: 0.7 })}
      {R('pl', -w * 0.55, 0, w * 1.1, 7, wood)}
      {R('li', -w * 0.55, 0, w * 0.4, 1.6, woodLit)}
      {R('om', w * 0.3, 0, w * 0.25, 7, woodDark, { opacity: 0.6 })}
      <Ink d={prect(-w * 0.55, 0, w * 1.1, 7, id + 'pl')} w={0.7} op={0.6} />
    </G>
  );
}

// Pot + arbre + sellette, regroupés. Origine : centre du sol sous la sellette.
// La pousse du pomodoro avance par pas de 5 % : entre deux pas, le dessin mémorisé est réutilisé.
const budStep = (bud) => Math.round((bud || 0) * 20) / 20;

export function Bonsai(props) {
  return <BonsaiDrawing {...props} bud={budStep(props.bud)} />;
}

// Mémorisé : redessiné seulement quand une de ses valeurs change (pas à chaque tic du pomodoro).
const BonsaiDrawing = React.memo(function BonsaiDrawing({ g, health, pot, stand, dark, fallen = 0, leaf = 'vert', deco = 'none', bud = 0 }) {
  const ps = potSize(g);
  const sh = (STANDS[stand] || STANDS.table).h;
  const soil = -sh - ps.h - 3;
  const sw = Math.max(70, ps.w + 18);
  const d = DECOS[deco] ? deco : 'none';
  return (
    <G>
      {/* ombre portée au sol, poussée vers la droite (la lumière vient de la gauche) */}
      <Path d={blob(ps.w * 0.08, 0, ps.w * 0.72, 3.6, { lumps: 3, depth: 0.05, seed: 'ombre' })} fill="#000" opacity={0.28} />
      <G transform={`translate(0 ${-sh})`}><Stand id={stand} w={sw} dark={dark} /></G>
      {/* feuilles tombées quand le bonsaï manque d'attention */}
      {[...Array(fallen)].map((_, i) => {
        const fx = (i % 2 ? 1 : -1) * (ps.w * 0.55 + 4 + i * 3);
        return <Path key={i} d={blob(fx, -sh - 1, 2.4, 1.1, { lumps: 2, depth: 0.1, seed: 300 + i })} fill="#9C8E52" transform={`rotate(${i * 37 - 30} ${fx} ${-sh - 1})`} />;
      })}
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
          {pebble(-sw * 0.28, -sh - 0.6, sw * 0.16, 1.6, 'n1', '#E4EAEE')}
          {pebble(sw * 0.33, -sh - 0.5, sw * 0.12, 1.4, 'n2', '#DCE3E8')}
          {pebble(ps.w * 0.5, -0.6, ps.w * 0.3, 2.6, 'n3', '#E1E7EC', { opacity: 0.9 })}
          {pebble(-ps.w * 0.55, -0.4, ps.w * 0.2, 2, 'n4', '#E1E7EC', { opacity: 0.85 })}
        </G>
      ) : null}
      {d === 'chat' ? <G transform={`translate(${-(sw * 0.55 + 16)} 0)`}><SleepingCat /></G> : null}
    </G>
  );
});

// « Noël » : de la neige sur la mousse et sur le bord du pot. Origine : centre de la terre.
function PotSnow({ g = 0.5 }) {
  const { w } = potSize(g);
  return (
    <G>
      {pebble(-w * 0.22, -0.4, w * 0.16, 1.8, 's1', '#E4EAEE')}
      {pebble(w * 0.2, -0.2, w * 0.13, 1.6, 's2', '#DCE3E8')}
      <Path d={blob(-w / 2 - 2 + w * 0.19, -0.8, w * 0.19, 1.1, { lumps: 3, depth: 0.06, flatBottom: 0.3, seed: 's3' })} fill="#EEF1F4" />
      <Path d={blob(w * 0.12 + w * 0.17, -0.7, w * 0.17, 1, { lumps: 3, depth: 0.06, flatBottom: 0.3, seed: 's4' })} fill="#EEF1F4" />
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
  const H = treeHead(g, bud) + sh;
  let W = Math.max(H * 0.95, 140);
  if (deco === 'chat') W = Math.max(W, 2 * (Math.max(70, potSize(g).w + 18) * 0.55 + 34));
  return { H, W };
};

export function TreeArt(props) {
  return <TreeArtDrawing {...props} bud={budStep(props.bud)} />;
}

const TreeArtDrawing = React.memo(function TreeArtDrawing({ g = 0.55, health = 0.85, pot = 'terre', stand = 'table', leaf, deco, bud = 0, size = 120, dark, enso = false }) {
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
});

export { shade };
