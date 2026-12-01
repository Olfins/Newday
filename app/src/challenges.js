// Défis de discipline : un engagement chaque jour pendant 7 à 75 jours.
// On coche le défi chaque jour (aujourd'hui, ou hier si on a oublié).
// Un jour oublié plus ancien que la veille interrompt le défi : il faut recommencer.
// Réussi jusqu'au bout, il débloque un objet spécial pour le bonsaï et des pièces bonus.
// s.ch = { on: [{ id, start, days: { 'AAAA-MM-JJ': 1 } }], won: { id: ['AAAA-MM-JJ', ...] } }
import { addDays, daysBetween } from './dates';
import { setPastWhy } from './bonsai/coins';

export const CHALLENGES = [
  { id: 'detox', len: 7, name: 'Détox dopamine', rule: 'Ni réseaux sociaux, ni jeux vidéo, ni sucre ajouté.', reward: 'pot:zen', bonus: 100 },
  { id: 'nophone', len: 21, name: 'Matin sans téléphone', rule: 'Pas d’écran pendant la première heure après le réveil.', reward: 'pot:aube', bonus: 200 },
  { id: 'read', len: 30, name: '10 pages par jour', rule: 'Lire au moins 10 pages d’un livre.', reward: 'pot:encre', bonus: 300 },
  { id: 'wake', len: 30, name: 'Lever à 6 h', rule: 'Debout à 6 h, même le week-end.', reward: 'leaf:aurore', bonus: 300 },
  { id: 'cold', len: 30, name: 'Douche froide', rule: 'Au moins 30 secondes d’eau froide chaque jour.', reward: 'leaf:glacier', bonus: 300 },
  { id: 'noscroll', len: 30, name: 'Zéro réseaux sociaux', rule: 'Pas de scroll : applis supprimées ou bloquées.', reward: 'pot:obsidienne', bonus: 300 },
  { id: 'lock75', len: 75, name: '75 jours de discipline', rule: 'Toutes tes habitudes du jour et deux pomodoros, sans exception.', reward: 'leaf:or', bonus: 750 },
];
export const MAX_ACTIVE = 3;
export const challengeOf = (id) => CHALLENGES.find((c) => c.id === id);

const chOf = (s) => { s.ch = s.ch || {}; s.ch.on = s.ch.on || []; s.ch.won = s.ch.won || {}; return s.ch; };
export const activeOf = (S) => (S.ch && S.ch.on) || [];
export const wins = (S, id) => (S.ch && S.ch.won && S.ch.won[id]) || [];

// Où en est un défi en cours. day : numéro du jour (1 = premier jour).
export function statusOf(a, T) {
  const c = challengeOf(a.id);
  const day = Math.min(c.len, daysBetween(a.start, T) + 1);
  let n = 0, failed = null;
  for (let i = 0; i < c.len; i++) {
    const k = addDays(a.start, i);
    if (k > T) break;
    if (a.days[k]) n++;
    else if (k < addDays(T, -1) && !failed) failed = i + 1;
  }
  return { c, day, n, failed, pct: n / c.len, today: !!a.days[T], yesterday: a.days[addDays(T, -1)] ? true : addDays(T, -1) < a.start ? null : false };
}

export function startChallenge(s, id, T) {
  const ch = chOf(s);
  ch.on = ch.on.filter((a) => a.id !== id);
  if (ch.on.length >= MAX_ACTIVE) return;
  ch.on.push({ id, start: T, days: {} });
}
export function quitChallenge(s, id) {
  const ch = chOf(s);
  ch.on = ch.on.filter((a) => a.id !== id);
}

// Coche ou décoche le défi le jour k (aujourd'hui ou hier). Renvoie le défi s'il vient d'être réussi.
export function toggleChallenge(s, id, k, T) {
  const ch = chOf(s);
  const a = ch.on.find((x) => x.id === id);
  if (!a || k < a.start || k > T || k < addDays(T, -1)) return null;
  if (a.days[k]) delete a.days[k];
  else a.days[k] = 1;
  const st = statusOf(a, T);
  if (st.failed || st.n < st.c.len) return null;
  // Réussi : objet spécial débloqué, pièces bonus, et le défi rejoint le palmarès.
  ch.on = ch.on.filter((x) => x !== a);
  (ch.won[id] = ch.won[id] || []).push(T);
  s.lib = s.lib || {}; s.lib.own = s.lib.own || {}; s.lib.set = s.lib.set || {};
  if (!s.lib.own[st.c.reward]) s.lib.own[st.c.reward] = T;
  if (s.coins) { s.coins.past += st.c.bonus; setPastWhy('ch'); }
  return st.c;
}
