// Le logement du chat : ce qui se vend dans la boutique, ce qui est installé, et la reprise des
// achats faits pour le bonsaï. Module pur, testé dans scripts/home.test.mjs.
//
// Données : s.lib = { own: { 'sofa:marine': date }, set: { wall, land, bed, sofa, rug, hat, neck, top, glasses },
//                     put: { table: 'obj:globe' }, back: { n, seen } }
// Ajouter un article = ajouter une entrée ici (et son dessin dans roomArt.js ou draw.js si la forme est nouvelle).
// price : à vendre ; ch : se gagne avec un défi (src/challenges.js) ; ni l'un ni l'autre : offert.
import { LANDS, OBJECTS, WALLS } from '../bonsai/items.js';

// c : la couette ; motif : fleurs, carreaux ou etoiles (rien : unie) ; m : la couleur du motif.
export const BEDS = {
  bleu: { label: 'Couette fleurie', c: '#577A9A', motif: 'fleurs', desc: 'Des fleurs claires sur un bleu doux.' },
  lin: { label: 'Lin crème', price: 180, c: '#D8C8A6', desc: 'Du lin lavé, frais et léger.' },
  sauge: { label: 'Prairie sauge', price: 220, c: '#6F8F6C', motif: 'fleurs', desc: 'Une sieste dans l’herbe haute.' },
  carreaux: { label: 'Plaid à carreaux', price: 280, c: '#9A4A3E', motif: 'carreaux', m: '#EADBC0', desc: 'Le plaid des dimanches de pluie.' },
  etoiles: { label: 'Nuit étoilée', price: 340, c: '#2E3F66', motif: 'etoiles', m: '#F0D69A', desc: 'De petites étoiles pour rêver.' },
};
export const SOFAS = {
  bordeaux: { label: 'Velours bordeaux', c: '#8E3F36', desc: 'Le canapé rouge des débuts.' },
  ocre: { label: 'Velours ocre', price: 240, c: '#C08A3E', desc: 'Un coin de soleil, même en hiver.' },
  emeraude: { label: 'Velours émeraude', price: 260, c: '#2F6B55', desc: 'Un vert profond et élégant.' },
  marine: { label: 'Velours marine', price: 260, c: '#33496E', desc: 'Un bleu calme pour le soir.' },
  creme: { label: 'Bouclette crème', price: 320, c: '#D9CBB0', desc: 'Doux comme un mouton.' },
};
export const RUGS = {
  damier: { label: 'Damier crème', desc: 'Un damier crème et miel.' },
  jute: { label: 'Rond en jute', price: 160, desc: 'Un grand rond tressé à la main.' },
  raye: { label: 'Rayé bleu', price: 200, desc: 'Des rayures de bord de mer.' },
  persan: { label: 'Tapis persan', price: 380, desc: 'Un vieux rouge et mille détails.' },
};
// tall : trop haut pour se mettre devant un autre meuble.
export const FURNITURE = {
  laine: { label: 'Pelote de laine', price: 60, desc: 'Une pelote et son fil qui dépasse.' },
  gamelle: { label: 'Gamelle', price: 80, desc: 'Toujours un peu de croquettes.' },
  coussin: { label: 'Gros coussin', price: 120, desc: 'Un coussin rond pour les pauses.' },
  griffoir: { label: 'Griffoir', price: 140, desc: 'Pour laisser le canapé tranquille.' },
  plante: { label: 'Grande plante', price: 150, desc: 'Un peu de jungle à la maison.' },
  panier: { label: 'Panier en osier', price: 180, desc: 'Un panier tressé, bien garni.' },
  lampadaire: { label: 'Lampadaire', price: 240, tall: true, desc: 'Une lumière chaude pour lire.' },
  arbre: { label: 'Arbre à chat', price: 420, tall: true, desc: 'Trois étages et une vue sur la rue.' },
};
const { none: _none, ...OLD_OBJECTS } = OBJECTS;
export const THINGS = {
  ...OLD_OBJECTS,
  cactus: { label: 'Petit cactus', price: 70, desc: 'Il pique, mais il est gentil.' },
  radio: { label: 'Vieille radio', price: 220, desc: 'Du jazz, tout bas.' },
};

