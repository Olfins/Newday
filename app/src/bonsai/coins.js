// Les pièces : on les gagne en faisant ses habitudes, ses tâches et ses rendez-vous,
// et on les dépense dans la boutique de l'onglet Bonsaï (pots, sellettes, bibliothèque, objets).
//
// Comment c'est compté :
// - Aujourd'hui, les pièces suivent ce qui est coché (décocher les retire, recocher les rend :
//   on ne peut pas gagner deux fois la même habitude).
// - Chaque jour passé est ensuite « mis à la banque » (s.coins.past) : supprimer une vieille
//   tâche ou une habitude ne fait jamais perdre de pièces.
// - Corriger un jour passé (onglet Semaine) ajuste la banque de ce jour-là : cocher fait
//   gagner les pièces (et tomber la pluie), décocher les retire, comme aujourd'hui.
// - Chaque pomodoro terminé rapporte aussi des pièces, selon sa durée.
// - Au premier lancement, les jours depuis le début du suivi (s.tree.since) sont comptés : c'est le cadeau de départ.
import { addDays, hm } from '../dates';
import { nh } from '../stats';
import { perfectDay } from '../pause';

export const GAIN = {
  h: 5, // une habitude cochée
  all: 20, // bonus : toutes les habitudes du jour cochées
  t: 10, // une tâche faite
  ev: 5, // un rendez-vous ou un cours passé
  x: 15, // un examen passé
  w: 15, // une séance de salle terminée
  p: 10, // un pomodoro terminé (15 minutes)
  p25: 20, // un pomodoro de 25 minutes
  p50: 40, // un pomodoro de 50 minutes
};
export const GAIN_LABEL = {
  h: 'Habitude', all: 'Journée parfaite', t: 'Tâche faite', ev: 'Rendez-vous passé', x: 'Examen passé', w: 'Séance de salle', p: 'Pomodoro', ch: 'Défi réussi', gift: 'Cadeau de fêtes',
};

// Un pomodoro de w minutes est terminé le jour k. days compte les pomodoros (score, défis, bilan) et vaut GAIN.p chacun ;
// plus garde les pièces en plus des temps plus longs. Les pomodoros d'avant, ou d'un appareil resté sur l'ancienne version, valent donc toujours 10.
export function addPomo(s, k, w) {
  const p = s.pomo || (s.pomo = {});
  const more = (w >= 50 ? GAIN.p50 : w >= 25 ? GAIN.p25 : GAIN.p) - GAIN.p;
  p.days = p.days || {};
  p.days[k] = (p.days[k] || 0) + 1;
  if (more) { p.plus = p.plus || {}; p.plus[k] = (p.plus[k] || 0) + more; }
}

// Détail des pièces gagnées un jour donné (T = aujourd'hui, now = heure actuelle "HH:MM").
export function dayParts(S, k, T, now) {
  const n = nh(S, k);
  const past = k < T;
  const evs = (S.ev[k] || []).filter((e) => { const end = e.e || e.s; return past || (end && end <= now); }).length;
  return {
    h: n * GAIN.h,
    all: perfectDay(S, k) ? GAIN.all : 0, // les habitudes en vacances ne comptent pas (src/pause.js)
    t: S.t.filter((t) => t.x && t.d === k).length * GAIN.t,
    ev: evs * GAIN.ev,
    x: past ? S.x.filter((x) => x.d === k).length * GAIN.x : 0,
    w: (S.ws || []).filter((w) => w.d === k).length * GAIN.w,
    p: ((S.pomo && S.pomo.days && S.pomo.days[k]) || 0) * GAIN.p + ((S.pomo && S.pomo.plus && S.pomo.plus[k]) || 0),
  };
}
const sum = (p) => Object.values(p).reduce((a, v) => a + v, 0);

// Depuis quand on compte : le lendemain du dernier jour mis à la banque, sinon le début du suivi.
const startOf = (S) => (S.coins && S.coins.thru ? addDays(S.coins.thru, 1) : S.tree ? S.tree.since : null);

// Met à la banque les jours passés pas encore comptés. Renvoie true si quelque chose a changé.
export function needsBank(S, T) {
  if (!S.tree) return false;
  const st = startOf(S);
  return !S.coins || (st && st < T);
}
export function bank(s, T) {
  if (!s.tree) return;
  const c = s.coins || (s.coins = { past: 0, spent: 0, thru: null });
  const now = hm(new Date());
  let k = startOf(s), n = 0;
  if (!k) return;
  for (; k < T && n < 4000; k = addDays(k, 1), n++) c.past += sum(dayParts(s, k, T, now));
  c.thru = addDays(T, -1);
}

// Corrige un jour déjà mis à la banque : fn modifie s, et la différence de pièces de ce jour
// est ajoutée (ou retirée) de la banque. lastPast garde la raison, pour le texte de la pluie.
let lastPast = null;
export const takePastWhy = () => { const w = lastPast; lastPast = null; return w; };
export const setPastWhy = (w) => { lastPast = w; };
export function rebank(s, k, fn) {
  const c = s.coins;
  if (!s.tree || !c || !c.thru || k > c.thru) return fn();
  const T = addDays(k, 1);
  const a = dayParts(s, k, T, '');
  fn();
  const b = dayParts(s, k, T, '');
  let why = null, most = 0;
  Object.keys(b).forEach((x) => { const d = b[x] - (a[x] || 0); if (d > most) { most = d; why = x; } });
  c.past += sum(b) - sum(a);
  if (why) lastPast = why;
}

// Pièces gagnées au total (banque + aujourd'hui), et le détail d'aujourd'hui.
export function earnedCoins(S, T) {
  if (!S.tree || !S.coins) return null;
  const today = dayParts(S, T, T, hm(new Date()));
  return { total: S.coins.past + sum(today), today };
}

// Ce qu'on peut dépenser.
export function wallet(S, T) {
  const e = earnedCoins(S, T);
  if (!e) return 0;
  return Math.max(0, e.total - (S.coins.spent || 0));
}

// ---- Boutique ----
// s.lib = { own: { 'pot:celadon': '2026-11-28', ... }, set: { pot, stand, wood, wall, obj } }
const libOf = (s) => { s.lib = s.lib || {}; s.lib.own = s.lib.own || {}; s.lib.set = s.lib.set || {}; return s.lib; };

// Utilise un objet dans sa catégorie (une seule à la fois). key = null : retour au choix de base.
export function equip(s, cat, key) {
  const l = libOf(s);
  if (key == null) delete l.set[cat];
  else l.set[cat] = key;
}
