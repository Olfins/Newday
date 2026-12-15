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
