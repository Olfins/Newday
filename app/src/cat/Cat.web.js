// Le chat en volume sur n'importe quel écran (mêmes réglages que Cat.js) : le même que dans sa pièce, dessiné par le studio
// (r3d/studio.js). Le temps qu'il arrive, sa silhouette ; si la 3D tarde ou n'est pas possible, le dessin à plat (flat).
import React, { useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useReduceMotion } from '../motion';
import CatFlat, { viewOf } from './CatFlat';
import { has3D, here, load } from './lazy3d';
import { growOf } from './grow';
import { frameOf, placeOf } from './shots';

const LATE = 2500; // (ms) si le morceau 3D n'est pas là d'ici là, on montre le dessin à plat en attendant
const same = (a, b) => a.size === b.size && a.head === b.head && a.view === b.view && a.label === b.label && a.live === b.live && a.turn === b.turn && a.flat === b.flat && JSON.stringify([a.look, a.state]) === JSON.stringify([b.look, b.state]);

export const canTurn = () => has3D(); // en volume, il a un dos
export default React.memo(function Cat(P) {
  const [lost, setLost] = useState(() => !has3D());
  return lost ? <Plain {...P} /> : <Volume {...P} onLost={() => setLost(true)} />;
}, same);

// La silhouette qui attend, dans les unités du chat (pieds à 0) : le chat entier, roulé en boule, ou assis à sa table.
const UP = 'M-36 -112C-36 -128 -35 -141 -34 -153Q-22 -150 -13 -139Q0 -141 13 -139Q22 -150 34 -153C35 -141 36 -128 36 -112C36 -96 26 -84 17 -80Q25 -68 29 -52Q30 -42 22 -42L21 -10Q22 0 12 0L-12 0Q-22 0 -21 -10L-22 -42Q-30 -42 -29 -52Q-25 -68 -17 -80C-26 -84 -36 -96 -36 -112Z';
const BALL = 'M-54 -44C-60 -62 -62 -76 -66 -84Q-52 -84 -44 -76Q-28 -84 -14 -80Q-4 -94 10 -100Q14 -84 16 -68Q18 -58 14 -48Q46 -52 56 -30Q62 -10 44 -4Q0 4 -28 -4Q-48 -18 -54 -44Z';
const SIT = 'M-39 -80C-39 -95 -38 -109 -36 -122Q-24 -118 -14 -108Q0 -110 14 -108Q24 -118 36 -122C38 -109 39 -95 39 -80C39 -66 29 -55 19 -51L24 -24L56 -24L60 -13L60 -8L54 -8L52 7Q76 -2 74 -4L74 0C70 26 -70 26 -74 0L-74 -4Q-76 -2 -52 7L-54 -8L-60 -8L-60 -13L-56 -24L-24 -24L-19 -51C-29 -55 -39 -66 -39 -80Z';
const Shade = ({ name, stage }) => {
  const s = frameOf(name, stage), [w, h] = s.box; if ((s.tall || h) < 90 || s.yaw > 90) return null;
  return <svg viewBox={`${-w / 2 + (s.x || 0)} ${-s.mid - h / 2} ${w} ${h}`} width="100%" height="100%" style={{ display: 'block' }}><path d={s.pose === 'sleep' ? BALL : s.pose === 'sit' ? SIT : UP} transform={`scale(${growOf(stage).size})`} fill="#0B1210" opacity={0.16} /></svg>;
};

// Le dessin à plat. Une image fixe attend d'être près de l'écran, comme en volume : la boutique et l'essayage en ont des dizaines.
function Plain({ flat: Flat = CatFlat, ...P }) {
  const me = useRef(null), [near, setNear] = useState(() => !!P.live || typeof IntersectionObserver === 'undefined');
  useLayoutEffect(() => {
    if (near) return undefined;
    const eye = new IntersectionObserver((L) => { if (L[L.length - 1].isIntersecting) { eye.disconnect(); setNear(true); } }, { rootMargin: '260px', scrollMargin: '260px' }); eye.observe(me.current);
    return () => eye.disconnect();
  }, []);
  if (near) return <Flat {...P} />;
  const name = viewOf(P), { w, h } = placeOf(name, P.size || 160);
  return <View accessible={!!P.label} accessibilityRole={P.label ? 'image' : undefined} accessibilityLabel={P.label} style={{ width: w, height: h }}><div ref={me} style={{ width: w, height: h }}><Shade name={name} stage={P.state && P.state.stage} /></div></View>;
}

