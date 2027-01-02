// Le logement du chat : ce qui se vend dans la boutique, ce qui est installé, et la reprise des
// achats d'avant. Module pur, testé dans scripts/home.test.mjs.
//
// Données : s.lib = { own: { 'sofa:club': date }, set: { duvet, rug, wall, land, hat, … },
//                     room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: { centre: 'obj:globe' } },
//                     tint: { 'sofa:velours': 'emeraude' }, back, back2 }
// Ajouter un article = ajouter une entrée ici (et son dessin dans roomArt.js ou draw.js si la forme est nouvelle).
// price : à vendre ; ch : se gagne avec un défi (src/challenges.js) ; ni l'un ni l'autre : offert.
import { around, BAYS, fits, footprint, hidesWindow, overlap, parseKey, placeFor, PLACES, ZONES } from './places.js';

// ---- Les couleurs au choix (gratuites une fois le meuble acheté) ----
export const TINTS = {
  fabric: {
    bordeaux: { label: 'Bordeaux', c: '#8E3F36' }, ocre: { label: 'Ocre', c: '#C08A3E' }, emeraude: { label: 'Émeraude', c: '#2F6B55' },
    marine: { label: 'Marine', c: '#33496E' }, creme: { label: 'Crème', c: '#D9CBB0' }, rose: { label: 'Vieux rose', c: '#C48A86' },
    gris: { label: 'Gris perle', c: '#8A8F94' }, moutarde: { label: 'Moutarde', c: '#C9A23A' },
  },
  wood: {
    chene: { label: 'Chêne', c: '#B98A58' }, noyer: { label: 'Noyer', c: '#7A5236' }, blanc: { label: 'Blanc cassé', c: '#E6DECD' },
    sauge: { label: 'Sauge', c: '#8BA58B' }, nuit: { label: 'Bleu nuit', c: '#34446A' }, rose: { label: 'Rose poudré', c: '#D7A19C' },
  },
  // les laines de trois tapis
  dunes: { sable: { label: 'Sable', c: '#D6B988' }, terre: { label: 'Terre cuite', c: '#B9603F' }, olive: { label: 'Olive', c: '#7E8453' }, brume: { label: 'Bleu brume', c: '#8FA7B5' } },
  galet: { ecru: { label: 'Écru', c: '#E6D6B8' }, caramel: { label: 'Caramel', c: '#B98352' }, sauge: { label: 'Sauge', c: '#93A488' } },
  halo: { travertin: { label: 'Travertin', c: '#CDB490' }, bordeaux: { label: 'Bordeaux', c: '#6E2A31' }, noir: { label: 'Noir chaud', c: '#38322F' } },
};