const NONE = { none: { label: 'Rien' } };
export const HATS = {
  ...NONE,
  bonnet: { label: 'Bonnet rouge', price: 180, wear: { hat: 'bonnet' }, desc: 'Un pompon et les oreilles au chaud.' },
  sapin: { label: 'Bonnet sapin', price: 180, wear: { hat: 'bonnet', hatC: '#3F6350' }, desc: 'Vert forêt, pour les balades.' },
  paille: { label: 'Chapeau de paille', price: 220, wear: { hat: 'paille' }, desc: 'Pour les siestes au soleil.' },
  beret: { label: 'Béret bleu', price: 240, wear: { hat: 'beret' }, desc: 'Il se sent très artiste.' },
  // Gagnés avec les défis de discipline.
  bandeau: { label: 'Bandeau de sport', ch: 'sport', wear: { hat: 'bandeau', hatC: '#A8433A' }, desc: 'Le bandeau de ceux qui bougent.' },
  explorateur: { label: 'Chapeau d’explorateur', ch: 'docu', wear: { hat: 'paille', hatC: '#A89B6A', hatC2: '#4F5B3A' }, desc: 'Pour les esprits curieux.' },
  diplome: { label: 'Toque de diplômé', ch: 'learn', wear: { hat: 'diplome' }, desc: 'Six semaines à apprendre, bravo.' },
  artiste: { label: 'Béret clair de lune', ch: 'create', wear: { hat: 'beret', hatC: '#A9B4D6' }, desc: 'Pour ceux qui créent et montrent.' },
  fleurs: { label: 'Couronne de fleurs', ch: 'sabbath', wear: { hat: 'fleurs' }, desc: 'Cueillie un jour sans écran.' },
  couronne: { label: 'Couronne d’or', ch: 'lock75', wear: { hat: 'couronne' }, desc: 'La couronne des grandes victoires.' },
};
export const NECKS = {
  ...NONE,
  clochette: { label: 'Collier à clochette', price: 100, wear: { bell: '#A8433A' }, desc: 'On l’entend arriver de loin.' },
  noeud: { label: 'Nœud papillon', price: 140, wear: { bow: '#3B5079' }, desc: 'Pour les grands jours.' },
  rouge: { label: 'Écharpe rouge', price: 160, wear: { scarf: '#A8433A', scarf2: '#EADBC0' }, desc: 'Tricotée un soir d’hiver.' },
  moutarde: { label: 'Écharpe moutarde', price: 160, wear: { scarf: '#C99A35', scarf2: '#F3E6C8' }, desc: 'Une touche de soleil au cou.' },
  braise: { label: 'Écharpe braise', ch: 'fear', wear: { scarf: '#C4462B', scarf2: '#F2994A' }, desc: 'Le feu de ceux qui osent.' },
  encre: { label: 'Écharpe encre et or', ch: 'read', wear: { scarf: '#1F2A44', scarf2: '#D4AF37' }, desc: 'L’encre des pages lues, et l’or.' },
  lin: { label: 'Écharpe de lin', ch: 'thanks', wear: { scarf: '#D8CBB0', scarf2: '#9C8D6C' }, desc: 'Un lin clair, pour dire merci.' },
  aurore: { label: 'Nœud aurore', ch: 'write', wear: { bow: '#F08A5D' }, desc: 'Les couleurs du jour qui se lève.' },
  olivier: { label: 'Nœud olivier', ch: 'kind', wear: { bow: '#7E8F5E' }, desc: 'Un nœud pour les cœurs généreux.' },
  jade: { label: 'Collier de jade', ch: 'nocomplain', wear: { bell: '#4E8C6A' }, desc: 'Le jade des jours sans plainte.' },
};
export const TOPS = {
  ...NONE,
  rouge: { label: 'Pull rouge', price: 240, wear: { pull: '#8E3434' }, desc: 'Le pull qui gratte juste un peu.' },
  foret: { label: 'Pull forêt', price: 240, wear: { pull: '#3F6350' }, desc: 'Un vert mousse bien épais.' },
  bleu: { label: 'Pull rayé bleu', price: 260, wear: { pull: '#3F5F7E', pull2: '#EADBC0' }, desc: 'Deux rayures crème sur le ventre.' },
  marin: { label: 'Pull marin', price: 280, wear: { pull: '#E8E0CE', pull2: '#33496E' }, desc: 'Prêt à prendre la mer.' },
  zen: { label: 'Pull pierre', ch: 'medit', wear: { pull: '#8C8A84' }, desc: 'Un gris calme pour méditer.' },
  pourpre: { label: 'Pull pourpre', ch: 'virtue', wear: { pull: '#7A3354', pull2: '#D9B970' }, desc: 'Un pourpre sombre et noble.' },
  nuit: { label: 'Pull nuit étoilée', ch: 'people', wear: { pull: '#1B2240', pull2: '#E9E3C8' }, desc: 'Une nuit étoilée entre amis.' },
};
export const GLASSES = {
  ...NONE,
  laiton: { label: 'Lunettes en laiton', price: 200, wear: { glasses: '#C9A66B' }, desc: 'Fines, rondes, un peu savantes.' },
  noires: { label: 'Lunettes noires', price: 200, wear: { glasses: '#3A3A40' }, desc: 'Un air très sérieux.' },
  aube: { label: 'Lunettes de l’aube', ch: 'nophone', wear: { glasses: '#E8A07A' }, desc: 'La couleur du matin sans écran.' },
};

