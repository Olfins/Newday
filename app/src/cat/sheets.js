// Les vignettes de la boutique et de l'inventaire (public/pieces/…webp, faites par scripts/vignettes.mjs) : une feuille
// par article, toutes ses couleurs côte à côte ; changer de couleur ne recharge rien. Module pur.
import { catById, DUVETS, itemOf, TINTS } from './home.js';
import { isGift, PICS } from './free.js';

export const SHOT_W = 320, SHOT_H = 240; // la taille d'une case
// Le dossier de ces fichiers (le serveur de développement les sert à la racine, le site sous son adresse).
export const PIECES = (typeof __DEV__ !== 'undefined' && __DEV__ ? '' : process.env.EXPO_BASE_URL || '') + '/pieces/';
// Ce que montre la feuille d'un article : { keys, kind } (kind : 'tint' ses couleurs, 'duvet' le linge du lit, ou rien).
export const SHEETS = (id) => {
  const it = itemOf(id), c = id.split(':')[0];
  if (it && it.tints) return { keys: Object.keys(TINTS[it.tints]), kind: 'tint' };
  if (c === 'bed') return { keys: Object.keys(DUVETS), kind: 'duvet' };
  return { keys: ['_'], kind: null };
};
// La case d'une couleur (la première si elle est inconnue).
export const cellOf = (id, tint, duvet) => { const { keys, kind } = SHEETS(id), i = keys.indexOf(kind === 'duvet' ? duvet : tint); return { n: keys.length, i: Math.max(0, i) }; };
export const fileOf = (id) => id.replace(':', '-') + '.webp';
// Tout ce qui a une vignette : les articles de l'appartement (sauf les paysages, déjà des images), et les cadres offerts.
export const SHEET_IDS = [...['bed', 'duvet', 'sofa', 'table', 'store', 'floor', 'obj', 'sol', 'mur', 'board', 'wall', 'rug'].flatMap((c) => Object.keys(catById(c).items).filter((k) => k !== 'none').map((k) => c + ':' + k)), ...Object.keys(PICS).filter(isGift)];
