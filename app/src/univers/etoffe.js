// Ce que sont les matières et les polices du design « Univers » : des noms, des couleurs et des mesures. Module pur.
export const FILES = { noyer: '#2D1D19', cotele: '#60161C', feutre: '#202A1C', ecossais: '#2F291F' }; // la couleur moyenne, le temps que l'image arrive
export const PX = 412; // un carreau de matière fait 412 points (son image en a le double)
const LATIN = 'U+20-7E,U+A0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2009,U+200B,U+2010,U+2012-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215';
const EXT = 'U+100-130,U+132-151,U+154-17E,U+18F,U+192,U+1A0-1A1,U+1AF-1B0,U+1E6-1E7,U+1EA-1EB,U+1FA-21B,U+232-233,U+237,U+259,U+2C7-2CC,U+2DD,U+1E80-1E85,U+1E9E,U+1EF2-1EF9,U+2113';
const CYR = 'U+301,U+400-45F,U+490-491,U+4B0-4B1,U+2116', CYREXT = 'U+492-4AF,U+4B2-4B3,U+4B6-4F9,U+20B4';
// Alegreya Sans est petite pour son corps : agrandie de 10 %, un texte de 15 points se lit comme un texte de 15 points des autres designs.
const SANS = 110, sans = (w) => [['latin', LATIN], ['latin-ext', EXT], ['cyrillic', CYR], ['cyrillic-ext', CYREXT]].map(([s, r]) => ['Alegreya Sans', `alegreya-sans-${s}-${w}-normal.woff2`, w, r, SANS]);
// Young Serif n'a qu'une graisse, et pas de cyrillique. Un titre « gras » garde la sienne : le navigateur n'en invente pas une.
export const FACES = [
  ['Young Serif', 'young-serif-latin-400-normal.woff2', '100 900', LATIN], ['Young Serif', 'young-serif-latin-ext-400-normal.woff2', '100 900', EXT],
  ['Alegreya', 'alegreya-latin-700-normal.woff2', '100 900', LATIN], ['Alegreya', 'alegreya-cyrillic-700-normal.woff2', '100 900', CYR], ['Alegreya', 'alegreya-cyrillic-ext-700-normal.woff2', '100 900', CYREXT],
  ...sans('400'), ...sans('500'), ...sans('700'),
];
export const TITLES = { ru: 'Alegreya, "Young Serif", Georgia, serif', other: '"Young Serif", Alegreya, Georgia, serif' };
export const BODY = '"Alegreya Sans", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
