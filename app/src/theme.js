// Couleurs et tailles utilisées partout dans l'app.
// Design de base « Verre » : widgets iOS sombres, sobres et épurés.
// Le design de l'app est « Univers » : il a ses propres écrans (src/univers), montrés quand C.univers est vrai.
// On peut aussi choisir un des anciens designs (« Prestige », « Chrome », « Cognac ») ou le thème de saison « Noël »,
// mémorisée sur l'appareil. La palette colore les reflets des cartes, les touches et les anneaux.
import { Platform } from 'react-native';
import { BODY, TITLES } from './univers/etoffe.js';

// Police système façon iPhone (SF) pour le design « Verre ».
const sf = Platform.select({ ios: 'System', android: 'sans-serif', default: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif' });

export const THEMES = {
  // « Verre » : widgets iOS sombres. Fond noir, cartes en verre dépoli, coches blanches,
  // reflets lumineux colorés en bas des cartes (bleu pour la salle, ambre pour l'humeur).
  glass: {
    dark: true,
    glass: true,
    radius: 20,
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
    emoji: false, // humeur : visages dessinés au trait, jamais d'emoji
    serif: sf,
    // Jetons communs (le design « Prestige » les remplace) :
    hi: '#FFFFFF', // icônes et coches mises en avant
    hiRgb: '255,255,255',
    sheet: '#1C1C1E', // fond des fenêtres en bas de l'écran
    sheen: ['rgba(255,255,255,0.11)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.015)'], // reflet de verre des cartes
    heroLine: 'rgba(255,255,255,0.16)',
    luxe: false,
    metal: null, // dégradé métallique des coches et boutons (« Chrome »)
    titleW: '600',
    tabOff: 'rgba(255,255,255,0.55)',
    rowBg: 'rgba(255,255,255,0.06)',
    coin: 'chrome',
    snow: false, // neige qui tombe (« Noël »)
  },
};

// Police à empattements pour « Prestige » et « Noël » (Didot sur iPhone, Newsreader sur le web : une serif de lecture, posée, faite pour le texte plutôt que pour l'affiche).
const luxeSerif = Platform.select({ ios: 'Didot', android: 'serif', default: 'Newsreader, Georgia, "Times New Roman", serif' });

// « Prestige » : un design de luxe. Noir onyx teinté d'émeraude, filets et touches d'or champagne,
// texte ivoire, titres en Didot. Remplace aussi les couleurs de base du design « Verre ».
const PRESTIGE = {
  luxe: true,
  bg: '#040706',
  card: '#0B1411',
  card2: 'rgba(222,190,120,0.07)',
  field: 'rgba(222,190,120,0.06)',
  line: 'rgba(222,190,120,0.10)',
  track: 'rgba(222,190,120,0.10)',
  ring: 'rgba(222,190,120,0.52)', // contour des ronds à cocher : 3,6:1 (0,42 donnait 2,8:1, sous le minimum de 3:1)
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
  heroLine: 'rgba(233,207,142,0.22)',
  serif: luxeSerif,
  titleW: '500',
  font: { id: 'newsreader', url: 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap' },
  bgTop: ['rgba(18,92,66,0.20)', 'rgba(10,40,30,0.06)', 'rgba(4,7,6,0)'], // lueur émeraude en haut
  bgBottom: 'rgba(217,185,112,0.06)', // voile d'or en bas
  tabOff: 'rgba(236,222,190,0.5)',
  rowBg: 'rgba(222,190,120,0.06)',
  coin: 'gold',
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
  line: 'rgba(210,218,230,0.10)',
  track: 'rgba(210,218,230,0.10)',
  ring: 'rgba(210,218,230,0.42)',
  tx: '#F3F5F8',
  mu: 'rgba(206,213,224,0.62)', // 5,5:1 sur les cartes (0,56 donnait 4,7:1, trop juste avec le reflet des cartes)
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
  heroLine: 'rgba(235,240,248,0.22)',
  serif: chromeSans,
  titleW: '500',
  font: { id: 'jost', url: 'https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600&display=swap' },
  bgTop: ['rgba(120,140,170,0.16)', 'rgba(60,70,90,0.05)', 'rgba(5,6,7,0)'], // lueur acier en haut
  bgBottom: 'rgba(200,210,225,0.05)',
  tabOff: 'rgba(206,213,224,0.5)',
  rowBg: 'rgba(210,218,230,0.06)',
  coin: 'chrome',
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
  line: 'rgba(240,248,255,0.10)',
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
  heroLine: 'rgba(242,213,138,0.22)',
  serif: luxeSerif,
  titleW: '500',
  font: { id: 'newsreader', url: 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap' },
  bgTop: ['rgba(20,90,60,0.20)', 'rgba(120,20,30,0.05)', 'rgba(4,10,8,0)'], // lueur de sapin en haut
  bgBottom: 'rgba(255,255,255,0.07)', // voile de neige en bas
  tabOff: 'rgba(225,235,240,0.5)',
  rowBg: 'rgba(240,248,255,0.06)',
  coin: 'gold',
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
  line: 'rgba(214,160,100,0.11)',
  track: 'rgba(214,150,84,0.12)',
  ring: 'rgba(222,170,100,0.55)', // contour des ronds à cocher : 3,5:1 (0,45 donnait 2,7:1, sous le minimum de 3:1)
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
  heroLine: 'rgba(230,189,120,0.22)',
  serif: cognacSerif,
  titleW: '500',
  font: { id: 'cormorant', url: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&display=swap' },
  bgTop: ['rgba(168,84,28,0.20)', 'rgba(90,42,16,0.07)', 'rgba(11,7,5,0)'], // lueur cognac en haut
  bgBottom: 'rgba(230,189,120,0.06)', // voile d'ambre en bas
  tabOff: 'rgba(240,218,190,0.5)',
  rowBg: 'rgba(214,150,84,0.07)',
  coin: 'gold',
  luxeSub: 'Cuir cognac, ambre, crème et or',
};

// « Univers » : le design de Newday. Une forêt peinte, du bois de noyer, du velours côtelé bordeaux, du vitrail, du feutre et du tissu
// écossais. Les matières : src/univers/matieres.js. Ici, ses couleurs : elles habillent aussi toutes les fenêtres communes de l'app.
const UNIVERS = {
  luxe: true,
  univers: true,
  radius: 24,
  bg: '#2E1E1A', // noyer
  card: '#232D1F', // feutre (les cartes)
  card2: 'rgba(245,217,174,0.08)',
  field: 'rgba(12,8,6,0.26)', // un creux dans la matière
  line: 'rgba(245,217,174,0.15)',
  track: 'rgba(12,8,6,0.42)',
  ring: '#B2966E', // contour des cases à cocher
  ti: '#FAE6C4', // titres
  tx: '#F5D9AE',
  mu: '#D9BF98',
  pri: '#F3C05B', // or
  priRgb: '243,192,91',
  onPri: '#2A1608',
  accSoft: 'rgba(246,199,104,0.10)',
  accLine: 'rgba(246,199,104,0.34)',
  lav3: '#1A110F',
  chip: 'rgba(245,217,174,0.11)',
  bar: '#241815',
  barLine: 'rgba(245,217,174,0.10)',
  red: '#F59A80',
  hi: '#F6C768',
  hiRgb: '246,199,104',
  sheet: '#2A1B17',
  sheen: ['rgba(255,244,220,0.05)', 'rgba(255,244,220,0.015)', 'rgba(0,0,0,0.05)'],
  heroLine: 'rgba(246,199,104,0.26)',
  metal: ['#F9D27C', '#F3C05B', '#EBB04C', '#E3A342', '#DD9A3C'], // l'or, éclairé d'un côté : jamais un aplat
  titleW: '400',
  bgTop: ['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)'],
  bgBottom: 'rgba(0,0,0,0)',
  tabOff: '#CBB08C',
  rowBg: 'rgba(12,8,6,0.20)',
  cadre: '#36402B', // derrière un article ou un chat
  coin: 'gold',
  types: ['#7FBF95', '#E9B44C', '#F0866A', '#A3C0DC'], // plus clairs : ils se lisent sur le feutre et sur le noyer
  luxeSub: 'Forêt peinte, noyer, velours et vitrail',
};

// Les couleurs du design en cours. Toute l'app lit cet objet ; setTheme le remplit.
// Les palettes d'accent. glowA : reflet de la carte Salle ; glowB : reflet de la carte Humeur ;
// acc : petites touches (titres en capitales) ; c3 : troisième anneau ; todo : barres des tâches.
export const PALETTES = {
  univers: { label: 'Univers', base: UNIVERS, glowA: '122,42,46', glowB: '214,150,74', acc: '#F6C768', accRgb: '246,199,104', c3: '#8FB68A', lav1: '#4A1A1E', lav2: '#3A2A1E', todo: ['#F6C768', '#D9784E', '#8FB68A', '#E8C99A', '#C98436'] },
  chrome: { label: 'Chrome', base: CHROME, glowA: '96,128,176', glowB: '196,204,216', acc: '#C9D2DE', accRgb: '201,210,222', c3: '#8FA6C4', lav1: '#262B34', lav2: '#15181D', todo: ['#F2F4F7', '#C4CAD2', '#8FA6C4', '#8A929C', '#5E6670'] },
  prestige: { label: 'Prestige', base: PRESTIGE, glowA: '18,128,92', glowB: '214,168,74', acc: '#E9CF8E', accRgb: '233,207,142', c3: '#5FC7A0', lav1: '#123B2D', lav2: '#0A1F18', todo: ['#E9CF8E', '#C9A25A', '#5FC7A0', '#2E8B6A', '#F3E6C4'] },
  cognac: { label: 'Cognac', base: COGNAC, glowA: '176,92,32', glowB: '230,170,90', acc: '#E6BD78', accRgb: '230,189,120', c3: '#D9925A', lav1: '#3A2214', lav2: '#1E120B', todo: ['#E6BD78', '#C8823E', '#9C5A2C', '#F3E2C6', '#7A8F5A'] },
  noel: { label: 'Noël', base: NOEL, glowA: '199,54,63', glowB: '30,140,80', acc: '#F2D58A', accRgb: '242,213,138', c3: '#6FD39A', lav1: '#3A1218', lav2: '#1A0B0E', todo: ['#F2D58A', '#C7363F', '#6FD39A', '#FFFFFF', '#2E8B5A'] },
};
// Les designs proposés (couleurs de base, police et reflets différents).
// Les anciennes palettes de couleurs (Nuit, Graphite, Émeraude, Lavande, Rubis) ont été retirées :
// un appareil qui en avait choisi une passe au design par défaut.
export const DESIGN_ORDER = ['univers', 'prestige', 'chrome', 'cognac'];
// Les thèmes de saison (Noël : neige qui tombe sur toute l'app et sur le bonsaï).
export const SEASON_ORDER = ['noel'];
export const DEFAULT_THEME = 'univers';

// Les couleurs en cours. Toute l'app lit cet objet ; setTheme le remplit.
// L'app reste toujours sombre (pas de mode clair).
export const C = {};
// lang : la langue, pour la police des titres de « Univers » (en russe, une autre que Young Serif, qui n'a pas le cyrillique).
export function setTheme(name, lang) {
  const t = PALETTES[name] ? name : DEFAULT_THEME;
  const { base, ...p } = PALETTES[t];
  Object.assign(C, THEMES.glass, { univers: false, cadre: null, ti: null, font: null, types: null, body: null }, base || {}, p, { snowFlake: '#FFFFFF', snowCap: 'rgba(244,248,252,0.88)', name: t });
  if (C.univers) Object.assign(C, { serif: Platform.select({ ios: 'Georgia', android: 'serif', default: lang === 'ru' ? TITLES.ru : TITLES.other }), body: BODY });
  TYPES.forEach((x, i) => { x.color = (C.types || TYPE_COLORS)[i]; });
}
export const THEME_KEY = 'newday.palette';

// Intensité de la couleur principale (0 à 1) pour les cases de calendrier et de régularité.
export const accA = (a) => `rgba(${C.priRgb},${Math.max(0, Math.min(1, a)).toFixed(2)})`;

// Couleur et forme de chaque type d'événement de l'agenda (le nom est traduit à l'affichage avec t).
// La forme double la couleur, pour qu'on reconnaisse le type sans voir les couleurs.
// Les couleurs ont au moins 3:1 de contraste sur les cartes de tous les designs (« Univers » a les siennes : setTheme).
const TYPE_COLORS = ['#3D8A66', '#B8862F', '#C84B3C', '#5B84AA'];
export const TYPES = [
  { id: 'cours', label: 'Cours', color: '#3D8A66', shape: 'circle' },
  { id: 'rdv', label: 'RDV', color: '#B8862F', shape: 'square' },
  { id: 'ex', label: 'Examen', color: '#C84B3C', shape: 'diamond' },
  { id: 'au', label: 'Autre', color: '#5B84AA', shape: 'ring' },
];
export const typeOf = (t) => TYPES.find((x) => x.id === t) || TYPES[3];
export const typeColor = (t) => (TYPES.find((x) => x.id === t) || TYPES[3]).color;
setTheme(DEFAULT_THEME);
