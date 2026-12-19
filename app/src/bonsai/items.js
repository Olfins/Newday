// Le catalogue de la boutique : feuillage, paysages de la fenêtre, pots, accessoires, sellettes, bibliothèque (bois et murs) et objets.
// Le premier objet de chaque catégorie (sans prix) est celui de base, offert.
// Module pur (sans React ni thème) : la pièce ne dépend pas du thème de l'app.

export const POTS = {
  terre: { label: 'Terre cuite', shape: 'rect', body: '#9A5B3C', dark: '#7A4630', rim: '#A9694A' },
  gres: { label: 'Grès brun', price: 120, shape: 'oval', body: '#5B4636', dark: '#45352A', rim: '#6A5442' },
  celadon: { label: 'Céladon émaillé', price: 220, shape: 'oval', body: '#8FB3A0', dark: '#6E9481', rim: '#A6C6B5', glaze: true },
  ardoise: { label: 'Ardoise', price: 260, shape: 'rect', body: '#3B3F44', dark: '#2B2E32', rim: '#4A4F55' },
  indigo: { label: 'Émail indigo', price: 320, shape: 'round', body: '#2E3F66', dark: '#22304F', rim: '#3B4E7A', glaze: true },
  craquele: { label: 'Crème craquelé', price: 400, shape: 'round', body: '#E3D8C2', dark: '#C9BCA2', rim: '#EEE6D6', crackle: true },
  laque: { label: 'Laque rouge', price: 280, shape: 'rect', body: '#9E2B25', dark: '#7A1F1B', rim: '#B8372F', glaze: true },
  turquoise: { label: 'Émail turquoise', price: 300, shape: 'oval', body: '#3E9C9A', dark: '#2E7A78', rim: '#55B3B0', glaze: true },
  porcelaine: { label: 'Porcelaine bleue', price: 360, shape: 'round', body: '#EEF0F2', dark: '#C9D0D8', rim: '#F7F8FA', band: '#2F4F8F', glaze: true },
  kintsugi: { label: 'Kintsugi doré', price: 480, shape: 'round', body: '#2A2A2E', dark: '#1C1C1F', rim: '#38383D', crackle: true, crack: '#D4AF37', glaze: true },
  // Pots spéciaux : pas à vendre, ils se gagnent en réussissant un défi de discipline (ch).
  zen: { label: 'Pierre zen', ch: 'medit', shape: 'rect', body: '#8C8A84', dark: '#6E6C67', rim: '#A3A19B', crackle: true },
  aube: { label: 'Émail de l’aube', ch: 'nophone', shape: 'round', body: '#E8A07A', dark: '#C27E5C', rim: '#F2B796', glaze: true },
  encre: { label: 'Encre et or', ch: 'read', shape: 'round', body: '#1F2A44', dark: '#151D30', rim: '#2B3858', band: '#D4AF37', glaze: true },
  cuivre: { label: 'Cuivre patiné', ch: 'sport', shape: 'oval', body: '#9C5A33', dark: '#7A4426', rim: '#5FA79A', glaze: true },
  lin: { label: 'Lin écru', ch: 'thanks', shape: 'rect', body: '#D8CBB0', dark: '#BBAE92', rim: '#E6DBC3' },
  jade: { label: 'Jade', ch: 'nocomplain', shape: 'oval', body: '#4E8C6A', dark: '#3A6D51', rim: '#62A07E', glaze: true },
  nuit: { label: 'Nuit étoilée', ch: 'people', shape: 'round', body: '#1B2240', dark: '#121830', rim: '#283158', band: '#E9E3C8', glaze: true },
  obsidienne: { label: 'Obsidienne', ch: 'learn', shape: 'oval', body: '#15161A', dark: '#0B0B0E', rim: '#2A2B31', glaze: true },
};

