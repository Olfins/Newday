// Ce qu'on voit par la fenêtre, en profondeur : le paysage en plans (planesOf, views.js), du ciel au premier plan, posés dans
// la page derrière le trou de la toile. Ce sont des images à plat, comme un théâtre de papier : rien n'est calculé en volume,
// le navigateur ne fait que les glisser, sans rien redessiner. De combien : depth.js.
// - la fenêtre avance le long du mur : le lointain reste en arrière, le premier plan la suit (hold.current(win)) ;
// - au repos, l'œil se penche à peine d'un côté puis de l'autre (en deux blocs : swayOf) ;
// - ce qui vit dehors (WindowLife) passe entre les plans : un oiseau derrière la colline, la neige devant et derrière le sapin.
// home : le paysage (land) ; u : la taille d'une unité du dessin ; mix : la part du jour, du soir et de la nuit ; live : ça
// bouge (jamais dans le guide, ni quand le téléphone demande moins de mouvement) ; burst : l'animation d'une fenêtre touchée.
import React, { useMemo, useRef } from 'react';
import Fly from '../bonsai/Fly';
import { WindowLife } from '../bonsai/Window';
import { CROSS, padOf, slide, SWAY, swayOf, UNIT, viewOf } from './depth';
import './lands';
import { setFormat } from './view';
import { painted, planesOf, VH, VW, VY } from './views';
import Chute from '../univers/Chute';
import { litPath, moonAt } from '../univers/lune';
import { fallOf, isSouth } from '../univers/meteo';

const BEAT = 8000; // l'œil se penche d'un côté à l'autre en tant de temps
const FULL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }, to = (x, y) => `translate(${Math.round(x * 100) / 100}px,${Math.round(y * 100) / 100}px)`;

// Un plan, à un moment de la journée ; k : sa part dans le fondu.
const Sheet = React.memo(function Sheet({ plane, phase, k, moon }) {
  const svg = useMemo(() => plane.svg(phase, moon).replace('<svg ', '<svg width="100%" height="100%" style="display:block" '), [plane, phase, moon]);
  return <div style={{ ...FULL, opacity: k }} dangerouslySetInnerHTML={{ __html: svg }} />;
});

// Le carreau, devant tout : deux reflets en biais, clairs le jour, tièdes le soir (la pièce s'y voit un peu), et l'ombre du
// châssis sur les bords. Les reflets glissent avec la fenêtre, un peu plus vite qu'elle : ce sont eux les plus proches. Francs
// sur le ciel, dans les carreaux du haut ; presque rien en bas : ils pâliraient le premier plan (la traverse cache le passage).
const NEAR = -0.05, SHINE = { day: ['255,255,255', 0.2], dusk: ['255,226,196', 0.15], night: ['255,206,150', 0.09] };
const glare = (c, a) => `linear-gradient(112deg,rgba(${c},0) 30%,rgba(${c},${a}) 31.5%,rgba(${c},${a * 0.55}) 43%,rgba(${c},0) 44.5%,rgba(${c},0) 49%,rgba(${c},${a * 0.7}) 50.5%,rgba(${c},${a * 0.4}) 54%,rgba(${c},0) 55.5%)`; // (up, low : la part du haut et celle du bas)
const streaks = ([c, a], up = `${Math.round(CROSS * 1000) / 10}%`, low = `${Math.round((1 - CROSS) * 1000) / 10}%`) => `${glare(c, a)} 0 0/100% ${up} no-repeat,${glare(c, a * 0.22)} 0 100%/100% ${low} no-repeat`;

