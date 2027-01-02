// Ce que le chat dit devant le tableau de tâches : le seul moment où il en parle. De quelle tâche (pickTask), et avec quels mots (TALK).
// Ton doux et drôle, selon son niveau de langage (0 à 3) et son âge, comme dans speech.js : ni reproche, ni pression. Quand il y va, où il se
// met et comment il regarde : boardVisit.js. Ce dont il se souvient d'une fois à l'autre : memory.js. Module pur, testé dans scripts/visits.test.mjs.
// Pour ajouter une phrase : ici, et sa traduction dans src/lang/ru.js et en.js.
import { openTasks } from './board.js';
import { skipped } from '../tasks.js';

// {x} : le nom de la tâche ; {n} : le nombre de post-it (deux au moins).
// D'une tâche : due (son rappel est aujourd'hui), fresh (elle vient d'arriver), old (là depuis plus de deux semaines), evening (le soir), task.
// Du tableau : many (sept post-it ou plus), few, one, empty.
export const TALK = {
  task: {
    0: ['Mrrr ? « {x} » ?', 'Miaou ? « {x} » ?', 'Prrrt… « {x} ».'],
    1: ['Papier. « {x} ». On regarde ?', 'Ça. « {x} ». À deux ?', '« {x} ». Je tiens le papier.'],
    2: ['« {x} »… Je m’assois à côté, si ça aide.', 'J’ai trouvé « {x} ». On regarde ensemble ?', '« {x} ». Tu veux que je reste à côté ?'],
    3: ['J’ai lu « {x} » deux fois. La deuxième, ça fait moins peur.', 'Ah, tu as « {x} » à faire. Tu veux que je t’aide ?', '« {x} »… Je tiens le stylo, tu tiens le reste ?', '« {x} » : cinq minutes pour voir, et une croquette pour fêter ça ?'],
  },
  due: {
    0: ['Miaou ! « {x} » !'],
    1: ['Aujourd’hui : « {x} ». Moi, prêt.', '« {x} ». C’est le jour !'],
    2: ['« {x} », c’est pour aujourd’hui. Je viens avec toi.', 'C’est le jour de « {x} ». On prend un goûter avant ?'],
    3: ['« {x} », c’est aujourd’hui. Je te garde la chaise au chaud.', '« {x} », c’est pour aujourd’hui. On s’y met quand tu veux.'],
  },
  fresh: {
    0: ['Snif, snif… « {x} » ?'],
    1: ['Nouveau ! « {x} ». Sent bon.'],
    2: ['Un nouveau papier : « {x} ». Jolie couleur.'],
    3: ['Tiens, un nouveau : « {x} ». Il colle encore.', '« {x} » vient d’arriver. Je lui ai souhaité la bienvenue.'],
  },
  old: {
    0: ['Mrrr… « {x} ».'],
    1: ['« {x} ». Un vieux copain.'],
    2: ['« {x} » est là depuis un moment. On garde le papier ?'],
    3: ['« {x} » fait presque partie des meubles. On garde le papier, ou on le décolle ?', '« {x} » et moi, on se connaît bien, maintenant. On le garde, ou on le décolle ?'],
  },
  evening: {
    1: ['« {x} » ? Demain, ça va aussi.'],
    2: ['« {x} » peut attendre demain. On se pose ?'],
    3: ['« {x} » sera encore là demain. Le canapé, lui, est chaud maintenant.', '« {x} » peut attendre demain. Moi, je vise le canapé.'],
  },
  many: {
    0: ['Miaou, miaou, miaou, miaou !'],
    1: ['Plein de papiers. Un petit ?'],
    2: ['{n} post-it. On en choisit un petit ?'],
    3: ['{n} post-it. Je vote pour le plus petit.', '{n} post-it. Commençons par le plus facile, et fêtons-le longtemps.'],
  },
  few: {
    0: ['Prrrt. Miaou.'],
    1: ['Des papiers. Jolis.'],
    2: ['J’ai tout regardé. C’est très bien collé.'],
    3: ['{n} post-it, et de la place autour. J’aime cet équilibre.', 'J’ai relu tout le tableau. Rien qui résiste à une sieste et deux croquettes.'],
  },
  one: {
    0: ['Prrrt ?'],
    1: ['Un papier. Un seul !'],
    2: ['Un seul post-it. C’est léger.'],
    3: ['Un seul post-it. J’aime les tableaux qui vont à l’essentiel.'],
  },
  empty: {
    0: ['Miaou ! Prrr…'],
    1: ['Vide ! Sieste ?'],
    2: ['Plus rien au tableau. On fait la sieste ?'],
    3: ['Plus rien au tableau. J’ai même regardé derrière.', 'Rien au tableau. Je déclare la sieste ouverte.'],
  },
};
// À son âge : d'une tâche (task), du tableau quand il y a au moins trois post-it (board), ou du tableau vide (empty).
export const TALK_AGED = {
  chaton: {
    task: { 0: ['Mii ? « {x} » ?'], 1: ['« {x} » ! Un jeu ?'], 2: ['« {x} », c’est un jeu ? On joue à deux ?'], 3: ['« {x} » ? Je peux aider. J’ai de toutes petites pattes, très précises.'] },
    board: { 0: ['Mii ! Mii !'], 1: ['Papier ! Attraper ?'], 2: ['Plein de papiers ! Je peux en attraper un ?'], 3: ['Il y en a un qui bouge ! Ah non, c’est ma queue.'] },
  },
  jeune: {
    task: { 2: ['« {x} » ? On part en expédition.'], 3: ['« {x} » : une petite expédition. J’emporte le goûter ?'] },
    board: { 3: ['J’ai exploré tout le tableau. Il y a une belle vue, en haut.'] },
  },
  adulte: {
    task: { 2: ['« {x} ». Tranquillement, à deux.'], 3: ['« {x} » : chaque chose en son temps. Et on a le temps.'] },
    board: { 3: ['Je passe voir le tableau comme on passe voir un ami. Il va bien.'] },
  },
  boss: {
    task: { 0: ['Hm. « {x} ». Miaou.'], 1: ['« {x} ». Dossier. Approuvé.'], 2: ['J’ai étudié « {x} ». Ça va aller.'], 3: ['« {x} » : dossier étudié, budget approuvé. Le budget, c’est un câlin.', 'J’ai étudié le dossier « {x} ». Tu as toute ma confiance.'] },
    board: { 1: ['Tableau. Parfait. Sieste.'], 2: ['Réunion devant le tableau. Ordre du jour : un câlin.'], 3: ['Le tableau est validé. Point suivant : le goûter.'] },
    empty: { 3: ['Tableau vide. La direction te verse une prime, en ronrons.'] },
  },
};
// Toutes ses phrases de tableau (pour les tests et les traductions).
export const allTalk = () => [...Object.values(TALK), ...Object.values(TALK_AGED).flatMap((a) => Object.values(a))].flatMap((l) => Object.values(l).flat());

