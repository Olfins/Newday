// Ce que dit le chat : phrases écrites à l'avance, sans internet. Plus il y a d'habitudes intellectuelles
// tenues, mieux il parle (niveau 0 à 3, voir state.js). Ton toujours doux : ni reproche, ni pression.
// Son âge (stages.js) lui donne en plus ses phrases à lui (AGED), à son niveau de langage : le chaton joue, le boss dirige.
// À l'ouverture, il parle de ce qu'il fait ; ses tâches, il n'en parle pas ici. Endormi, il se tait.
// Pour en ajouter : une phrase dans la bonne liste, et sa traduction dans src/lang/ru.js et en.js.
import { upcoming } from '../exams.js';
import { liveHabits } from '../pause.js';
import { careLevel } from './state.js';

// any : à tout moment ; coffee, window, write… : ce qu'il est en train de faire (doingOf) ; le reste : les sujets du moment (topicsOf).
export const PHRASES = {
  0: { any: ['Miaou !', 'Mrrr…', 'Miaou ?', 'Prrrt !'], hungry: ['Miaou… ?'], night: ['Zzz… mrrr…'], hard: ['Mrrr, mrrr, mrrr…', 'Prrr… miaou.', 'Miaou… mrrr.'] },
  1: {
    any: ['Miaou. Toi !', 'Câlin ?', 'Content. Miaou.', 'Jouer ?'],
    morning: ['Bonjour ! Miaou.'], evening: ['Canapé ?'], night: ['Dodo…'],
    hungry: ['Croquettes ?'], round: ['Ventre. Doux.'], rough: ['Brosse ?'], done: ['Bravo ! Miaou !'],
    stretch: ['Étirer. Bâiller.', 'Debout ! Presque.', 'Pattes. Longues.'],
    coffee: ['Café. Chaud.', 'Slurp. Mrrr.', 'Tasse à moi.'],
    walk: ['Un pas. Deux pas.', 'Je passe ! Miaou.', 'Ma ronde. Sérieux.'],
    window: ['Oiseau ! Là !', 'Dehors. Joli.', 'Regarde, toi aussi.'],
    write: ['J’écris. Miaou.', 'Crayon ! À moi.', 'Page. Pattes. Hop.'],
    item: ['Mon coin. Mrrr.', 'Bonne place.', 'Là, c’est bien.'],
    scratch: ['Gratte, gratte !', 'Griffes. Bien.', 'Crac ! Mrrr.'],
    eat: ['Croc, croc.', 'Miam ! Miaou.', 'Encore un peu.'],
    sofa: ['Canapé. Mou.', 'Ici. Avec toi.', 'Place pour deux.'],
    rest: ['Pause. Mrrr.', 'Bien, ici.', 'Assis. Content.'],
    visit: ['C’est quoi, ça ?', 'Nouveau ? Sent bon.'],
    hard: ['Toi. Câlin.', 'Je reste là.', 'Doux. Ensemble.'],
  },
  2: {
    any: ['J’aime bien être ici.', 'Tu me grattes l’oreille ?', 'Le tapis est à moi.', 'Je suis content que tu sois là.'],
    morning: ['Bonjour toi. Café ?'], noon: ['C’est l’heure du repas !'], evening: ['On se pose un peu ?'], night: ['Il est tard. On dort ?'],
    hungry: ['J’ai un petit creux.'], round: ['Je suis tout moelleux.'], rough: ['Un coup de brosse ? J’adore ça.'], done: ['Tout est fait. Bravo !'],
    stretch: ['Je m’étire, et ensuite on verra.', 'J’ai une patte qui dort encore.', 'Encore un bâillement, et je suis prêt.'],
    coffee: ['Mon café est encore trop chaud.', 'Je souffle dessus, et après je bois.', 'Une gorgée pour toi, une pour moi ?'],
    walk: ['Je fais ma ronde.', 'Je me dégourdis les pattes.', 'Un petit tour, et je reviens.'],
    window: ['J’ai vu un oiseau.', 'D’ici, je vois tout.', 'Il se passe des choses, dehors.'],
    write: ['J’écris mes mémoires. Page deux.', 'Comment écrit-on « croquette » ?', 'J’ai presque fini ma ligne.'],
    item: ['C’est mon coin préféré. Avec les autres.', 'Je m’installe ici un moment.', 'J’ai choisi la meilleure place.'],
    scratch: ['Je refais mes griffes.', 'Ça fait un bien fou.', 'Promis, je laisse le canapé tranquille.'],
    eat: ['Je goûte. C’est très réussi.', 'Une croquette, et puis une autre.', 'C’est meilleur quand tu es là.'],
    sofa: ['Il reste une place à côté de moi.', 'Ce canapé a ma forme, maintenant.', 'Je ne bouge plus. C’est décidé.'],
    rest: ['Je me pose un moment.', 'Ici, c’est calme. Ça me va.', 'Viens, on ne fait rien ensemble.'],
    visit: ['Tu as bougé ça ? J’inspecte.', 'Je vérifie que ça tient.'],
    hard: ['Je reste près de toi.', 'On y va tout doucement.', 'Viens, il y a de la place contre moi.'],
  },
  3: {
    any: ['La sieste est un art. Je suis en pleine carrière.', 'Je n’ai rien de spécial à dire. Je voulais juste te parler.', 'Tu lis, j’écoute. On forme une bonne équipe.'],
    morning: ['Bonjour ! Le café d’abord, les grandes idées ensuite.'], noon: ['Pause de midi. Même les philosophes mangent.'],
    evening: ['La journée ralentit. Je te garde une place sur le canapé.'], night: ['Il est tard. Demain sera encore là, et moi aussi.'],
    hungry: ['Je pense mieux le ventre plein. Un bon repas à deux ?'], round: ['Je prends de la place, mais c’est pour mieux te tenir chaud. Une petite balade un de ces jours ?'],
    rough: ['Mon poil fait des siennes. Un moment de soin, chacun le nôtre ?'],
    done: ['Tout est coché aujourd’hui. On fête ça avec une sieste ?'],
    start: ['La journée est toute neuve. Une seule petite habitude suffit pour la lancer.'],
    some: ['Habitudes faites aujourd’hui : {n}. J’ai compté deux fois.'],
    exam: ['« {x} » approche. Tu révises, je ronronne.'],
    event: ['Aujourd’hui : « {x} ». Je garde la maison.'],
    stretch: ['Je me réveille par étapes. J’en suis aux pattes avant.', 'D’abord l’étirement, ensuite le reste du monde.', 'Je suis levé. Pour être réveillé, compte encore dix minutes.'],
    coffee: ['Premier café. Rien de compliqué avant la deuxième gorgée, s’il te plaît.', 'Je bois lentement. C’est tout un métier.', 'Le café sent le matin. Ou le matin sent le café. Je vérifie encore.'],
    walk: ['Je fais le tour du propriétaire. Tout est en ordre, même le coussin.', 'Je marche, donc je réfléchis. À quoi, je te dirai.', 'Mille pas par jour. J’en suis à douze.'],
    window: ['Je surveille la fenêtre. Rien à signaler, sauf un pigeon suspect.', 'Je regarde dehors pour que tu n’aies pas à te lever.', 'Le monde a l’air occupé. Ici, on est mieux.'],
    write: ['J’écris un livre sur les coussins. C’est très documenté.', 'Je cherche un mot qui rime avec « ronron ».', 'Chapitre trois : le chat a raison. Comme dans les deux premiers.'],
    item: ['J’ai réfléchi toute la matinée. Conclusion : la sieste est une science.', 'J’ai essayé toutes les places. Celle-ci gagne, pour aujourd’hui.', 'Je suis très occupé à être bien installé.'],
    scratch: ['Manucure du jour. Je fais tout moi-même.', 'Ce poteau et moi, on se comprend.', 'Je sculpte. Ce sera très moderne.'],
    eat: ['Au menu : des croquettes, sur leur lit de croquettes.', 'Je mange lentement, pour le plaisir. Enfin, j’essaie.', 'Petite pause au restaurant. Le service est excellent.'],
    sofa: ['Je garde le canapé au chaud. C’est du travail.', 'J’ai trouvé la place idéale. Ne touche à rien.', 'On ne fait rien ? Je suis très fort à ça.'],
    rest: ['Je m’entraîne à ne rien faire. Je progresse.', 'Une pause, c’est une idée qui se repose.', 'Je suis bien, là. Tu peux t’asseoir aussi.'],
    visit: ['Nouvel emplacement. Je valide, après inspection.', 'Belle idée, ce changement. Je regarde ça de plus près.'],
    hard: ['Journée pas facile ? Je reste à côté de toi.', 'Rien d’héroïque aujourd’hui. On respire, et je ronronne.', 'Pas besoin de parler. Je suis là, c’est tout ce que j’avais prévu.', 'Une journée grise, ça se partage. Donne-moi la moitié.'],
  },
};
// Endormi, il ne parle pas : une caresse lui tire au plus ceci.
export const SLEEPY = 'Mrrr…';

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
  // (le nom d'un événement est dans t ; celui qui est fini ne se dit plus)
  const ev = ((S.ev || {})[T] || []).filter((e) => e.t && !(parseInt(e.e || e.s, 10) < hour)).sort((a, b) => ((a.s || '') < (b.s || '') ? -1 : 1))[0];
  if (ev) add('event', { x: ev.t });
  if (st.energy === 0) add('hungry');
  if (careLevel(st) === 2) add('rough');
  if (st.weight >= 2) add('round');
  if (hour >= 22 || hour < 6) add('night');
  else if (hour < 10) add('morning');
  else if (hour >= 12 && hour < 14) add('noon');
  else if (hour >= 18) add('evening');
  return { ids: [...out, 'any'], vars };
}