// format : celui de la pièce (view.js) ; sky : le ciel d'ici (useMeteo.js), ou rien.
export default function Outside({ hold, home, win, u, mix: [j, c, n], phase, live = false, burst, onBurstEnd, format, sky }) {
  setFormat(format);
  // la vraie lune, seulement par ciel clair (un jour suffit : elle change lentement) ; ce qui tombe : seulement s'il pleut ou neige vraiment
  const day = sky ? Math.floor(sky.now / 432e5) : 0, south = !!sky && isSouth(sky.place, sky.zone), veiled = !!sky && sky.word != null && sky.scene !== 'nuit' && sky.scene !== 'soleil';
  const moon = useMemo(() => (!sky ? null : veiled ? { d: '' } : { d: litPath(moonAt(sky.now), 5.6, south), turn: south ? 18 : -18, lit: moonAt(sky.now).lit }), [!!sky, day, south, veiled]), fall = sky && sky.word != null ? fallOf(sky.code) : null;
  const planes = useMemo(() => (home.land ? planesOf(home.land) : []), [home.land]), g = UNIT * u, box = useRef(null), at = useRef([]);
  const blocks = useMemo(() => planes.reduce((l, p, i) => { const s = swayOf(p.far), k = l[l.length - 1]; if (k && k.s === s) k.list.push(i); else l.push({ s, list: [i] }); return l; }, []), [planes]);
  const spot = (w) => { const v = viewOf(w); return to(v.x * u, v.y * u); }, shift = (p, w) => { const [x, y] = slide(p.far, w); return to(x * g, y * g); };
  const all = [...planes, { far: NEAR }], lean = (s) => { const a = -slide(s, { u: SWAY, v: win.v })[0] * g; return { x: [[0, 1], [-a, a]] }; };
  const own = (p) => ({ ...FULL, transform: shift(p, win), ...(hold ? { willChange: 'transform' } : null) }); // (chacun sur sa feuille : la glisser ne redessine rien)
  if (hold) hold.current = (w) => { if (!box.current) return; box.current.style.transform = spot(w); all.forEach((p, i) => { const d = at.current[i]; if (d) d.style.transform = shift(p, w); }); };
  const sheet = (i) => {
    const p = planes[i], [x, y, w, h] = p.box;
    return (
      <div key={home.land + i} ref={(el) => { at.current[i] = el; }} style={own(p)}>
        <div style={{ position: 'absolute', left: x * g, top: y * g, width: w * g, height: h * g }}>
          {j > 0 ? <Sheet plane={p} phase="day" k={1} /> : null}
          {c > 0 ? <Sheet plane={p} phase="dusk" k={j > 0 ? c / (j + c) : 1} /> : null}
          {n > 0 ? <Sheet plane={p} phase="night" k={n} moon={i ? null : moon} /> : null}
        </div>
        {live ? p.life.map((slot) => <div key={slot} style={{ position: 'absolute', left: 0, top: -VY * g, width: VW * g, height: 165 * g }}><WindowLife slot={slot} pad={padOf(p.far)} id={home.land} painted={painted(home.land)} phase={phase} s={g} burst={burst} onBurstEnd={onBurstEnd} /></div>) : null}
      </div>
    );
  };
  return (
    <div ref={box} style={{ position: 'absolute', left: 0, top: 0, width: VW * g, height: VH * g, transform: spot(win), overflow: 'hidden', zIndex: 1, pointerEvents: 'none' }}>
      {blocks.map(({ s, list }) => (live && s ? <Fly key={home.land + s} style={FULL} dur={BEAT} ease="inout" back move={lean(s)}>{list.map(sheet)}</Fly> : <div key={home.land + s} style={FULL}>{list.map(sheet)}</div>))}
      {fall ? <Chute fall={fall} move={live} small style={FULL} /> : null}
      <div ref={(el) => { at.current[planes.length] = el; }} style={own({ far: NEAR })}><div style={{ position: 'absolute', left: '-30%', top: 0, width: '160%', height: '100%', background: streaks(SHINE[phase] || SHINE.day) }} /></div>
      <div style={{ ...FULL, boxShadow: `inset 0 ${1.6 * u}px ${5 * u}px rgba(22,16,20,.42)` }} />
    </div>
  );
}
