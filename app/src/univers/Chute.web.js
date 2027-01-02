// La pluie ou la neige, devant la forêt de l'écran Jour et derrière la fenêtre du chat : des carreaux qui se répètent et glissent, d'un
// carreau exactement, puis recommencent sans qu'on le voie. fall : { kind, force } (meteo.js) ; move : ça bouge ; small : vue de loin.
import React from 'react';
import { RAIN, SNOW } from './ciel.css';

const ALL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }, made = {};
const Layer = ({ l: [bg, w, h, drift, time], move, o, k }) => { // (une marge d'un carreau en haut et à gauche)
  const W = w * k, H = h * k, dx = -drift * H;
  return <div style={{ position: 'absolute', left: -W, right: -W - Math.abs(dx), top: -H, bottom: 0, opacity: o }}><div style={{ ...ALL, backgroundImage: bg, backgroundSize: `${W}px ${H}px`, '--dx': dx + 'px', '--dy': H + 'px', animation: move ? `nd-pluie ${time}s linear infinite` : 'none', willChange: move ? 'transform' : undefined }} /></div>;
};
export default React.memo(function Chute({ fall, move, small, style }) {
  const k = small ? 0.55 : 1, rain = fall.kind === 'pluie', layers = made[fall.kind] || (made[fall.kind] = rain ? RAIN() : SNOW());
  return (
    <div style={{ ...style, overflow: 'hidden', pointerEvents: 'none' }}>
      {small ? <style>{'@keyframes nd-pluie{from{transform:translate3d(0,0,0)}to{transform:translate3d(var(--dx),var(--dy),0)}}'}</style> : null}
      {layers.map((l, i) => (rain || small ? <Layer key={i} l={l} k={k} move={move} o={rain ? (i ? fall.force : 1) * (0.45 + 0.55 * fall.force) : Math.min(1, fall.force * (1.5 - 0.3 * i))} />
        : <div key={i} style={{ ...ALL, left: -12, right: -12, animation: move ? `nd-balance ${5 + 2 * i}s ease-in-out ${-i}s infinite alternate` : 'none' }}><Layer l={l} k={k} move={move} o={Math.min(1, fall.force * (1.5 - 0.3 * i))} /></div>))}
    </div>
  );
}, (a, b) => a.fall.kind === b.fall.kind && a.fall.force === b.fall.force && a.move === b.move);