const DAY_MS = 864e5, OLD = 15, MANY = 7, GENERAL = 1 / 3, LONG = 44;
const dayOf = (ms) => { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-'); };
// Son rappel (r.at : le premier, en millisecondes ; r.ev : toutes les combien de minutes) : 'today' s'il tombe aujourd'hui, 'later' si le
// prochain est un autre jour, null sinon (pas de rappel, ou un seul, déjà passé un autre jour).
export function dueOf(tk, T) {
  const r = tk && tk.r; if (!r || !Number.isFinite(r.at)) return null;
  const d0 = new Date(T + 'T00:00:00').getTime(), step = (r.ev || 0) * 60000; let at = r.at;
  if (at < d0) { if (!step) return null; at += Math.ceil((d0 - at) / step) * step; }
  const d = dayOf(at); return d === T ? 'today' : d > T ? 'later' : null;
}
// Depuis combien de jours elle est là (null : on ne sait pas).
const ageDays = (tk, T) => { const n = Math.round((Date.parse(T) - Date.parse(tk.d)) / DAY_MS); return Number.isFinite(n) && n >= 0 ? n : null; };
const isNew = (tk, T) => { const n = ageDays(tk, T); return n != null && n <= 1; };

// Celle dont il parle : { task } ou null (il parle alors du tableau). D'abord celle dont le rappel tombe aujourd'hui, puis une récente dont il n'a
// encore rien dit, puis les autres à tour de rôle : celle dont il a parlé il y a le plus longtemps. Jamais deux fois de suite la même ; pas
// deux fois le même jour s'il y en a d'autres. mem : memory.js (tour : toutes celles déjà dites, la dernière à la fin ; cit : celles du jour).
export function pickTask(S, T, mem, rand = Math.random) {
  const B = mem.tab, today = B.j === T ? B.cit : [], ok = openTasks(S).filter((tk) => tk.id && String(tk.t || '').trim() && !skipped(tk, T) && dueOf(tk, T) !== 'later');
  const fresh = ok.filter((tk) => !today.includes(tk.id)), list = (fresh.length ? fresh : ok).filter((tk) => tk.id !== B.der), seen = (tk) => B.tour.indexOf(tk.id); // (-1 : jamais)
  if (!list.length) return null;
  const due = list.filter((tk) => dueOf(tk, T) === 'today' && !today.includes(tk.id)); if (!due.length && rand() < GENERAL) return null;
  const news = list.filter((tk) => isNew(tk, T) && seen(tk) < 0), from = due.length ? due : news.length ? news : list;
  return from.reduce((a, b) => (seen(b) < seen(a) ? b : a));
}
// Un long nom de tâche, coupé proprement entre deux mots : sa bulle reste petite.
export function brief(text, max = LONG) {
  const s = String(text || '').replace(/\s+/g, ' ').trim(), L = [...s]; if (L.length <= max) return s;
  const cut = L.slice(0, max - 1).join(''), at = cut.lastIndexOf(' '); return (at > max * 0.55 ? cut.slice(0, at) : cut).replace(/[\s,;:.–—-]+$/, '') + '…';
}

// Ce qu'il dit maintenant : { id : 'tableau', text (à traduire), vars, task (l'identifiant de la tâche, ou null) }.
// o : { st (catState : speech), age, hour (0 à 23), mem, rand }.
export function nextTalk(S, T, { speech = 0, age, hour = 12, mem, rand = Math.random }) {
  const tk = pickTask(S, T, mem, rand), n = openTasks(S).length, own = TALK_AGED[age] || {}, L = [], add = (list, w) => { const P = (list || {})[speech]; if (P && P.length) L.push({ P, w }); };
  if (tk) {
    const due = dueOf(tk, T) === 'today', days = ageDays(tk, T);
    if (due) add(TALK.due, 3); else { if (isNew(tk, T)) add(TALK.fresh, 3); if (days != null && days >= OLD) add(TALK.old, 3); if (hour >= 18) add(TALK.evening, 3); add(TALK.task, 2); }
    add(own.task, due ? 1 : 2);
  } else if (!n) { add(TALK.empty, 2); add(own.empty, 1); } else { add(n >= MANY ? TALK.many : n > 1 ? TALK.few : TALK.one, 2); if (n >= 3) add(own.board, 2); }
  // (celles qu'il vient de dire attendent leur tour)
  const but = (n) => { const last = n ? mem.dit.slice(-n) : []; return L.map((g) => ({ ...g, P: g.P.filter((x) => !last.includes(x)) })).filter((g) => g.P.length); }, from = [12, 5, 2, 1, 0].map(but).find((G) => G.length);
  let r = rand() * from.reduce((a, g) => a + g.w, 0); const g = from.find((x) => (r -= x.w) < 0) || from.at(-1);
  return { id: 'tableau', text: g.P[Math.min(g.P.length - 1, Math.floor(rand() * g.P.length))], vars: tk ? { x: brief(tk.t) } : { n }, task: tk ? tk.id : null };
}
