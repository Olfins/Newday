// L'écran de chargement de la pièce (RoomLoader.web.js) : ses temps, et ce dont son logo LED est fait. Rien à l'écran ici.
import { CAT_LOGO } from '../components/logo.js';

// ---- Ses temps (en millisecondes) ----
// D'abord le fond sombre seul (DARK) : une pièce prête tout de suite n'a pas à faire clignoter un logo. Une fois allumé, le logo
// reste au moins HOLD, puis tout s'efface en FADE. Sans internet, une phrase le dit au bout de LATE.
export const DARK = 200, HOLD = 600, FADE = 350, LATE = 10000;
// L'écran est là depuis t : son logo a-t-il paru ? et, si la pièce est prête, dans combien de temps s'efface-t-il ?
export const lit = (t) => t >= DARK;
export const leaveIn = (t) => (lit(t) ? Math.max(0, DARK + HOLD - t) : 0);

// ---- Son logo : trois couches de lumière, chacune découpée par le tracé (un masque) ----
// Le logo tient dans un carré de 18 (de 3 à 21). pad : ce que la couche a en plus de chaque côté, en part de ce carré.
const f3 = (n) => Math.round(n * 1000) / 1000;
function maskOf(width, { blur = 0, pad = 0 } = {}) {
  const at = f3(3 - 18 * pad), side = f3(18 + 36 * pad);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${at} ${at} ${side} ${side}">${blur ? `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter>` : ''}`
    + `<path d="${CAT_LOGO}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${blur ? ' filter="url(#b)"' : ''}/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`;
}
export const SIZE = 132, HALO = 24 / SIZE; // le logo, et ce que sa lueur déborde (sans quoi elle serait coupée)
export const TUBE = maskOf(0.8), GLOW = maskOf(1.3, { blur: 0.9, pad: HALO }), LINE = TUBE; // le tube éteint, la lueur, la ligne
// La lumière qui fait le tour : une tête blanche, et sa traînée (a, puis b, plus clair). Elle tourne derrière le tracé découpé.
export const beamOf = (a, b) => `conic-gradient(from 0deg, transparent 0 12%, ${a} 62%, ${b} 96%, #fff 99%, transparent 100%)`;

// ---- Ce qui bouge : par transform et opacity seulement ----
// Préparer la 3D occupe le fil de la page. Le navigateur anime ces deux-là sans lui ; un trait qui se dessinerait se figerait.
export const KEYFRAMES = '@keyframes newday-turn{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}@keyframes newday-beam{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}@keyframes newday-lit{from{opacity:0}to{opacity:1}}';
export const TURN = 'newday-turn 5.2s linear infinite', BEAM = 'newday-beam 1.8s linear infinite', LIT = `newday-lit 150ms ease-out ${DARK}ms both`;
