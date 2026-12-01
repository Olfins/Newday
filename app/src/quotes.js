// Citations stoïques, une par jour sur l'écran Jour (la même toute la journée).
// Chaque citation est écrite dans les trois langues de l'app.
import { getLang } from './i18n';
import { daysBetween } from './dates';

const MA = { fr: 'Marc Aurèle', en: 'Marcus Aurelius', ru: 'Марк Аврелий' };
const SE = { fr: 'Sénèque', en: 'Seneca', ru: 'Сенека' };
const EP = { fr: 'Épictète', en: 'Epictetus', ru: 'Эпиктет' };
const MU = { fr: 'Musonius Rufus', en: 'Musonius Rufus', ru: 'Музоний Руф' };
const ZE = { fr: 'Zénon de Kition', en: 'Zeno of Citium', ru: 'Зенон Китийский' };

export const QUOTES = [
  { a: MA, fr: 'Tu as du pouvoir sur ton esprit, pas sur les événements. Prends-en conscience, et tu trouveras la force.', en: 'You have power over your mind, not outside events. Realise this, and you will find strength.', ru: 'У тебя есть власть над своим разумом, а не над событиями. Осознай это — и обретёшь силу.' },
  { a: MA, fr: 'Ce qui fait obstacle à l’action fait avancer l’action. Ce qui barre la route devient la route.', en: 'The impediment to action advances action. What stands in the way becomes the way.', ru: 'Препятствие действию продвигает действие. То, что стоит на пути, становится путём.' },
  { a: MA, fr: 'Ne perds plus de temps à discuter de ce qu’est un homme de bien. Sois-en un.', en: 'Waste no more time arguing about what a good man should be. Be one.', ru: 'Не трать больше времени на споры о том, каким должен быть хороший человек. Будь им.' },
  { a: MA, fr: 'Au point du jour, quand tu as du mal à te lever, pense : je me lève pour faire œuvre d’homme.', en: 'At dawn, when you have trouble getting out of bed, tell yourself: I am rising to do the work of a human being.', ru: 'На рассвете, когда трудно встать, скажи себе: я встаю, чтобы делать дело человека.' },
  { a: MA, fr: 'La qualité de ta vie dépend de la qualité de tes pensées.', en: 'The happiness of your life depends on the quality of your thoughts.', ru: 'Качество твоей жизни зависит от качества твоих мыслей.' },
  { a: MA, fr: 'Fais chaque chose comme si c’était la dernière de ta vie.', en: 'Do every act of your life as though it were the very last.', ru: 'Делай каждое дело так, будто оно последнее в твоей жизни.' },
  { a: MA, fr: 'Si ce n’est pas juste, ne le fais pas ; si ce n’est pas vrai, ne le dis pas.', en: 'If it is not right, do not do it; if it is not true, do not say it.', ru: 'Если это неправильно — не делай; если это неправда — не говори.' },
  { a: MA, fr: 'La meilleure vengeance est de ne pas ressembler à celui qui t’a fait du tort.', en: 'The best revenge is not to be like your enemy.', ru: 'Лучшая месть — не быть похожим на обидчика.' },
  { a: MA, fr: 'Regarde en toi : c’est là qu’est la source du bien, toujours prête à jaillir si tu creuses.', en: 'Look within. Within is the fountain of good, and it will ever bubble up, if you will ever dig.', ru: 'Загляни внутрь себя: там источник добра, и он забьёт, если ты будешь копать.' },
  { a: MA, fr: 'Très peu de choses suffisent pour vivre heureux ; tout est en toi, dans ta façon de penser.', en: 'Very little is needed to make a happy life; it is all within yourself, in your way of thinking.', ru: 'Для счастливой жизни нужно совсем немного: всё в тебе, в твоём образе мыслей.' },
  { a: MA, fr: 'Limite-toi au présent.', en: 'Confine yourself to the present.', ru: 'Ограничься настоящим.' },
  { a: MA, fr: 'Ce que nous faisons maintenant résonne dans l’éternité.', en: 'What we do now echoes in eternity.', ru: 'То, что мы делаем сейчас, отзывается в вечности.' },
  { a: SE, fr: 'Ce n’est pas que nous ayons peu de temps, c’est que nous en perdons beaucoup.', en: 'It is not that we have a short time to live, but that we waste a lot of it.', ru: 'Дело не в том, что у нас мало времени, а в том, что мы много его теряем.' },
  { a: SE, fr: 'Nous souffrons plus souvent en imagination que dans la réalité.', en: 'We suffer more often in imagination than in reality.', ru: 'Мы чаще страдаем в воображении, чем в действительности.' },
  { a: SE, fr: 'Ce n’est pas parce que les choses sont difficiles que nous n’osons pas, c’est parce que nous n’osons pas qu’elles sont difficiles.', en: 'It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.', ru: 'Не потому мы не решаемся, что вещи трудны; они трудны потому, что мы не решаемся.' },
  { a: SE, fr: 'Pendant qu’on la remet à plus tard, la vie passe.', en: 'While we are postponing, life speeds by.', ru: 'Пока мы откладываем, жизнь проходит.' },
  { a: SE, fr: 'Il n’y a pas de vent favorable pour celui qui ne sait pas où il va.', en: 'No wind is favourable to the sailor who does not know where he is going.', ru: 'Нет попутного ветра для того, кто не знает, куда плывёт.' },
  { a: SE, fr: 'Commence dès maintenant à vivre, et compte chaque jour comme une vie à part.', en: 'Begin at once to live, and count each separate day as a separate life.', ru: 'Начни жить прямо сейчас и считай каждый день отдельной жизнью.' },
  { a: SE, fr: 'La chance, c’est quand la préparation rencontre l’occasion.', en: 'Luck is what happens when preparation meets opportunity.', ru: 'Удача — это когда подготовка встречает возможность.' },
  { a: SE, fr: 'Le plus puissant est celui qui est maître de lui-même.', en: 'Most powerful is he who has himself in his own power.', ru: 'Всех могущественнее тот, кто властен над собой.' },
  { a: SE, fr: 'Toute la vie est un apprentissage.', en: 'As long as you live, keep learning how to live.', ru: 'Пока живёшь — учись жить.' },
  { a: SE, fr: 'Les difficultés renforcent l’esprit, comme le travail renforce le corps.', en: 'Difficulties strengthen the mind, as labour does the body.', ru: 'Трудности укрепляют дух, как труд укрепляет тело.' },
  { a: SE, fr: 'Garde ce qui t’appartient vraiment : ton temps.', en: 'Hold on to what is truly yours: your time.', ru: 'Береги то, что по-настоящему твоё: своё время.' },
  { a: SE, fr: 'Une âme courageuse grandit dans l’adversité.', en: 'A brave soul grows in adversity.', ru: 'Мужественная душа растёт в невзгодах.' },
  { a: EP, fr: 'Ce ne sont pas les choses qui nous troublent, mais les jugements que nous portons sur elles.', en: 'It is not things that disturb us, but our judgements about them.', ru: 'Людей мучают не вещи, а представления о них.' },
  { a: EP, fr: 'Parmi les choses, les unes dépendent de nous, les autres n’en dépendent pas.', en: 'Some things are within our power, while others are not.', ru: 'Одно находится в нашей власти, другое — нет.' },
  { a: EP, fr: 'Dis-toi d’abord qui tu veux être, puis fais ce que tu as à faire.', en: 'First say to yourself what you would be, and then do what you have to do.', ru: 'Сначала скажи себе, каким ты хочешь быть, а затем делай, что должен.' },
  { a: EP, fr: 'Aucun homme n’est libre s’il n’est pas maître de lui-même.', en: 'No man is free who is not master of himself.', ru: 'Не свободен тот, кто не властен над собой.' },
  { a: EP, fr: 'Rien de grand ne se fait d’un coup : il faut du temps, comme pour la grappe ou la figue.', en: 'No great thing is created suddenly, any more than a bunch of grapes or a fig.', ru: 'Ничто великое не возникает вдруг, как не созревает вдруг виноград или смоква.' },
  { a: EP, fr: 'Combien de temps attendras-tu encore avant d’exiger de toi le meilleur ?', en: 'How long are you going to wait before you demand the best for yourself?', ru: 'Сколько ещё ты будешь ждать, прежде чем потребуешь от себя лучшего?' },
  { a: EP, fr: 'Les circonstances ne font pas l’homme, elles le révèlent à lui-même.', en: 'Circumstances do not make the man, they reveal him to himself.', ru: 'Обстоятельства не создают человека, они открывают его самому себе.' },
  { a: EP, fr: 'Veux-tu progresser ? Accepte de paraître ignorant ou naïf sur ce qui ne compte pas.', en: 'If you want to improve, be content to be thought foolish and stupid about outside things.', ru: 'Хочешь продвинуться — смирись с тем, что тебя сочтут глупым в делах внешних.' },
  { a: EP, fr: 'La richesse ne consiste pas à avoir beaucoup, mais à désirer peu.', en: 'Wealth consists not in having great possessions, but in having few wants.', ru: 'Богатство не в том, чтобы иметь много, а в том, чтобы желать мало.' },
  { a: EP, fr: 'Si tu veux être écrivain, écris.', en: 'If you wish to be a writer, write.', ru: 'Хочешь быть писателем — пиши.' },
  { a: EP, fr: 'Fais d’abord le meilleur de toi-même ; le reste ne dépend pas de toi.', en: 'Make the best use of what is in your power, and take the rest as it happens.', ru: 'Делай лучшее из того, что в твоей власти, а остальное принимай как есть.' },
  { a: MU, fr: 'Si tu accomplis une chose belle avec effort, l’effort passe et la beauté demeure.', en: 'If you accomplish something good with hard work, the labour passes quickly, but the good endures.', ru: 'Если сделаешь доброе с трудом, труд пройдёт, а доброе останется.' },
  { a: MU, fr: 'Nous apprenons la vertu comme un art : par la pratique, pas seulement par la théorie.', en: 'Virtue is not merely theoretical knowledge, but practical application.', ru: 'Добродетель — не только знание, но и упражнение.' },
  { a: ZE, fr: 'Le bien-être s’obtient petit à petit, et pourtant ce n’est pas une petite chose.', en: 'Well-being is realised by small steps, but is truly no small thing.', ru: 'Благополучие достигается малыми шагами, но это вовсе не малое дело.' },
  { a: ZE, fr: 'Nous avons deux oreilles et une seule bouche, pour écouter plus et parler moins.', en: 'We have two ears and one mouth, so we should listen more than we say.', ru: 'У нас два уха и один рот, чтобы больше слушать и меньше говорить.' },
];

// La citation du jour k (date AAAA-MM-JJ), décalée de shift pour en voir une autre.
export function quoteOf(k, shift = 0) {
  const n = QUOTES.length;
  const i = (((daysBetween('2026-01-01', k) * 7 + shift) % n) + n) % n;
  const q = QUOTES[i];
  const l = getLang();
  return { text: q[l] || q.fr, author: q.a[l] || q.a.fr, i };
}
