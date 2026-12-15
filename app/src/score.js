// Score de la semaine, sur 100 : habitudes (50), focus avec les pomodoros (25) et sommeil (25).
// Une partie sans données (pas d'habitude, pas de sommeil noté) ne compte pas :
// son poids est réparti sur les autres. Les jours off ne comptent pas.
// La semaine en cours est notée sur les jours déjà passés (aujourd'hui compris).
import { addDays, mondayOf, weekOf } from './dates';
import { has } from './stats';
import { weekWant } from './pause';

export const FOCUS_GOAL = 10; // pomodoros visés par semaine
export const SLEEP_OPTIONS = [5, 6, 7, 8, 9]; // 5 = 5 h ou moins, 9 = 9 h ou plus
const W = { h: 50, f: 25, s: 25 };

// Note d'une nuit de 0 à 1 : 7 à 9 h, c'est parfait.
export const sleepValue = (h) => (h >= 7 ? (h >= 10 ? 0.8 : 1) : h >= 6 ? 0.6 : 0.3);

export function setSleep(s, k, h) {
  s.sl = s.sl || {};
  if (s.sl[k] === h) delete s.sl[k];
  else s.sl[k] = h;
}

// mon : le lundi de la semaine. T : aujourd'hui.
export function weekScore(S, mon, T) {
  const D = weekOf(mon).filter((k) => k <= T && !S.off[k]);
  if (!D.length) return null;
  const parts = [];
  // Habitudes : chacune selon sa fréquence voulue (3 fois par semaine = pleine avec 3).
  // Une habitude en vacances vise moins ; en vacances toute la semaine, elle n'entre pas dans le score.
  const habits = S.h.map((h) => {
    const want = weekWant(S, h, D);
    const done = D.filter((k) => has(S, k, h.id)).length;
    return { h, done, want, v: want ? Math.min(1, done / want) : 0 };
  }).filter((x) => x.want);
  if (habits.length) parts.push({ id: 'h', label: 'Habitudes', w: W.h, v: habits.reduce((a, x) => a + x.v, 0) / habits.length });
  // Focus : pomodoros terminés, comparés à l'objectif ramené aux jours passés.
  const days = (S.pomo && S.pomo.days) || {};
  const pomos = D.reduce((a, k) => a + (days[k] || 0), 0);
  const goal = Math.max(1, Math.round((FOCUS_GOAL * D.length) / 7));
  parts.push({ id: 'f', label: 'Focus', w: W.f, v: Math.min(1, pomos / goal) });
  // Sommeil : les nuits notées.
  const sl = S.sl || {};
  const nights = D.filter((k) => sl[k]);
  const sleepAvg = nights.length ? nights.reduce((a, k) => a + sl[k], 0) / nights.length : 0;
  if (nights.length) parts.push({ id: 's', label: 'Sommeil', w: W.s, v: nights.reduce((a, k) => a + sleepValue(sl[k]), 0) / nights.length });
  // Semaine sans rien du tout (avant le début du suivi, par exemple) : pas de note.
  if (!pomos && !nights.length && !habits.some((x) => x.done)) return null;
  const tw = parts.reduce((a, p) => a + p.w, 0);
  const score = Math.round((100 * parts.reduce((a, p) => a + p.w * p.v, 0)) / tw);
  parts.forEach((p) => { p.pts = Math.round((100 * p.w * p.v) / tw); p.max = Math.round((100 * p.w) / tw); });
  const sorted = habits.slice().sort((a, b) => b.v - a.v);
  return {
    score, parts, days: D.length, pomos, goal, nights: nights.length, sleepAvg,
    best: sorted.length && sorted[0].v > 0 ? sorted[0] : null,
    worst: sorted.length > 1 && sorted[sorted.length - 1].v < 1 ? sorted[sorted.length - 1] : null,
  };
}

// Scores des n dernières semaines (la plus ancienne d'abord), semaine en cours comprise.
export function scoreHistory(S, T, n = 8) {
  const mon = mondayOf(T);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const m = addDays(mon, -7 * i);
    const r = weekScore(S, m, T);
    out.push({ mon: m, score: r ? r.score : null });
  }
  return out;
}

// Une phrase selon le score.
export function gradeOf(score) {
  if (score >= 85) return 'Semaine de champion.';
  if (score >= 70) return 'Belle semaine, continue comme ça.';
  if (score >= 50) return 'Semaine correcte. Un petit effort et ça décolle.';
  return 'Semaine difficile. Lundi, on repart à zéro.';
}

// Le bilan s'affiche le dimanche (semaine en cours) et le lundi (semaine passée), tant qu'il n'est pas fermé.
export function reviewWeek(S, T) {
  const dow = (new Date(T + 'T12:00:00').getDay() + 6) % 7; // 0 = lundi, 6 = dimanche
  const mon = dow === 6 ? mondayOf(T) : dow === 0 ? addDays(mondayOf(T), -7) : null;
  if (!mon || (S.score && S.score.seen === mon)) return null;
  return mon;
}
export function closeReview(s, mon) {
  s.score = s.score || {};
  s.score.seen = mon;
}
