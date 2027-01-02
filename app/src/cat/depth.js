// La vue de la fenêtre en profondeur : des images à plat, l'une derrière l'autre, comme un théâtre de papier. L'œil est fixe ;
// quand la fenêtre glisse le long du mur, le ciel reste presque où il est, et le premier plan la suit. Rien n'est calculé en
// volume : chaque plan ne fait que glisser. Module pur (des nombres), testé dans scripts/depth.test.mjs ; les plans d'un
// paysage : planesOf (views.js) ; à l'écran : Outside.web.js.
import { WIN } from './free.js';
import { k as sizeAt, onFormat, pr } from './view.js';
import { VH, VW } from './views.js';

export const DEEP = WIN.deep, BAR = WIN.bar;
export const FAR = 0.16, CLOSE = 0.012; // de combien glissent le ciel et le premier plan, quand la fenêtre avance d'une unité
export const HOME = { u: 0, v: 2.75 }; // sa place de départ (free.js) : la vue y est exactement la peinture
const LIP = 0.8, U = 4.6, V = [-2.05, 0.8], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let K; // (ces mesures suivent le format de la pièce : view.js)
export let UNIT; // une unité du paysage, dans le dessin
export let REACH; // le plus loin qu'un plan puisse glisser (pour far = 1)
export let CROSS; // la traverse des croisillons (decor.js) : à quelle part de la vue, depuis le haut

// Ce que le châssis laisse voir, dans le dessin ; et la place du paysage, qui dépasse un peu derrière les montants.
export function sashOf({ u, v }) { const [x, y] = pr(u - WIN.w / 2 + BAR, v + WIN.h - BAR, 8 + DEEP), [a, b] = pr(u + WIN.w / 2 - BAR, v + BAR, 8 + DEEP); return { x, y, w: a - x, h: b - y }; }
export function viewOf(win) { const s = sashOf(win), w = VW * UNIT, h = VH * UNIT; return { x: s.x + (s.w - w) / 2, y: s.y + (s.h - h) / 2, w, h }; }
onFormat(() => {
  K = sizeAt(8 + DEEP); UNIT = Math.max((WIN.w * K - 2 * BAR * K + 2 * LIP) / VW, (WIN.h * K - 2 * BAR * K + 2 * LIP) / VH);
  REACH = { x: (U * K) / UNIT, up: (-V[0] * K) / UNIT, down: (V[1] * K) / UNIT }; CROSS = (pr(0, HOME.v + WIN.h * 0.62, 8 + DEEP)[1] - viewOf(HOME).y) / (VH * UNIT);
});
// De combien un plan glisse derrière la fenêtre, en unités du paysage. lean : l'œil qui se penche, comme si la fenêtre avançait d'autant.
export const slide = (far, { u, v }, [lu, lv] = [0, 0]) => [(-far * clamp(u + lu, -U, U) * K) / UNIT, (far * clamp(v - HOME.v + lv, V[0], V[1]) * K) / UNIT];
export const padOf = (far) => far * REACH.x; // le plus loin que ce plan glisse, de chaque côté : un oiseau y attend son tour au-delà
// Au repos, l'œil se penche à peine, d'un côté puis de l'autre (SWAY : comme si la fenêtre avançait d'autant). Un mouvement coûte
// un peu à chaque image : deux suffisent, le lointain d'un bloc et le milieu. Le premier plan et le carreau, eux, ne bougent pas.
export const SWAY = 0.9;
export const swayOf = (far) => (far > 0.1 ? 0.137 : far > 0.03 ? 0.065 : 0);