// Couleur du feuillage. main / shade / light : le feuillage en pleine santé.
// petals : ce qui tombe pendant un pomodoro (feuilles ou pétales).
export const LEAVES = {
  vert: { label: 'Vert pin', main: '#41703F', shade: '#2A4B2E', light: '#6A9654' },
  printemps: { label: 'Vert tendre', price: 150, main: '#6FA048', shade: '#4C7834', light: '#9CC56A' },
  bleu: { label: 'Genévrier bleu', price: 220, main: '#4F7F7A', shade: '#355B58', light: '#7FA9A2' },
  erable: { label: 'Érable rouge', price: 300, main: '#B2392E', shade: '#7E2620', light: '#D9624A' },
  ginkgo: { label: 'Ginkgo doré', price: 300, main: '#D4A12A', shade: '#A07A1C', light: '#EDC65A' },
  sakura: { label: 'Cerisier en fleur', price: 380, main: '#E9A6BC', shade: '#C27891', light: '#F7CFDB', petals: '#F4BCCD' },
  glycine: { label: 'Glycine', price: 380, main: '#9C86C9', shade: '#6F5C9E', light: '#C3B3E6' },
  givre: { label: 'Givre d’hiver', price: 450, main: '#C9D6DE', shade: '#93A6B3', light: '#EEF4F7', petals: '#FFFFFF' },
  // Feuillages spéciaux, gagnés avec les défis de discipline.
  aurore: { label: 'Aurore', ch: 'write', main: '#F08A5D', shade: '#C2563A', light: '#FFC08A', petals: '#FFD1B0' },
  glacier: { label: 'Glacier', ch: 'docu', main: '#7FC8E8', shade: '#4A93B5', light: '#BDE6F7', petals: '#E4F6FF' },
  lune: { label: 'Clair de lune', ch: 'create', main: '#A9B4D6', shade: '#6E7AA3', light: '#DCE3F7', petals: '#F2F5FF' },
  braise: { label: 'Braise', ch: 'fear', main: '#C4462B', shade: '#7E2A1A', light: '#F2994A', petals: '#FFB36B' },
  olivier: { label: 'Olivier', ch: 'kind', main: '#7E8F5E', shade: '#56653E', light: '#AAB98A' },
  pourpre: { label: 'Hêtre pourpre', ch: 'virtue', main: '#7A3354', shade: '#4F1F37', light: '#A65A7E' },
  saule: { label: 'Saule doré', ch: 'sabbath', main: '#B5BF55', shade: '#808A34', light: '#D9E07F' },
  or: { label: 'Feuillage d’or', ch: 'lock75', main: '#E6B422', shade: '#A97F12', light: '#FFD966', petals: '#F7D774' },
};

// Petites décorations autour de l'arbre : dans le pot ou sur la sellette.
export const DECOS = {
  none: { label: 'Rien' },
  galets: { label: 'Galets', price: 120 },
  champignons: { label: 'Champignons', price: 160 },
  fleurs: { label: 'Fleurs des champs', price: 180 },
  lanterne: { label: 'Lanterne de pierre', price: 260 },
  guirlande: { label: 'Guirlande lumineuse', price: 320 },
  chat: { label: 'Chat endormi', price: 350 },
};

// h : hauteur de la sellette (le pot est posé dessus). Toujours ≤ 46 : au-delà, l'arbre sort
// de la composition de la pièce et elle perd son charme.
export const STANDS = {
  table: { label: 'Plateau en bois', h: 34 },
  tranche: { label: 'Tranche de bois', price: 160, h: 26 },
  sellette: { label: 'Sellette basse', price: 220, h: 44 },
  pierre: { label: 'Socle en pierre', price: 280, h: 40 },
  marbre: { label: 'Socle de marbre', price: 450, h: 30 },
};

export const WOODS = {
  base: { label: 'Chêne clair' },
  noyer: { label: 'Noyer', price: 200, wood: '#5A3E2B', back: '#3A281C', edge: '#6E4D36' },
  acajou: { label: 'Acajou', price: 300, wood: '#6B3324', back: '#401E16', edge: '#82412F' },
  ebene: { label: 'Bois noirci', price: 380, wood: '#2B2420', back: '#181412', edge: '#3A312B' },
};

// Chaque mur a ses propres couleurs (color : le fond, color2 : le deuxième ton) et parfois un motif.
// Le thème de l'app ne les change pas.
export const WALLS = {
  base: { label: 'Mur uni', color: '#12241D', color2: '#0E1C17' },
  lambris: { label: 'Lambris', price: 200, color: '#12241D', color2: '#0E1C17', motif: 'lambris' },
  vert: { label: 'Vert anglais', price: 250, color: '#2F4A3E', color2: '#263D33' },
  bordeaux: { label: 'Bordeaux', price: 250, color: '#4A2226', color2: '#3C1B1F' },
  raye: { label: 'Papier rayé', price: 300, color: '#1F3029', color2: '#18261F', motif: 'stripes', stripe: '#2C4236' },
  ocre: { label: 'Enduit ocre', price: 280, color: '#7A5432', color2: '#684629', motif: 'ocre' },
  washi: { label: 'Papier washi', price: 320, color: '#BFAE8C', color2: '#A99877', motif: 'washi', light: true },
};

