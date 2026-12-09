// Couleurs et tailles utilisées partout dans l'app.
// Design de base « Verre » : widgets iOS sombres, sobres et épurés.
// On choisit sa palette d'accent (Nuit, Graphite, Émeraude, Lavande, Rubis) ou un design de luxe (« Prestige », « Chrome », « Cognac »)
// ou le thème de saison « Noël »,
// mémorisée sur l'appareil. La palette colore les reflets des cartes, les touches et les anneaux.
import { Platform } from 'react-native';

// Police système façon iPhone (SF) pour le design « Verre ».
const sf = Platform.select({ ios: 'System', android: 'sans-serif', default: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif' });

export const THEMES = {
  // « Verre » : widgets iOS sombres. Fond noir, cartes en verre dépoli, coches blanches,
  // reflets lumineux colorés en bas des cartes (bleu pour la salle, ambre pour l'humeur).
  glass: {
    dark: true,
    glass: true,
    radius: 28,
    bg: '#000000',
    card: '#141416',
    card2: 'rgba(255,255,255,0.08)',
    field: 'rgba(255,255,255,0.07)',
    line: 'rgba(255,255,255,0.10)',
    track: 'rgba(255,255,255,0.10)',
    ring: 'rgba(255,255,255,0.38)',
    tx: '#FFFFFF',
    mu: 'rgba(235,235,245,0.58)',
    pri: '#FFFFFF', // coches et boutons actifs blancs
    priRgb: '255,255,255',
    onPri: '#000000',
    acc: '#FFB340', // ambre
    accRgb: '255,179,64',
    accSoft: 'rgba(255,255,255,0.08)',
    accLine: 'rgba(255,255,255,0.22)',
    lav1: '#1B2B52', // carte mise en avant : verre teinté de bleu nuit
    lav2: '#11182A',
    lav3: '#0B0C10',
    chip: 'rgba(255,255,255,0.10)',
    shadow: '#000000',
    bar: 'rgba(30,30,32,0.78)',
    barLine: 'rgba(255,255,255,0.12)',
    red: '#FF453A',
    c3: '#64D2FF',
    glowA: '10,96,255', // reflet bleu (salle)
    glowB: '255,149,0', // reflet ambre (humeur)
    todo: ['#FFD60A', '#FF9F0A', '#30D158', '#64D2FF', '#BF5AF2'],
    emoji: true,
    serif: sf,
    // Jetons communs (le design « Prestige » les remplace) :
    hi: '#FFFFFF', // icônes et coches mises en avant
    hiRgb: '255,255,255',
    sheet: '#1C1C1E', // fond des fenêtres en bas de l'écran
    sheen: ['rgba(255,255,255,0.11)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.015)'], // reflet de verre des cartes
    heroLine: 'rgba(255,255,255,0.16)',
    luxe: false,
    metal: null, // dégradé métallique des coches et boutons (« Chrome »)
    titleW: '700',
    tabOff: 'rgba(255,255,255,0.55)',
    rowBg: 'rgba(255,255,255,0.06)',
    coin: 'chrome',
    room: null,
    snow: false, // neige qui tombe (« Noël »)
  },
};

// Police à empattements fine pour « Prestige » (Didot sur iPhone, Playfair Display sur le web).
const luxeSerif = Platform.select({ ios: 'Didot', android: 'serif', default: '"Playfair Display", Didot, "Bodoni 72", "Bodoni MT", Georgia, serif' });

// « Prestige » : un design de luxe. Noir onyx teinté d'émeraude, filets et touches d'or champagne,
// texte ivoire, titres en Didot. Remplace aussi les couleurs de base du design « Verre ».
const PRESTIGE = {
  luxe: true,
  bg: '#040706',
  card: '#0B1411',
  card2: 'rgba(222,190,120,0.07)',
  field: 'rgba(222,190,120,0.06)',
  line: 'rgba(222,190,120,0.16)',
  track: 'rgba(222,190,120,0.10)',
  ring: 'rgba(222,190,120,0.42)',
  tx: '#F6EEDC',
  mu: 'rgba(236,222,190,0.56)',
  pri: '#D9B970', // or champagne
  priRgb: '217,185,112',
  onPri: '#16110A',
  accSoft: 'rgba(222,190,120,0.08)',
  accLine: 'rgba(222,190,120,0.30)',
  lav3: '#060B09',
  chip: 'rgba(222,190,120,0.10)',
  bar: 'rgba(8,15,12,0.84)',
  barLine: 'rgba(222,190,120,0.26)',
  red: '#E5675A',
  hi: '#E9CF8E',
  hiRgb: '233,207,142',
  sheet: '#0A1310',
  sheen: ['rgba(233,207,142,0.07)', 'rgba(30,110,80,0.035)', 'rgba(30,110,80,0.0)'],
  heroLine: 'rgba(233,207,142,0.34)',
  serif: luxeSerif,
  titleW: '600',
  font: { id: 'playfair', url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&display=swap' },
  bgTop: ['rgba(18,92,66,0.38)', 'rgba(10,40,30,0.12)', 'rgba(4,7,6,0)'], // lueur émeraude en haut
  bgBottom: 'rgba(217,185,112,0.06)', // voile d'or en bas
  tabOff: 'rgba(236,222,190,0.5)',
  rowBg: 'rgba(222,190,120,0.06)',
  coin: 'gold',
  room: { wall: '#0A1713', wall2: '#0F211B', glow: '#F0D69A' },
  luxeSub: 'Noir onyx, émeraude et or champagne',
};

// Police géométrique fine pour « Chrome » (Futura sur iPhone, Jost sur le web).
const chromeSans = Platform.select({ ios: 'Futura', android: 'sans-serif-light', default: 'Jost, Futura, "Century Gothic", "Avenir Next", sans-serif' });

// « Chrome » : un design de luxe métallique. Noir graphite, filets et touches en chrome poli
// (dégradés argentés sur les coches et les boutons), reflets bleu acier, titres en Futura / Jost.
const CHROME = {
  luxe: true,
  metal: ['#FFFFFF', '#C4CAD2', '#8A929C', '#E7EAEE', '#A6AEB8'], // chrome poli : clair, ombre, reflet
  bg: '#050607',
  card: '#0F1114',
  card2: 'rgba(210,218,230,0.07)',
  field: 'rgba(210,218,230,0.06)',
  line: 'rgba(210,218,230,0.15)',
  track: 'rgba(210,218,230,0.10)',
  ring: 'rgba(210,218,230,0.42)',
  tx: '#F3F5F8',
  mu: 'rgba(206,213,224,0.56)',
  pri: '#D5DAE1', // argent
  priRgb: '213,218,225',
  onPri: '#0B0C0E',
  accSoft: 'rgba(210,218,230,0.08)',
  accLine: 'rgba(210,218,230,0.30)',
  lav3: '#08090B',
  chip: 'rgba(210,218,230,0.10)',
  bar: 'rgba(14,16,19,0.84)',
  barLine: 'rgba(225,230,238,0.26)',
  red: '#FF6B6B',
  hi: '#EEF1F5',
  hiRgb: '238,241,245',
  sheet: '#101215',
  sheen: ['rgba(235,240,248,0.09)', 'rgba(150,170,200,0.03)', 'rgba(150,170,200,0)'],
  heroLine: 'rgba(235,240,248,0.34)',
  serif: chromeSans,
  titleW: '500',
  font: { id: 'jost', url: 'https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600&display=swap' },
  bgTop: ['rgba(120,140,170,0.30)', 'rgba(60,70,90,0.10)', 'rgba(5,6,7,0)'], // lueur acier en haut
  bgBottom: 'rgba(200,210,225,0.05)',
  tabOff: 'rgba(206,213,224,0.5)',
  rowBg: 'rgba(210,218,230,0.06)',
  coin: 'chrome',
  room: { wall: '#0E1014', wall2: '#15181D', glow: '#DCE6F5' },
  luxeSub: 'Noir graphite et chrome poli',
};

// « Noël » : un thème de saison. Nuit de sapin vert profond, touches rouge baie et or,
// texte blanc neige, titres en Playfair Display / Didot. snow : la neige tombe sur toute l'app,
// se pose en haut des cartes et sur le bonsaï.
const NOEL = {
  luxe: true,
  snow: true,
  bg: '#040A08',
  card: '#0C1612',
  card2: 'rgba(240,248,255,0.07)',
  field: 'rgba(240,248,255,0.06)',
  line: 'rgba(240,248,255,0.14)',
  track: 'rgba(240,248,255,0.10)',
  ring: 'rgba(240,248,255,0.40)',
  tx: '#F7FAFC',
  mu: 'rgba(225,235,240,0.58)',
  pri: '#C7363F', // rouge baie de houx
  priRgb: '199,54,63',
  onPri: '#FFFFFF',
  accSoft: 'rgba(240,210,140,0.08)',
  accLine: 'rgba(240,210,140,0.30)',
  lav3: '#060D0A',
  chip: 'rgba(240,248,255,0.10)',
  bar: 'rgba(8,18,14,0.84)',
  barLine: 'rgba(240,210,140,0.26)',
  red: '#FF6B6B',
  hi: '#F2D58A', // or des guirlandes
  hiRgb: '242,213,138',
  sheet: '#0B1511',
  sheen: ['rgba(255,255,255,0.08)', 'rgba(40,120,80,0.035)', 'rgba(40,120,80,0)'],
  heroLine: 'rgba(242,213,138,0.34)',
  serif: luxeSerif,
  titleW: '600',
  font: { id: 'playfair', url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&display=swap' },
  bgTop: ['rgba(20,90,60,0.40)', 'rgba(120,20,30,0.10)', 'rgba(4,10,8,0)'], // lueur de sapin en haut
  bgBottom: 'rgba(255,255,255,0.07)', // voile de neige en bas
  tabOff: 'rgba(225,235,240,0.5)',
  rowBg: 'rgba(240,248,255,0.06)',
  coin: 'gold',
  room: { wall: '#0B1A14', wall2: '#10241C', glow: '#FFD99A' },
  luxeSub: 'Sapin, rouge et or, sous la neige',
};

// Police à empattements classique pour « Cognac » (Baskerville sur iPhone, Cormorant Garamond sur le web).
const cognacSerif = Platform.select({ ios: 'Baskerville', android: 'serif', default: '"Cormorant Garamond", Baskerville, Garamond, Georgia, serif' });

// « Cognac » : un design de luxe chaleureux, façon cuir et vieux bar. Brun espresso profond,
// touches cognac et ambre, texte crème, filets dorés, titres en Baskerville / Cormorant Garamond.
const COGNAC = {
  luxe: true,
  bg: '#0B0705',
  card: '#1A100B',
  card2: 'rgba(214,150,84,0.08)',
  field: 'rgba(214,150,84,0.07)',
  line: 'rgba(214,160,100,0.18)',
  track: 'rgba(214,150,84,0.12)',
  ring: 'rgba(222,170,100,0.45)',
  tx: '#F6EADB',
  mu: 'rgba(240,218,190,0.58)',
  pri: '#C8823E', // cuir cognac
  priRgb: '200,130,62',
  onPri: '#1A0E06',
  accSoft: 'rgba(214,150,84,0.10)',
  accLine: 'rgba(214,150,84,0.34)',
  lav3: '#0E0806',
  chip: 'rgba(214,150,84,0.12)',
  bar: 'rgba(22,13,9,0.86)',
  barLine: 'rgba(222,178,112,0.28)',
  red: '#E0604E',
  hi: '#E6BD78', // or ambré
  hiRgb: '230,189,120',
  sheet: '#170E0A',
  sheen: ['rgba(230,189,120,0.08)', 'rgba(160,82,30,0.04)', 'rgba(160,82,30,0)'],
  heroLine: 'rgba(230,189,120,0.36)',
  serif: cognacSerif,
  titleW: '600',
  font: { id: 'cormorant', url: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&display=swap' },
  bgTop: ['rgba(168,84,28,0.40)', 'rgba(90,42,16,0.14)', 'rgba(11,7,5,0)'], // lueur cognac en haut
  bgBottom: 'rgba(230,189,120,0.06)', // voile d'ambre en bas
  tabOff: 'rgba(240,218,190,0.5)',
  rowBg: 'rgba(214,150,84,0.07)',
  coin: 'gold',
  room: { wall: '#1C100A', wall2: '#24150D', glow: '#F2C47E' },
  luxeSub: 'Cuir cognac, ambre, crème et or',
};

// Les couleurs du design en cours. Toute l'app lit cet objet ; setTheme le remplit.
// Les palettes d'accent. glowA : reflet de la carte Salle ; glowB : reflet de la carte Humeur ;
// acc : petites touches (titres en capitales) ; c3 : troisième anneau ; todo : barres des tâches.
export const PALETTES = {
  nuit: { label: 'Nuit', glowA: '10,96,255', glowB: '255,149,0', acc: '#FFB340', accRgb: '255,179,64', c3: '#64D2FF', lav1: '#1B2B52', lav2: '#11182A', todo: ['#FFD60A', '#FF9F0A', '#30D158', '#64D2FF', '#BF5AF2'] },
  graphite: { label: 'Graphite', glowA: '142,142,160', glowB: '210,210,220', acc: '#D1D1D6', accRgb: '209,209,214', c3: '#8E8E93', lav1: '#2A2A2E', lav2: '#18181B', todo: ['#F2F2F7', '#C7C7CC', '#AEAEB2', '#8E8E93', '#636366'] },
  emeraude: { label: 'Émeraude', glowA: '0,170,120', glowB: '48,209,88', acc: '#5DE08A', accRgb: '93,224,138', c3: '#63E6E2', lav1: '#123A2E', lav2: '#0D1F1A', todo: ['#30D158', '#63E6BE', '#64D2FF', '#FFD60A', '#A2845E'] },
  lavande: { label: 'Lavande', glowA: '94,92,230', glowB: '191,90,242', acc: '#C98BFF', accRgb: '201,139,255', c3: '#8E8CFF', lav1: '#2A2156', lav2: '#16122C', todo: ['#BF5AF2', '#7D7AFF', '#FF6482', '#64D2FF', '#FFD60A'] },
  chrome: { label: 'Chrome', base: CHROME, glowA: '96,128,176', glowB: '196,204,216', acc: '#C9D2DE', accRgb: '201,210,222', c3: '#8FA6C4', lav1: '#262B34', lav2: '#15181D', todo: ['#F2F4F7', '#C4CAD2', '#8FA6C4', '#8A929C', '#5E6670'] },
  prestige: { label: 'Prestige', base: PRESTIGE, glowA: '18,128,92', glowB: '214,168,74', acc: '#E9CF8E', accRgb: '233,207,142', c3: '#5FC7A0', lav1: '#123B2D', lav2: '#0A1F18', todo: ['#E9CF8E', '#C9A25A', '#5FC7A0', '#2E8B6A', '#F3E6C4'] },
  cognac: { label: 'Cognac', base: COGNAC, glowA: '176,92,32', glowB: '230,170,90', acc: '#E6BD78', accRgb: '230,189,120', c3: '#D9925A', lav1: '#3A2214', lav2: '#1E120B', todo: ['#E6BD78', '#C8823E', '#9C5A2C', '#F3E2C6', '#7A8F5A'] },
  noel: { label: 'Noël', base: NOEL, glowA: '199,54,63', glowB: '30,140,80', acc: '#F2D58A', accRgb: '242,213,138', c3: '#6FD39A', lav1: '#3A1218', lav2: '#1A0B0E', todo: ['#F2D58A', '#C7363F', '#6FD39A', '#FFFFFF', '#2E8B5A'] },
  rubis: { label: 'Rubis', glowA: '200,30,70', glowB: '255,110,64', acc: '#FF7A8A', accRgb: '255,122,138', c3: '#FF9F0A', lav1: '#4A1424', lav2: '#220B12', todo: ['#FF453A', '#FF9F0A', '#FFD60A', '#FF6482', '#BF5AF2'] },
};
export const PALETTE_ORDER = ['nuit', 'graphite', 'emeraude', 'lavande', 'rubis'];
// Les designs complets (couleurs de base, police et reflets différents), proposés à part.
export const DESIGN_ORDER = ['prestige', 'chrome', 'cognac'];
// Les thèmes de saison (Noël : neige qui tombe sur toute l'app et sur le bonsaï).
export const SEASON_ORDER = ['noel'];

// Les couleurs en cours. Toute l'app lit cet objet ; setTheme le remplit.
export const C = { ...THEMES.glass, ...PALETTES.nuit, name: 'nuit' };
export function setTheme(name) {
  const t = PALETTES[name] ? name : 'nuit';
  const { base, ...p } = PALETTES[t];
  Object.assign(C, THEMES.glass, base || {}, p, { name: t });
}
export const THEME_KEY = 'newday.palette';

// Intensité de la couleur principale (0 à 1) pour les cases de calendrier et de régularité.
export const accA = (a) => `rgba(${C.priRgb},${Math.max(0, Math.min(1, a)).toFixed(2)})`;

// Couleur de chaque type d'événement de l'agenda (le nom est traduit à l'affichage avec t).
export const TYPES = [
  { id: 'cours', label: 'Cours', color: '#2F6B52' },
  { id: 'rdv', label: 'RDV', color: '#B8862F' },
  { id: 'ex', label: 'Examen', color: '#B4483A' },
  { id: 'au', label: 'Autre', color: '#4F7596' },
];
export const typeColor = (t) => (TYPES.find((x) => x.id === t) || TYPES[3]).color;
