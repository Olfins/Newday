// Les collections Boss : ce que le filtre « Boss » de la boutique réunit, et la tenue offerte au Mini-boss.
// Module pur, testé dans scripts/boss.test.mjs. Les articles sont dans home.js (boss : leur collection), dessinés en volume
// dans r3d/bossWear.js, bossBits.js et bossHats.js, à plat dans bossFlat.js. La vitrine : BossShelf.js.
import { AISLES, hasItem, homeOf, itemOf, wearOf } from './home.js';
import { AGES } from './stages.js';

// Le filtre, avec les rayons du chat.
export const BOSS_TAB = { id: 'boss', label: 'Boss' };
// Dans l'ordre de la vitrine. looks : les deux tenues exposées, en costume et en robe.
export const COLLECTIONS = [
  { id: 'conseil', label: 'Conseil d’administration', desc: 'Lundi, 9 heures. Il préside, tout le monde se redresse.', looks: [['hat:homburg', 'top:croisee', 'legs:raye', 'feet:boucles', 'neck:cravate'], ['top:tailleur', 'feet:babies', 'neck:perles', 'glasses:ecaille']] },
  { id: 'soir', label: 'Grand Soir', desc: 'Rideau rouge, lustres allumés. Le spectacle peut enfin commencer.', looks: [['hat:fedora', 'top:velours', 'legs:galon', 'feet:escarpins', 'glasses:monocle'], ['hat:bibi', 'top:bal', 'neck:riviere', 'bag:minaudiere']] },
  { id: 'manoir', label: 'Week-end au manoir', desc: 'Brume sur le parc, feu dans la cheminée. Il inspecte ses terres, puis le goûter.', looks: [['hat:detective', 'top:tweed', 'legs:knickers', 'feet:brogues', 'bag:docteur'], ['hat:cloche', 'top:tweed', 'legs:plissee', 'feet:bottines']] },
  { id: 'riviera', label: 'Riviera', desc: 'Soleil, ponton, orangeade. Il est en vacances ; il travaille quand même un peu.', looks: [['hat:canotier', 'top:blazer', 'legs:blanc', 'feet:bicolores', 'glasses:aviateur'], ['hat:capeline', 'top:pois', 'feet:bicolores', 'glasses:papillon', 'bag:panier']] },
  { id: 'costumes', label: 'Costumes entiers', desc: 'De la tête aux pattes, d’un seul coup.', looks: [['suit:opera'], ['suit:folles']] },
  { id: 'miniboss', label: 'Mini-boss', desc: 'La plus belle de toutes. Elle ne se vend pas : elle s’offre.', looks: [['suit:miniboss'], ['suit:minirobe']] },
];
const ALL = AISLES.find((a) => a.id === 'cat').cats.flatMap((c) => Object.keys(c.items).map((k) => itemOf(c.id + ':' + k)));
// Les collections avec leurs articles, dans l'ordre des rayons (tête, haut, bas…).
export const bossOf = () => COLLECTIONS.map((c) => ({ ...c, items: ALL.filter((it) => it.boss === c.id) }));

// Ces articles, portés ensemble (pour draw.js et la 3D).
export const wearing = (ids) => wearOf(Object.fromEntries(ids.map((id) => id.split(':'))));

// ---------- Offert en grandissant ----------
const GIFTS = ALL.filter((it) => it.stage);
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