// Les deux rayons. place : l'article se pose à un emplacement au choix (SPOTS) ; sinon il remplace le précédent.
export const AISLES = [
  { id: 'home', label: 'Appartement', cats: [
    { id: 'bed', label: 'Lits', items: BEDS, base: 'bleu' },
    { id: 'sofa', label: 'Canapés', items: SOFAS, base: 'bordeaux' },
    { id: 'floor', label: 'Meubles', items: FURNITURE, place: true },
    { id: 'obj', label: 'Objets', items: THINGS, place: true },
    { id: 'rug', label: 'Tapis', items: RUGS, base: 'damier' },
    { id: 'wall', label: 'Murs', items: WALLS, base: 'base' },
    { id: 'land', label: 'Paysages', items: LANDS, base: 'jardin' },
  ] },
  { id: 'cat', label: 'Chat', cats: [
    { id: 'hat', label: 'Chapeaux', items: HATS, base: 'none' },
    { id: 'neck', label: 'Autour du cou', items: NECKS, base: 'none' },
    { id: 'top', label: 'Pulls', items: TOPS, base: 'none' },
    { id: 'glasses', label: 'Lunettes', items: GLASSES, base: 'none' },
  ] },
];
const CATS = AISLES.flatMap((a) => a.cats);
export const catById = (id) => CATS.find((c) => c.id === id);
// L'article d'un identifiant « catégorie:clé », ou null.
export function itemOf(id) {
  const [c, k] = String(id).split(':'), cat = catById(c);
  return cat && Object.hasOwn(cat.items, k) ? { id, cat, k, ...cat.items[k] } : null;
}

// Les emplacements. x, y, z : position dans la pièce ; w, d : place au sol ; s : taille des petits objets.
// Aucun ne chevauche un meuble : vérifié dans scripts/home.test.mjs.
export const SPOTS = {
  table: { label: 'Table basse', cat: 'obj', x: 3.12, y: 1.08, z: 1.85, s: 1 },
  commode: { label: 'Commode', cat: 'obj', x: 6, y: 2.7, z: 2.7, s: 0.85 },
  etagere: { label: 'Étagère', cat: 'obj', x: 4.95, y: 5.55, z: 7.6, s: 0.66 },
  fenetre: { label: 'Près de la fenêtre', cat: 'floor', tall: true, x: -1.75, y: 0, z: 6.7, w: 1.2, d: 1.3 },
  gauche: { label: 'Devant le lit', cat: 'floor', x: -5.3, y: 0, z: 1.05, w: 1.9, d: 1.4 },
  droite: { label: 'Devant la commode', cat: 'floor', x: 5.05, y: 0, z: 1, w: 1.9, d: 1.4 },
};
// Les emplacements possibles pour un article.
export const spotsFor = (id) => {
  const it = itemOf(id);
  return it && it.cat.place ? Object.keys(SPOTS).filter((k) => SPOTS[k].cat === it.cat.id && (!it.tall || SPOTS[k].tall)) : [];
};

export const hasItem = (S, id) => { const it = itemOf(id); return !!it && ((!it.price && !it.ch) || !!(S.lib && S.lib.own && S.lib.own[id])); };

// Ce qui est installé et porté, complété et nettoyé : un article inconnu ou pas possédé est ignoré.
export function homeOf(S) {
  const lib = S.lib || {}, set = lib.set || {}, out = { put: {} };
  CATS.forEach((c) => { if (!c.place) out[c.id] = set[c.id] && hasItem(S, c.id + ':' + set[c.id]) ? set[c.id] : c.base; });
  const seen = new Set();
  Object.keys(SPOTS).forEach((k) => {
    const id = (lib.put || {})[k];
    if (id && !seen.has(id) && hasItem(S, id) && spotsFor(id).includes(k)) { out.put[k] = id; seen.add(id); }
  });
  return out;
}
// Le même logement, avec un article en plus à l'essai (rien n'est enregistré).
export function tryHome(home, id, spot) {
  const it = itemOf(id);
  if (!it) return home;
  if (!it.cat.place) return { ...home, [it.cat.id]: it.k };
  const put = Object.fromEntries(Object.entries(home.put).filter(([, v]) => v !== id));
  return { ...home, put: { ...put, [spot]: id } };
}
// Où proposer l'article : là où il est déjà, sinon la première place libre, sinon la première possible.
export function bestSpot(home, id) {
  const ok = spotsFor(id);
  return ok.find((k) => home.put[k] === id) || ok.find((k) => !home.put[k]) || ok[0] || null;
}
// Les vêtements, tels que draw.js les attend.
export const wearOf = (home) => Object.assign({}, ...['hat', 'neck', 'top', 'glasses'].map((c) => (catById(c).items[home[c]] || {}).wear));

