// La tenue offerte au Mini-boss : l'habit et la robe qu'il reçoit en arrivant à la dernière étape. Module pur, testé dans
// scripts/boss.test.mjs. Les collections, la sienne comprise : collections.js. Les articles Boss sont dessinés en volume dans
// r3d/bossWear.js, bossBits.js et bossHats.js, à plat dans bossFlat.js.
import { CLOTHES } from './collections.js';
import { hasItem, homeOf, itemOf } from './home.js';
import { AGES } from './stages.js';

const GIFTS = CLOTHES.filter((it) => it.stage);
// Ce que le chat, arrivé à l'étape st, n'a pas encore reçu.
export const dueOf = (S, st) => (S.cat ? GIFTS.filter((it) => st >= it.stage && !hasItem(S, it.id)).map((it) => it.id) : []);
// Sa tenue pour la fête : l'habit, ou la robe s'il porte déjà une robe ou une jupe. (La sienne ne change pas : c'est au joueur de l'habiller.)
export const finestOf = (S) => { const h = homeOf(S), on = h.suit !== 'none' ? ['suit'] : ['top', 'legs']; return on.some((c) => (itemOf(c + ':' + h[c]) || {}).skirt) ? 'suit:minirobe' : 'suit:miniboss'; };
// Le lui donner (dans update, sur la copie reçue) : une seule fois, et rien d'autre ne change. Rend ce qui a été donné.
// Sa fête l'annonce (Party.js) ; s'il l'a déjà vue, un mot sur l'écran du chat (lib.gift, effacé une fois lu : screens/Bonsai.js).
export function giveDue(s, T, st) {
  const due = dueOf(s, st); if (!due.length) return due;
  s.lib = s.lib || {}; s.lib.own = s.lib.own || {};
  for (const id of due) s.lib.own[id] = T;
  if (s.cat.feted >= AGES.length - 1) s.lib.gift = 1;
  return due;
}
