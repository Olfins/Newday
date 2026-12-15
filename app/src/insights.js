// « Ce que ton bonsaï a remarqué » : les liens entre salle, sommeil, humeur et habitudes,
// sur les 28 derniers jours. Règles pures (sans React), testées dans scripts/insights.test.mjs.
// Un lien n'est gardé qu'avec au moins 3 jours de chaque côté et un vrai écart :
// on préfère ne rien dire que d'inventer.
// Rappel : S.sl[k] est la nuit AVANT le jour k (notée le matin).
import { plusDays } from './recap.js';

export const WINDOW = 28;
export const MIN_DAYS = 3;
export const LIMITS = { h: 0.5, mood: 0.5, pct: 0.15 }; // écart minimum selon l'unité
export const MAX = 3;

const avg = (xs) => xs.reduce((a, x) => a + x, 0) / xs.length;

// Compare deux groupes de valeurs : un lien, ou null si trop peu de jours ou trop peu d'écart.
function link(id, unit, yes, no) {
  if (yes.length < MIN_DAYS || no.length < MIN_DAYS) return null;
  const a = avg(yes), b = avg(no);
  const gap = Math.abs(a - b);
  if (gap < LIMITS[unit] - 1e-9) return null;
  return { id, unit, a, b, gap, dir: a > b ? 1 : -1 };
}

// end : dernier jour pris en compte ; opts : { gym(S, k), window (en jours, 28 par défaut) }.
export function insights(S, end, { gym, window = WINDOW }) {
  const days = [];
  for (let i = 0; i < window; i++) { const k = plusDays(end, -i); if (!S.off[k]) days.push(k); }
  const sl = S.sl || {}, m = S.m || {};
  const ids = new Set(S.h.map((h) => h.id));
  const pc = (k) => (S.d[k] || []).filter((id) => ids.has(id)).length / S.h.length;
  const split = (ks, test, val) => [ks.filter(test).map(val), ks.filter((k) => !test(k)).map(val)];

  const out = [];
  // Salle -> la nuit qui suit (notée le lendemain).
  const withNight = days.filter((k) => sl[plusDays(k, 1)]);
  out.push(link('gymSleep', 'h', ...split(withNight, (k) => gym(S, k), (k) => sl[plusDays(k, 1)])));
  const moodDays = days.filter((k) => m[k]);
  if (S.h.length) {
    // Habitudes -> humeur : jours où au moins 75 % sont faites, contre ceux sous 50 %.
    const hi = moodDays.filter((k) => pc(k) >= 0.75).map((k) => m[k]);
    const lo = moodDays.filter((k) => pc(k) < 0.5).map((k) => m[k]);
    out.push(link('habitsMood', 'mood', hi, lo));
    // Sommeil -> habitudes faites le jour qui suit.
    const slept = days.filter((k) => sl[k]);
    out.push(link('sleepHabits', 'pct', ...split(slept, (k) => sl[k] >= 7, pc)));
  }
  // Sommeil -> humeur du jour.
  out.push(link('sleepMood', 'mood', ...split(moodDays.filter((k) => sl[k]), (k) => sl[k] >= 7, (k) => m[k])));
  // Salle -> humeur du jour.
  out.push(link('gymMood', 'mood', ...split(moodDays, (k) => gym(S, k), (k) => m[k])));

  return out.filter(Boolean).sort((x, y) => y.gap / LIMITS[y.unit] - x.gap / LIMITS[x.unit]).slice(0, MAX);
}
