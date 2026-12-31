// Ce que disent les chats pendant une visite, et comment une scène s'annonce. Une petite liste à part : speech.js parle de mes habitudes, de
// mes examens et de mes rendez-vous, il ne sert jamais ici. Module pur, testé dans scripts/duo.test.mjs ; traduit à l'affichage.
export const SAYS = {
  host: ['Oh, de la visite !', 'Entre, fais comme chez toi.', 'Je t’attendais !', 'Installe-toi, je t’en prie.'],
  guest: ['Coucou, c’est moi !', 'Quelle belle maison !', 'Ça sent bon, ici.', 'Je reste un petit moment.'],
  pet: ['Encore, s’il te plaît.', 'Juste derrière l’oreille.', 'Ronron…', 'Tu as les mains douces.'],
  jealous: ['Et moi, alors ?', 'Moi aussi, moi aussi !', 'Je passais par là…'],
};
// Une phrase de plus à la fin d'une scène, de temps en temps : [qui (lead : celui qui a commencé ; mate : l'autre), la phrase].
export const AFTER = {
  nez: ['mate', 'Ton museau est tout froid.'], tape: ['lead', 'Belle équipe !'], toilette: ['mate', 'Je suis tout propre.'], pelote: ['lead', 'Encore une partie ?'], danse: ['mate', 'On a le rythme.'], bouh: ['mate', 'Même pas peur.'],
  cafe: ['lead', 'Il est bon, ce café.'], fenetre: ['mate', 'On est bien, là.'], etirement: ['mate', 'C’est contagieux…'], poignee: ['lead', 'Affaire conclue.'], photo: ['lead', 'On est beaux.'],
};
// {a} : celui qui commence, {b} : l'autre.
export const SCENE = {
  nez: '{a} et {b} se touchent le museau.', tape: '{a} et {b} se tapent dans la patte.', toilette: '{a} toilette {b}.', pelote: '{a} et {b} jouent à la pelote.', danse: '{a} et {b} dansent ensemble.', bouh: '{a} fait une farce à {b}.',
  cafe: '{a} et {b} trinquent.', fenetre: '{a} et {b} regardent par la fenêtre.', sieste: '{a} et {b} font la sieste.', etirement: '{a} s’étire, et {b} aussi.', poignee: '{a} et {b} signent une affaire.', photo: '{a} et {b} prennent la pose.',
};
// Une phrase au hasard, jamais deux fois la même de suite.
export const pickSay = (list, last, rand) => { const L = list.filter((x) => x !== last); return L[Math.min(L.length - 1, Math.floor(rand() * L.length))]; };
