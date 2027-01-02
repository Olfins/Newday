// La lune, avec sa vraie phase (lune.js), penchée comme dans la maquette : un disque à peine visible, et sa partie éclairée.
// r : son rayon à l'image ; south : vue de l'hémisphère sud, elle est à l'envers.
import React from 'react';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { litPath } from './lune';

export default function Lune({ moon, r, south, halo = true, id = 'l' }) {
  const R = 40, B = halo ? 100 : 46, glow = halo ? 0.1 + 0.34 * moon.lit : 0, size = (2 * B * r) / R;
  return (
    <Svg width={size} height={size} viewBox={`${-B} ${-B} ${2 * B} ${2 * B}`}>
      <Defs>
        <RadialGradient id={id + 'h'}><Stop offset="0" stopColor="#FFEFC4" stopOpacity={glow} /><Stop offset="0.4" stopColor="#F4E3B4" stopOpacity={glow * 0.55} /><Stop offset="1" stopColor="#E8D9A8" stopOpacity="0" /></RadialGradient>
        <RadialGradient id={id + 'f'} gradientUnits="userSpaceOnUse" cx={moon.waxing !== !!south ? 26 : -26} cy="-8" r="74"><Stop offset="0" stopColor="#FFF3CF" /><Stop offset="0.62" stopColor="#F3E0B0" /><Stop offset="1" stopColor="#D9C08A" /></RadialGradient>
      </Defs>
      {halo ? <Circle r={B} fill={`url(#${id}h)`} /> : null}
      <G rotation={south ? 18 : -18}>
        <Circle r={R - 0.3} fill="#C9D2B8" fillOpacity="0.07" />
        {moon.lit > 0.004 ? [[0.045, 0.28], [0.022, 0.4], [0, 1]].map(([more, o]) => <Path key={more} d={litPath({ ...moon, lit: Math.min(1, moon.lit + more) }, R, south)} fill={`url(#${id}f)`} fillOpacity={o} />) : null}
        {moon.lit > 0.45 ? <G fill="#C7AE78" fillOpacity={0.2 * Math.min(1, (moon.lit - 0.45) * 3)}>{[[-10, -14, 9], [9, -4, 7], [-4, 10, 10], [14, 14, 5], [-20, 4, 5]].filter(([x]) => moon.lit > 0.9 || (moon.waxing !== !!south ? x > -6 : x < 6)).map(([x, y, q], i) => <Circle key={i} cx={x} cy={y} r={q} />)}</G> : null}
      </G>
    </Svg>
  );
}
