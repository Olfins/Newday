// Données d'exemple pour regarder le récap de l'année en développement, sans toucher aux vraies données.
// Seulement en développement sur le web : ouvrir http://localhost:8081/?annee
// L'app s'ouvre au 28 décembre 2026 avec une année inventée (toujours la même), rien n'est enregistré.
import { useCallback, useState } from 'react';
import { normalize } from './store';
import { addDays } from './dates';

export const DEMO_TODAY = '2026-12-28';

// Hasard reproductible : la même année à chaque ouverture.
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoYear() {
  const R = rng(2026);
  const S = {
    h: [
      { id: 'gym', n: 'Salle', e: '', c: 'sport', w: 3 },
      { id: 'law', n: 'Étude', e: '', c: 'tete' },
      { id: 'read', n: 'Lecture', e: '', c: 'tete' },
      { id: 'vit', n: 'Vitamines', e: '', c: 'repas' },
      { id: 'meal', n: 'Meal prep', e: '', c: 'repas', w: 2 },
    ],
    d: {}, m: {}, sl: {}, t: [], ev: {}, off: {}, x: [], gym: {}, ws: [],
    tree: { since: '2026-02-09' },
    pomo: { days: {} },
    ch: { on: [], won: { gratitude: ['2026-04-12', '2026-09-20'], digital: ['2026-06-07'], kind: ['2026-11-15'] } },
  };
  const start = '2026-02-09', end = addDays(DEMO_TODAY, -1);
  let i = 0;
  for (let k = start; k <= end; k = addDays(k, 1), i++) {
    if (k >= '2026-08-03' && k <= '2026-08-09') { S.off[k] = true; continue; } // une semaine de vacances
    const dow = (new Date(k + 'T12:00:00').getDay() + 6) % 7;
    const p = 0.45 + 0.4 * Math.min(1, i / 240); // de plus en plus régulier
    const done = [];
    if ((dow === 0 || dow === 2 || dow === 4) && R() < p + 0.15) {
      done.push('gym');
      S.gym[k] = { i: '18:10', o: '19:25' };
    }
    if (dow < 5 && R() < p + 0.1) done.push('law');
    if (R() < p) done.push('read');
    if (R() < p + 0.2) done.push('vit');
    if (dow === 6 && R() < 0.8) done.push('meal');
    S.d[k] = done;
    if (dow < 5 && R() < 0.7) S.pomo.days[k] = 1 + Math.floor(R() * 4);
    const summer = k >= '2026-06-15' && k <= '2026-08-31' ? 0.5 : 0;
    if (R() < 0.8) S.m[k] = Math.max(1, Math.min(5, Math.round(2.2 + done.length * 0.45 + summer + (R() - 0.5) * 1.6)));
    if (R() < 0.75) S.sl[k] = Math.round((6.4 + R() * 1.6 + (S.gym[addDays(k, -1)] ? 0.6 : 0)) * 2) / 2;
  }
  return normalize(S);
}

// Comme useStore (src/store.js), mais en mémoire seulement.
export function useDemoStore(on) {
  const [S, setS] = useState(() => (on ? demoYear() : null));
  const update = useCallback((fn) => setS((prev) => { const n = JSON.parse(JSON.stringify(prev)); fn(n); return n; }), []);
  const replace = useCallback((n) => setS(n), []);
  return { S, update, replace };
}
