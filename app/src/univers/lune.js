// La vraie phase de la lune, calculée sans internet. Module pur, testé dans scripts/univers.test.mjs.
// On compare les directions du Soleil et de la Lune vues de la Terre (les plus grands termes de Meeus, « Astronomical Algorithms ») :
// à quelques minutes près pour la nouvelle et la pleine lune, ce qui suffit largement pour un dessin.
const RAD = Math.PI / 180, turn = (a) => ((a % 360) + 360) % 360;

// at : un instant (ms, ou une Date). { el : l'écart au Soleil, 0 nouvelle lune, 180 pleine ; lit : la part éclairée, de 0 à 1 ; waxing : elle grossit }
export function moonAt(at) {
  const T = (+at / 864e5 + 2440587.5 + 0.0008 - 2451545) / 36525; // (0,0008 jour : l'heure des astronomes avance d'environ 70 s)
  const D = turn(297.8501921 + 445267.1114034 * T), M = turn(357.5291092 + 35999.0502909 * T), N = turn(134.9633964 + 477198.8675055 * T), F = turn(93.272095 + 483202.0175233 * T);
  const s = (d, m, n, f) => Math.sin((d * D + m * M + n * N + f * F) * RAD);
  const moon = 218.3164477 + 481267.88123421 * T + 6.288774 * s(0, 0, 1, 0) + 1.274027 * s(2, 0, -1, 0) + 0.658314 * s(2, 0, 0, 0) + 0.213618 * s(0, 0, 2, 0) - 0.185116 * s(0, 1, 0, 0) - 0.114332 * s(0, 0, 0, 2)
    + 0.058793 * s(2, 0, -2, 0) + 0.057066 * s(2, -1, -1, 0) + 0.053322 * s(2, 0, 1, 0) + 0.045758 * s(2, -1, 0, 0) - 0.040923 * s(0, 1, -1, 0) - 0.03472 * s(1, 0, 0, 0) - 0.030383 * s(0, 1, 1, 0);
  const lat = 5.128122 * s(0, 0, 0, 1) + 0.280602 * s(0, 0, 1, 1) + 0.277693 * s(0, 0, 1, -1) + 0.173237 * s(2, 0, 0, -1);
  const sun = 280.46646 + 36000.76983 * T + 1.914602 * Math.sin(M * RAD) + 0.019993 * Math.sin(2 * M * RAD) - 0.00569;
  const el = turn(moon - sun), c = Math.cos(lat * RAD) * Math.cos(el * RAD);
  return { el, lit: (1 - c) / 2, waxing: el < 180 };
}

// Son nom (français, traduit à l'affichage) : les quatre phases tiennent un peu plus d'un jour.
export function moonName({ el }) {
  const near = (a) => Math.abs(((el - a + 540) % 360) - 180) < 7;
  return near(0) ? 'nouvelle lune' : near(90) ? 'premier quartier' : near(180) ? 'pleine lune' : near(270) ? 'dernier quartier'
    : el < 90 ? 'premier croissant' : el < 180 ? 'lune gibbeuse croissante' : el < 270 ? 'lune gibbeuse décroissante' : 'dernier croissant';
}

// Le contour de la partie éclairée, dans un disque de rayon r centré en (0, 0) : un demi-tour de bord, puis la limite de l'ombre (une
// demi-ellipse). Vu d'Europe, elle s'allume par la droite et s'éteint par la gauche ; dans l'hémisphère sud, l'image est à l'envers.
export function litPath({ lit, waxing }, r, south = false) {
  const k = 1 - 2 * lit, right = waxing !== south, e = Math.abs(k) * r, n = (v) => +v.toFixed(2); // k : 1 nouvelle, 0 quartier, −1 pleine
  const edge = right ? 1 : 0, back = (k > 0) === right ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 ${edge} 0 ${r}A${n(e)} ${r} 0 0 ${back} 0 ${-r}Z`;
}
// Le côté éclairé, pour qui regarde : 'left' ou 'right' (nouvelle et pleine lune : sans importance).
export const litSide = ({ waxing }, south = false) => (waxing !== south ? 'right' : 'left');
