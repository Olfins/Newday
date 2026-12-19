// Les trois gestes communs du style lofi, en composants react-native-svg :
// le trait d'encre décalé, la brosse sèche et le grain du papier (voir lofi.js pour les formes).
import React from 'react';
import { G, Path } from 'react-native-svg';
import { INK, PAPER, grain } from './lofi';

// Trait d'encre : sur sa propre plaque, décalé de la couleur, ouvert par endroits.
export function Ink({ d, w = 0.8, op = 0.7, dash = '60 4 40 3' }) {
  return (
    <Path d={d} transform={`translate(${INK.dx} ${INK.dy})`} stroke={INK.color} strokeWidth={w} fill="none"
      opacity={op} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash} />
  );
}

// Brosse sèche : les traits d'un chemin dry(), cassés là où les poils sautent le grain.
export function Dry({ d, color, w = 1.2, op = 0.3 }) {
  return <Path d={d} stroke={color} strokeWidth={w} fill="none" opacity={op} strokeLinecap="round" strokeDasharray="9 4 14 3 6 5" />;
}

// Grain du papier sur une zone de w × h : deux chemins, points clairs et points sombres.
// Ses entrées sont fixes : on le calcule une fois et on le garde.
const GRAINS = new Map();
export function Grain({ w, h, n = 1400, seed = 'grain', lightOp = 0.05, darkOp = 0.12 }) {
  const key = w + 'x' + h + 'x' + n + 'x' + seed;
  if (!GRAINS.has(key)) GRAINS.set(key, grain(w, h, { n, seed }));
  const g = GRAINS.get(key);
  return (
    <G>
      <Path d={g.light} fill={PAPER} opacity={lightOp} />
      <Path d={g.dark} fill="#000" opacity={darkOp} />
    </G>
  );
}
