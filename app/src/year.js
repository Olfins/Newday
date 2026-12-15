// Les chiffres du récap de l'année (écran « Ton année », src/components/YearRecap.js).
// Règles pures (sans React), testées dans scripts/year.test.mjs : la salle (gym) et les étapes
// du bonsaï (stages) sont données par l'appelant, comme pour le bilan de la semaine (src/recap.js).
// Le récap ne se montre qu'autour du Nouvel An : du 26 décembre au 15 janvier.
import { plusDays } from './recap.js';
import { counts, dayPc } from './pause.js';

// L'année dont le récap est de saison à la date T, ou null.
export function yearOf(T) {
  const y = +T.slice(0, 4), md = T.slice(5);
  if (md >= '12-26') return y;
  if (md <= '01-15') return y - 1;
  return null;
}

// L'année à proposer sur l'écran Jour, ou null (hors saison, déjà fermée, ou rien de noté).
export function yearInvite(S, T, opts) {
  const y = yearOf(T);
  if (y == null || (S.yr && S.yr.seen >= y)) return null;
  return yearRecap(S, y, T, opts) ? y : null;
}
export function closeYear(s, y) {
  s.yr = s.yr || {};
  s.yr.seen = y;
}

const stageOf = (stages, n) => {
  let st = 0;
  while (st < stages.length - 1 && n >= stages[st + 1].at) st++;
  return st;
};
const len = (v) => (Array.isArray(v) ? v.length : 0);
const avg = (xs) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);

// y : l'année ; T : aujourd'hui (seuls les jours passés comptent) ; opts : { gym(S, k), stages }.
export function yearRecap(S, y, T, { gym, stages }) {
  const first = y + '-01-01', last = y + '-12-31';
  const end = T < last ? T : last;
  if (end < first) return null;
  const inYear = (k) => k >= first && k <= end;
  const sl = S.sl || {}, m = S.m || {}, gymLog = S.gym || {};
  const pomoDays = (S.pomo && S.pomo.days) || {};

  // Premier jour suivi de l'année : la première habitude, humeur, nuit, salle ou pomodoro notée.
  const noted = [
    ...Object.keys(S.d || {}).filter((k) => len(S.d[k])),
    ...Object.keys(m).filter((k) => m[k]),
    ...Object.keys(sl).filter((k) => sl[k]),
    ...Object.keys(gymLog),
    ...Object.keys(pomoDays).filter((k) => pomoDays[k]),
  ].filter(inYear).sort();
  if (!noted.length) return null;
  const start = noted[0];

  const all = [];
  for (let k = start; k <= end; k = plusDays(k, 1)) all.push(k);
  const days = all.filter((k) => !S.off[k]);
  // Part du jour (habitudes en vacances exclues) ; hd : les jours où au moins une habitude compte.
  const pc = (k) => dayPc(S, k) || 0;
  const hd = days.filter((k) => dayPc(S, k) != null);

  // Croissance : toutes les briques avant l'année, puis jour après jour.
  const dated = Object.keys(S.d || {}).sort();
  let total = dated.filter((k) => k < first).reduce((a, k) => a + len(S.d[k]), 0);
  const before = total;
  const from = stageOf(stages, total);
  let st = from, bricks = 0;
  const steps = [];
  dated.filter(inYear).forEach((k) => {
    const n = len(S.d[k]);
    total += n; bricks += n;
    const now = stageOf(stages, total);
    for (let s = st + 1; s <= now; s++) steps.push({ st: s, k });
    st = Math.max(st, now);
  });

  // Les habitudes de l'année, de la plus faite à la moins faite.
  const top = S.h
    .map((h) => ({ id: h.id, n: h.n, count: days.filter((k) => (S.d[k] || []).includes(h.id)).length }))
    .filter((h) => h.count)
    .sort((a, b) => b.count - a.count);

  // Plus longue série d'une habitude (les jours off ne la cassent pas).
  let streak = null;
  S.h.forEach((h) => {
    let run = 0, best = 0;
    days.forEach((k) => {
      if (!counts(S, h, k)) return; // en vacances : comme un jour off pour cette habitude
      run = (S.d[k] || []).includes(h.id) ? run + 1 : 0;
      best = Math.max(best, run);
    });
    if (best && (!streak || best > streak.len)) streak = { n: h.n, len: best };
  });

  // Plus beau mois : la meilleure moyenne d'habitudes, sur un mois d'au moins 7 jours suivis.
  let bestMonth = null;
  for (let i = 0; i < 12; i++) {
    const ks = hd.filter((k) => +k.slice(5, 7) === i + 1);
    if (ks.length < 7) continue;
    const p = avg(ks.map(pc));
    if (p > 0 && (!bestMonth || p > bestMonth.pct)) bestMonth = { m: i, pct: p };
  }

  // Humeur : la moyenne de chaque mois (0 sans humeur notée), et le mois le plus lumineux.
  const moodKs = days.filter((k) => m[k]);
  const moods = Array.from({ length: 12 }, (_, i) => avg(moodKs.filter((k) => +k.slice(5, 7) === i + 1).map((k) => m[k])));
  let brightMonth = null;
  moods.forEach((v, i) => { if (v && (brightMonth == null || v > moods[brightMonth])) brightMonth = i; });

  const nights = days.filter((k) => sl[k]);
  const gymN = days.filter((k) => gym(S, k)).length;
  const pomos = Object.keys(pomoDays).filter(inYear).reduce((a, k) => a + (pomoDays[k] || 0), 0);
  const won = (S.ch && S.ch.won) || {};
  const wins = Object.values(won).reduce((a, ks) => a + (Array.isArray(ks) ? ks.filter(inYear).length : 0), 0);

  const r = {
    year: y, start, end, days: days.length, offDays: all.length - days.length,
    bricks, before, total, from, to: st, steps, top, streak, bestMonth,
    regularity: avg(hd.map(pc)),
    moods, moodDays: moodKs.length, moodAvg: avg(moodKs.map((k) => m[k])), brightMonth,
    sleepAvg: avg(nights.map((k) => sl[k])), nights: nights.length,
    gym: gymN, pomos, wins,
  };
  r.profile = profileOf(r);
  return r;
}

// Le profil de jardinier : ce qui ressort le plus de l'année.
// Chaque profil a un seuil ; le plus large dépassement gagne. Moins de 60 jours suivis : la graine.
export function profileOf(r) {
  if (r.days < 60) return 'seed';
  const weeks = r.days / 7;
  const score = {
    patient: r.regularity / 0.5,
    athlete: r.gym / weeks / 2,
    focus: r.pomos / weeks / 5,
    sleeper: r.nights >= 30 ? r.sleepAvg / 7.5 : 0,
    sunny: r.moodDays >= 30 ? r.moodAvg / 4 : 0,
  };
  let best = 'steady', top = 1;
  Object.keys(score).forEach((id) => { if (score[id] >= top) { best = id; top = score[id]; } });
  return best;
}
