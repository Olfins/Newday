// Ce que dit le chat : phrases écrites à l'avance, sans internet. Plus il y a d'habitudes intellectuelles
// tenues, mieux il parle (niveau 0 à 3, voir state.js). Ton toujours doux : ni reproche, ni pression.
// Son âge (stages.js) lui donne en plus ses phrases à lui (AGED), à son niveau de langage : le chaton joue, le boss dirige.
// Pour en ajouter : une phrase dans la bonne liste, et sa traduction dans src/lang/ru.js et en.js.
import { upcoming } from '../exams.js';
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

// Ce qu'il dit à son âge, par niveau de langage. Le boss : un patron tendre et drôle, jamais un chef qui gronde.
export const AGED = {
  chaton: {
    0: ['Miii !', 'Mii ? Mii !', 'Prrt… atchoum !'],
    1: ['Attrapé ! Ma queue.', 'Encore ! Encore !', 'Grand, moi. Bientôt.'],
    2: ['J’ai attrapé ma queue. Enfin, presque.', 'Regarde, je saute ! Tu as vu ?', 'Un carton, c’est un château.', 'Je ne suis pas petit. Je prends de l’élan.'],
    3: ['Aujourd’hui, j’ai vaincu une chaussette. Elle ne recommencera pas.', 'Quand je serai grand, j’aurai un bureau. Et un coussin sur le bureau.', 'J’ai couru très vite jusqu’au tapis. Je ne sais plus pourquoi.', 'Je ne dors pas : je me prépare à jouer.'],
  },
  jeune: {
    2: ['J’ai exploré sous le canapé. C’est immense.', 'On part à l’aventure ? Pas trop loin du goûter.'],
    3: ['J’ai fait le tour de la pièce. Tout est à sa place, surtout moi.', 'À deux, on va plus loin. Et on trouve plus vite le soleil.'],
  },
  adulte: {
    2: ['Tout est en ordre. J’ai vérifié deux fois.', 'Un pas après l’autre. Ça me va bien.'],
    3: ['J’ai rangé mes idées par taille. Les petites sont souvent les meilleures.', 'Je n’ai plus besoin de courir partout. Je sais où est le soleil à chaque heure.'],
  },
  boss: {
    0: ['Miaou.', 'Hm. Miaou.', 'Mrrraou.'],
    1: ['Réunion. Sieste. Parfait.', 'Toi : promotion. Câlin.', 'Dossier approuvé. Miaou.'],
    2: ['J’ai lu ton dossier. Il est excellent.', 'On signe où ? Avec la patte, ça ira.', 'Le conseil est unanime : encore un câlin.', 'Appelle-moi patron. Ou appelle-moi pour manger.'],
    3: [
      'J’ai déplacé la réunion. C’était l’heure de la sieste.', 'Excellent travail. Je te confie le service des gratouilles.', 'J’ai relu nos objectifs. Le premier, c’est que tu ailles bien.',
      'Un bon patron sait déléguer. À toi les habitudes, à moi le coussin.', 'Les chiffres sont formels : tu comptes beaucoup.', 'Je dirige cette maison d’une patte de velours.',
      'J’ai commencé tout petit, dans un carton. Regarde-nous maintenant.', 'Notre plan est simple : un jour après l’autre, et une sieste au milieu.', 'Pas de rendez-vous aujourd’hui. Enfin si, un seul : avec toi.',
    ],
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
  const exam = upcoming(S, T).find((x) => x.d > T && (Date.parse(x.d) - Date.parse(T)) / 864e5 <= 7);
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

// La phrase numéro n du moment (n augmente à chaque caresse) : { text, vars }, à traduire à l'affichage. age : le sien (stages.js) ;
// ses phrases d'âge viennent après celles du moment, en commençant chaque jour par une autre.
export function phraseOf(S, T, st, hour, n = 0, age) {
  const { ids, vars } = topicsOf(S, T, st, hour), own = (AGED[age] || {})[st.speech] || [], day = Math.round(Date.parse(T) / 864e5) % (own.length || 1), P = { ...PHRASES[st.speech], own: [...own.slice(day), ...own.slice(0, day)] };
  const list = [...ids.slice(0, -1), 'own', 'any'].flatMap((id) => (P[id] || []).map((text) => ({ text, vars: vars[id] })));
  return list[n % list.length];
}
