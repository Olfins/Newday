// Le haut de l'écran Jour : la forêt peinte (une par météo), la lune et les étoiles derrière les arbres (ciel.webp : le ciel, opaque), ce qui
// tombe devant, et un voile sombre sous la date pour qu'elle se lise toujours. Décoratif : le lecteur d'écran lit la météo en texte.
// sky : useMeteo ; still : rien ne bouge (une fenêtre est ouverte par-dessus) ; height : la hauteur montrée.
import React, { useEffect, useRef, useState } from 'react';
import { useReduceMotion } from '../motion';
import { CSS, STARS } from './ciel.css';
import Chute from './Chute';
import { fallOf, isSouth } from './meteo';
import { moonAt } from './lune';
import Lune from './DisqueLune';
import { src } from './matieres';

const VEIL = { nuit: '13,21,18,.56', soleil: '28,29,16,.93', nuages: '27,33,28,.84', pluie: '15,25,26,.74', orage: '11,16,22,.6', neige: '24,34,36,.86', brouillard: '35,38,29,.95' };
const ALL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }, MASK = (v) => ({ WebkitMaskImage: v, maskImage: v });
const FADE = { far: 'linear-gradient(#000 48%,rgba(0,0,0,.53) 74%,transparent)', near: 'linear-gradient(#000 40%,rgba(0,0,0,.45) 68%,transparent 94%)' };
let stars = null;

export default function Ciel({ sky, height, still }) {
  const calm = useReduceMotion(), me = useRef(null), [seen, setSeen] = useState(true), [W, setW] = useState(0), scene = sky.scene, move = !calm;
  useEffect(() => { // plus à l'écran (on a fait défiler, ou l'app est derrière) : tout s'arrête
    const e = me.current; let on = true; const say = () => setSeen(on && !document.hidden), eye = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((L) => { on = L[L.length - 1].isIntersecting; say(); }); if (eye) eye.observe(e);
    const size = new ResizeObserver(() => setW(e.clientWidth)); size.observe(e); setW(e.clientWidth); document.addEventListener('visibilitychange', say);
    return () => { if (eye) eye.disconnect(); size.disconnect(); document.removeEventListener('visibilitychange', say); };
  }, []);
  const fall = sky.word ? fallOf(sky.code) : null, clear = scene === 'nuit', south = isSouth(sky.place, sky.zone);
  // l'image fait toute la largeur ; sur un grand écran, on la descend un peu pour garder la lune et les cimes
  const H = (W * 1000) / 824, up = Math.max(0, Math.min(H - height, (W - 560) * 0.24)), full = { position: 'absolute', left: 0, right: 0, top: -up, height: H };
  const sea = { WebkitMaskImage: `url("${src('ciel.webp')}")`, maskImage: `url("${src('ciel.webp')}")`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' };
  if (!stars) stars = STARS();
  const r = W * (92 / 824), cut = W > 700 ? 1.35 : 1, mr = Math.min(r, 74);
  return (
    <div ref={me} aria-hidden className={'nd-ciel' + (still || !seen ? ' nd-halt' : '')} style={{ position: 'absolute', left: 0, right: 0, top: 0, height, overflow: 'hidden', pointerEvents: 'none', ...MASK(scene === 'neige' || scene === 'brouillard' ? FADE.near : FADE.far) }}>
      <style>{CSS}</style>
      <img key={scene} alt="" src={src('foret-' + scene + '.webp')} style={{ ...full, width: '100%', objectFit: 'fill', display: 'block' }} />
      {clear ? (
        <div style={{ ...full, ...sea }}>
          {stars.map((s, i) => <i key={i} style={{ position: 'absolute', left: s.x + '%', top: s.y + '%', width: s.s * cut, height: s.s * cut, borderRadius: 9, background: '#fdf3d8', '--o': s.o, opacity: s.o, animation: move ? `nd-etoile ${s.t}s ease-in-out ${s.d}s infinite` : 'none' }} />)}
          {W ? <div style={{ position: 'absolute', left: '72.8%', top: '22%', transform: 'translate(-50%,-50%)', lineHeight: 0 }}><Lune moon={moonAt(sky.now)} r={mr} south={south} /></div> : null}
        </div>
      ) : null}
      {scene === 'orage' ? <div style={{ ...full, ...sea }}><div style={{ ...ALL, background: 'radial-gradient(60% 34% at 66% 16%,rgba(214,226,255,.85),rgba(170,190,235,.28) 55%,transparent)', opacity: move ? 0 : 0.16, animation: move ? 'nd-eclair 17s linear 5s infinite' : 'none' }} /></div> : null}
      {scene === 'brouillard' ? [[22, 0.5, 46], [40, 0.36, 63]].map(([y, o, d], i) => <div key={i} style={{ position: 'absolute', left: '-14%', right: '-14%', top: y + '%', height: '46%', opacity: o, background: `radial-gradient(38% 50% at ${i ? 30 : 64}% 50%,rgba(226,224,206,.8),transparent),radial-gradient(44% 44% at ${i ? 78 : 22}% 56%,rgba(214,214,198,.62),transparent)`, animation: move ? `nd-brume ${d}s ease-in-out ${i ? -20 : 0}s infinite alternate${i ? '-reverse' : ''}` : 'none' }} />) : null}
      {sky.night && !clear ? <div style={{ ...ALL, background: 'linear-gradient(rgba(10,15,24,.62),rgba(12,16,20,.5))', mixBlendMode: 'multiply' }} /> : null}
      {fall ? <Chute fall={fall} move={move} style={ALL} /> : null}
      <div style={{ ...ALL, background: `radial-gradient(360px 270px at 8% 96px,rgba(${VEIL[scene]}) 0,rgba(${VEIL[scene].replace(/[\d.]+$/, (v) => (v * 0.62).toFixed(2))}) 42%,transparent 100%)`, opacity: clear || scene === 'orage' ? 0.8 : 1 }} />
    </div>
  );
}