// Ce qu'il fait, lu sur le chat de la pièce (catSim.js) : une clé de PHRASES, 'sleep', ou null (il sursaute, il se réveille…).
export function doingOf(c) {
  if (!c) return null;
  if (c.do === 'sleep' || c.pose === 'sleep') return 'sleep';
  if (c.do === 'sofa') return /^sofa:/.test(c.on || '') ? 'sofa' : 'rest';
  if (c.do === 'item') return c.act || 'item';
  return ['stretch', 'coffee', 'walk', 'window', 'write', 'visit'].includes(c.do) ? c.do : null;
}

// Tout ce qu'il pourrait dire maintenant, du plus important au plus banal : [{ id, text, vars }]. o : { age (le sien, stages.js),
// doing (doingOf) }. Ses phrases d'âge viennent après celles du moment, en commençant chaque jour par une autre.
export function sayings(S, T, st, hour, { age, doing } = {}) {
  const { ids, vars } = topicsOf(S, T, st, hour), own = (AGED[age] || {})[st.speech] || [], day = Math.round(Date.parse(T) / 864e5) % (own.length || 1), P = { ...PHRASES[st.speech], own: [...own.slice(day), ...own.slice(0, day)] };
  return [...ids.slice(0, -1), ...(doing ? [doing] : []), 'own', 'any'].flatMap((id) => (P[id] || []).map((text) => ({ id, text, vars: vars[id] })));
}
// La numéro n de cette liste.
export function phraseOf(S, T, st, hour, n = 0, age) { const list = sayings(S, T, st, hour, { age }); return list[n % list.length]; }

