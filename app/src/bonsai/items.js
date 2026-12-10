// Le catalogue de la boutique : feuillage, paysages de la fenêtre, pots, accessoires, sellettes, bibliothèque (bois et murs) et objets.
// Le premier objet de chaque catégorie (sans prix) est celui de base, offert.
import { C } from '../theme';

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

// h : hauteur de la sellette (le pot est posé dessus).
export const STANDS = {
  table: { label: 'Plateau en bois', h: 34 },
  tranche: { label: 'Tranche de bois', price: 160, h: 26 },
  sellette: { label: 'Sellette haute', price: 220, h: 86 },
  pierre: { label: 'Socle en pierre', price: 280, h: 46 },
  marbre: { label: 'Colonne de marbre', price: 450, h: 96 },
};

export const WOODS = {
  base: { label: 'Chêne clair' },
  noyer: { label: 'Noyer', price: 200, wood: '#5A3E2B', back: '#3A281C', edge: '#6E4D36' },
  acajou: { label: 'Acajou', price: 300, wood: '#6B3324', back: '#401E16', edge: '#82412F' },
  ebene: { label: 'Bois noirci', price: 380, wood: '#2B2420', back: '#181412', edge: '#3A312B' },
};

export const WALLS = {
  base: { label: 'Mur uni' },
  lambris: { label: 'Lambris', price: 200 },
  vert: { label: 'Vert anglais', price: 250, color: '#2F4A3E' },
  bordeaux: { label: 'Bordeaux', price: 250, color: '#4A2226' },
  raye: { label: 'Papier rayé', price: 300 },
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

// Ce qui est installé (avec les choix de base pour ce qui n'a pas été changé).
export function setupOf(S) {
  const set = (S.lib && S.lib.set) || {};
  const out = {};
  CATS.forEach((c) => { out[c.id] = set[c.id] && c.items[set[c.id]] ? set[c.id] : c.base; });
  return out;
}

// Couleurs de la pièce (design sombre) selon les choix de la boutique.
export function palette(setup) {
  const dark = C.dark;
  const w = WOODS[setup.wood] || {};
  const wl = WALLS[setup.wall] || {};
  const gl = C.glass && C.dark; // en mode clair, la pièce prend les couleurs claires
  return {
    dark,
    wall: wl.color || (C.room ? C.room.wall : gl ? '#0E0E10' : dark ? '#1B1714' : '#E8DDC8'),
    wall2: wl.color ? shade(wl.color, -10) : C.room ? C.room.wall2 : gl ? '#17171B' : dark ? '#15120F' : '#DED1B8',
    stripes: setup.wall === 'raye',
    lambris: setup.wall === 'lambris',
    floor: gl ? '#161412' : dark ? '#221B16' : '#B99B72',
    floorLine: dark ? '#17120F' : '#A3865F',
    wood: w.wood || (dark ? '#4A3423' : '#9C7A52'),
    back: w.back || (dark ? '#2A1D14' : '#6E5236'),
    edge: w.edge || (dark ? '#5C412D' : '#B08C61'),
    glow: C.room ? C.room.glow : gl ? '#FFD9A0' : dark ? '#C9A66B' : '#FFF6DC',
    glowA: gl ? 0.2 : dark ? 0.16 : 0.75,
    gold: dark ? '#C9A66B' : '#C8A24E',
    books: dark
      ? ['#6E2B2B', '#2E4A3B', '#2C3B57', '#7A6230', '#4E3B30', '#5A4060', '#2F5252']
      : ['#7A3434', '#2F5240', '#2E4466', '#9A7A38', '#6A4E3A', '#6A4A6E', '#3C6464'],
  };
}

// Éclaircit (+) ou assombrit (−) une couleur hexadécimale.
export function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (pct / 100) * (pct > 0 ? 255 - v : v))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
