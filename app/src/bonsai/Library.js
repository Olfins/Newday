// La pièce : un cabinet d'étude. Au centre, une grande fenêtre en arc donne sur un paysage
// (acheté dans la boutique) ; le bonsaï est posé devant. Le ciel suit l'heure du téléphone :
// jour, crépuscule ou nuit, et la pièce prend la lumière de la fenêtre.
// Toucher la fenêtre lance une petite animation propre au paysage (voir Window.js).
// De chaque côté, une bibliothèque dont chaque étagère est une habitude : les livres arrivent quand
// l'habitude est faite et repartent quand elle est délaissée.
import React, { useEffect, useId, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Bonsai, canopyBox, leafColors } from './Bonsai';
import { PomoAnim } from './PomoAnim';
import { LANDS, palette, shade } from './items';
import { GLASS, phaseNow, specialOf, WIN, WindowArt, WindowBars, WindowLife } from './Window';
import { useReduceMotion } from '../motion';
import { t } from '../i18n';

const VW = 360, VH = 300, FLOOR = 266;
const TOP = 54; // haut des bibliothèques
const BW = { l: 10, r: 238, w: 112 }; // les deux bibliothèques, à gauche et à droite

// La lumière qui entre par la fenêtre, selon le moment de la journée.
// c : couleur, a : halo sur le mur, f : tache au sol, dark : assombrissement de la pièce.
const LIGHT = {
  day: { c: '#FFF3D6', a: 0.22, f: 0.1, dark: 0 },
  dusk: { c: '#FFAE6A', a: 0.24, f: 0.1, dark: 0.12 },
  night: { c: '#9DB4F0', a: 0.14, f: 0.06, dark: 0.26 },
};

// Petit générateur pseudo-aléatoire stable (mêmes livres d'un jour à l'autre).
const rnd = (seed, i) => {
  let x = (seed * 9301 + i * 49297 + 233280) % 233280;
  x = (x * 9301 + 49297) % 233280;
  return x / 233280;
};
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7);


function Books({ shelf, x, y, w, h, pal }) {
  const seed = hash(shelf.id);
  // Les emplacements possibles sur cette étagère.
  const slots = [];
  let cx = x + 3;
  for (let i = 0; i < 40; i++) {
    const bw = 6 + Math.floor(rnd(seed, i) * 5);
    if (cx + bw > x + w - 4) break;
    slots.push({ x: cx, w: bw, h: h * (0.66 + 0.28 * rnd(seed, i + 50)), tone: rnd(seed, i + 90) });
    cx += bw + 0.6;
  }
  const n = Math.round(shelf.fill * slots.length);
  const base = pal.books[shelf.i % pal.books.length];
  const shown = slots.slice(0, n);
  return (
    <G>
      {shown.map((b, i) => {
        const col = shade(base, (b.tone - 0.5) * 28);
        const lean = i === n - 1 && n < slots.length && n > 1;
        const by = y + h - b.h;
        return (
          <G key={i} transform={lean ? `rotate(14 ${b.x + b.w} ${y + h})` : undefined}>
            <Rect x={b.x} y={by} width={b.w} height={b.h} rx={0.8} fill={col} />
            {/* tranche éclairée à gauche, ombre à droite : chaque livre a du volume */}
            <Rect x={b.x} y={by} width={1} height={b.h} fill="#FFFFFF" opacity={0.12} />
            <Rect x={b.x + b.w - 1.4} y={by} width={1.4} height={b.h} fill="#000" opacity={0.22} />
            <Line x1={b.x + 1} x2={b.x + b.w - 1} y1={by + 4} y2={by + 4} stroke={pal.gold} strokeWidth={0.8} opacity={0.75} />
            <Line x1={b.x + 1} x2={b.x + b.w - 1} y1={y + h - 4} y2={y + h - 4} stroke={pal.gold} strokeWidth={0.8} opacity={0.75} />
            {b.tone > 0.6 ? <Rect x={b.x + 1.4} y={by + b.h * 0.32} width={b.w - 2.8} height={b.h * 0.16} fill={pal.gold} opacity={0.35} /> : null}
          </G>
        );
      })}
    </G>
  );
}

