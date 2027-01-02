// L'écran de chargement de la pièce (Room.web.js), tant qu'elle n'est pas là, entière : un fond sombre, et le logo du chat, fixe,
// dont une lumière dessine le contour, comme une enseigne. Préparer la 3D occupe le fil de la page : rien ici n'a besoin de lui
// pour bouger (loader.js). L'écran couvre toute la pièce : aucun toucher ne passe au travers.
// ready : la pièce est prête, juste dessous ; lost : son code n'arrive pas (plus d'internet) ; paused : un autre écran le cache.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Text } from 'react-native';
import { CAT_LOGO } from '../components/logo';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { C } from '../theme';
import { mix } from './draw';
import { DARK, FADE, framesOf, GLOW, HALO, LATE, leaveIn, LEFT, LINE, LIT, lit, OUT, RIGHT, SIZE, SPARK, tourOf, TUBE } from './loader';
import { BASE } from './view';

const around = (k) => ({ position: 'absolute', left: `${-100 * k}%`, top: `${-100 * k}%`, right: `${-100 * k}%`, bottom: `${-100 * k}%` });
const HALF = { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' }, DISC = { position: 'absolute', top: '50%', width: '300%', aspectRatio: '1', margin: '-150% 0 0 -150%' };
// Le contour du logo (sa première boucle), mesuré par le navigateur en 60 points, une fois pour toutes ; s'il ne sait pas faire, un
// simple cercle. Room.web.js le demande d'avance : ces mesures prennent quelques millisecondes, qu'on ne veut pas à l'ouverture.
let css = '';
export function frames() {
  if (css) return css;
  let pts = Array.from({ length: 60 }, (_, i) => { const a = (Math.PI * (2 * i + 1)) / 60; return [12 + 7 * Math.sin(a), 12 - 7 * Math.cos(a)]; });
  try { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', CAT_LOGO.slice(0, CAT_LOGO.search(/z/i) + 1)); const n = p.getTotalLength(); if (n > 0) pts = pts.map((_, i) => { const q = p.getPointAtLength((n * i) / 60); return [q.x, q.y]; }); } catch (e) { /* tant pis */ }
  return (css = framesOf(tourOf(pts)));
}
const UNSEEN = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }; // (pour le lecteur d'écran seulement)

export default function RoomLoader({ ready, lost = false, paused = false, format = BASE, round = 16 }) {
  const [step, setStep] = useState(ready ? 'gone' : 'on'); // on : il couvre la pièce ; lit, dark : il s'efface, avec ou sans son logo ; gone
  const [age, setAge] = useState(0), on = step === 'on', seen = useRef(0);
  if (!ready && !on) setStep('on'); // (la pièce n'est plus là : la carte graphique a lâché)
  // Depuis quand on le voit : la première image peinte. Avant elle, son logo n'a pas pu paraître.
  useLayoutEffect(() => { if (!on) return undefined; seen.current = 0; const id = requestAnimationFrame((now) => { seen.current = now; }); return () => cancelAnimationFrame(id); }, [on]);
  // La pièce est prête : il s'efface dès la prochaine image, ou dès que son logo est resté assez longtemps. (on compte à cette
  // image-là : la carte graphique peut être encore occupée, et le logo, lui, s'être allumé entre-temps)
  useLayoutEffect(() => {
    if (!ready || !on) return undefined;
    let id = 0; const r = requestAnimationFrame((now) => { const since = now - seen.current, go = () => flushSync(() => setStep(lit(since) ? 'lit' : 'dark')), ms = leaveIn(since); if (ms) id = setTimeout(go, ms); else go(); });
    return () => { cancelAnimationFrame(r); clearTimeout(id); };
  }, [ready, on]);
  // Effacé, il s'en va, même si le navigateur ne dit pas qu'il a fini (on compte depuis la première image du fondu).
  useEffect(() => { if (on || step === 'gone') return undefined; let id = 0; const r = requestAnimationFrame(() => { id = setTimeout(() => setStep('gone'), FADE + 250); }); return () => { cancelAnimationFrame(r); clearTimeout(id); }; }, [step]);
  // Ce qu'il dit : rien avant que le logo paraisse ; au bout d'un moment, que c'est la connexion qui manque.
  useEffect(() => { if (!on) return undefined; const a = setTimeout(() => setAge(1), DARK), b = setTimeout(() => setAge(2), LATE); return () => { clearTimeout(a); clearTimeout(b); setAge(0); }; }, [on]);
  if (step === 'gone') return null;
  return (
    <div role="status" onTransitionEnd={(e) => { if (!on && e.target === e.currentTarget) setStep('gone'); }}
      style={{ position: 'absolute', left: 0, top: 0, width: '100%', aspectRatio: `${format.W} / ${format.H}`, borderRadius: round, overflow: 'hidden', zIndex: 1000, background: `radial-gradient(circle at 50% 50%, ${C.card}, ${C.bg} 72%)`, opacity: on ? 1 : 0, transition: on ? 'none' : `opacity ${FADE}ms ease-out` }}>
      <style>{frames()}</style>
      {step === 'dark' ? null : <Logo paused={paused} />}
      {age > 1 && lost
        ? <div style={{ position: 'absolute', left: 16, right: 16, top: 'min(50% + 78px, 100% - 46px)', textAlign: 'center', textWrap: 'balance' }}><Text style={{ color: C.tx, fontSize: 14, lineHeight: 19 }}>{t('La pièce arrive dès que la connexion revient.')}</Text></div>
        : <span style={UNSEEN}>{age ? t('La pièce se prépare…') : ''}</span>}
    </div>
  );
}

// Le logo, fixe : le tube éteint ; par-dessus, la lueur et la ligne, qui s'allument derrière l'étincelle (loader.js : la moitié
// droite, puis la gauche). « Réduire les animations » : tout est allumé, rien ne bouge.
const Logo = React.memo(function Logo({ paused }) {
  const still = useReduceMotion(), run = (animation) => (still ? null : { animation, animationPlayState: paused ? 'paused' : 'running' }), cut = (mask, pad = 0) => ({ ...around(pad), WebkitMask: mask, mask });
  const bright = mix(C.pri, C.name === 'noel' ? C.red : C.hi, 0.5); // la ligne, plus claire que sa lueur (à Noël, le clair du thème est l'or des guirlandes : l'enseigne reste rouge)
  // (la moitié droite déborde de deux points sur la gauche : aucune couture au milieu ; le trait naît d'un point doux, et sa lueur
  // s'éteint en douceur devant l'étincelle. Trois couleurs au plus par dégradé : avec une de plus, la carte graphique s'arrête un
  // dixième de seconde, la première fois, pour apprendre à le dessiner)
  const spot = (pad, r, stops) => ({ ...around(-pad / (1 + 2 * pad)), background: `radial-gradient(${r}% ${r}%, ${stops}, transparent)` });
  const light = (c, pad = 0) => (still ? <div style={{ ...around(0), background: c }} /> : <>
    {[[RIGHT, { left: 'calc(50% - 2px)', right: 0 }, 2], [LEFT, { left: 0, right: '50%' }, '100%']].map(([turn, side, left]) => <div key={turn} style={{ ...HALF, ...side }}><div style={{ ...DISC, left, background: `conic-gradient(from 180deg, ${c} 180deg, transparent ${pad ? 200 : 188}deg)`, ...run(turn) }} /></div>)}
    <div className="newday-start" style={spot(pad, pad ? 16 : 8, c + ' 31%')} />
    <div style={{ ...spot(pad, 18, `#fff 25%, ${bright} 61%`), ...run(SPARK) }} />
  </>);
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', width: `min(${SIZE}px, 44%)`, aspectRatio: '1', transform: 'translate(-50%, -50%)', animation: LIT }}>
      <div style={{ ...cut(TUBE), background: C.pri, opacity: 0.2 }} />
      <div style={{ ...around(0), ...run(OUT) }}>
        <div style={cut(GLOW, HALO)}>{light(C.pri, HALO)}</div>
        <div style={cut(LINE)}>{light(bright)}</div>
      </div>
    </div>
  );
});