function Volume(P) {
  const { look, state = {}, size = 160, label, live, turn, onLost } = P, calm = useReduceMotion(), name = viewOf(P), { w, h } = placeOf(name, size), alive = !!live && !calm;
  const cv = useRef(null), under = useRef(null), me = useRef(null), at = useRef(null), [late, setLate] = useState(false), tell = useRef(P.onReady); tell.current = P.onReady;
  const over = live ? (name === 'sleep' ? [0.12 * w, 0.14 * h, 0.05 * h] : state.work ? [0, 0.08 * h, 0] : [0.4 * w, 0.08 * h, 0.04 * h]) : [0, 0, 0]; // l'image dépasse un peu de sa place : sa queue, sa patte levée, ses cœurs
  const spec = { shot: name, w, h, over, look, stage: state.stage, weight: state.weight || 0, wear: state.wear && Object.keys(state.wear).length ? state.wear : null, mood: state.mood || 'happy', care: state.care ?? 1, wave: !!state.wave, cup: !!state.cup, work: state.work, live: alive }, now = useRef(spec); now.current = spec;
  useLayoutEffect(() => {
    let dead = false; const wait = setTimeout(() => { if (!here()) setLate(true); }, LATE);
    const start = (m) => {
      if (dead) return; clearTimeout(wait);
      me.current = m.show(cv.current, { lost: onLost, first: (already) => { for (const [e, o] of [[cv.current, 1], [under.current, 0]]) if (e) { e.style.transition = already ? 'none' : 'opacity .28s ease'; e.style.opacity = o; } if (tell.current) tell.current(); } }); me.current.set(now.current);
    };
    if (here()) start(here()); else load().then(start, () => { if (!dead) onLost(); });
    return () => { dead = true; clearTimeout(wait); if (me.current) me.current.leave(); me.current = null; };
  }, []);
  useLayoutEffect(() => { if (me.current) me.current.set(spec); });

  // Le tourner du doigt (la page, elle, défile toujours) ; un simple toucher : une caresse.
  const down = (e) => { at.current = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: Date.now(), moved: false }; };
  const move = (e) => { const a = at.current; if (!a || a.id !== e.pointerId || !me.current) return; if (!a.moved) { if (Math.abs(e.clientX - a.x0) < 7) return; a.moved = true; a.x = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); } me.current.turn((e.clientX - a.x) * (3.4 / w)); a.x = e.clientX; };
  const up = (e) => { const a = at.current; at.current = null; if (!a || !me.current) return; if (a.moved) me.current.let(); else if (e.type === 'pointerup' && Date.now() - a.t < 400) { const r = e.currentTarget.getBoundingClientRect(); me.current.pet(e.clientX < r.left + r.width / 2 ? -1 : 1); } };
  const hand = turn && alive ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } : null, full = { position: 'absolute', left: 0, top: 0, width: w, height: h };
  return (
    <View pointerEvents={hand ? 'auto' : 'none'} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: w, height: h }}>
      <div {...hand} style={{ position: 'relative', width: w, height: h, touchAction: hand ? 'pan-y' : undefined, cursor: hand ? 'grab' : undefined, userSelect: 'none' }}>
        <div ref={under} style={full}>{late ? <Plain {...P} label={undefined} /> : <Shade name={name} stage={state.stage} />}</div>
        <canvas ref={cv} aria-hidden style={{ position: 'absolute', left: -over[0], top: -over[1], width: w + 2 * over[0], height: h + over[1] + over[2], opacity: 0, pointerEvents: 'none' }} />
      </div>
    </View>
  );
}