// L'objet posé dans ou sur la bibliothèque.
function TopObject({ id, x, y, lamp }) {
  if (id === 'lampe') {
    return (
      <G>
        <Circle cx={x} cy={y - 14} r={34} fill={lamp} />
        <Rect x={x - 9} y={y - 3} width={18} height={3} rx={1} fill="#B8923F" />
        <Rect x={x - 1} y={y - 18} width={2} height={15} fill="#B8923F" />
        <Path d={`M${x - 14} ${y - 16} Q${x} ${y - 30} ${x + 14} ${y - 16} Z`} fill="#2F5A40" />
        <Rect x={x - 14} y={y - 17} width={28} height={2} fill="#C8A24E" />
      </G>
    );
  }
  if (id === 'globe') {
    return (
      <G>
        <Rect x={x - 8} y={y - 3} width={16} height={3} rx={1} fill="#6A4A30" />
        <Rect x={x - 1} y={y - 8} width={2} height={5} fill="#6A4A30" />
        <Circle cx={x} cy={y - 20} r={12} fill="#C9B27A" />
        <Path d={`M${x - 8} ${y - 26} Q${x - 2} ${y - 22} ${x - 4} ${y - 16} Q${x - 9} ${y - 18} ${x - 8} ${y - 26} Z M${x + 2} ${y - 29} Q${x + 9} ${y - 24} ${x + 6} ${y - 14} Q${x + 1} ${y - 20} ${x + 2} ${y - 29} Z`} fill="#7E8A5A" />
        <Path d={`M${x - 14} ${y - 20} A14 14 0 0 1 ${x + 10} ${y - 30}`} stroke="#B8923F" strokeWidth={1.4} fill="none" />
        <Ellipse cx={x - 4} cy={y - 26} rx={4} ry={2} fill="#FFFFFF" opacity={0.18} />
      </G>
    );
  }
  if (id === 'sablier') {
    return (
      <G>
        <Rect x={x - 8} y={y - 3} width={16} height={3} fill="#6A4A30" />
        <Rect x={x - 8} y={y - 30} width={16} height={3} fill="#6A4A30" />
        <Path d={`M${x - 6} ${y - 27} L${x + 6} ${y - 27} L${x + 1} ${y - 15} L${x + 6} ${y - 3} L${x - 6} ${y - 3} L${x - 1} ${y - 15} Z`} fill="#E8E2D2" opacity={0.6} />
        <Path d={`M${x - 4} ${y - 3} L${x + 4} ${y - 3} L${x} ${y - 9} Z M${x - 3} ${y - 24} L${x + 3} ${y - 24} L${x} ${y - 18} Z`} fill="#C8A24E" />
        <Line x1={x - 7} x2={x - 7} y1={y - 27} y2={y - 3} stroke="#6A4A30" strokeWidth={1.2} />
        <Line x1={x + 7} x2={x + 7} y1={y - 27} y2={y - 3} stroke="#6A4A30" strokeWidth={1.2} />
      </G>
    );
  }
  if (id === 'bougie') {
    return (
      <G>
        <Circle cx={x} cy={y - 16} r={22} fill={lamp} />
        <Rect x={x - 12} y={y - 2} width={24} height={2} rx={1} fill="#B8923F" />
        {[[-6, 16], [1, 22], [7, 12]].map(([dx, hh]) => (
          <G key={dx}>
            <Rect x={x + dx - 2.5} y={y - 2 - hh} width={5} height={hh} rx={1} fill="#F2EAD8" />
            <Line x1={x + dx} y1={y - 2 - hh} x2={x + dx} y2={y - 4 - hh} stroke="#2A2420" strokeWidth={0.8} />
            <Path d={`M${x + dx} ${y - 11 - hh} Q${x + dx + 2.4} ${y - 6 - hh} ${x + dx} ${y - 4 - hh} Q${x + dx - 2.4} ${y - 6 - hh} ${x + dx} ${y - 11 - hh} Z`} fill="#FFC95A" />
          </G>
        ))}
      </G>
    );
  }
  if (id === 'theiere') {
    return (
      <G>
        <Path d={`M${x + 9} ${y - 12} Q${x + 18} ${y - 14} ${x + 19} ${y - 20}`} stroke="#3F5E55" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <Path d={`M${x - 10} ${y - 16} Q${x - 17} ${y - 14} ${x - 11} ${y - 7}`} stroke="#3F5E55" strokeWidth={2} fill="none" />
        <Ellipse cx={x} cy={y - 10} rx={11} ry={9} fill="#4E7268" />
        <Rect x={x - 6} y={y - 2} width={12} height={2} rx={1} fill="#3F5E55" />
        <Ellipse cx={x} cy={y - 19} rx={6} ry={2} fill="#3F5E55" />
        <Circle cx={x} cy={y - 21.5} r={1.6} fill="#B8923F" />
        <Path d={`M${x - 7} ${y - 12} Q${x - 4} ${y - 16} ${x + 1} ${y - 15}`} stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.3} />
        {/* un peu de vapeur */}
        <Path d={`M${x + 19} ${y - 23} q2 -4 0 -7 q-2 -3 0 -6`} stroke="#FFFFFF" strokeWidth={0.8} fill="none" opacity={0.25} strokeLinecap="round" />
      </G>
    );
  }
  if (id === 'pendule') {
    return (
      <G>
        <Path d={`M${x - 13} ${y} L${x - 13} ${y - 22} Q${x} ${y - 36} ${x + 13} ${y - 22} L${x + 13} ${y} Z`} fill="#4A3020" />
        <Circle cx={x} cy={y - 20} r={8} fill="#EFE7D4" stroke="#B8923F" strokeWidth={1.4} />
        <Line x1={x} y1={y - 20} x2={x} y2={y - 25} stroke="#2A2420" strokeWidth={1.1} />
        <Line x1={x} y1={y - 20} x2={x + 4} y2={y - 18} stroke="#2A2420" strokeWidth={1.1} />
        <Rect x={x - 15} y={y - 2} width={30} height={2} fill="#B8923F" />
      </G>
    );
  }
  return null;
}