// De quoi il parle, selon ce qui le fait parler : en ouvrant la pièce, surtout de ce qu'il fait ; sous une caresse, un peu de tout ;
// après une habitude cochée, d'elle. topics : la part des sujets du moment, tous ensemble. (0 : il n'en parle pas)
const SHARE = { open: { doing: 6, own: 2, topics: 2, any: 1.5 }, pet: { doing: 3, own: 3, topics: 2, any: 3 }, cheer: { doing: 1, own: 1, topics: 30, any: 1 } };
const HARD = { open: { hard: 1 }, pet: { hard: 3, any: 2 }, cheer: { hard: 3, any: 2 } };
// La phrase suivante : { id, text, vars }, à traduire à l'affichage, ou null (il dort). o : { age, doing, why (open, pet ou cheer), recent
// (ses dernières phrases, la plus récente à la fin : memory.js), rand }.
export function nextPhrase(S, T, st, hour, { age, doing, why = 'pet', recent = [], rand = Math.random }) {
  if (doing === 'sleep') return why === 'pet' ? { id: 'sleep', text: SLEEPY } : null;
  let all = sayings(S, T, st, hour, { age, doing }); const hard = all.some((p) => p.id === 'hard'), W = hard ? HARD[why] : SHARE[why];
  const kind = (p) => (hard ? p.id : p.id === doing ? 'doing' : p.id === 'own' || p.id === 'any' ? p.id : why === 'cheer' && p.id !== 'done' && p.id !== 'some' ? 'other' : 'topics');
  const some = all.filter((p) => W[kind(p)]); if (some.length > 1) all = some;
  // celles qu'il vient de dire attendent leur tour : la moitié de chaque sujet ; un sujet à une seule phrase, huit phrases ; la dernière, toujours
  const size = (id) => all.filter((p) => p.id === id), waits = (p) => { const G = size(p.id).map((q) => q.text); return p.text === recent.at(-1) || (G.length > 1 ? recent.filter((x) => G.includes(x)).slice(-(G.length >> 1)) : recent.slice(-8)).includes(p.text); };
  const fresh = all.filter((p) => !waits(p)), list = fresh.length ? fresh : all;
  const groups = [...new Set(list.map((p) => p.id))].map((id) => { const L = list.filter((p) => p.id === id), k = kind(L[0]); return { L, k, w: W[k] || 0.5 }; }), share = groups.filter((g) => g.k === 'topics').length || 1;
  let r = rand() * groups.reduce((n, g) => n + (g.w /= g.k === 'topics' ? share : 1), 0); const g = groups.find((x) => (r -= x.w) < 0) || groups.at(-1);
  return g.L[Math.floor(rand() * g.L.length)];
}
