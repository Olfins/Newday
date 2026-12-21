// Ce que dit le chat : phrases écrites à l'avance, sans internet. Plus il y a d'habitudes intellectuelles
// tenues, mieux il parle (niveau 0 à 3, voir state.js). Ton toujours doux : ni reproche, ni pression.
// Pour en ajouter : une phrase dans la bonne liste, et sa traduction dans src/lang/ru.js et en.js.
import { liveHabits } from '../pause.js';
import { careLevel } from './state.js';

export const PHRASES = {
  0: { any: ['Miaou !', 'Mrrr…', 'Miaou ?', 'Prrrt !'], hungry: ['Miaou… ?'], night: ['Zzz… mrrr…'] },
  1: {
    any: ['Miaou. Toi !', 'Câlin ?', 'Content. Miaou.', 'Jouer ?'],
    morning: ['Bonjour ! Miaou.'], evening: ['Canapé ?'], night: ['Dodo…'],
    hungry: ['Croquettes ?'], round: ['Ventre. Doux.'], rough: ['Brosse ?'], done: ['Bravo ! Miaou !'],
  },
  2: {
    any: ['J’aime bien être ici.', 'Tu me grattes l’oreille ?', 'Le tapis est à moi.', 'J’ai vu un oiseau.'],
    morning: ['Bonjour toi. Café ?'], noon: ['C’est l’heure du repas !'], evening: ['On se pose un peu ?'], night: ['Il est tard. On dort ?'],
    hungry: ['J’ai un petit creux.'], round: ['Je suis tout moelleux.'], rough: ['Un coup de brosse ? J’adore ça.'], done: ['Tout est fait. Bravo !'],
  },
  3: {
    any: ['J’ai réfléchi toute la matinée. Conclusion : la sieste est une science.', 'Je surveille la fenêtre. Rien à signaler, sauf un pigeon suspect.', 'Tu lis, j’écoute. On forme une bonne équipe.'],
    morning: ['Bonjour ! Le café d’abord, les grandes idées ensuite.'], noon: ['Pause de midi. Même les philosophes mangent.'],
    evening: ['La journée ralentit. Je te garde une place sur le canapé.'], night: ['Il est tard. Demain sera encore là, et moi aussi.'],
    hungry: ['Je pense mieux le ventre plein. Un bon repas à deux ?'], round: ['Je prends de la place, mais c’est pour mieux te tenir chaud. Une petite balade un de ces jours ?'],
    rough: ['Mon poil fait des siennes. Un moment de soin, chacun le nôtre ?'],
    done: ['Tout est coché aujourd’hui. On fête ça avec une sieste ?'],
    start: ['La journée est toute neuve. Une seule petite habitude suffit pour la lancer.'],
    some: ['Habitudes faites aujourd’hui : {n}. J’ai compté deux fois.'],
    todo: ['Sur ta liste, je vois « {x} ». Je t’accompagne ?'],
    exam: ['« {x} » approche. Tu révises, je ronronne.'],
    event: ['Aujourd’hui : « {x} ». Je garde la maison.'],
    hard: ['Journée pas facile ? Je reste à côté de toi.'],
  },
};

// Les sujets du moment, du plus important au plus banal. hour : 0 à 23.
export function topicsOf(S, T, st, hour) {
  const out = [], live = liveHabits(S, T), done = S.d[T] || [], n = live.filter((h) => done.includes(h.id)).length;
  const vars = {}, off = (S.off || {})[T];
  const add = (id, v) => { out.push(id); if (v) vars[id] = v; };
  if (S.m && S.m[T] && S.m[T] <= 2) add('hard');
  if (live.length && n === live.length) add('done');
  else if (n) add('some', { n });
  else if (live.length && !off && hour >= 6 && hour < 12) add('start');
  const exam = (S.x || []).filter((x) => x.d > T && (Date.parse(x.d) - Date.parse(T)) / 864e5 <= 7).sort((a, b) => (a.d < b.d ? -1 : 1))[0];
  if (exam && exam.n) add('exam', { x: exam.n });
  const ev = ((S.ev || {})[T] || []).find((e) => e.n);
  if (ev) add('event', { x: ev.n });
  const todo = (S.t || []).find((x) => !x.x && x.t);
  if (todo && !off) add('todo', { x: todo.t });
  if (st.energy === 0) add('hungry');
  if (careLevel(st) === 2) add('rough');
  if (st.weight >= 2) add('round');
  if (hour >= 22 || hour < 6) add('night');
  else if (hour < 10) add('morning');
  else if (hour >= 12 && hour < 14) add('noon');
  else if (hour >= 18) add('evening');
  return { ids: [...out, 'any'], vars };
}

// La phrase numéro n du moment (n augmente à chaque caresse) : { text, vars }, à traduire à l'affichage.
export function phraseOf(S, T, st, hour, n = 0) {
  const { ids, vars } = topicsOf(S, T, st, hour), P = PHRASES[st.speech];
  const list = ids.flatMap((id) => (P[id] || []).map((text) => ({ text, vars: vars[id] })));
  return list[n % list.length];
}