// Une bibliothèque : corniche, caisson, étagères (habitudes) et, dans une case vide, l'objet choisi.
// lit : le côté tourné vers l'alcôve, qui reçoit sa lumière ('l' ou 'r').
function Bookcase({ x, w, rows, items, pal, obj, lit, ids }) {
  const inX = x + 7, inW = w - 14;
  const inTop = TOP + 7, inBot = FLOOR - 14;
  const board = 5;
  const compH = (inBot - inTop - (rows - 1) * board) / rows;
  return (
    <G>
      {/* ombre au sol */}
      <Rect x={x + 2} y={FLOOR - 2} width={w - 4} height={5} fill="#000" opacity={0.28} />
      {/* corniche à deux ressauts */}
      <Rect x={x - 5} y={TOP - 11} width={w + 10} height={5} rx={1} fill={pal.edge} />
      <Rect x={x - 3} y={TOP - 6} width={w + 6} height={6} fill={shade(pal.wood, -8)} />
      <Rect x={x - 5} y={TOP - 11} width={w + 10} height={1} fill="#FFFFFF" opacity={0.12} />
      {/* caisson et fond */}
      <Rect x={x} y={TOP} width={w} height={FLOOR - TOP} fill={pal.wood} />
      <Rect x={inX} y={inTop} width={inW} height={inBot - inTop} fill={pal.back} />
      {[...Array(rows)].map((_, i) => {
        const y = inTop + i * (compH + board);
        const s = items[i];
        return (
          <G key={i}>
            {s ? <Books shelf={s} x={inX} y={y} w={inW} h={compH} pal={pal} /> : null}
            {!s && obj && i === items.length ? <TopObject id={obj} x={inX + inW / 2} y={y + compH} lamp={`url(#${ids.lamp})`} /> : null}
            {/* ombre portée par l'étagère du dessus */}
            <Rect x={inX} y={y} width={inW} height={7} fill={`url(#${ids.topShade})`} />
            {/* planche, avec son chant éclairé */}
            <Rect x={inX} y={y + compH} width={inW} height={board} fill={pal.wood} />
            <Rect x={inX} y={y + compH} width={inW} height={1} fill={pal.edge} />
            <Rect x={inX} y={y + compH + board - 1} width={inW} height={1} fill="#000" opacity={0.25} />
          </G>
        );
      })}
      {/* ombres sur les côtés de l'intérieur : profondeur du caisson */}
      <Rect x={inX} y={inTop} width={inW} height={inBot - inTop} fill={`url(#${ids.sideShade})`} />
      {/* socle */}
      <Rect x={x} y={inBot} width={w} height={FLOOR - inBot} fill={pal.edge} opacity={0.7} />
      <Rect x={x} y={inBot} width={w} height={1} fill="#000" opacity={0.25} />
      {/* le montant tourné vers l'alcôve attrape sa lumière */}
      <Rect x={lit === 'r' ? x + w - 2 : x} y={TOP} width={2} height={FLOOR - TOP} fill={pal.glow} opacity={0.22} />
    </G>
  );
}


