// Défis pour progresser : esprit, savoir, corps et création.
// Deux sortes de défis :
// - chaque jour (len jours) : on coche chaque jour tenu ;
// - plusieurs fois par semaine (per fois, pendant weeks semaines) : on coche les jours où on l'a fait,
//   et il faut atteindre le nombre voulu avant la fin de chaque semaine (comptée à partir du début du défi).
// On peut cocher aujourd'hui, ou hier si on a oublié. Un jour (ou une semaine) raté plus ancien que la veille
// interrompt le défi : il faut recommencer.
// Réussi jusqu'au bout, il débloque un vêtement spécial pour le chat (voir cat/home.js) et des pièces bonus.
// s.ch = { on: [{ id, start, days: { 'AAAA-MM-JJ': 1 } }], won: { id: ['AAAA-MM-JJ', ...] } }
import { addDays, daysBetween } from './dates';
import { setPastWhy } from './bonsai/coins';

export const CHALLENGES = [
  { id: 'nophone', len: 30, name: 'Matin sans téléphone', rule: 'Pas de téléphone pendant la première heure après le réveil, week-end compris : tu gardes ton esprit pour toi.', reward: 'glasses:aube', bonus: 300 },
  { id: 'read', len: 30, name: '20 pages par jour', rule: 'Lire au moins 20 pages d’un livre, chaque jour.', reward: 'neck:encre', bonus: 350 },
  { id: 'sport', len: 10, name: 'Sport tous les jours', rule: 'Bouger au moins 30 minutes chaque jour, sans exception : séance, course, marche rapide ou repos actif (étirements, mobilité).', reward: 'hat:bandeau', bonus: 200 },
  { id: 'fear', len: 14, name: 'Sortir de sa zone de confort', rule: 'Chaque jour, une action qui te met mal à l’aise : parler à un inconnu, prendre la parole, appeler au lieu d’écrire, demander de l’aide, dire non…', reward: 'neck:braise', bonus: 300 },
  { id: 'docu', per: 3, weeks: 6, name: 'Documentaire attentif', rule: 'Un documentaire en entier, téléphone dans une autre pièce, sans rien faire d’autre. Puis écrire en cinq lignes ce que tu en retiens.', reward: 'hat:explorateur', bonus: 350 },
  { id: 'write', len: 45, name: 'Journal du soir', rule: 'Une page chaque soir : ce que j’ai appris, ce que j’ai ressenti, ce que je ferai mieux demain.', reward: 'neck:aurore', bonus: 450 },
  { id: 'medit', len: 30, name: 'Vingt minutes de silence', rule: 'Vingt minutes assis, sans écran ni musique : méditer, prier ou simplement respirer.', reward: 'top:zen', bonus: 300 },
  { id: 'learn', per: 5, weeks: 6, name: 'Apprendre une compétence', rule: 'Une heure à apprendre quelque chose de nouveau et difficile : une langue, le code, un instrument, le dessin…', reward: 'hat:diplome', bonus: 400 },
  { id: 'create', per: 4, weeks: 6, name: 'Créer et montrer', rule: 'Une vraie session de création : écrire, dessiner, filmer, monter, composer. Et chaque semaine, montrer ce que tu as fait à quelqu’un.', reward: 'hat:artiste', bonus: 400 },
  { id: 'thanks', len: 30, name: 'Gratitude', rule: 'Chaque soir, écrire trois choses précises pour lesquelles tu es reconnaissant, et pourquoi.', reward: 'neck:lin', bonus: 300 },
  { id: 'kind', len: 30, name: 'Une bonne action par jour', rule: 'Aider, rendre service ou faire plaisir à quelqu’un sans rien attendre en retour, et sans t’en vanter.', reward: 'neck:olivier', bonus: 350 },
  { id: 'nocomplain', len: 21, name: 'Zéro plainte', rule: 'Pas de plainte, de critique ni de médisance de la journée. Si ça t’échappe, transforme-la en solution.', reward: 'neck:jade', bonus: 300 },
  { id: 'virtue', per: 5, weeks: 6, name: 'Une vertu par semaine', rule: 'Chaque semaine une vertu (patience, honnêteté, courage, humilité, tempérance…). Le soir, note comment tu l’as pratiquée ou ratée.', reward: 'top:pourpre', bonus: 400 },
  { id: 'people', per: 2, weeks: 6, name: 'Les gens qui comptent', rule: 'Appeler ou voir un proche pour une vraie conversation : écouter vraiment, téléphone loin de la table.', reward: 'top:nuit', bonus: 250 },
  { id: 'sabbath', per: 1, weeks: 6, name: 'Sabbat numérique', rule: 'Un jour entier par semaine sans réseaux ni écrans de loisir : lire, marcher, voir du monde, penser.', reward: 'hat:fleurs', bonus: 250 },
  { id: 'lock75', len: 75, name: '75 jours de discipline', rule: 'Toutes tes habitudes du jour et deux pomodoros, sans exception.', reward: 'hat:couronne', bonus: 750 },
];
export const MAX_ACTIVE = 3;
export const challengeOf = (id) => CHALLENGES.find((c) => c.id === id);
export const isWeekly = (c) => !!c.per;
export const spanOf = (c) => (c.per ? c.weeks * 7 : c.len); // durée en jours