// ---- Les meubles : w le long du mur, d en profondeur, h la hauteur (unités de la pièce ; le chat debout ≈ 3,3).
// tall : trop haut pour se mettre devant la fenêtre ou dans un coin. tints : la couleur se choisit.
export const BEDS = {
  bois: { label: 'Lit en bois', w: 4.1, d: 2.2, h: 3, desc: 'Le premier lit, simple et solide.' },
  futon: { label: 'Futon', price: 150, w: 3.9, d: 2.1, h: 0.9, desc: 'Bas et ferme, posé sur un tatami.' },
  barreaux: { label: 'Lit à barreaux', price: 260, w: 4.1, d: 2.2, h: 2.9, desc: 'Du fer noir et des boules de laiton.' },
  cabane: { label: 'Lit cabane', price: 420, w: 4.1, d: 2.3, h: 4, tall: true, desc: 'Un toit pour rêver à l’abri.' },
  baldaquin: { label: 'Lit à baldaquin', price: 650, w: 4.2, d: 2.4, h: 4.9, tall: true, desc: 'Des voilages, comme un château.' },
  nuage: { label: 'Lit nuage', rare: true, price: 900, w: 4.1, d: 2.3, h: 2.1, desc: 'On dort littéralement sur un nuage.' },
};
export const SOFAS = {
  velours: { label: 'Canapé de velours', price: 260, tints: 'fabric', w: 3.3, d: 1.7, h: 2.05, desc: 'Le classique, rond et moelleux.' },
  pouf: { label: 'Pouf deux places', price: 120, tints: 'fabric', w: 2.8, d: 1.7, h: 1.1, desc: 'Un gros coussin pour deux.' },
  banane: { label: 'Canapé banane', price: 300, tints: 'fabric', w: 3.6, d: 1.6, h: 1.9, desc: 'Une courbe folle des années 70.' },
  angle: { label: 'Grand canapé d’angle', price: 380, tints: 'fabric', w: 4.2, d: 2.5, h: 2, desc: 'De quoi s’allonger de tout son long.' },
  griffe: { label: 'Canapé griffoir', price: 340, tints: 'fabric', w: 3.6, d: 1.7, h: 2.8, desc: 'Accoudoirs en sisal, perchoir en haut.' },
  club: { label: 'Fauteuil club', price: 280, w: 2, d: 1.7, h: 2.1, desc: 'Un cuir fauve pour lire le soir.' },
  chesterfield: { label: 'Chesterfield en cuir', rare: true, price: 950, w: 4, d: 1.8, h: 2.1, desc: 'Cuir capitonné, le luxe absolu.' },
};
export const TABLES = {
  basse: { label: 'Table basse', price: 140, w: 2, d: 1.45, h: 1.08, desc: 'Basse et pratique, au milieu de tout.' },
  bureau: { label: 'Bureau', price: 220, tints: 'wood', w: 2.6, d: 1.2, h: 1.75, desc: 'Un tiroir, un plateau, au travail.' },
  ronde: { label: 'Table ronde', price: 280, w: 1.8, d: 1.8, h: 1.6, desc: 'Un pied central, du bois tourné.' },
  verre: { label: 'Table en verre', price: 520, w: 2.4, d: 1.4, h: 1.3, desc: 'Verre fumé et laiton : très chic.' },
};
export const STORES = {
  classique: { label: 'Commode', price: 220, tints: 'wood', w: 2.6, d: 1.2, h: 2.68, desc: 'Six tiroirs pour tout ranger.' },
  buffet: { label: 'Buffet bas', price: 180, tints: 'wood', w: 3.6, d: 1.1, h: 1.6, desc: 'Long, bas, sur de fins pieds.' },
  haute: { label: 'Chiffonnier', price: 340, tints: 'wood', w: 1.6, d: 1.1, h: 3.9, tall: true, desc: 'Cinq tiroirs, tout en hauteur.' },
};
// Les petits meubles au sol.
export const FURNITURE = {
  laine: { label: 'Pelote de laine', price: 60, w: 1.1, d: 0.9, desc: 'Une pelote et son fil qui dépasse.' },
  gamelle: { label: 'Gamelle', price: 80, w: 1.3, d: 0.9, desc: 'Toujours un peu de croquettes.' },
  coussin: { label: 'Gros coussin', price: 120, w: 1.9, d: 0.95, desc: 'Un coussin rond pour les pauses.' },
  griffoir: { label: 'Griffoir', price: 140, w: 1.4, d: 0.95, desc: 'Pour laisser le canapé tranquille.' },
  plante: { label: 'Grande plante', price: 150, w: 1.2, d: 0.95, desc: 'Un peu de jungle à la maison.' },
  panier: { label: 'Panier en osier', price: 180, w: 2.1, d: 0.95, desc: 'Un panier tressé, bien garni.' },
  lampadaire: { label: 'Lampadaire', price: 240, w: 1.1, d: 1, tall: true, desc: 'Une lumière chaude pour lire.' },
  arbre: { label: 'Arbre à chat', price: 420, w: 2.2, d: 1.6, tall: true, desc: 'Trois étages et une vue sur la rue.' },
};
// Les objets, à poser sur une table ou une commode. Les simples d'abord, les rares ensuite.
export const THINGS = {
  souris: { label: 'Souris en tissu', price: 40, desc: 'Sa proie préférée, un peu mâchouillée.' },
  cactus: { label: 'Petit cactus', price: 70, desc: 'Il pique, mais il est gentil.' },
  livres: { label: 'Pile de livres', price: 90, desc: 'Des histoires de chats, évidemment.' },
  cadre: { label: 'Photo encadrée', price: 110, desc: 'Un portrait de famille, version féline.' },
  lampe: { label: 'Lampe de banquier', price: 180, desc: 'Un vert profond et une lumière dorée.' },
  bocal: { label: 'Bocal à friandises', price: 160, desc: 'Le couvercle ne résiste pas longtemps.' },
  radio: { label: 'Vieille radio', price: 220, desc: 'Du jazz, tout bas.' },
  globe: { label: 'Globe terrestre', price: 220, desc: 'Pour rêver de voyages.' },
  pendule: { label: 'Pendule', price: 260, desc: 'Son tic-tac berce les siestes.' },
  boule: { label: 'Boule à neige', price: 300, desc: 'Un chat minuscule sous la neige.' },
  maneki: { label: 'Chat porte-bonheur', rare: true, price: 480, desc: 'Sa patte dorée attire la chance.' },
  aquarium: { label: 'Aquarium', rare: true, price: 650, desc: 'Un poisson rouge. Le spectacle du jour.' },
  gres: { label: 'Vase en grès et ses branches', price: 110, desc: 'De l’eucalyptus. Interdit de le goûter, même un peu.' },
  papier: { label: 'Lampe de papier', price: 170, desc: 'Une petite lune, avec un interrupteur.' },
  fruits: { label: 'Coupe de fruits', price: 80, desc: 'Cinq fruits par jour. Lui préfère les regarder rouler.' },
  equilibre: { label: 'Lampe Équilibre', price: 200, desc: 'Tout tient. Ne respire pas trop fort.' },
  torsade: { label: 'Vase torsadé', price: 90, desc: 'Des plumes de pampa. Aucun oiseau n’a été dérangé.' },
  plateau: { label: 'Plateau de travertin', price: 130, desc: 'Pour poser ses affaires avec élégance.' },
  serrelivres: { label: 'Serre-livres chats', price: 140, desc: 'Ils poussent. Pour une fois, rien ne tombe.' },
  penseur: { label: 'Le Penseur', rare: true, price: 480, desc: 'Du bronze. Il se demande où est passée la gamelle.' },
  champignon: { label: 'Lampe champignon', price: 160, desc: 'Elle pousse mieux la nuit.' },
  bougies: { label: 'Bougies torsadées', price: 60, desc: 'Elles brillent. Les moustaches gardent leurs distances.' },
  tulipes: { label: 'Vase aux tulipes', price: 90, desc: 'Sept tulipes, et zéro miette de pétale. Pour l’instant.' },
};
// Ce qui se pose au sol, pour le plaisir des yeux. by : où il arrive (un grand, à côté de la fenêtre, jamais devant).
export const GROUND = {
  olivier: { label: 'Olivier en pot', price: 240, w: 1.7, d: 1.5, tall: true, by: [4.6, 6.6], desc: 'Un coin de Provence. Les cigales sont en option.' },
  tresse: { label: 'Pouf tressé', price: 160, w: 1.5, d: 1.5, desc: 'Pour les pieds. Lui n’a pas lu l’étiquette.' },
  plaids: { label: 'Panier à plaids', price: 130, w: 1.3, d: 1.2, desc: 'Trois plaids roulés, et un déjà volé.' },
  arc: { label: 'Lampadaire arc', rare: true, price: 450, w: 3.1, d: 1, tall: true, by: [4.5, 6.9], desc: 'Il se penche pour mieux t’écouter.' },
  vasenoir: { label: 'Grand vase noir', price: 180, w: 1, d: 0.95, tall: true, by: [-5.6, 7], desc: 'Des magnolias, et beaucoup de mystère.' },
  paravent: { label: 'Paravent bas', price: 290, w: 2.9, d: 0.6, by: [4.4, 6.9], desc: 'La cachette parfaite, sauf pour les oreilles.' },
  lanterne: { label: 'Lanterne à bougie', price: 120, w: 0.7, d: 0.7, desc: 'Une petite flamme, bien à l’abri des queues.' },
};
// Ce qui s'accroche aux murs : leur taille et leur place sont dans free.js (PICS), avec les cadres.
export const HANGINGS = {
  tenture: { label: 'Tenture tissée', price: 190, desc: 'Des franges tout en bas. À portée de griffe, donc.' },
  assiettes: { label: 'Assiettes décoratives', price: 150, desc: 'Cinq assiettes, et toujours rien à manger.' },
  miroir: { label: 'Miroir ondulé', price: 240, desc: 'Le chat d’en face est superbe. Il le sait.' },
  applique: { label: 'Applique d’albâtre', price: 160, desc: 'Une lumière douce, comme un pot de miel.' },
  affiche: { label: 'Grande affiche', price: 90, desc: 'De l’art moderne. Avec un chat, évidemment.' },
  etagere: { label: 'Étagère garnie', price: 220, desc: 'Des livres, une plante, et un chat qui ne pousse rien.' },
};
// Les tableaux de tâches, offerts à tous : un seul à la fois au mur (board.js).
export const BOARDS = {
  liege: { label: 'Liège du matin', desc: 'Garanti sans griffures. Pour l’instant.' },
  blanc: { label: 'Page blanche', desc: 'Presque bien effacé.' },
  ardoise: { label: 'Ardoise du jour', desc: 'Plat du jour : la sieste.' },
  or: { label: 'Fil d’or', desc: 'Très chic. On voit même le mur.' },
  atelier: { label: 'L’atelier', desc: 'Des trous partout, et c’est voulu.' },
  nuage: { label: 'Petit nuage', desc: 'Le seul nuage qui annonce du beau temps.' },
};
// Le linge du lit : il va sur n'importe quel lit.
export const DUVETS = {
  bleu: { label: 'Couette fleurie', c: '#577A9A', motif: 'fleurs', desc: 'Des fleurs claires sur un bleu doux.' },
  lin: { label: 'Lin crème', price: 180, c: '#D8C8A6', desc: 'Du lin lavé, frais et léger.' },
  sauge: { label: 'Prairie sauge', price: 220, c: '#6F8F6C', motif: 'fleurs', desc: 'Une sieste dans l’herbe haute.' },
  carreaux: { label: 'Plaid à carreaux', price: 280, c: '#9A4A3E', motif: 'carreaux', m: '#EADBC0', desc: 'Le plaid des dimanches de pluie.' },
  etoiles: { label: 'Nuit étoilée', price: 340, c: '#2E3F66', motif: 'etoiles', m: '#F0D69A', desc: 'De petites étoiles pour rêver.' },
};
// Les tapis : w × d leur taille à plat, form leur contour (rugForms.js), mat leur matière (rugs.js : elle dit leur épaisseur ; leur
// dessin : rugDesigns.js). On en pose plusieurs, l'un sur l'autre si l'on veut. Les quatre premiers sont ceux d'avant.
const OLD = { w: 5.8, d: 3.85, form: 'droit', mat: 'tisse' };
export const RUGS = {
  damier: { label: 'Damier crème', ...OLD, desc: 'Un damier crème et miel.' },
  jute: { label: 'Rond en jute', price: 160, ...OLD, form: 'ovale', desc: 'Un grand rond tressé à la main.' },
  raye: { label: 'Rayé bleu', price: 200, ...OLD, desc: 'Des rayures de bord de mer.' },
  persan: { label: 'Tapis persan', price: 380, ...OLD, desc: 'Un vieux rouge et mille détails.' },
  dunes: { label: 'Dunes', price: 340, tints: 'dunes', w: 6.6, d: 4.3, form: 'arrondi', mat: 'sculpte', desc: 'Le désert, sans le sable entre les coussinets.' },
  natte: { label: 'Natte à bordure', price: 260, w: 6.4, d: 4.2, form: 'droit', mat: 'jute', desc: 'Du jute tressé. Les griffes sont priées de patienter.' },
  jardin: { label: 'Petit jardin', price: 210, w: 5.6, d: 1.7, form: 'droit', mat: 'plat', desc: 'Des fleurs qu’on a enfin le droit de piétiner.' },
  galet: { label: 'Galet', price: 140, tints: 'galet', w: 2.6, d: 1.9, form: 'galet', mat: 'long', desc: 'Un caillou, mais moelleux. La nature progresse.' },
  cadre: { label: 'Grand cadre', price: 360, w: 6.5, d: 4.3, form: 'droit', mat: 'ras', desc: 'Une grande bordure rouille, pour encadrer ses siestes.' },
  halo: { label: 'Halo', price: 290, tints: 'halo', w: 4.4, d: 4.4, form: 'ovale', mat: 'sculpte', desc: 'Des arcs en creux, et toujours quelqu’un au milieu.' },
  galerie: { label: 'Galerie', price: 190, w: 5.8, d: 1.6, form: 'droit', mat: 'sisal', desc: 'Un long couloir de sisal, idéal pour le sprint de minuit.' },
  lune: { label: 'Demi-lune', price: 110, w: 2.8, d: 1.5, form: 'lune', mat: 'ras', desc: 'L’autre moitié est sûrement sous le canapé.' },
  vague: { label: 'Vague', price: 380, w: 6.4, d: 4.3, form: 'vague', mat: 'ras', desc: 'La mer à la maison, sans se mouiller les pattes.' },
  soleil: { label: 'Soleil', price: 230, w: 3.6, d: 3.6, form: 'soleil', mat: 'ras', desc: 'La tache de soleil parfaite : elle ne bouge jamais.' },
  dormeur: { label: 'Grand dormeur', price: 240, w: 3.6, d: 3, form: 'chat', mat: 'long', desc: 'Il dort déjà. Ne le réveille pas en marchant.' },
  patte: { label: 'Patte', price: 90, w: 1.9, d: 1.8, form: 'patte', mat: 'long', desc: 'Une empreinte géante. On ne veut pas voir la bête.' },
};
// c : la couleur du mur ; les motifs sont dessinés dans roomArt.js.
export const WALLS = {
  base: { label: 'Sauge uni', c: '#5F8A76', desc: 'Un vert doux et calme.' },
  vert: { label: 'Vert anglais', price: 120, c: '#3E6351', desc: 'Profond, comme une bibliothèque.' },
  bordeaux: { label: 'Bordeaux', price: 120, c: '#7D3F40', desc: 'Chaud et feutré.' },
  lambris: { label: 'Lambris', price: 200, c: '#5F8A76', desc: 'Des panneaux de bois en bas du mur.' },
  raye: { label: 'Papier rayé', price: 220, c: '#56806D', desc: 'De fines rayures claires.' },
  larges: { label: 'Grandes rayures', price: 240, c: '#D9B45A', desc: 'Moutarde et crème, très rétro.' },
  ocre: { label: 'Enduit ocre', price: 260, c: '#B98750', desc: 'Un mur chaulé, comme dans le Sud.' },
  boisclair: { label: 'Bois clair', price: 280, c: '#C9A479', desc: 'Des planches blondes, façon chalet.' },
  metro: { label: 'Carreaux de métro', price: 300, c: '#E4E0D6', desc: 'Du carrelage blanc et brillant.' },
  briques: { label: 'Briques', price: 320, c: '#A65A43', desc: 'Un vrai mur d’atelier.' },
  washi: { label: 'Papier washi', price: 320, c: '#CBBB97', desc: 'Un papier japonais aux fibres claires.' },
  beton: { label: 'Béton ciré', price: 340, c: '#9A9A94', desc: 'Gris, brut, très loft.' },
  fleuri: { label: 'Papier fleuri', price: 380, c: '#2F4F6E', desc: 'Des petites fleurs sur fond bleu.' },
  chats: { label: 'Papier à chats', price: 450, c: '#E5BFB6', desc: 'Des dizaines de petits chats.' },
  etoile: { label: 'Ciel étoilé', price: 600, c: '#1D2747', desc: 'La nuit, même en plein jour.' },
};
// Le paysage vu par la fenêtre (jour, crépuscule ou nuit selon l'heure du téléphone).
export const LANDS = {
  jardin: { label: 'Jardin japonais', desc: 'Un érable, une lanterne, du calme.' },
  foret: { label: 'Forêt', price: 50, desc: 'Des sapins à perte de vue.' },
  ferme: { label: 'Campagne', price: 50, desc: 'Des champs, une ferme, un moulin.' },
  montagne: { label: 'Montagnes', price: 50, desc: 'Des sommets et un aigle.' },
  mer: { label: 'Bord de mer', price: 50, desc: 'Des vagues et un voilier.' },
  chine: { label: 'Chine', price: 50, desc: 'Une pagode dans la brume.' },
  noel: { label: 'Village de Noël', price: 50, desc: 'Des toits sous la neige.' },
  ville: { label: 'Grande ville', price: 50, desc: 'Des tours qui s’allument le soir.' },
  paris: { label: 'Toits de Paris', price: 120, desc: 'Zinc, cheminées, et la tour au loin.' },
  neige: { label: 'Montagne enneigée', price: 120, desc: 'Un chalet sous la neige.' },
};

