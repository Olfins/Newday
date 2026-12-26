// Les collections de vêtements : ce que réunit l'onglet « Collections », dans la boutique, l'essayage et l'inventaire.
// Un article dit la sienne (coll) dans home.js et, chez Boss, sa partie (part). Les autres tiennent en une seule liste, sans titre
// ni séparation : tout chat porte tout, et rien ne lui est demandé.
// Module pur, testé dans scripts/collections.test.mjs. La vitrine : CollShelf.js.
import { AISLES, itemOf, wearOf } from './home.js';

// L'onglet, le premier du rayon du chat.
export const COLL_TAB = { id: 'coll', label: 'Collections' };
// Dans l'ordre de la vitrine. looks : les deux tenues exposées sur un bandeau, portées par ton chat. Chaque partie de Boss a le sien
// (en costume, puis en robe) ; les autres collections n'en ont qu'un.
export const COLLECTIONS = [
  { id: 'boss', label: 'Boss', parts: [
    { id: 'conseil', label: 'Conseil d’administration', desc: 'Lundi, 9 heures. Il préside, tout le monde se redresse.', looks: [['hat:homburg', 'top:croisee', 'legs:raye', 'feet:boucles', 'neck:cravate'], ['top:tailleur', 'feet:babies', 'neck:perles', 'glasses:ecaille']] },
    { id: 'soir', label: 'Grand Soir', desc: 'Rideau rouge, lustres allumés. Le spectacle peut enfin commencer.', looks: [['hat:fedora', 'top:velours', 'legs:galon', 'feet:escarpins', 'glasses:monocle'], ['hat:bibi', 'top:bal', 'neck:riviere', 'bag:minaudiere']] },
    { id: 'manoir', label: 'Week-end au manoir', desc: 'Brume sur le parc, feu dans la cheminée. Il inspecte ses terres, puis le goûter.', looks: [['hat:detective', 'top:tweed', 'legs:knickers', 'feet:brogues', 'bag:docteur'], ['hat:cloche', 'top:tweed', 'legs:plissee', 'feet:bottines']] },
    { id: 'riviera', label: 'Riviera', desc: 'Soleil, ponton, orangeade. Il est en vacances ; il travaille quand même un peu.', looks: [['hat:canotier', 'top:blazer', 'legs:blanc', 'feet:bicolores', 'glasses:aviateur'], ['hat:capeline', 'top:pois', 'feet:bicolores', 'glasses:papillon', 'bag:panier']] },
    { id: 'costumes', label: 'Costumes entiers', desc: 'De la tête aux pattes, d’un seul coup.', looks: [['suit:opera'], ['suit:folles']] },
    { id: 'miniboss', label: 'Mini-boss', desc: 'La plus belle de toutes. Elle ne se vend pas : elle s’offre.', looks: [['suit:miniboss'], ['suit:minirobe']] },
  ] },
  { id: 'skater', label: 'Skater', desc: 'Béton tiède, craie sur les murs. On tombe un peu, on recommence beaucoup.', looks: [['hat:casque', 'top:xxl', 'legs:baggy', 'feet:skate', 'bag:planche'], ['neck:audio', 'top:mini', 'legs:parachute', 'feet:plateforme', 'bag:sardines']] },
];
export const CLOTHES = AISLES.find((a) => a.id === 'cat').cats.flatMap((c) => Object.keys(c.items).map((k) => itemOf(c.id + ':' + k)));
// Les collections avec leurs articles, dans l'ordre des rayons (tête, haut, bas…). Celle qui n'a pas de parties n'en fait qu'une : elle-même.
export const GROUPS = COLLECTIONS.map((g) => ({ ...g, parts: (g.parts || [g]).map((p) => ({ ...p, items: CLOTHES.filter((it) => it.coll === g.id && (p === g || it.part === p.id)) })) }));
export const groupOf = (id) => GROUPS.find((g) => g.id === id) || GROUPS[0];
// Un groupe tout entier, pour la bande de l'essayage : un titre (head) avant les articles de chaque partie, s'il y en a plusieurs.
export const shelfOf = (id) => { const { parts } = groupOf(id); return parts.length < 2 ? parts[0].items : parts.filter((p) => p.items.length).flatMap((p) => [{ id: '#' + p.id, head: true, c: p, g: id }, ...p.items]); };

// Ces articles, portés ensemble (pour draw.js et la 3D).
export const wearing = (ids) => wearOf(Object.fromEntries(ids.map((id) => id.split(':'))));
