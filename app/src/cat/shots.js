// Les cadrages du chat hors de sa pièce (Cat.web.js, r3d/studio.js) : d'où on le regarde et ce que l'image montre de lui, en
// unités du chat (debout, il en fait 165 de haut). Module pur, testé dans scripts/r3dPortrait.test.mjs.
// box : [largeur, hauteur] du cadre ; mid : la hauteur qu'on vise ; pitch : de combien on le regarde d'en haut, yaw : de quel
// côté il est tourné (degrés) ; x : le milieu de l'image, vers la droite ; pose ; cam : la caméra tourne autour de lui ;
// fade : l'image s'efface vers le haut, sur cette hauteur. Ce sont ceux du chat de toujours ; à une autre étape : frameOf.
import { BASE, growOf, riseOf, SEATED } from './grow.js';

const shot = (box, mid, yaw = 0, pitch = 9, o = null) => ({ box, mid, yaw, pitch, ...o });
// À sa table (le pomodoro) : assis derrière, vu un peu d'en haut ; cam : de quel côté on voit le mieux ce qu'il fait.
const desk = (cam, x = 0) => shot([184, 174], 52, 0, 20, { pose: 'sit', cam, x, ground: [1.85, 1.6] });
// Un vêtement, de près. Le cadre est deux fois plus large que haut : il couvre la vignette de la boutique, même large.
const near = (h, mid, yaw, pitch, o) => shot([2.1 * h, h], mid, yaw, pitch, o);
export const SHOTS = {
  full: shot([152, 196], 88), head: shot([104, 108], 130, 0, 6), sleep: shot([150, 116], 50, 0, 20, { pose: 'sleep', x: -4 }),
  back: shot([152, 196], 88, 180), // (l'essayage d'une tenue : de dos)
  // (l'écran de création : ce qu'on choisit, de près)
  eyes: shot([92, 96], 121, 0, 5), ears: shot([104, 108], 128, 0, 6), tail: shot([140, 180], 84, 205, 8),
  hat: near(118, 137, 20, 6), glasses: near(84, 116, 16, 4), neck: near(96, 80, 16, 8), top: near(84, 62, 20, 8), legs: near(62, 27, 24, 10), feet: near(56, 14, 30, 16),
  bag: near(100, 60, 150, 8), sacoche: near(100, 52, -40, 8), tote: near(100, 52, -40, 8), suit: near(192, 90, 16, 8),
  ecrire: desk(-18), pc: desk(28), lire: desk(-16), peindre: desk(-8, 4), jardiner: desk(12), coudre: desk(-24),
};
// Le même cadrage à une autre étape (0 à 6). De près, il suit la partie du corps qu'il montre, où elle est et comme elle est
// grande ; à sa table, qui est à sa mesure, la scène entière ; le chat entier, lui, est cadré à mi-chemin : petit, on voit qu'il est petit.
// Le cadre garde sa forme.
const HEAD = (G) => Math.max(G.head[0], G.head[1]), BUST = (G) => Math.max(G.chest[0], G.chest[1]);
const PART = { head: HEAD, eyes: HEAD, ears: HEAD, hat: HEAD, glasses: HEAD, neck: (G) => (HEAD(G) + BUST(G)) / 2, top: BUST, bag: BUST, sacoche: BUST, tote: BUST, legs: (G) => Math.max(G.hips[0], G.hip / BASE.hip), feet: (G) => G.foot };
export function frameOf(name, stage) {
  const s = SHOTS[name], G = growOf(stage), part = PART[name]; if (G === BASE) return s;
  const k = part ? part(G) * G.size : s.cam != null ? riseOf(G, 165, SEATED) / (SEATED + 125) : (1 + G.size) / 2; return { ...s, tall: s.box[1], box: s.box.map((v) => v * k), mid: part ? riseOf(G, s.mid) : s.mid * k, x: (s.x || 0) * k };
}
// Le cadrage d'un article de la boutique : le sien, sinon celui de son rayon.
export const shotOf = (id) => { const [c, k] = String(id).split(':'); return SHOTS[k] ? k : SHOTS[c] ? c : 'full'; };
// La place qu'il prend dans la page, pour cette hauteur.
export const placeOf = (name, size) => { const [w, h] = SHOTS[name].box; return { w: (size * w) / h, h: size }; };
// Le haut de sa tenue (crown : celui du chat de toujours debout), là où son étape et sa pose le mettent ; comme pour backOf, debout.
export const topOf = (G, crown, s) => (G === BASE ? crown : crown + riseOf(G, crown, s.pose === 'sit' ? SEATED : G.hip) - riseOf(BASE, crown, s.pose === 'sit' ? SEATED : BASE.hip));
// Un très grand chapeau : on recule juste assez (1 : rien à faire). top : le point le plus haut de sa tenue.
export const backOf = (s, top) => { const sit = s.pose === 'sit'; return (s.tall || s.box[1]) < 150 || (s.pose && !sit) ? 1 : Math.max(1, (top - (sit ? 28 : 0) + 9 - s.mid + s.box[1] / 2) / s.box[1]); };