const chOf = (s) => { s.ch = s.ch || {}; s.ch.on = s.ch.on || []; s.ch.won = s.ch.won || {}; return s.ch; };
// Les défis en cours (ceux qui ont été retirés du catalogue sont ignorés).
export const activeOf = (S) => ((S.ch && S.ch.on) || []).filter((a) => challengeOf(a.id));
export const wins = (S, id) => (S.ch && S.ch.won && S.ch.won[id]) || [];

// Où en est un défi en cours.
// day : numéro du jour (1 = premier jour) ; week : numéro de la semaine ; n / total : avancement ;
// failed : jour (ou semaine) où le défi a été interrompu ; done : réussi.
export function statusOf(a, T) {
  const c = challengeOf(a.id);
  const span = spanOf(c);
  const yday = addDays(T, -1);
  const day = Math.max(1, Math.min(span, daysBetween(a.start, T) + 1));
  const base = { c, day, today: !!a.days[T], yesterday: a.days[yday] ? true : yday < a.start ? null : false };
  if (!isWeekly(c)) {
    let n = 0, failed = null;
    for (let i = 0; i < c.len; i++) {
      const k = addDays(a.start, i);
      if (k > T) break;
      if (a.days[k]) n++;
      else if (k < yday && !failed) failed = i + 1;
    }
    return { ...base, n, total: c.len, pct: n / c.len, failed, done: !failed && n >= c.len };
  }
  let n = 0, failed = null, all = true, thisWeek = 0;
  const week = Math.min(c.weeks, Math.floor((day - 1) / 7) + 1);
  for (let w = 0; w < c.weeks; w++) {
    let cnt = 0;
    for (let i = 0; i < 7; i++) if (a.days[addDays(a.start, 7 * w + i)]) cnt++;
    n += Math.min(cnt, c.per);
    if (cnt < c.per) {
      all = false;
      // La semaine est finie (avec la journée de rattrapage) sans le nombre voulu : défi interrompu.
      if (addDays(a.start, 7 * w + 6) < yday && !failed) failed = w + 1;
    }
    if (w === week - 1) thisWeek = cnt;
  }
  const total = c.per * c.weeks;
  return { ...base, n, total, pct: n / total, failed, done: !failed && all, week, thisWeek };
}

export function startChallenge(s, id, T) {
  const ch = chOf(s);
  ch.on = ch.on.filter((a) => a.id !== id && challengeOf(a.id));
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
  if (!a || !challengeOf(id) || k < a.start || k > T || k < addDays(T, -1) || k >= addDays(a.start, spanOf(challengeOf(id)))) return null;
  if (a.days[k]) delete a.days[k];
  else a.days[k] = 1;
  const st = statusOf(a, T);
  if (!st.done) return null;
  // Réussi : objet spécial débloqué, pièces bonus, et le défi rejoint le palmarès.
  ch.on = ch.on.filter((x) => x !== a);
  (ch.won[id] = ch.won[id] || []).push(T);
  s.lib = s.lib || {}; s.lib.own = s.lib.own || {}; s.lib.set = s.lib.set || {};
  if (!s.lib.own[st.c.reward]) s.lib.own[st.c.reward] = T;
  if (s.coins) { s.coins.past += st.c.bonus; setPastWhy('ch'); }
  return st.c;
}