const NONE = { none: { label: 'Rien' } };
export const HATS = {
  ...NONE,
  bonnet: { label: 'Bonnet rouge', price: 180, wear: { hat: 'bonnet' }, desc: 'Un pompon et les oreilles au chaud.' },
  sapin: { label: 'Bonnet sapin', price: 180, wear: { hat: 'bonnet', hatC: '#3F6350' }, desc: 'Vert forêt, pour les balades.' },
  paille: { label: 'Chapeau de paille', price: 220, wear: { hat: 'paille' }, desc: 'Pour les siestes au soleil.' },
  beret: { label: 'Béret bleu', price: 240, wear: { hat: 'beret' }, desc: 'Il se sent très artiste.' },
  casquette: { label: 'Casquette', price: 160, wear: { hat: 'casquette', hatC: '#3B5079' }, desc: 'Les oreilles passent par deux trous.' },
  bob: { label: 'Bob de plage', price: 170, wear: { hat: 'bob', hatC: '#E3BE86' }, desc: 'Les oreilles bien pliées dessous.' },
  melon: { label: 'Chapeau melon', price: 320, wear: { hat: 'melon' }, desc: 'Très chic, avec deux trous pour les oreilles.' },
  hautforme: { label: 'Haut-de-forme', price: 520, rare: true, wear: { hat: 'hautforme' }, desc: 'Rare : pour les soirées de gala.' },
  // Gagnés avec les défis de discipline.
  bandeau: { label: 'Bandeau de sport', ch: 'sport', wear: { hat: 'bandeau', hatC: '#A8433A' }, desc: 'Le bandeau de ceux qui bougent.' },
  explorateur: { label: 'Chapeau d’explorateur', ch: 'docu', wear: { hat: 'paille', hatC: '#A89B6A', hatC2: '#4F5B3A' }, desc: 'Pour les esprits curieux.' },
  diplome: { label: 'Toque de diplômé', ch: 'learn', wear: { hat: 'diplome' }, desc: 'Six semaines à apprendre, bravo.' },
  artiste: { label: 'Béret clair de lune', ch: 'create', wear: { hat: 'beret', hatC: '#A9B4D6' }, desc: 'Pour ceux qui créent et montrent.' },
  fleurs: { label: 'Couronne de fleurs', ch: 'sabbath', wear: { hat: 'fleurs' }, desc: 'Cueillie un jour sans écran.' },
  couronne: { label: 'Couronne d’or', ch: 'lock75', wear: { hat: 'couronne' }, desc: 'La couronne des grandes victoires.' },
  // Les collections (coll et, chez Boss, part : collections.js) : ici, et au bout de chaque rayon.
  homburg: { coll: 'boss', part: 'conseil', label: 'Homburg gris perle', price: 380, wear: { hat: 'homburg', hatC: '#B4B7BA', hatC2: '#22212A' }, desc: 'Un coup de patte au bord, et la réunion commence.' },
  fedora: { coll: 'boss', part: 'soir', label: 'Fedora de nuit', price: 400, wear: { hat: 'fedora', hatC: '#26242B', hatC2: '#8A1233' }, desc: 'Le bord baissé, le mystère entier.' },
  bibi: { coll: 'boss', part: 'soir', label: 'Bibi à voilette', price: 340, wear: { hat: 'bibi', hatC: '#26242B', hatC2: '#8A1233' }, desc: 'Un peu de mystère, juste au-dessus des yeux.' },
  detective: { coll: 'boss', part: 'manoir', label: 'Casquette de détective', price: 340, wear: { hat: 'detective', hatC: '#EBDFC6', hatC2: '#6A4A30' }, desc: 'Il enquête sur la gamelle vide.' },
  cloche: { coll: 'boss', part: 'manoir', label: 'Chapeau cloche', price: 300, wear: { hat: 'cloche', hatC: '#5E2C48', hatC2: '#D9A95A' }, desc: 'Assorti au thé, et aux bonnes manières.' },
  canotier: { coll: 'boss', part: 'riviera', label: 'Canotier', price: 300, wear: { hat: 'canotier', hatC: '#E2BF7C', hatC2: '#1E4F7C' }, desc: 'Penché juste ce qu’il faut.' },
  capeline: { coll: 'boss', part: 'riviera', label: 'Capeline', price: 340, wear: { hat: 'capeline', hatC: '#E7CB92', hatC2: '#1E3F6B' }, desc: 'De l’ombre pour lui, et pour deux amis.' },
  casque: { coll: 'skater', label: 'Casque de skate', price: 80, wear: { hat: 'casque', hatC: '#34333A', hatC2: '#C6E24C' }, desc: 'Obligatoire pour sauter du canapé.' },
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
  bandana: { label: 'Foulard rouge', price: 130, wear: { kerchief: '#A8433A' }, desc: 'Noué autour du cou, à pois blancs.' },
  bandanableu: { label: 'Foulard bleu', price: 130, wear: { kerchief: '#3B5079' }, desc: 'Un foulard de cow-boy tranquille.' },
  cravate: { coll: 'boss', part: 'conseil', label: 'Cravate de soie', price: 180, wear: { tie: '#6A1B29', tie2: '#D9B05A' }, desc: 'Bien droite. Enfin, jusqu’à la sieste.' },
  perles: { coll: 'boss', part: 'conseil', label: 'Collier de perles', price: 260, wear: { pearls: '#F3ECDD' }, desc: 'Trois rangs, et pas un de travers.' },
  soie: { coll: 'boss', part: 'soir', label: 'Écharpe de soie', price: 220, wear: { silk: '#EFE6D2' }, desc: 'Aucune chaleur, beaucoup d’allure.' },
  riviere: { coll: 'boss', part: 'soir', label: 'Rivière de cristal', price: 420, wear: { gems: '#DDE9F6' }, desc: 'On l’aperçoit avant de voir le chat.' },
  lavalliere: { coll: 'boss', part: 'manoir', label: 'Lavallière cachemire', price: 200, wear: { cravat: '#5A2843', cravat2: '#D9B05A' }, desc: 'Nouée en trois secondes, répétée une heure.' },
  audio: { coll: 'skater', label: 'Casque audio', price: 80, wear: { phones: '#E4472F', phones2: '#2D2C31' }, desc: 'Aucune musique. Juste pour ne pas répondre.' },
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
  tshirt: { label: 'T-shirt blanc', price: 120, wear: { top: 'tshirt', topC: '#F1EEE6' }, desc: 'Le basique, tout doux.' },
  mariniere: { label: 'T-shirt rayé', price: 150, wear: { top: 'tshirt', topC: '#F1EEE6', topC2: '#33496E' }, desc: 'Des rayures bleues de marin.' },
  tshirtjaune: { label: 'T-shirt soleil', price: 130, wear: { top: 'tshirt', topC: '#E8B62E' }, desc: 'Jaune comme un matin d’été.' },
  chemise: { label: 'Chemise ciel', price: 200, wear: { top: 'chemise', topC: '#BCD3E6' }, desc: 'Boutonnée jusqu’en haut.' },
  bucheron: { label: 'Chemise à carreaux', price: 230, wear: { top: 'chemise', topC: '#A8433A', topC2: '#2A2230', motif: 'carreaux' }, desc: 'Pour couper du bois (ou dormir).' },
  veste: { label: 'Veste en jean', price: 320, wear: { top: 'veste', topC: '#4F6F96', topC2: '#F1EEE6' }, desc: 'Délavée juste comme il faut.' },
  costume: { label: 'Veste de costume', price: 480, wear: { top: 'costume', topC: '#2E3440', topC2: '#A8433A' }, desc: 'Avec la cravate, pour les grands rendez-vous.' },
  smoking: { label: 'Smoking', price: 900, rare: true, wear: { top: 'costume', topC: '#1E1E24', topC2: '#1E1E24' }, desc: 'Rare : noir de jais, nœud noir.' },
  croisee: { coll: 'boss', part: 'conseil', label: 'Veste croisée rayée', price: 560, wear: { top: 'croisee', topC: '#223054', topC2: '#E6E2D8' }, desc: 'Six boutons, deux rangées, zéro négociation.' },
  gilet: { coll: 'boss', part: 'conseil', label: 'Gilet de banquier', price: 340, wear: { top: 'gilet', topC: '#4B4F5A', topC2: '#D8D4C8' }, desc: 'Manches retroussées : l’affaire est sérieuse.' },
  tailleur: { coll: 'boss', part: 'conseil', skirt: true, label: 'Robe-tailleur', price: 560, wear: { top: 'tailleur', topC: '#6A1B29', topC2: '#F2EBDC' }, desc: 'La jupe tourne, les dossiers suivent.' },
  velours: { coll: 'boss', part: 'soir', label: 'Veste en velours rubis', price: 720, rare: true, wear: { top: 'velours', topC: '#8A1233', topC2: '#201E25' }, desc: 'Rare : si douce qu’on en oublie d’applaudir.' },
  bal: { coll: 'boss', part: 'soir', skirt: true, label: 'Robe de bal', price: 860, rare: true, wear: { top: 'bal', topC: '#26232C', topC2: '#8A1233' }, desc: 'Rare : elle valse encore quand il s’arrête.' },
  tweed: { coll: 'boss', part: 'manoir', label: 'Veste de tweed ceinturée', price: 540, wear: { top: 'tweed', topC: '#66713F', topC2: '#7A4A2A' }, desc: 'Sent le feu de bois et le biscuit.' },
  blazer: { coll: 'boss', part: 'riviera', label: 'Blazer ivoire', price: 540, wear: { top: 'blazer', topC: '#F3ECDA', topC2: '#1E4F7C' }, desc: 'Interdit de manger du poisson avec.' },
  pois: { coll: 'boss', part: 'riviera', skirt: true, label: 'Robe à pois', price: 480, wear: { top: 'pois', topC: '#1E3F6B', topC2: '#F7F4EA' }, desc: 'On a compté les pois. Puis on a fait la sieste.' },
  xxl: { coll: 'skater', label: 'T-shirt XXL', price: 110, wear: { top: 'xxl', topC: '#2D2C31', topC2: '#F1E8D5' }, desc: 'Il y a de la place pour un deuxième chat.' },
  bowling: { coll: 'skater', label: 'Chemise de bowling', price: 120, wear: { top: 'bowling', topC: '#D9452F', topC2: '#F1E8D5' }, desc: 'Zéro strike. Cent points de style.' },
  mini: { coll: 'skater', label: 'Mini t-shirt', price: 90, wear: { top: 'mini', topC: '#F3EADA', topC2: '#E4472F' }, desc: 'Rétréci au lavage. C’est ce qu’on dit.' },
  capuche: { coll: 'skater', label: 'Sweat à capuche', price: 140, wear: { top: 'capuche', topC: '#A9C545', topC2: '#F1E8D5' }, desc: 'La capuche dans le dos, les soucis aussi.' },
};
export const LEGS = {
  ...NONE,
  jean: { label: 'Jean', price: 200, wear: { legs: 'long', legsC: '#4F6F96' }, desc: 'Un jean bleu qui suit chaque pas.' },
  pantalon: { label: 'Pantalon gris', price: 220, wear: { legs: 'long', legsC: '#5F646E' }, desc: 'Va avec la veste de costume.' },
  velours: { label: 'Pantalon velours', price: 240, wear: { legs: 'long', legsC: '#A8634A' }, desc: 'Côtelé, couleur noisette.' },
  short: { label: 'Short beige', price: 140, wear: { legs: 'short', legsC: '#D8C7A0' }, desc: 'Pour les jours de soleil.' },
  shortbleu: { label: 'Short de bain', price: 150, wear: { legs: 'short', legsC: '#4E8FB0' }, desc: 'Prêt pour la plage.' },
  raye: { coll: 'boss', part: 'conseil', label: 'Pantalon rayé', price: 260, wear: { legs: 'long', cut: 'craie', legsC: '#223054', legsC2: '#E6E2D8' }, desc: 'Le pli est impeccable. Le budget aussi.' },
  galon: { coll: 'boss', part: 'soir', label: 'Pantalon à galon', price: 280, wear: { legs: 'long', cut: 'galon', legsC: '#26242B', legsC2: '#4A4653' }, desc: 'Un trait de satin, et la nuit commence.' },
  knickers: { coll: 'boss', part: 'manoir', label: 'Knickers de campagne', price: 320, wear: { legs: 'knickers', legsC: '#8E6B45', legsC2: '#66713F' }, desc: 'Bouffants : un biscuit tient dans chaque jambe.' },
  plissee: { coll: 'boss', part: 'manoir', skirt: true, label: 'Jupe plissée écossaise', price: 300, wear: { legs: 'jupe', legsC: '#3F5138', legsC2: '#8E2F3C' }, desc: 'Elle compte ses plis. Jamais ses goûters.' },
  blanc: { coll: 'boss', part: 'riviera', label: 'Pantalon blanc', price: 240, wear: { legs: 'long', cut: 'pli', legsC: '#F4F2EA', legsC2: '#D8D4C6' }, desc: 'Propre. Pour l’instant.' },
  baggy: { coll: 'skater', label: 'Jean baggy', price: 140, wear: { legs: 'long', cut: 'baggy', legsC: '#7292B6', legsC2: '#E3C48A' }, desc: 'Chaque jambe peut cacher une souris.' },
  travail: { coll: 'skater', label: 'Pantalon de travail', price: 120, wear: { legs: 'long', cut: 'travail', legsC: '#CBB68C', legsC2: '#5A4632' }, desc: 'Genoux renforcés, pour siestes de choc.' },
  parachute: { coll: 'skater', label: 'Pantalon parachute', price: 150, wear: { legs: 'long', cut: 'parachute', legsC: '#8E8F8E', legsC2: '#C6E24C' }, desc: 'Pour sauter du lit et atterrir en douceur.' },
  shortlong: { coll: 'skater', label: 'Short long en jean', price: 120, wear: { legs: 'short', cut: 'bermuda', legsC: '#4B4B52', legsC2: '#D9D4C6' }, desc: 'Un short qui rêve d’être un jean.' },
};
export const FEET = {
  ...NONE,
  baskets: { label: 'Baskets rouges', price: 180, wear: { feet: 'baskets', feetC: '#A8433A', feetC2: '#F1EEE6' }, desc: 'Lacées, semelle blanche.' },
  basketsbleues: { label: 'Baskets bleues', price: 180, wear: { feet: 'baskets', feetC: '#3B5079', feetC2: '#F1EEE6' }, desc: 'Pour courir après les souris.' },
  bottes: { label: 'Bottes de pluie', price: 200, wear: { feet: 'bottes', feetC: '#E8B62E' }, desc: 'Les flaques ne font plus peur.' },
  bottescuir: { label: 'Bottes en cuir', price: 280, wear: { feet: 'bottes', feetC: '#6E4A33' }, desc: 'Solides, pour les longues balades.' },
  chaussons: { label: 'Chaussons', price: 120, wear: { feet: 'pattes', feetC: '#D9A5A0' }, desc: 'Tout doux, pour la maison.' },
  boucles: { coll: 'boss', part: 'conseil', label: 'Souliers à double boucle', price: 340, wear: { feet: 'boucles', feetC: '#6A1B29' }, desc: 'On l’entend arriver. C’est fait exprès.' },
  babies: { coll: 'boss', part: 'conseil', label: 'Babies vernies', price: 320, wear: { feet: 'babies', feetC: '#26242B' }, desc: 'Clic, clac : la direction arrive.' },
  escarpins: { coll: 'boss', part: 'soir', label: 'Escarpins vernis', price: 360, wear: { feet: 'escarpins', feetC: '#1E1D23' }, desc: 'On se voit dedans. Il adore.' },
  brogues: { coll: 'boss', part: 'manoir', label: 'Brogues châtaigne', price: 320, wear: { feet: 'brogues', feetC: '#8A4E2B' }, desc: 'Plein de petits trous, tous exprès.' },
  bottines: { coll: 'boss', part: 'manoir', label: 'Bottines à boutons', price: 340, wear: { feet: 'bottines', feetC: '#5A3324', feetC2: '#E3D2B0' }, desc: 'Dix boutons : il faut partir en avance.' },
  bicolores: { coll: 'boss', part: 'riviera', label: 'Souliers bicolores', price: 360, wear: { feet: 'bicolores', feetC: '#9C5828', feetC2: '#F5F0E4' }, desc: 'Il n’a pas su choisir. Il a eu raison.' },
  skate: { coll: 'skater', label: 'Chaussures de skate', price: 140, wear: { feet: 'skate', feetC: '#3B393E', feetC2: '#C6E24C' }, desc: 'Deux coussins avec des lacets.' },
  plateforme: { coll: 'skater', label: 'Montantes à plateforme', price: 150, wear: { feet: 'plateforme', feetC: '#D9452F', feetC2: '#F1E8D5' }, desc: 'Quatre centimètres de confiance en plus.' },
};
export const BAGS = {
  ...NONE,
  sacoche: { label: 'Sacoche', price: 220, wear: { bag: 'sacoche', bagC: '#8A5A3A' }, desc: 'En bandoulière, pour les croquettes.' },
  dos: { label: 'Sac à dos', price: 260, wear: { bag: 'dos', bagC: '#4F7A63' }, desc: 'Prêt pour l’aventure.' },
  tote: { label: 'Sac en toile', price: 150, wear: { bag: 'tote', bagC: '#E8DCC6' }, desc: 'Avec un petit cœur rouge.' },
  mallette: { coll: 'boss', part: 'conseil', label: 'Mallette de direction', price: 460, wear: { bag: 'mallette', bagC: '#2B2725' }, desc: 'Top secret : trois croquettes et un stylo.' },
  minaudiere: { coll: 'boss', part: 'soir', label: 'Minaudière dorée', price: 380, wear: { bag: 'minaudiere', bagC: '#E0BE6C' }, desc: 'On y range un secret, ou une croquette.' },
  docteur: { coll: 'boss', part: 'manoir', label: 'Sac de docteur', price: 420, wear: { bag: 'docteur', bagC: '#BA8450' }, desc: 'Il soigne surtout les petits creux.' },
  panier: { coll: 'boss', part: 'riviera', label: 'Panier du marché', price: 240, wear: { bag: 'panier', bagC: '#D3A45E', bagC2: '#B3363C' }, desc: 'Un citron, du pain, et rien pour les mouettes.' },
  sardines: { coll: 'skater', label: 'Sac boîte de sardines', price: 120, wear: { bag: 'sardines', bagC: '#C3CAD0', bagC2: '#E4472F' }, desc: 'Vide. On a vérifié deux fois.' },
  planche: { coll: 'skater', label: 'Planche de skate', price: 180, wear: { bag: 'planche', bagC: '#E4472F', bagC2: '#F1E8D5' }, desc: 'Elle connaît le chemin de la gamelle.' },
};
// Les costumes entiers : ils remplacent tout le reste de la tenue tant qu'ils sont portés (voir draw.js, SUITS).
export const SUITS = {
  ...NONE,
  abeille: { label: 'Costume d’abeille', price: 600, wear: { suit: 'abeille' }, desc: 'Rayé, avec des ailes et des antennes.' },
  grenouille: { label: 'Costume de grenouille', price: 600, wear: { suit: 'grenouille' }, desc: 'Une capuche avec de gros yeux.' },
  dinosaure: { label: 'Costume de dinosaure', price: 700, wear: { suit: 'dinosaure' }, desc: 'Des piques sur la tête et la queue.' },
  chevalier: { label: 'Armure de chevalier', price: 800, wear: { suit: 'chevalier' }, desc: 'Un heaume, un plumet et du courage.' },
  licorne: { label: 'Pyjama licorne', price: 750, wear: { suit: 'licorne' }, desc: 'Une corne dorée et une crinière arc-en-ciel.' },
  astronaute: { label: 'Combinaison d’astronaute', price: 1200, rare: true, wear: { suit: 'astronaute' }, desc: 'Rare : le casque, le sac et tout le reste.' },
  opera: { coll: 'boss', part: 'costumes', label: 'Nuit à l’Opéra', price: 1400, rare: true, wear: { suit: 'opera' }, desc: 'Rare : la cape, les gants blancs et les bravos.' },
  capitaine: { coll: 'boss', part: 'costumes', label: 'Commandant de yacht', price: 1000, wear: { suit: 'capitaine' }, desc: 'Il a le pied marin et horreur de l’eau.' },
  palace: { coll: 'boss', part: 'costumes', label: 'Robe de chambre de palace', price: 850, wear: { suit: 'palace' }, desc: 'Ne pas déranger avant midi.' },
  folles: { coll: 'boss', part: 'costumes', skirt: true, label: 'Années folles', price: 1100, wear: { suit: 'folles' }, desc: 'Une danse, mille franges, zéro faux pas.' },
  // Offerts au chat qui atteint cette étape, une fois pour toutes (boss.js giveDue) : ils ne se vendent jamais.
  miniboss: { coll: 'boss', part: 'miniboss', label: 'L’habit du Mini-boss', stage: 6, wear: { suit: 'miniboss' }, desc: 'Ça ne s’achète pas. Ça se mérite.' },
  minirobe: { coll: 'boss', part: 'miniboss', skirt: true, label: 'La robe du Mini-boss', stage: 6, wear: { suit: 'minirobe' }, desc: 'La même étoffe, et le monde tourne autour.' },
};
export const GLASSES = {
  ...NONE,
  laiton: { label: 'Lunettes en laiton', price: 200, wear: { glasses: '#C9A66B' }, desc: 'Fines, rondes, un peu savantes.' },
  noires: { label: 'Lunettes noires', price: 200, wear: { glasses: '#3A3A40' }, desc: 'Un air très sérieux.' },
  aube: { label: 'Lunettes de l’aube', ch: 'nophone', wear: { glasses: '#E8A07A' }, desc: 'La couleur du matin sans écran.' },
  ecaille: { coll: 'boss', part: 'conseil', label: 'Lunettes d’écaille', price: 260, wear: { glasses: '#7A4522', frame: 'ecaille' }, desc: 'Pour lire les toutes petites lignes.' },
  monocle: { coll: 'boss', part: 'soir', label: 'Monocle doré', price: 300, wear: { glasses: '#D9B05A', frame: 'monocle' }, desc: 'Pour étudier le menu de très près.' },
  aviateur: { coll: 'boss', part: 'riviera', label: 'Lunettes d’aviateur', price: 280, wear: { glasses: '#D9B05A', frame: 'aviateur' }, desc: 'Le soleil n’a qu’à bien se tenir.' },
  papillon: { coll: 'boss', part: 'riviera', label: 'Lunettes papillon', price: 260, wear: { glasses: '#B3363C', frame: 'papillon' }, desc: 'Pour être reconnu sans être dérangé.' },
};

