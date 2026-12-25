// L'écran de chargement de la pièce (Room.web.js), tant qu'elle n'est pas là, entière : un fond sombre, et le logo du chat qui
// tourne sur lui-même, tracé par une lumière qui en fait le tour, comme une enseigne. Préparer la 3D occupe le fil de la page :
// rien ici n'a besoin de lui pour bouger (loader.js). L'écran couvre toute la pièce : aucun toucher ne passe au travers.
// ready : la pièce est prête, juste dessous ; lost : son code n'arrive pas (plus d'internet) ; paused : un autre écran le cache.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Text } from 'react-native';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { C } from '../theme';
import { BEAM, beamOf, DARK, FADE, GLOW, HALO, KEYFRAMES, LATE, leaveIn, LINE, LIT, lit, SIZE, TUBE, TURN } from './loader';
import { H, W } from './view';

const around = (k) => ({ position: 'absolute', left: `${-100 * k}%`, top: `${-100 * k}%`, right: `${-100 * k}%`, bottom: `${-100 * k}%` });
const UNSEEN = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }; // (pour le lecteur d'écran seulement)

export default function RoomLoader({ ready, lost = false, paused = false }) {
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
      style={{ position: 'absolute', left: 0, top: 0, width: '100%', aspectRatio: `${W} / ${H}`, borderRadius: 16, overflow: 'hidden', zIndex: 1000, background: `radial-gradient(circle at 50% 50%, ${C.card}, ${C.bg} 72%)`, opacity: on ? 1 : 0, transition: on ? 'none' : `opacity ${FADE}ms ease-out` }}>
      <style>{KEYFRAMES}</style>
      {step === 'dark' ? null : <Logo paused={paused} />}
      {age > 1 && lost
        ? <div style={{ position: 'absolute', left: 16, right: 16, top: 'min(50% + 78px, 100% - 46px)', textAlign: 'center', textWrap: 'balance' }}><Text style={{ color: C.tx, fontSize: 14, lineHeight: 19 }}>{t('La pièce arrive dès que la connexion revient.')}</Text></div>
        : <span style={UNSEEN}>{age ? t('La pièce se prépare…') : ''}</span>}
    </div>
  );
}

// Le logo : ce qui tourne sur soi, en relief ; dedans, le tube éteint, puis la lueur et la ligne, où la même lumière fait le tour.
// « Réduire les animations » : tout est allumé, rien ne bouge.
const Logo = React.memo(function Logo({ paused }) {
  const still = useReduceMotion(), run = (animation) => (still ? null : { animation, animationPlayState: paused ? 'paused' : 'running' }), cut = (mask, pad = 0) => ({ ...around(pad), WebkitMask: mask, mask });
  const bright = C.name === 'noel' ? C.red : C.hi; // (à Noël, le clair du thème est l'or des guirlandes : l'enseigne, elle, reste rouge)
  const light = (full) => <div style={{ ...around(0.25), background: still ? full : beamOf(C.pri, bright), ...run(BEAM) }} />;
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', width: `min(${SIZE}px, 44%)`, aspectRatio: '1', transform: 'translate(-50%, -50%)', perspective: 520, animation: LIT }}>
      <div style={{ width: '100%', height: '100%', ...run(TURN) }}>
        <div style={{ ...cut(TUBE), background: C.pri, opacity: 0.2 }} />
        <div style={cut(GLOW, HALO)}>{light(C.pri)}</div>
        <div style={cut(LINE)}>{light(bright)}</div>
      </div>
    </div>
  );
});
