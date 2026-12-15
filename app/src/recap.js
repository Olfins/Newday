// Les chiffres du bilan de la semaine (écran « Bilan », src/components/WeekRecap.js).
// Règles pures (sans import), testées dans scripts/recap.test.mjs : la salle (gym) et les étapes
// du bonsaï (stages) sont données par l'appelant.

// Date « AAAA-MM-JJ » décalée de n jours.
export function plusDays(k, n) {
  const d = new Date(k + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const stageOf = (stages, n) => {
  let st = 0;
  while (st < stages.length - 1 && n >= stages[st + 1].at) st++;
  return st;
};

// mon : le lundi ; T : aujourd'hui (seuls les jours passés comptent) ; opts : { gym(S, k), stages }.
export function weekRecap(S, mon, T, { gym, stages }) {
  const all = Array.from({ length: 7 }, (_, i) => plusDays(mon, i));
  const days = all.filter((k) => k <= T && !S.off[k]);
  const ids = new Set(S.h.map((h) => h.id));
  const doneOn = (k) => (S.d[k] || []).filter((id) => ids.has(id));

  const shelves = S.h.map((h) => ({
    id: h.id,
    n: h.n,
    done: days.filter((k) => (S.d[k] || []).includes(h.id)).length,
    want: Math.max(1, Math.round(((h.w || 7) * days.length) / 7)),
  }));
  const bricks = days.reduce((a, k) => a + doneOn(k).length, 0);
  const moods = all.map((k) => (k <= T && S.m[k]) || 0);
  const sl = S.sl || {};
  const nightsK = days.filter((k) => sl[k]);
  const sleepAvg = nightsK.length ? nightsK.reduce((a, k) => a + sl[k], 0) / nightsK.length : 0;
  const gymN = days.filter((k) => gym(S, k)).length;
  if (!bricks && !moods.some(Boolean) && !nightsK.length && !gymN) return null;

  // Croissance : toutes les briques avant la semaine, puis jusqu'à sa fin.
  const count = (pred) => Object.entries(S.d || {}).reduce((a, [k, v]) => a + (pred(k) && Array.isArray(v) ? v.length : 0), 0);
  const end = all[6] < T ? all[6] : T;
  const prior = count((k) => k < mon);
  const total = count((k) => k <= end);
  const health = days.length && S.h.length ? days.reduce((a, k) => a + doneOn(k).length / S.h.length, 0) / days.length : 0;

  return {
    days, shelves, moods, sleepAvg, nights: nightsK.length, gym: gymN, bricks, health,
    total, before: stageOf(stages, prior), after: stageOf(stages, total),
  };
}