// pomo : 'work' ou 'break' pendant un pomodoro (animation), bud : la jeune pousse qui grandit (0 à 1).
// still : dessin fixe, sans animation ni interaction (aperçus de la boutique).
// phase : impose le moment de la journée ('day', 'dusk', 'night') au lieu de suivre l'heure (galerie).
export default function Library({ shelves, g, health, setup, style, pomo, bud = 0, still = false, phase: forced }) {
  const pal = palette(setup);
  // Identifiants de dégradés propres à chaque dessin (la boutique en affiche plusieurs à la fois).
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ids = { lamp: 'la' + u, topShade: 'ts' + u, sideShade: 'ss' + u, floor: 'fl' + u, win: 'wi' + u, beam: 'be' + u, vig: 'vg' + u, spill: 'sp' + u };
  const reduce = useReduceMotion();
  const live = !still && !reduce;
  // Le moment de la journée, revérifié chaque minute.
  const [phase, setPhase] = useState(() => forced || phaseNow());
  useEffect(() => {
    if (still || forced) return undefined;
    const tm = setInterval(() => setPhase(phaseNow()), 60000);
    return () => clearInterval(tm);
  }, [still]);
  const [wpx, setWpx] = useState(0);
  const s = wpx / VW;
  const [burst, setBurst] = useState(null);
  const land = LANDS[setup.land] ? setup.land : 'jardin';
  const L = LIGHT[phase];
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

  return (
    <View onLayout={(e) => setWpx(e.nativeEvent.layout.width)} style={[{ width: '100%', aspectRatio: VW / VH, borderRadius: 18, overflow: 'hidden' }, style]}>
      {/* Couche 1 : la pièce et le paysage */}
      <Svg width="100%" height="100%" viewBox={`0 0 ${VW} ${VH}`}>
        <Defs>
          <RadialGradient id={ids.lamp} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F4D58A" stopOpacity={pal.dark ? 0.35 : 0.55} />
            <Stop offset="1" stopColor="#F4D58A" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={ids.topShade} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={ids.sideShade} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#000" stopOpacity={0.32} />
            <Stop offset="0.14" stopColor="#000" stopOpacity={0} />
            <Stop offset="0.86" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.32} />
          </LinearGradient>
          <LinearGradient id={ids.floor} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={shade(pal.floor, 8)} />
            <Stop offset="1" stopColor={shade(pal.floor, -35)} />
          </LinearGradient>
          <RadialGradient id={ids.win} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={L.c} stopOpacity={L.a} />
            <Stop offset="1" stopColor={L.c} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={ids.spill} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={L.c} stopOpacity={L.a * 0.8} />
            <Stop offset="1" stopColor={L.c} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        {/* mur */}
        <Rect x={0} y={0} width={VW} height={FLOOR} fill={pal.wall} />
        {pal.stripes ? [...Array(24)].map((_, i) => <Rect key={i} x={i * 15} y={0} width={6} height={FLOOR} fill={pal.wall2} opacity={0.55} />) : null}
        {pal.lambris ? (
          <G>
            <Rect x={0} y={FLOOR - 90} width={VW} height={90} fill={pal.wood} opacity={0.9} />
            <Rect x={0} y={FLOOR - 94} width={VW} height={5} fill={pal.edge} />
            {[0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={8 + i * 60} y={FLOOR - 78} width={48} height={64} rx={2} fill="none" stroke={pal.back} strokeWidth={1.4} opacity={0.6} />)}
          </G>
        ) : null}

        {/* sol : parquet en perspective, plus sombre vers l'avant */}
        <Rect x={0} y={FLOOR} width={VW} height={VH - FLOOR} fill={`url(#${ids.floor})`} />
        {[...Array(17)].map((_, i) => {
          const k = i - 8;
          return <Line key={i} x1={cx + k * 24} y1={FLOOR} x2={cx + k * 40} y2={VH} stroke={pal.floorLine} strokeWidth={0.8} opacity={0.55} />;
        })}
        {/* la lumière de la fenêtre tombe sur le parquet */}
        <Ellipse cx={cx} cy={FLOOR + 12} rx={100} ry={16} fill={`url(#${ids.spill})`} />

        <Bookcase x={BW.l} w={BW.w} rows={rows} items={left} pal={pal} lit="r" ids={ids} />
        <Bookcase x={BW.r} w={BW.w} rows={rows} items={right} pal={pal} obj={objInShelf ? setup.obj : null} lit="l" ids={ids} />
        {hasObj && !objInShelf ? <TopObject id={setup.obj} x={BW.r + BW.w / 2} y={TOP - 11} lamp={`url(#${ids.lamp})`} /> : null}

        {/* au crépuscule et la nuit, la pièce s'assombrit */}
        {L.dark ? <Rect x={0} y={0} width={VW} height={VH} fill="#05070F" opacity={L.dark} /> : null}

        {/* halo de la fenêtre sur le mur, puis la fenêtre et son paysage */}
        <Ellipse cx={cx} cy={112} rx={100} ry={120} fill={`url(#${ids.win})`} />
        <WindowArt id={land} phase={phase} still={!live} uid={u} frame={frame} />
      </Svg>

      {/* Couche 2 : la vie du paysage, découpée à la forme de la vitre */}
      {live && s ? (
        <View pointerEvents="none" style={{
          position: 'absolute', left: GLASS.x * s, top: GLASS.y * s, width: GLASS.w * s, height: GLASS.h * s,
          overflow: 'hidden', borderTopLeftRadius: GLASS.r * s, borderTopRightRadius: GLASS.r * s,
        }}>
          <WindowLife id={land} phase={phase} s={s} burst={burst} onBurstEnd={() => setBurst(null)} />
        </View>
      ) : null}

      {/* Couche 3 : croisillons, appui de fenêtre, le bonsaï devant, vignettage */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${VW} ${VH}`}>
          <Defs>
            <LinearGradient id={ids.beam} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={L.c} stopOpacity={L.f} />
              <Stop offset="1" stopColor={L.c} stopOpacity={0} />
            </LinearGradient>
            <RadialGradient id={ids.vig} cx="50%" cy="45%" r="72%">
              <Stop offset="0.55" stopColor="#000" stopOpacity={0} />
              <Stop offset="1" stopColor="#000" stopOpacity={phase === 'night' ? 0.6 : 0.42} />
            </RadialGradient>
          </Defs>
          <WindowBars frame={frame} edge={pal.edge} />
          {/* le rayon de lumière qui descend de la fenêtre vers le sol */}
          <Polygon points={`${GLASS.x},${WIN.bot} ${GLASS.x + GLASS.w},${WIN.bot} 262,${VH} 98,${VH}`} fill={`url(#${ids.beam})`} />
          <G transform={`translate(${cx} ${FLOOR}) scale(0.9)`}>
            <Bonsai g={g} health={health} pot={setup.pot} stand={setup.stand} dark={pal.dark} fallen={fallen} leaf={setup.leaf} deco={setup.deco} bud={bud} />
          </G>
          <Rect x={0} y={0} width={VW} height={VH} fill={`url(#${ids.vig})`} />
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