export const OBJECTS = {
  none: { label: 'Rien' },
  sablier: { label: 'Sablier', price: 150 },
  lampe: { label: 'Lampe de banquier', price: 180 },
  globe: { label: 'Globe terrestre', price: 220 },
  pendule: { label: 'Pendule', price: 260 },
  bougie: { label: 'Bougies', price: 140 },
  theiere: { label: 'Théière', price: 200 },
};

// Le paysage vu par la fenêtre de la pièce (jour, crépuscule ou nuit selon l'heure du téléphone).
export const LANDS = {
  jardin: { label: 'Jardin japonais' },
  foret: { label: 'Forêt', price: 50 },
  ferme: { label: 'Ferme', price: 50 },
  montagne: { label: 'Montagnes', price: 50 },
  mer: { label: 'Bord de mer', price: 50 },
  chine: { label: 'Chine', price: 50 },
  noel: { label: 'Village de Noël', price: 50 },
  ville: { label: 'Grande ville', price: 50 },
};

export const CATS = [
  { id: 'leaf', label: 'Feuillage', items: LEAVES, base: 'vert' },
  { id: 'land', label: 'Paysages', items: LANDS, base: 'jardin' },
  { id: 'pot', label: 'Pots', items: POTS, base: 'terre' },
  { id: 'deco', label: 'Accessoires', items: DECOS, base: 'none' },
  { id: 'stand', label: 'Sellettes', items: STANDS, base: 'table' },
  { id: 'wood', label: 'Bois', items: WOODS, base: 'base' },
  { id: 'wall', label: 'Murs', items: WALLS, base: 'base' },
  { id: 'obj', label: 'Objets', items: OBJECTS, base: 'none' },
];

// La phrase d'ambiance de chaque objet (affichée sur sa carte dans la boutique).
const DESC = {
  'leaf:vert': 'Le vert profond des vieux pins.',
  'leaf:printemps': 'Les jeunes pousses d’avril.',
  'leaf:bleu': 'Un vert givré, presque bleu.',
  'leaf:erable': 'Le rouge d’un automne à Kyoto.',
  'leaf:ginkgo': 'Des éventails d’or en novembre.',
  'leaf:sakura': 'Des pétales roses qui volent.',
  'leaf:glycine': 'Des grappes mauves et douces.',
  'leaf:givre': 'Le silence d’un matin d’hiver.',
  'leaf:aurore': 'Les couleurs du jour qui se lève.',
  'leaf:glacier': 'Un bleu de glace et de ciel.',
  'leaf:lune': 'Un feuillage pâle comme la lune.',
  'leaf:braise': 'Un feu qui couve dans les branches.',
  'leaf:olivier': 'Le gris-vert des collines du sud.',
  'leaf:pourpre': 'Un pourpre sombre et noble.',
  'leaf:saule': 'Le jaune tendre des berges.',
  'leaf:or': 'Le feuillage des grandes victoires.',
  'land:jardin': 'Mousse, lanterne et pont rouge.',
  'land:foret': 'Des pins à perte de vue.',
  'land:ferme': 'Des champs, une grange, le calme.',
  'land:montagne': 'Des sommets enneigés au loin.',
  'land:mer': 'Le bruit des vagues, l’horizon.',
  'land:chine': 'Des monts dans la brume.',
  'land:noel': 'Des toits sous la neige.',
  'land:ville': 'Les lumières de la ville la nuit.',
  'pot:terre': 'La terre cuite simple des débuts.',
  'pot:gres': 'Un grès brun, sobre et solide.',
  'pot:celadon': 'Un émail vert d’eau, très doux.',
  'pot:ardoise': 'Une pierre grise et mate.',
  'pot:indigo': 'Un bleu profond de teinturier.',
  'pot:craquele': 'Une crème fendillée par le feu.',
  'pot:laque': 'Un rouge laqué de temple.',
  'pot:turquoise': 'Un émail turquoise de bord de mer.',
  'pot:porcelaine': 'Blanc et bleu, d’une grande finesse.',
  'pot:kintsugi': 'Des fêlures réparées à l’or.',
  'pot:zen': 'Une pierre calme pour méditer.',
  'pot:aube': 'La couleur du matin sans écran.',
  'pot:encre': 'L’encre des pages lues, et l’or.',
  'pot:cuivre': 'Un cuivre patiné par l’effort.',
  'pot:lin': 'Un lin clair, pour dire merci.',
  'pot:jade': 'Le jade des jours sans plainte.',
  'pot:nuit': 'Une nuit étoilée entre amis.',
  'pot:obsidienne': 'Une pierre noire et polie.',
  'deco:galets': 'Quelques galets ronds et lisses.',
  'deco:champignons': 'Des champignons au pied du tronc.',
  'deco:fleurs': 'Un bouquet sauvage dans la mousse.',
  'deco:lanterne': 'Une lanterne de pierre, au calme.',
  'deco:guirlande': 'De petites lumières dans les branches.',
  'deco:chat': 'Un chat qui dort contre le pot.',
  'stand:table': 'Une petite table basse en bois.',
  'stand:tranche': 'Une tranche de vieux tronc.',
  'stand:sellette': 'Une sellette basse à quatre pieds.',
  'stand:pierre': 'Un socle de pierre brute.',
  'stand:marbre': 'Un bloc frais, veiné de gris.',
  'wood:base': 'Le chêne clair des étagères.',
  'wood:noyer': 'Un noyer chaud et profond.',
  'wood:acajou': 'L’acajou des vieilles bibliothèques.',
  'wood:ebene': 'Un bois noirci, très élégant.',
  'wall:base': 'Un vert de nuit, calme et uni.',
  'wall:lambris': 'Des panneaux de bois en bas du mur.',
  'wall:vert': 'Le vert anglais des clubs de lecture.',
  'wall:bordeaux': 'Un bordeaux chaud de salon.',
  'wall:raye': 'Des rayures sauge, un filet d’or.',
  'wall:ocre': 'Un enduit ocre, fait à la main.',
  'wall:washi': 'Papier de riz, lumière douce.',
  'obj:sablier': 'Le temps qui coule, grain à grain.',
  'obj:lampe': 'Une lampe verte de bibliothèque.',
  'obj:globe': 'Un globe pour rêver de voyages.',
  'obj:pendule': 'Une pendule au tic-tac discret.',
  'obj:bougie': 'Deux bougies pour le soir.',
  'obj:theiere': 'Une théière encore chaude.',
};
CATS.forEach((c) => Object.entries(c.items).forEach(([k, it]) => { if (DESC[c.id + ':' + k]) it.desc = DESC[c.id + ':' + k]; }));