// Les rayons. place : un meuble qui se pose dans une zone ; obj : sur un meuble ; sinon il remplace le précédent.
export const AISLES = [
  { id: 'home', label: 'Appartement', cats: [
    { id: 'bed', label: 'Lits', items: BEDS, place: true },
    { id: 'sofa', label: 'Canapés', items: SOFAS, place: true },
    { id: 'table', label: 'Tables', items: TABLES, place: true },
    { id: 'store', label: 'Commodes', items: STORES, place: true },
    { id: 'floor', label: 'Pour le chat', items: FURNITURE, place: true },
    { id: 'obj', label: 'Objets', items: THINGS, top: true },
    { id: 'sol', label: 'Déco au sol', items: GROUND, place: true },
    { id: 'mur', label: 'Déco murale', items: HANGINGS, top: true },
    { id: 'board', label: 'Tableau de tâches', items: BOARDS, top: true },
    { id: 'duvet', label: 'Linge de lit', items: DUVETS, base: 'bleu' },
    { id: 'rug', label: 'Tapis', items: RUGS, base: 'damier' },
    { id: 'wall', label: 'Murs', items: WALLS, base: 'base' },
    { id: 'land', label: 'Paysages', items: LANDS, base: 'jardin' },
  ] },
  { id: 'cat', label: 'Chat', cats: [
    { id: 'hat', label: 'Tête', items: HATS, base: 'none' },
    { id: 'top', label: 'Haut', items: TOPS, base: 'none' },
    { id: 'legs', label: 'Bas', items: LEGS, base: 'none' },
    { id: 'feet', label: 'Pieds', items: FEET, base: 'none' },
    { id: 'neck', label: 'Cou', items: NECKS, base: 'none' },
    { id: 'glasses', label: 'Lunettes', items: GLASSES, base: 'none' },
    { id: 'bag', label: 'Sacs', items: BAGS, base: 'none' },
    { id: 'suit', label: 'Costumes', items: SUITS, base: 'none' },
  ] },
];
const CATS = AISLES.flatMap((a) => a.cats);
export const catById = (id) => CATS.find((c) => c.id === id);
// L'article d'un identifiant « catégorie:clé », ou null.
export function itemOf(id) {
  const [c, k] = String(id).split(':'), cat = catById(c);
  return cat && Object.hasOwn(cat.items, k) ? { id, cat, k, ...cat.items[k] } : null;
}
// Les mesures d'un meuble, pour places.js.
export const specOf = (id) => { const it = itemOf(id); return it && it.cat.place ? { cat: it.cat.id, w: it.w, d: it.d, tall: !!it.tall } : null; };
// Ce qui porte des objets.
export const holds = (id) => /^(table|store):/.test(id || '');
// La couleur d'un meuble : celle choisie, sinon la première.
export function tintOf(home, id) {
  const it = itemOf(id);
  if (!it || !it.tints) return null;
  const set = TINTS[it.tints], k = (home.tint || {})[id];
  return (set[k] || Object.values(set)[0]).c;
}

