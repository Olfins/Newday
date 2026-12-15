// Habitudes en vacances (bouton parasol du menu « ⋯ », voir docs/superpowers/specs/2026-12-15-habitude-vacances-design.md).
// Chaque habitude garde ses périodes de pause : h.p = [[début, fin|null], …] (dates « AAAA-MM-JJ »).
// La fin est exclue (le jour de la reprise est un jour normal) ; null = pause en cours.
// Pour cette habitude, un jour de pause compte comme un jour off. Règles pures (sans import),
// testées dans scripts/pause.test.mjs.

export const isPaused = (h, k) => Array.isArray(h.p) && h.p.some(([a, b]) => a <= k && (b == null || k < b));
export const pausedNow = (h, T) => Array.isArray(h.p) && h.p.some(([a, b]) => a <= T && b == null);

// L'habitude compte ce jour-là : elle n'est pas en pause, ou elle a quand même été cochée.
export const counts = (S, h, k) => !isPaused(h, k) || (S.d[k] || []).includes(h.id);
export const liveHabits = (S, k) => S.h.filter((h) => counts(S, h, k));

// Met l'habitude en vacances à partir de T, ou l'en sort à partir de T.
export function togglePause(s, id, T) {
  const h = s.h.find((x) => x.id === id);
  if (!h) return;
  const p = Array.isArray(h.p) ? h.p : (h.p = []);
  const open = p.find(([, b]) => b == null);
  if (!open) p.push([T, null]);
  else if (open[0] >= T) p.splice(p.indexOf(open), 1); // reprise le jour même : aucune trace
  else open[1] = T;
  if (!p.length) delete h.p;
}

// Objectif d'une habitude sur une liste de jours : sa fréquence ramenée aux jours où elle compte.
// 0 si elle était en pause tous ces jours-là (la période ne compte pas pour elle).
export function weekWant(S, h, days) {
  const n = days.filter((k) => counts(S, h, k)).length;
  if (!n) return 0;
  return Math.max(1, Math.round(((h.w || 7) * n) / 7));
}

// Part des habitudes faites ce jour-là, parmi celles qui comptent. null si aucune ne compte
// (toutes en vacances, ou aucune habitude) : le jour est alors comme un jour off pour les habitudes.
export function dayPc(S, k) {
  const live = liveHabits(S, k);
  if (!live.length) return null;
  const done = S.d[k] || [];
  return live.filter((h) => done.includes(h.id)).length / live.length;
}

// Moyenne des parts du jour sur une liste de jours, sans les jours où tout est en vacances.
// null si aucun jour ne compte.
export function avgPc(S, ks) {
  const v = ks.map((k) => dayPc(S, k)).filter((x) => x != null);
  return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null;
}

// Une étagère de la bibliothèque sur une liste de jours : l'objectif ne compte que les jours hors vacances.
// rest : en vacances toute la période (l'étagère n'entre pas dans le remplissage de la bibliothèque).
export function shelfOf(S, h, ks) {
  const done = ks.filter((k) => (S.d[k] || []).includes(h.id)).length;
  const want = weekWant(S, h, ks);
  return { done, want, fill: want ? Math.min(1, done / want) : 0, rest: !want };
}

// Journée parfaite (bonus de pièces) : au moins une habitude active, toutes faites, et aucune habitude
// pas faite mise en vacances ce jour-là (sinon on pourrait « finir » sa journée avec le parasol).
export function perfectDay(S, k) {
  const done = S.d[k] || [];
  const live = liveHabits(S, k);
  if (!live.length || !live.every((h) => done.includes(h.id))) return false;
  return !S.h.some((h) => !done.includes(h.id) && Array.isArray(h.p) && h.p.some(([a]) => a === k));
}

// Humeur des jours où l'habitude est faite / pas faite, sans ses jours de vacances. ks : jours avec une humeur.
export function moodSplit(S, h, ks) {
  const on = ks.filter((k) => counts(S, h, k));
  const did = (k) => (S.d[k] || []).includes(h.id);
  return [on.filter(did).map((k) => S.m[k]), on.filter((k) => !did(k)).map((k) => S.m[k])];
}

// Une habitude « X fois par semaine » est encore à faire cette semaine (days : les 7 jours) :
// faite moins de fois que son objectif, réduit par les vacances.
export function weekDue(S, h, days) {
  const n = days.filter((k) => (S.d[k] || []).includes(h.id)).length;
  return n < weekWant(S, h, days);
}