// ---- Actions (sur la copie reçue de update) ----
const libOf = (s) => { s.lib = s.lib || {}; for (const k of ['own', 'set', 'put']) s.lib[k] = s.lib[k] || {}; return s.lib; };
// Installe un article possédé. spot : l'emplacement, pour ce qui se pose. Ce qui s'y trouvait est rangé.
export function install(s, id, spot) {
  const it = itemOf(id);
  if (!it || !hasItem(s, id)) return false;
  const l = libOf(s);
  if (!it.cat.place) { if (it.k === it.cat.base) delete l.set[it.cat.id]; else l.set[it.cat.id] = it.k; return true; }
  if (!spotsFor(id).includes(spot)) return false;
  putAway(s, id);
  l.put[spot] = id;
  return true;
}
// Range un objet posé : il reste à toi.
export function putAway(s, id) {
  const l = libOf(s);
  Object.keys(l.put).forEach((k) => { if (l.put[k] === id) delete l.put[k]; });
}

// ---- Reprise des achats du bonsaï ----
// Ce qui n'a plus de place dans l'appartement est remboursé au prix payé ; les récompenses de défis
// (sans prix) sont échangées contre un vêtement du même défi. Murs, objets et paysages sont gardés.
// Un article repris quitte s.lib.own : relancer la reprise, même sur un autre appareil, ne rembourse pas deux fois.
export const REFUND = {
  'pot:gres': 120, 'pot:celadon': 220, 'pot:ardoise': 260, 'pot:indigo': 320, 'pot:craquele': 400, 'pot:laque': 280, 'pot:turquoise': 300, 'pot:porcelaine': 360, 'pot:kintsugi': 480,
  'leaf:printemps': 150, 'leaf:bleu': 220, 'leaf:erable': 300, 'leaf:ginkgo': 300, 'leaf:sakura': 380, 'leaf:glycine': 380, 'leaf:givre': 450,
  'deco:galets': 120, 'deco:champignons': 160, 'deco:fleurs': 180, 'deco:lanterne': 260, 'deco:guirlande': 320, 'deco:chat': 350,
  'stand:tranche': 160, 'stand:sellette': 220, 'stand:pierre': 280, 'stand:marbre': 450,
  'wood:noyer': 200, 'wood:acajou': 300, 'wood:ebene': 380,
};
export const SWAP = {
  'pot:zen': 'top:zen', 'pot:aube': 'glasses:aube', 'pot:encre': 'neck:encre', 'pot:cuivre': 'hat:bandeau', 'pot:lin': 'neck:lin', 'pot:jade': 'neck:jade', 'pot:nuit': 'top:nuit', 'pot:obsidienne': 'hat:diplome',
  'leaf:aurore': 'neck:aurore', 'leaf:glacier': 'hat:explorateur', 'leaf:lune': 'hat:artiste', 'leaf:braise': 'neck:braise', 'leaf:olivier': 'neck:olivier', 'leaf:pourpre': 'top:pourpre', 'leaf:saule': 'hat:fleurs', 'leaf:or': 'hat:couronne',
};
const GONE = ['leaf', 'pot', 'deco', 'stand', 'wood'];

// Faut-il reprendre quelque chose ? (sert à garder une copie des données d'avant)
export const needsMove = (s) => {
  const l = s && s.lib;
  return !!l && (Object.keys(l.own || {}).some((id) => id in REFUND || id in SWAP) || GONE.concat('obj').some((c) => (l.set || {})[c]));
};
export function moveHome(s) {
  if (!needsMove(s)) return s;
  const l = libOf(s);
  let n = 0;
  Object.keys(l.own).forEach((id) => {
    if (id in REFUND) n += REFUND[id];
    else if (id in SWAP) l.own[SWAP[id]] = l.own[SWAP[id]] || l.own[id];
    else return;
    delete l.own[id];
  });
  if (l.set.obj) { const id = 'obj:' + l.set.obj; if (itemOf(id) && !Object.values(l.put).includes(id) && !l.put.table) l.put.table = id; }
  GONE.concat('obj').forEach((c) => delete l.set[c]);
  if (n) {
    s.coins = s.coins || { past: 0, spent: 0, thru: null };
    s.coins.spent = Math.max(0, (s.coins.spent || 0) - n);
    l.back = { n: ((l.back && !l.back.seen && l.back.n) || 0) + n };
  }
  return s;
}