// Offert à tous : ni un prix, ni un défi à gagner (ch), ni un cadeau d’étape (stage).
export const isFree = (it) => !it.price && !it.ch && !it.stage;
export const hasItem = (S, id) => { const it = itemOf(id); return !!it && (isFree(it) || !!(S.lib && S.lib.own && S.lib.own[id])); };

// Une seule jupe à la fois (skirt) : une robe et la jupe plissée ne se portent pas ensemble. set : { top, legs, … } ; c : le rayon
// qu'on vient de choisir. Rend celui qu'il faut vider, ou null.
const skirted = (set, c) => { const it = set[c] && itemOf(c + ':' + set[c]); return !!(it && it.skirt); };
export const undressed = (set, c) => { const o = { top: 'legs', legs: 'top' }[c]; return o && skirted(set, c) && skirted(set, o) ? o : null; };

// Ce qui est installé et porté, complété et nettoyé : un article inconnu, pas possédé ou mal placé est ignoré.
export function homeOf(S) {
  const lib = S.lib || {}, set = lib.set || {}, room = lib.room || PLACES.appart.start, out = { at: {}, on: {}, win: BAYS[room.win] ? room.win : 'c', tint: { ...(lib.tint || {}) } };
  CATS.forEach((c) => { if (!c.place && !c.top) out[c.id] = set[c.id] && hasItem(S, c.id + ':' + set[c.id]) ? set[c.id] : c.base; });
  const seen = new Set(), feet = [];
  // les anciennes zones d'abord (dans leur ordre), puis les places libres ; deux meubles ne se chevauchent jamais
  const keys = Object.keys(room.at || {}).filter((z) => ZONES[z] || parseKey(z)).sort((a, b) => (ZONES[b] ? 1 : 0) - (ZONES[a] ? 1 : 0) || Object.keys(ZONES).indexOf(a) - Object.keys(ZONES).indexOf(b));
  keys.forEach((z) => {
    const id = room.at[z], sp = specOf(id);
    if (!id || seen.has(id) || !hasItem(S, id) || !fits(sp, z, out.win)) return;
    const fp = footprint(z, sp);
    if (feet.some((g) => overlap(g, fp))) return;
    out.at[z] = id; seen.add(id); feet.push(fp);
  });
  Object.keys(out.at).forEach((z) => {
    const id = (room.on || {})[z];
    if (holds(out.at[z]) && id && !seen.has(id) && hasItem(S, id) && itemOf(id).cat.top) { out.on[z] = id; seen.add(id); }
  });
  return out;
}
// Les zones où l'article peut aller (meuble), ou les meubles qui peuvent le porter (objet).
export function spotsFor(home, id) {
  const it = itemOf(id);
  if (!it) return [];
  if (it.cat.top) return Object.keys(home.at).filter((z) => holds(home.at[z]));
  if (!it.cat.place) return [];
  const here = Object.keys(home.at).filter((z) => home.at[z] === id && !ZONES[z]); // sa place libre actuelle
  return [...here, ...Object.keys(ZONES).filter((z) => fits(specOf(id), z, home.win))];
}
// Ce qu'un meuble posé à cette place chevaucherait : [clé, id].
export function clashes(home, id, spot) {
  const sp = specOf(id);
  if (!sp) return [];
  const fp = footprint(spot, sp);
  return Object.entries(home.at).filter(([z, o]) => o !== id && overlap(footprint(z, specOf(o)), fp));
}
// Le placement en deux temps (sans glisser) : quelques places libres bien réparties, une près de chaque coin
// de la pièce d'origine ; jamais deux places trop proches, jamais celle où il est déjà.
export function freeSpots(home, id) {
  const sp = specOf(id), out = [], mid = (k) => { const f = footprint(k, sp); return [(f[0] + f[1]) / 2, (f[2] + f[3]) / 2]; };
  if (!sp) return out;
  const here = Object.keys(home.at).find((z) => home.at[z] === id);
  for (const z of Object.values(ZONES)) {
    if (z.only && !z.only.includes(sp.cat)) continue;
    const { spot } = dropSpot(home, id, (z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2);
    if (!spot || spot === here) continue;
    const [a, b] = mid(spot);
    if (here) { const [c, d] = mid(here); if (Math.hypot(a - c, b - d) < 1.2) continue; }
    if (out.some((k) => { const [c, d] = mid(k); return Math.hypot(a - c, b - d) < 2.4; })) continue;
    out.push(spot);
  }
  return out;
}
// Le glisser : où le meuble se pose si on le lâche avec son centre en (x, z) au sol.
// { spot, why } — spot : la place libre la plus proche (null si aucune) ; why : pourquoi il n'est pas pile là.
export function dropSpot(home, id, x, z) {
  const sp = specOf(id);
  if (!sp) return { spot: null, why: null };
  const want = placeFor(sp, x, z);
  let why = null;
  for (const k of around(want, sp)) {
    if (!fits(sp, k, home.win)) { if (k === want && hidesWindow(k, sp, home.win)) why = 'window'; continue; }
    if (clashes(home, id, k).length) { if (k === want) why = 'taken'; continue; }
    return { spot: k, why: k === want ? null : why || 'taken' };
  }
  return { spot: null, why: why || 'full' };
}
// Le même logement, avec un article en plus à l'essai (rien n'est enregistré). Ce qui occupait la place est rangé.
export function tryHome(home, id, spot, tint) {
  const it = itemOf(id);
  if (!it) return home;
  const out = { ...home, at: { ...home.at }, on: { ...home.on }, tint: { ...home.tint } };
  if (tint) out.tint[id] = tint;
  if (!it.cat.place && !it.cat.top) { out[it.cat.id] = it.k; return out; }
  if (!spot) return out;
  const key = it.cat.top ? 'on' : 'at';
  if (key === 'at') { // ce qui serait dessous est rangé, avec ce qu'il porte ; ce qu'il portait le suit
    clashes(out, id, spot).forEach(([z]) => { delete out.at[z]; delete out.on[z]; });
    const old = Object.keys(out.at).find((z) => out.at[z] === id), ob = old && out.on[old];
    if (old) { delete out.at[old]; delete out.on[old]; }
    out.at[spot] = id;
    if (ob) out.on[spot] = ob;
    return out;
  }
  Object.keys(out.on).forEach((z) => { if (out.on[z] === id) delete out.on[z]; });
  out.on[spot] = id;
  return out;
}
// Où proposer l'article : là où il est déjà, sinon la première place libre, sinon la première possible.
export function bestSpot(home, id) {
  const ok = spotsFor(home, id), key = itemOf(id) && itemOf(id).cat.top ? 'on' : 'at';
  return ok.find((z) => home[key][z] === id) || ok.find((z) => !home[key][z]) || ok[0] || null;
}
// Les vêtements, tels que draw.js les attend.
// Un costume entier remplace toutes les autres parties de la tenue.
export const WEAR_PARTS = ['hat', 'top', 'legs', 'feet', 'neck', 'glasses', 'bag'];
export const wearOf = (home) => (home.suit && home.suit !== 'none' && SUITS[home.suit] ? { ...SUITS[home.suit].wear } : Object.assign({}, ...WEAR_PARTS.map((c) => (catById(c).items[home[c]] || {}).wear)));

// ---- Actions (sur la copie reçue de update) ----
const libOf = (s) => {
  s.lib = s.lib || {};
  for (const k of ['own', 'set', 'tint']) s.lib[k] = s.lib[k] || {};
  const r = s.lib.room = s.lib.room || JSON.parse(JSON.stringify(PLACES.appart.start));
  r.at = r.at || {}; r.on = r.on || {}; r.win = r.win || 'c';
  return s.lib;
};
// Installe un article possédé. spot : la zone (meuble) ou le meuble qui le porte (objet).
// Ce qui s'y trouvait est rangé, avec ce qui était posé dessus.
export function install(s, id, spot) {
  const it = itemOf(id);
  if (!it || !hasItem(s, id)) return false;
  const l = libOf(s), r = l.room;
  if (!it.cat.place && !it.cat.top) {
    if (it.k === it.cat.base) delete l.set[it.cat.id]; else l.set[it.cat.id] = it.k;
    if (WEAR_PARTS.includes(it.cat.id) && it.k !== 'none') delete l.set.suit; // s'habiller pièce par pièce ôte le costume
    const o = undressed(l.set, it.cat.id); if (o) delete l.set[o];
    return true;
  }
  const home = homeOf(s);
  if (!spotsFor(home, id).includes(spot) && !(it.cat.place && parseKey(spot) && fits(specOf(id), spot, home.win))) return false;
  if (it.cat.top) { putAway(s, id); r.on[spot] = id; return true; }
  const next = tryHome(home, id, spot); // le meuble emporte ce qu'il porte ; ce qui serait dessous est rangé
  r.at = { ...next.at }; r.on = { ...next.on };
  return true;
}
// Le glisser, au relâchement : le meuble va à la place libre la plus proche. Renvoie la place prise, ou null.
export function moveTo(s, id, x, z) {
  const { spot } = dropSpot(homeOf(s), id, x, z);
  return spot && install(s, id, spot) ? spot : null;
}
// Range un article posé : il reste à toi. Un meuble rangé range aussi ce qu'il portait.
export function putAway(s, id) {
  const r = libOf(s).room;
  for (const key of ['at', 'on']) Object.keys(r[key]).forEach((z) => { if (r[key][z] === id) { delete r[key][z]; if (key === 'at') delete r.on[z]; } });
}
// La couleur choisie pour un meuble.
export function setTint(s, id, k) {
  const it = itemOf(id);
  if (!it || !it.tints || !TINTS[it.tints][k]) return false;
  libOf(s).tint[id] = k;
  return true;
}
// Déplace la fenêtre dans une autre travée, si aucun meuble haut ne la cache.
export function canMoveWindow(home, bay) {
  return !!BAYS[bay] && !Object.entries(home.at).some(([z, id]) => hidesWindow(z, specOf(id), bay));
}
export function moveWindow(s, bay) {
  if (!canMoveWindow(homeOf(s), bay)) return false;
  libOf(s).room.win = bay;
  return true;
}

// ---- Reprise des achats d'avant ----
// 1. Le bonsaï : ce qui n'a plus de place est remboursé au prix payé ; les récompenses de défis
//    (sans prix) sont échangées contre un vêtement du même défi.
// 2. La pièce libre : les meubles fixes d'avant (canapé, table, commode) sont offerts et restent à leur place ;
//    les couleurs de canapé deviennent gratuites (remboursées), les couettes deviennent du linge de lit,
//    et trois objets du bonsaï quittent la boutique (remboursés).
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
// La pièce libre : ce qui est remboursé, et les couettes qui changent de rayon.
export const REFUND2 = { 'sofa:ocre': 240, 'sofa:emeraude': 260, 'sofa:marine': 260, 'sofa:creme': 320, 'obj:sablier': 150, 'obj:bougie': 140, 'obj:theiere': 200 };
const OLD_BEDS = ['lin', 'sauge', 'carreaux', 'etoiles'];
// Les anciennes places : où va ce qui y était posé.
const OLD_SPOT = { table: ['on', 'centre'], commode: ['on', 'mur-d'], fenetre: ['at', 'fond-g'], gauche: ['at', 'coin-g'], droite: ['at', 'coin-d'] };

// Faut-il reprendre quelque chose ? (sert à garder une copie des données d'avant)
export const needsMove = (s) => {
  const l = s && s.lib;
  if (!l) return !!(s && s.cat); // un chat sans achats : sa pièce d'avant devient la sienne
  return !l.room || Object.keys(l.own || {}).some((id) => id in REFUND || id in SWAP) || GONE.concat('obj').some((c) => (l.set || {})[c]);
};
const refund = (s, n, key) => {
  if (!n) return;
  s.coins = s.coins || { past: 0, spent: 0, thru: null };
  s.coins.spent = Math.max(0, (s.coins.spent || 0) - n);
  s.lib[key] = { n: ((s.lib[key] && !s.lib[key].seen && s.lib[key].n) || 0) + n };
};
export function moveHome(s) {
  if (!needsMove(s)) return s;
  const fresh = !s.lib || !s.lib.room, l = s.lib = s.lib || {};
  for (const k of ['own', 'set', 'tint']) l[k] = l[k] || {};
  // 1. le bonsaï
  let n = 0;
  Object.keys(l.own).forEach((id) => {
    if (id in REFUND) n += REFUND[id];
    else if (id in SWAP) l.own[SWAP[id]] = l.own[SWAP[id]] || l.own[id];
    else return;
    delete l.own[id];
  });
  if (l.set.obj && !(l.put && Object.values(l.put).includes('obj:' + l.set.obj))) { l.put = l.put || {}; if (!l.put.table) l.put.table = 'obj:' + l.set.obj; }
  GONE.concat('obj').forEach((c) => delete l.set[c]);
  refund(s, n, 'back');
  if (!fresh) return s;
  // 2. la pièce libre : on reprend la pièce telle qu'elle était, meubles fixes compris
  const day = new Date().toISOString().slice(0, 10), room = { win: 'c', at: { 'mur-g': 'bed:bois', 'fond-d': 'sofa:velours', centre: 'table:basse', 'mur-d': 'store:classique' }, on: {} };
  for (const id of ['sofa:velours', 'table:basse', 'store:classique']) l.own[id] = l.own[id] || day;
  const sofa = l.set.sofa;
  if (sofa && TINTS.fabric[sofa]) l.tint['sofa:velours'] = sofa;
  delete l.set.sofa;
  OLD_BEDS.forEach((k) => { if (l.own['bed:' + k]) { l.own['duvet:' + k] = l.own['bed:' + k]; delete l.own['bed:' + k]; } });
  if (l.set.bed) { if (l.set.bed !== 'bleu') l.set.duvet = l.set.bed; delete l.set.bed; }
  let m = 0;
  Object.keys(REFUND2).forEach((id) => { if (l.own[id]) { m += REFUND2[id]; delete l.own[id]; } });
  Object.entries(l.put || {}).forEach(([spot, id]) => {
    const to = OLD_SPOT[spot];
    if (to && l.own[id] && !room[to[0]][to[1]]) room[to[0]][to[1]] = id;
  });
  delete l.put;
  l.room = room;
  refund(s, m, 'back2');
  return s;
}
