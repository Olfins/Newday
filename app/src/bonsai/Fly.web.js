// Un petit mouvement qui se répète (ou une seule fois, puis onDone) : sur le web, c'est le navigateur qui l'anime. L'app ne
// redessine rien : ça ne coûte ni batterie ni fluidité. Même chose hors du web : Fly.js. Les réglages : frames.js.
import React, { useLayoutEffect, useRef } from 'react';
import { keysOf } from './frames';

export default function Fly({ style, move, dur, delay = 0, ease = 'linear', loop = true, back = false, onDone, children }) {
  const el = useRef(null), now = useRef(null), done = useRef(null); done.current = onDone;
  const key = JSON.stringify([move, dur, delay, ease, loop, back]);
  useLayoutEffect(() => {
    const n = el.current; if (!n || !n.animate) return undefined;
    const a = n.animate(keysOf(move, { dur, delay, ease }), { duration: delay + dur, iterations: loop ? Infinity : 1, direction: back ? 'alternate' : 'normal', fill: 'both' });
    if (now.current != null) a.currentTime = now.current; // (la fenêtre change de taille : il reprend où il en était)
    if (!loop) a.onfinish = () => { if (done.current) done.current(); };
    return () => { now.current = a.currentTime; a.onfinish = null; a.cancel(); };
  }, [key]);
  return <div ref={el} style={{ display: 'flex', pointerEvents: 'none', ...style }}>{children}</div>;
}
