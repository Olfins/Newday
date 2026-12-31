// Qui éclaire, quand il y a plus de lampes que la carte graphique n'en calcule (LAMPS, glsl.js). Module pur, testé dans
// scripts/deco.test.mjs.
import { LAMPS } from './glsl.js';

const EASE = 0.45; // le temps (en secondes) pour prendre ou rendre sa case

// Les lampes choisies : les plus fortes ; à égalité, par leur nom : poser ou déplacer autre chose n'y change rien.
export const chosen = (all) => [...all].sort((a, b) => b.force - a.force || (a.id < b.id ? -1 : 1)).slice(0, LAMPS).map((l) => l.id);
// cases : [{ id, k } ou null], une par lampe allumée (k : sa force, de 0 à 1 ; les deux premières font des ombres). Une lampe reste
// dans sa case ; une autre n'y entre que quand elle est vide. La première fois, toutes sont là d'emblée.
export function shareOut(cases, all, dt) {
  const want = chosen(all), here = new Set(all.map((l) => l.id)), step = dt / EASE;
  if (!cases.length) return want.map((id) => ({ id, k: 1 }));
  const out = cases.map((c) => { if (!c || !here.has(c.id)) return null; const k = Math.max(0, Math.min(1, c.k + (want.includes(c.id) ? step : -step))); return k > 0 ? { id: c.id, k } : null; });
  for (const id of want) if (!out.some((c) => c && c.id === id)) { const i = out.indexOf(null), c = { id, k: Math.min(1, step) }; if (i >= 0) out[i] = c; else if (out.length < LAMPS) out.push(c); }
  while (out.length && !out.at(-1)) out.pop();
  return out;
}