// Ce qui est installé (avec les choix de base pour ce qui n'a pas été changé).
export function setupOf(S) {
  const set = (S.lib && S.lib.set) || {};
  const out = {};
  CATS.forEach((c) => { out[c.id] = set[c.id] && c.items[set[c.id]] ? set[c.id] : c.base; });
  return out;
}

// La pièce a sa propre palette, fixe : un cabinet de lecture japonais du soir (émeraude nuit,
// bois sombre, lumière d'ambre, touches d'or). Le thème de l'app ne la change pas.
export const ROOM = {
  floor: '#211912', floorLine: '#15100C',
  wood: '#4A3423', back: '#2A1D14', edge: '#5C412D',
  glow: '#F0D69A', glowA: 0.18, gold: '#C9A66B',
  books: ['#8A3C32', '#3F5F4E', '#304263', '#9C7E43', '#5F4A66', '#7A5A3A', '#4E6B6A'],
};

// La couleur du livre de la i-ème habitude (son dos sur l'étagère). Reprise en tranche devant
// le nom de l'habitude dans les écrans Jour et Semaine : la signature de l'app.
export const bookOf = (i) => ROOM.books[((i % ROOM.books.length) + ROOM.books.length) % ROOM.books.length];

// Couleurs de la pièce selon les choix de la boutique.
export function palette(setup) {
  const w = WOODS[setup.wood] || {};
  const wl = WALLS[setup.wall] || WALLS.base;
  return {
    ...ROOM,
    dark: true,
    wall: wl.color,
    wall2: wl.color2,
    motif: wl.motif || null,
    stripe: wl.stripe || null,
    light: !!wl.light, // mur clair : il s'assombrit davantage le soir
    wood: w.wood || ROOM.wood,
    back: w.back || ROOM.back,
    edge: w.edge || ROOM.edge,
  };
}

// Éclaircit (+) ou assombrit (−) une couleur hexadécimale.
export function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (pct / 100) * (pct > 0 ? 255 - v : v))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
