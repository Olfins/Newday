// La pièce : un cabinet d'étude. Au centre, une grande fenêtre en arc donne sur un paysage
// (acheté dans la boutique) ; le bonsaï est posé devant. Le ciel suit l'heure du téléphone :
// jour, crépuscule ou nuit. Le jour, la pièce prend la lumière de la fenêtre ; le soir et la nuit,
// celle d'une petite lampe posée sur la bibliothèque de gauche.
// Peinte en gouache lofi : aplats mats, bords peints, trait d'encre décalé, grain (voir lofi.js).
// Toucher la fenêtre lance une petite animation propre au paysage (voir Window.js).
// De chaque côté, une bibliothèque dont chaque étagère est une habitude : les livres arrivent quand
// l'habitude est faite et repartent quand elle est délaissée.
import React, { useEffect, useId, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { Bonsai, canopyBox, leafColors } from './Bonsai';
import { PomoAnim } from './PomoAnim';
import { LANDS, palette, shade } from './items';
import { GLASS, phaseNow, specialOf, WIN, WindowArt, WindowBars, WindowLife } from './Window';
import { blob, dry, LAMP, painted, rng } from './lofi';
import { Dry, Grain, Ink } from './LofiSvg';
import { useReduceMotion } from '../motion';
import { t } from '../i18n';

const VW = 360, VH = 300, FLOOR = 266;
const TOP = 54; // haut des bibliothèques
const BW = { l: 10, r: 238, w: 112 }; // les deux bibliothèques, à gauche et à droite
const DESK = { x: 44, y: TOP - 11 }; // la lampe de bureau, posée sur la bibliothèque de gauche

// La pièce s'assombrit le soir et la nuit.
const DARK = { day: 0, dusk: 0.12, night: 0.26 };

// Un rectangle aux bords peints (coins gardés).
const prect = (x, y, w, h, seed, amp = 0.35) => painted([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { amp, step: 6, seed });

// Le motif du mur, dans ses propres couleurs (jamais celles du thème de l'app).
function WallMotif({ pal }) {
  if (pal.motif === 'stripes') {
    // Papier rayé : larges bandes vert sauge et un filet d'or au milieu de chaque intervalle.
    const bands = [...Array(25)].map((_, i) => prect(i * 15 - 3, -2, 7, FLOOR + 2, 'raie' + i, 0.4)).join(' ');
    const fils = [...Array(24)].map((_, i) => `M${i * 15 + 8} 0 L${i * 15 + 8} ${FLOOR}`).join(' ');
    return (
      <G>
        <Path d={bands} fill={pal.stripe} opacity={0.75} />
        <Path d={fils} stroke={pal.gold} strokeWidth={0.6} opacity={0.25} />
      </G>
    );
  }
  if (pal.motif === 'washi') {
    // Papier washi : quadrillage de shoji en bois sombre, fibres claires dans le papier.
    const rows = [...Array(5)].map((_, i) => painted([[0, 30 + i * 52], [VW, 30 + i * 52]], { amp: 0.4, step: 24, closed: false, seed: 'shoji-h' + i })).join(' ');
    const cols = [...Array(9)].map((_, i) => painted([[i * 44 + 2, 0], [i * 44 + 2, FLOOR]], { amp: 0.4, step: 24, closed: false, seed: 'shoji-v' + i })).join(' ');
    return (
      <G>
        <Dry d={dry(0, 0, VW, FLOOR, { n: 50, angle: -0.04, seed: 'fibres' })} color="#E6DCC4" w={0.8} op={0.35} />
        <Path d={rows + ' ' + cols} stroke={pal.back} strokeWidth={2.4} opacity={0.7} fill="none" />
      </G>
    );
  }
  if (pal.motif === 'ocre') {
    // Enduit ocre : taches de taloche, plus claires et plus sombres.
    return (
      <G>
        <Dry d={dry(0, 0, VW, FLOOR, { n: 34, angle: 0.25, seed: 'taloche1' })} color={shade(pal.wall, 14)} w={7} op={0.22} />
        <Dry d={dry(0, 0, VW, FLOOR, { n: 26, angle: -0.2, seed: 'taloche2' })} color={pal.wall2} w={9} op={0.3} />
      </G>
    );
  }
  return null;
}

function Books({ shelf, x, y, w, h, pal }) {
  const r = rng('livres' + shelf.id);
  // Les emplacements possibles sur cette étagère (toujours les mêmes pour une habitude).
  const slots = [];
  let cx = x + 3;
  for (let i = 0; i < 40; i++) {
    const bw = 6 + Math.floor(r() * 5), bh = h * (0.66 + 0.28 * r()), tone = r();
    if (cx + bw > x + w - 4) break;
    slots.push({ x: cx, w: bw, h: bh, tone });
    cx += bw + 0.6;
  }
  const n = Math.round(shelf.fill * slots.length);
  const base = pal.books[shelf.i % pal.books.length];
  const bot = y + h;
  let shadeD = '', litD = '', goldD = '', bandD = '';
  const bodies = slots.slice(0, n).map((b, i) => {
    // Le dernier livre penche dans la place libre : son pied glisse vers le vide et son haut
    // s'appuie sur le livre voisin (au coin du haut de celui-ci s'il est plus petit).
    const lean = i === n - 1 && n < slots.length && n > 1;
    const L = lean ? b.h * 0.25 : 0;
    const c = lean ? Math.min(slots[i - 1].h, b.h) : b.h; // hauteur du point d'appui
    const To = lean ? -L * (1 - c / b.h) : 0; // décalage du haut
    const Bo = To + L; // décalage du pied
    const at = (f) => To + (Bo - To) * f; // décalage à une fraction f de la hauteur, depuis le haut
    const top = bot - b.h;
    const sd = shelf.id + ':' + i;
    shadeD += painted([[b.x + b.w - 1.6 + Bo, bot], [b.x + b.w + Bo, bot], [b.x + b.w + To, top], [b.x + b.w - 1.6 + To, top]], { amp: 0.12, step: 8, seed: sd + 'o' }) + ' ';
    litD += `M${(b.x + 0.5 + Bo).toFixed(1)} ${bot} L${(b.x + 0.5 + To).toFixed(1)} ${top.toFixed(1)} `;
    const g1 = at(4 / b.h), g2 = at(1 - 4 / b.h);
    goldD += `M${(b.x + 1.2 + g1).toFixed(1)} ${(top + 4).toFixed(1)} L${(b.x + b.w - 1.4 + g1).toFixed(1)} ${(top + 4).toFixed(1)} M${(b.x + 1.2 + g2).toFixed(1)} ${bot - 4} L${(b.x + b.w - 1.4 + g2).toFixed(1)} ${bot - 4} `;
    if (b.tone > 0.6) bandD += prect(b.x + 1.4 + at(0.39), top + b.h * 0.32, b.w - 3, b.h * 0.14, sd + 'b', 0.15) + ' ';
    return <Path key={i} d={painted([[b.x + Bo, bot], [b.x + b.w + Bo, bot], [b.x + b.w + To, top], [b.x + To, top]], { amp: 0.3, step: 8, seed: sd })} fill={shade(base, (b.tone - 0.5) * 26)} />;
  });
  if (!n) return null;
  return (
    <G>
      {bodies}
      <Path d={shadeD} fill="#000" opacity={0.25} />
      <Path d={litD} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.1} />
      {bandD ? <Path d={bandD} fill={pal.gold} opacity={0.32} /> : null}
      <Path d={goldD} stroke={pal.gold} strokeWidth={0.8} opacity={0.6} strokeDasharray="5 1.5 3 1" />
    </G>
  );
}

// Halo plat d'une petite source de lumière (bougies, lampe de banquier) : deux aplats d'ambre.
const Halo = ({ x, y, r }) => (
  <G>
    <Path d={blob(x, y, r, r * 0.9, { lumps: 3, depth: 0.03, seed: 'halo' + r })} fill={LAMP} opacity={0.08} />
    <Path d={blob(x, y, r * 0.55, r * 0.5, { lumps: 3, depth: 0.03, seed: 'halo2' + r })} fill={LAMP} opacity={0.1} />
  </G>
);

// Théière japonaise en fonte (tetsubin) : corps plein et rond, ombre à droite découpée dans le corps,
// bec effilé, couvercle posé sur le corps, anse en bambou par-dessus. Origine : milieu de sa base.
function Teapot({ x, y }) {
  const clip = 'theiere' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const body = blob(x, y - 9, 11, 8.5, { lumps: 4, depth: 0.025, flatBottom: 0.45, seed: 'theiere' });
  const spout = painted([[x + 8, y - 12], [x + 13, y - 13], [x + 17.5, y - 19.5], [x + 20, y - 19], [x + 16, y - 10], [x + 9, y - 6]], { amp: 0.15, step: 3, seed: 'bec' });
  const lid = blob(x, y - 17.2, 6.4, 2.2, { lumps: 3, depth: 0.03, flatBottom: 0.2, seed: 'couvercle' });
  return (
    <G>
      {/* anse en bambou, derrière le couvercle */}
      <Path d={`M${x - 8.5} ${y - 15} Q${x - 7} ${y - 29} ${x} ${y - 29} Q${x + 7} ${y - 29} ${x + 8.5} ${y - 15}`} stroke="#8A6A3E" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Path d={`M${x - 6.4} ${y - 25.5} l0.9 0.9 M${x + 6.4} ${y - 25.5} l-0.9 0.9`} stroke="#5E4528" strokeWidth={1.2} strokeLinecap="round" />
      <Path d={spout} fill="#3F5E55" />
      <Path d={body} fill="#4E7268" />
      <Defs><ClipPath id={clip}><Path d={body} /></ClipPath></Defs>
      <G clipPath={`url(#${clip})`}>
        <Path d={blob(x + 9, y - 8, 8, 11, { lumps: 3, depth: 0.03, seed: 'theiere-ombre' })} fill="#2F4A42" opacity={0.75} />
        <Path d={`M${x - 8} ${y - 11} Q${x - 6} ${y - 15} ${x - 2} ${y - 16}`} stroke="#F6EEDC" strokeWidth={1} opacity={0.22} fill="none" strokeLinecap="round" />
      </G>
      <Path d={prect(x - 7, y - 1.6, 14, 1.6, 'pied', 0.15)} fill="#2F4A42" />
      <Path d={lid} fill="#3F5E55" />
      <Circle cx={x} cy={y - 19.6} r={1.5} fill="#A9822F" />
      <Path d={`M${x + 19} ${y - 22} q2 -4 0 -7 q-2 -3 0 -6`} stroke="#F6EEDC" strokeWidth={0.8} fill="none" opacity={0.25} strokeLinecap="round" />
      <Ink d={body} w={0.6} op={0.6} />
      <Ink d={spout} w={0.5} op={0.5} />
    </G>
  );
}

// L'objet posé dans ou sur la bibliothèque (origine : milieu de sa base).
function TopObject({ id, x, y }) {
  if (id === 'lampe') {
    const dome = painted([[x - 14, y - 16], [x - 9, y - 23], [x, y - 25], [x + 9, y - 23], [x + 14, y - 16]], { amp: 0.25, step: 4, seed: 'abat' });
    return (
      <G>
        <Halo x={x} y={y - 14} r={30} />
        <Path d={prect(x - 9, y - 3, 18, 3, 'socle', 0.2)} fill="#A9822F" />
        <Path d={prect(x - 1, y - 18, 2, 15, 'tige', 0.1)} fill="#A9822F" />
        <Path d={dome} fill="#2F5A40" />
        <Path d={prect(x + 4, y - 22, 9, 5.5, 'abat2', 0.15)} fill="#22432F" />
        <Path d={prect(x - 14, y - 17, 28, 2, 'filet', 0.1)} fill="#C8A24E" />
        <Ink d={dome} w={0.6} op={0.6} />
      </G>
    );
  }
  if (id === 'globe') {
    const ball = blob(x, y - 20, 12, 12, { lumps: 6, depth: 0.025, seed: 'globe' });
    return (
      <G>
        <Path d={prect(x - 8, y - 3, 16, 3, 'pied', 0.2)} fill="#6A4A30" />
        <Path d={prect(x - 1, y - 8, 2, 5, 'axe', 0.1)} fill="#6A4A30" />
        <Path d={ball} fill="#C2AB74" />
        <Path d={blob(x + 5, y - 18, 6, 9, { lumps: 3, depth: 0.04, seed: 'globe2' })} fill="#A89260" />
        <Path d={`M${x - 8} ${y - 26} Q${x - 2} ${y - 22} ${x - 4} ${y - 16} Q${x - 9} ${y - 18} ${x - 8} ${y - 26} Z M${x + 2} ${y - 29} Q${x + 9} ${y - 24} ${x + 6} ${y - 14} Q${x + 1} ${y - 20} ${x + 2} ${y - 29} Z`} fill="#7A8656" />
        <Path d={`M${x - 14} ${y - 20} A14 14 0 0 1 ${x + 10} ${y - 30}`} stroke="#A9822F" strokeWidth={1.4} fill="none" />
        <Ink d={ball} w={0.6} op={0.6} />
      </G>
    );
  }
  if (id === 'sablier') {
    const glass = painted([[x - 6, y - 27], [x + 6, y - 27], [x + 1, y - 15], [x + 6, y - 3], [x - 6, y - 3], [x - 1, y - 15]], { amp: 0.15, step: 4, seed: 'verre' });
    return (
      <G>
        <Path d={glass} fill="#E8E2D2" opacity={0.5} />
        <Path d={`M${x - 4} ${y - 3} L${x + 4} ${y - 3} L${x} ${y - 9} Z M${x - 3} ${y - 24} L${x + 3} ${y - 24} L${x} ${y - 18} Z`} fill="#C8A24E" />
        <Path d={prect(x - 8, y - 3, 16, 3, 'bas', 0.2)} fill="#6A4A30" />
        <Path d={prect(x - 8, y - 30, 16, 3, 'haut', 0.2)} fill="#6A4A30" />
        <Path d={`M${x - 7} ${y - 27} L${x - 7} ${y - 3} M${x + 7} ${y - 27} L${x + 7} ${y - 3}`} stroke="#6A4A30" strokeWidth={1.2} />
        <Ink d={glass} w={0.5} op={0.55} />
      </G>
    );
  }
  if (id === 'bougie') {
    return (
      <G>
        <Halo x={x} y={y - 18} r={22} />
        <Path d={prect(x - 12, y - 2, 24, 2, 'plateau', 0.15)} fill="#A9822F" />
        {[[-6, 16], [1, 22], [7, 12]].map(([dx, hh]) => (
          <G key={dx}>
            <Path d={prect(x + dx - 2.5, y - 2 - hh, 5, hh, 'cire' + dx, 0.15)} fill="#EDE4D0" />
            <Path d={prect(x + dx + 0.8, y - 2 - hh, 1.7, hh, 'cireo' + dx, 0.1)} fill="#CFC4AC" />
            <Path d={`M${x + dx} ${y - 2 - hh} L${x + dx} ${y - 4 - hh}`} stroke="#2A2420" strokeWidth={0.8} />
            <Path d={blob(x + dx, y - 7 - hh, 1.6, 3, { lumps: 2, depth: 0.05, seed: 'flamme' + dx })} fill="#F1C46A" />
          </G>
        ))}
      </G>
    );
  }
  if (id === 'theiere') return <Teapot x={x} y={y} />;
  if (id === 'pendule') {
    const box = painted([[x - 13, y], [x - 13, y - 22], [x - 7, y - 29], [x, y - 31], [x + 7, y - 29], [x + 13, y - 22], [x + 13, y]], { amp: 0.25, step: 5, seed: 'pendule' });
    return (
      <G>
        <Path d={box} fill="#4A3020" />
        <Path d={prect(x + 6, y - 24, 7, 24, 'penduleo', 0.15)} fill="#3A2418" />
        <Circle cx={x} cy={y - 20} r={8} fill="#E8DFCA" stroke="#A9822F" strokeWidth={1.4} />
        <Path d={`M${x} ${y - 20} L${x} ${y - 25} M${x} ${y - 20} L${x + 4} ${y - 18}`} stroke="#2A2420" strokeWidth={1.1} strokeLinecap="round" />
        <Path d={prect(x - 15, y - 2, 30, 2, 'socle', 0.15)} fill="#A9822F" />
        <Ink d={box} w={0.6} op={0.6} />
      </G>
    );
  }
  return null;
}

// Une bibliothèque : corniche, caisson, étagères (habitudes) et, dans une case vide, l'objet choisi.
// lit : le côté qui reçoit la lumière ('l' ou 'r') ; litColor : la couleur de cette lumière.
function Bookcase({ x, w, rows, items, pal, obj, lit, litColor }) {
  const inX = x + 7, inW = w - 14;
  const inTop = TOP + 7, inBot = FLOOR - 14;
  const board = 5;
  const compH = (inBot - inTop - (rows - 1) * board) / rows;
  const k = 'bib' + x;
  const carcass = prect(x, TOP, w, FLOOR - TOP, k, 0.5);
  const cornice = prect(x - 5, TOP - 11, w + 10, 5, k + 'c', 0.35);
  return (
    <G>
      {/* ombre au sol */}
      <Path d={prect(x + 2, FLOOR - 2, w - 4, 5, k + 'om', 0.3)} fill="#000" opacity={0.28} />
      {/* caisson et fond */}
      <Path d={carcass} fill={pal.wood} />
      <Path d={prect(inX, inTop, inW, inBot - inTop, k + 'fond', 0.3)} fill={pal.back} />
      {[...Array(rows)].map((_, i) => {
        const y = inTop + i * (compH + board);
        const s = items[i];
        return (
          <G key={i}>
            {s ? <Books shelf={s} x={inX} y={y} w={inW} h={compH} pal={pal} /> : null}
            {!s && obj && i === items.length ? <TopObject id={obj} x={inX + inW / 2} y={y + compH} /> : null}
            {/* ombre portée par l'étagère du dessus */}
            <Path d={prect(inX, y, inW, 3, k + 'os' + i, 0.2)} fill="#000" opacity={0.25} />
            {/* planche, avec son chant éclairé */}
            <Path d={prect(inX - 1, y + compH, inW + 2, board, k + 'pl' + i, 0.3)} fill={pal.wood} />
            <Path d={prect(inX - 1, y + compH, inW + 2, 1.2, k + 'ch' + i, 0.15)} fill={pal.edge} />
          </G>
        );
      })}
      {/* profondeur du caisson : les côtés de l'intérieur à l'ombre */}
      <Path d={prect(inX, inTop, 5, inBot - inTop, k + 'sg', 0.2) + ' ' + prect(inX + inW - 5, inTop, 5, inBot - inTop, k + 'sd', 0.2)} fill="#000" opacity={0.2} />
      {/* socle */}
      <Path d={prect(x, inBot, w, FLOOR - inBot, k + 'socle', 0.3)} fill={pal.edge} opacity={0.75} />
      {/* le montant tourné vers la lumière l'attrape, l'autre reste dans l'ombre */}
      <Path d={prect(lit === 'r' ? x + w - 2.5 : x, TOP, 2.5, FLOOR - TOP, k + 'lit', 0.2)} fill={litColor} opacity={0.24} />
      <Path d={prect(lit === 'r' ? x : x + w - 5, TOP, 5, FLOOR - TOP, k + 'omb', 0.2)} fill="#000" opacity={0.2} />
      {/* corniche à deux ressauts */}
      <Path d={cornice} fill={pal.edge} />
      <Path d={prect(x - 3, TOP - 6, w + 6, 6, k + 'c2', 0.3)} fill={shade(pal.wood, -8)} />
      <Path d={prect(x - 5, TOP - 11, (w + 10) * 0.7, 1.2, k + 'c3', 0.15)} fill="#FFFFFF" opacity={0.1} />
      <Ink d={carcass} w={1} op={0.7} />
      <Ink d={cornice} w={0.7} op={0.6} />
    </G>
  );
}

// La lampe de bureau (le soir et la nuit, la seule source de lumière), et la tasse de thé à côté.
function DeskLamp() {
  const { x, y } = DESK;
  const shadeD = painted([[x - 13, y - 20], [x + 15, y - 20], [x + 8, y - 36], [x - 6, y - 36]], { amp: 0.5, step: 6, seed: 'abat-jour' });
  const cup = painted([[86, y], [98, y], [97, y - 10], [87, y - 10]], { amp: 0.3, step: 4, seed: 'tasse' });
  return (
    <G>
      <Path d={prect(x - 9, y - 4, 18, 4, 'pied-lampe', 0.3)} fill="#2E2620" />
      <Path d={prect(x - 1, y - 20, 2, 16, 'tige-lampe', 0.15)} fill="#2E2620" />
      <Path d={blob(x + 1, y - 20, 6, 2.4, { lumps: 3, depth: 0.05, seed: 'ampoule' })} fill="#F5DDA2" />
      <Path d={shadeD} fill={LAMP} />
      <Path d={painted([[x + 4, y - 20], [x + 15, y - 20], [x + 8, y - 36], [x + 3, y - 36]], { amp: 0.4, step: 6, seed: 'abat-jour2' })} fill="#9A7136" />
      <Ink d={shadeD} w={0.9} op={0.7} />
      <Path d={cup} fill="#B9A98A" />
      <Path d={`M98 ${y - 7.5} q4 1 0 5`} stroke="#B9A98A" strokeWidth={1.4} fill="none" />
      <Path d={`M90 ${y - 13} q-2 -4 1 -7 q3 -3 0 -7`} stroke="#F6EEDC" strokeWidth={0.8} fill="none" opacity={0.3} strokeLinecap="round" />
      <Ink d={cup} w={0.7} op={0.6} />
    </G>
  );
}

// Lumière plate posée en aplats superposés (jamais de dégradé) : liste de [rx, ry, opacité].
const Pool = ({ x, y, sizes, color, seed }) => (
  <G>{sizes.map(([rx, ry, op], i) => <Path key={i} d={blob(x, y, rx, ry, { lumps: 3, depth: 0.025, seed: seed + i })} fill={color} opacity={op} />)}</G>
);

// pomo : 'work' ou 'break' pendant un pomodoro (animation), bud : la jeune pousse qui grandit (0 à 1).
// still : dessin fixe, sans animation ni interaction (aperçus de la boutique).
// phase : impose le moment de la journée ('day', 'dusk', 'night') au lieu de suivre l'heure (galerie).
export default function Library({ shelves, g, health, setup, style, pomo, bud = 0, still = false, phase: forced }) {
  const pal = palette(setup);
  // Identifiant propre à chaque dessin (la boutique en affiche plusieurs à la fois).
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduce = useReduceMotion();
  const live = !still && !reduce;
  // Le moment de la journée, revérifié chaque minute.
  const [clockPhase, setPhase] = useState(phaseNow);
  const phase = forced || clockPhase;
  useEffect(() => {
    if (still || forced) return undefined;
    const tm = setInterval(() => setPhase(phaseNow()), 60000);
    return () => clearInterval(tm);
  }, [still, forced]);
  const [wpx, setWpx] = useState(0);
  const s = wpx / VW;
  const [burst, setBurst] = useState(null);
  const land = LANDS[setup.land] ? setup.land : 'jardin';
  const day = phase === 'day';
  const litColor = day ? pal.glow : LAMP;
  const frame = shade(pal.wood, -12);
  // Le bonsaï au centre, une bibliothèque de chaque côté. La gauche prend les premières habitudes.
  const half = Math.ceil(shelves.length / 2);
  const left = shelves.slice(0, half), right = shelves.slice(half);
  const rows = Math.max(3, half);
  const fallen = health < 0.45 ? Math.round((0.45 - health) * 14) : 0;
  const cx = WIN.cx;
  const hasObj = setup.obj && setup.obj !== 'none';
  const objInShelf = hasObj && right.length < rows;
  const pct = (v, tot) => `${(100 * v) / tot}%`;
  // Ce qui décide du dessin de la pièce (les étagères arrivent en tableau neuf à chaque rendu).
  const roomKey = [JSON.stringify(pal), shelves.map((x) => x.id + ':' + x.i + ':' + x.fill).join('|'), phase, land, live, setup.obj, u].join('#');

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const room = useMemo(() => {
    return (
          <Svg width="100%" height="100%" viewBox={`0 0 ${VW} ${VH}`}>
            {/* mur : ses propres couleurs, brosse sèche, puis son motif (rayures, lambris, washi, enduit) */}
            <Path d={prect(-4, -4, VW + 8, FLOOR + 6, 'mur', 0)} fill={pal.wall} />
            <Dry d={dry(0, 0, VW, FLOOR, { n: 40, angle: 0.02, seed: 'mur' })} color={shade(pal.wall, 10)} w={2.2} op={0.45} />
            <WallMotif pal={pal} />
            {/* un mur clair (washi) s'assombrit davantage le soir, pour garder la nuit de la pièce */}
            {DARK[phase] && pal.light ? <Path d={prect(-4, -4, VW + 8, FLOOR + 4, 'nuit-mur', 0)} fill="#05070F" opacity={DARK[phase] * 1.8} /> : null}
            {pal.motif === 'lambris' ? (
              <G>
                <Path d={prect(-2, FLOOR - 90, VW + 4, 90, 'lambris', 0.4)} fill={pal.wood} opacity={0.9} />
                <Path d={prect(-2, FLOOR - 94, VW + 4, 5, 'cimaise', 0.3)} fill={pal.edge} />
                <Path d={[0, 1, 2, 3, 4, 5].map((i) => prect(8 + i * 60, FLOOR - 78, 48, 64, 'panneau' + i, 0.4)).join(' ')} fill="none" stroke={pal.back} strokeWidth={1.4} opacity={0.6} />
              </G>
            ) : null}
    
            {/* sol : aplat et deux lignes de planches */}
            <Path d={prect(-4, FLOOR, VW + 8, VH - FLOOR + 4, 'sol', 0.4)} fill={pal.floor} />
            <Path d={painted([[0, FLOOR + 9], [VW, FLOOR + 9.6]], { amp: 0.5, step: 20, closed: false, seed: 'planche1' }) + ' ' + painted([[0, FLOOR + 20], [VW, FLOOR + 19.2]], { amp: 0.5, step: 20, closed: false, seed: 'planche2' })} stroke={pal.floorLine} strokeWidth={1} fill="none" />
    
            <Bookcase x={BW.l} w={BW.w} rows={rows} items={left} pal={pal} lit="r" litColor={litColor} />
            <Bookcase x={BW.r} w={BW.w} rows={rows} items={right} pal={pal} obj={objInShelf ? setup.obj : null} lit="l" litColor={litColor} />
            {hasObj && !objInShelf ? <TopObject id={setup.obj} x={BW.r + BW.w / 2} y={TOP - 11} /> : null}
    
            {/* au crépuscule et la nuit, la pièce s'assombrit */}
            {DARK[phase] ? <Path d={prect(-4, -4, VW + 8, VH + 8, 'nuit', 0)} fill="#05070F" opacity={DARK[phase]} /> : null}
            <Path d={`M0 ${FLOOR} L${VW} ${FLOOR}`} stroke="#0A100E" strokeWidth={1.2} opacity={0.6} />
    
            {/* une seule lumière : la fenêtre le jour, la lampe de bureau le soir et la nuit */}
            {day ? (
              <G>
                <Pool x={cx} y={112} sizes={[[100, 120, 0.035], [72, 90, 0.04], [46, 60, 0.05]]} color={pal.glow} seed="fenetre" />
                <Pool x={cx} y={FLOOR + 12} sizes={[[100, 10, 0.05]]} color={pal.glow} seed="flaque" />
              </G>
            ) : (
              <G>
                <Pool x={DESK.x + 2} y={DESK.y - 16} sizes={[[128, 104, 0.09], [92, 76, 0.1], [60, 50, 0.12], [34, 30, 0.14]]} color={LAMP} seed="lampe" />
                <Pool x={60} y={FLOOR + 8} sizes={[[70, 6, 0.06]]} color={LAMP} seed="flaque" />
                <DeskLamp />
              </G>
            )}
            <WindowArt id={land} phase={phase} still={!live} uid={u} frame={frame} />
          </Svg>
    );
  }, [roomKey]);

  return (
    <View onLayout={(e) => setWpx(e.nativeEvent.layout.width)} style={[{ width: '100%', aspectRatio: VW / VH, borderRadius: 18, overflow: 'hidden' }, style]}>
      {/* Couche 1 : la pièce et le paysage (mémorisée) */}
      {room}

      {/* Couche 2 : la vie du paysage, découpée à la forme de la vitre */}
      {live && s ? (
        <View pointerEvents="none" style={{
          position: 'absolute', left: GLASS.x * s, top: GLASS.y * s, width: GLASS.w * s, height: GLASS.h * s,
          overflow: 'hidden', borderTopLeftRadius: GLASS.r * s, borderTopRightRadius: GLASS.r * s,
        }}>
          <WindowLife id={land} phase={phase} s={s} burst={burst} onBurstEnd={() => setBurst(null)} />
        </View>
      ) : null}

      {/* Couche 3 : croisillons, appui de fenêtre, le bonsaï devant, le grain du papier */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${VW} ${VH}`}>
          <WindowBars frame={frame} edge={pal.edge} />
          {/* le jour, le rayon de lumière qui descend de la fenêtre vers le sol */}
          {day ? <Path d={painted([[GLASS.x, WIN.bot], [GLASS.x + GLASS.w, WIN.bot], [262, VH], [98, VH]], { amp: 0.6, step: 10, seed: 'rayon' })} fill={pal.glow} opacity={0.04} /> : null}
          <G transform={`translate(${cx} ${FLOOR}) scale(0.9)`}>
            <Bonsai g={g} health={health} pot={setup.pot} stand={setup.stand} dark={pal.dark} fallen={fallen} leaf={setup.leaf} deco={setup.deco} bud={bud} />
          </G>
          <Grain w={VW} h={VH} n={1400} seed="piece" lightOp={0.05} darkOp={0.12} />
        </Svg>
      </View>

      {/* Toucher la fenêtre : une petite animation propre au paysage */}
      {live ? (
        <Pressable onPress={() => setBurst({ type: specialOf(land, phase), key: Date.now() })} accessibilityRole="button"
          accessibilityLabel={t('Fenêtre : {x}. Touche pour voir une petite animation.', { x: t(LANDS[land].label) })}
          style={{ position: 'absolute', left: pct(WIN.x0, VW), top: pct(WIN.top, VH), width: pct(WIN.x1 - WIN.x0, VW), height: pct(WIN.bot - WIN.top, VH) }} />
      ) : null}
      {pomo ? <LibraryAnim pomo={pomo} g={g} health={health} setup={setup} /> : null}
    </View>
  );
}

function LibraryAnim({ pomo, g, health, setup }) {
  const b = canopyBox(g, setup.stand);
  const k = 0.9, cx = WIN.cx, base = FLOOR;
  const col = leafColors(setup.leaf, health);
  return (
    <PomoAnim mode={pomo} vb={{ x: 0, y: 0, w: VW }} colors={[col.petals, col.light, col.main]}
      box={{ x0: cx + k * b.x0, x1: cx + k * b.x1, y0: base + k * b.y0, y1: base + k * b.y1 }} yEnd={base} />
  );
}

// Couleur du dos des livres d'une étagère (pour la légende sous la pièce).
export const bookColor = (setup, i) => { const p = palette(setup).books; return p[i % p.length]; };
