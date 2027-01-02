// Les cadrages du chat hors de sa pièce (Cat.web.js, r3d/studio.js) : d'où on le regarde et ce que l'image montre de lui, en
// unités du chat (debout, il en fait 165 de haut). Module pur, testé dans scripts/r3dPortrait.test.mjs.
// box : [largeur, hauteur] du cadre ; mid : la hauteur qu'on vise ; pitch : de combien on le regarde d'en haut, yaw : de quel
// côté il est tourné (degrés) ; x : le milieu de l'image, vers la droite ; pose ; cam : la caméra tourne autour de lui ;
// fade : l'image s'efface vers le haut, sur cette hauteur. Ce sont ceux du chat de toujours ; à une autre étape : frameOf.
import { BASE, growOf, riseOf, SEATED } from './grow.js';

const shot = (box, mid, yaw = 0, pitch = 9, o = null) => ({ box, mid, yaw, pitch, ...o });
// À sa table (le pomodoro) : assis derrière, vu un peu d'en haut ; cam : de quel côté on voit le mieux ce qu'il fait ; up : de combien
// il se redresse, quand il se redresse beaucoup (un grand chapeau monte avec lui : backOf).
const desk = (cam, x = 0, up = 0) => shot([184, 174], 52, 0, 20, { pose: 'sit', cam, x, up, ground: [1.85, 1.6] });
// Un vêtement, de près. Le cadre est deux fois plus large que haut : il couvre la vignette de la boutique, même large.
const near = (h, mid, yaw, pitch, o) => shot([2.1 * h, h], mid, yaw, pitch, o);
export const SHOTS = {
  full: shot([152, 196], 88), head: shot([104, 108], 130, 0, 6), sleep: shot([150, 116], 50, 0, 20, { pose: 'sleep', x: -4 }),
  buste: shot([124, 132], 101, 0, 5), // (le portrait de son passeport)
  back: shot([152, 196], 88, 180), // (l'essayage d'une tenue : de dos)
  // (l'écran de création : ce qu'on choisit, de près)
  eyes: shot([92, 96], 121, 0, 5), ears: shot([104, 108], 128, 0, 6), tail: shot([140, 180], 84, 205, 8),
  hat: near(118, 137, 20, 6), glasses: near(84, 116, 16, 4), neck: near(96, 80, 16, 8), top: near(84, 62, 20, 8), legs: near(62, 27, 24, 10), feet: near(56, 14, 30, 16),
  bag: near(100, 60, 150, 8), sacoche: near(100, 52, -40, 8), tote: near(100, 52, -40, 8), suit: near(192, 90, 16, 8),
  // (les collections Boss : une robe en entier, une jupe, un petit chapeau à plume, un collier, un sac porté devant)
  tailleur: near(100, 51, 20, 8), bal: near(112, 45, 20, 8), pois: near(104, 49, 20, 8), plissee: near(68, 38, 24, 10), bibi: near(112, 142, 16, 6), perles: near(78, 80, 16, 8), riviere: near(70, 80, 16, 8),
  // (Skater : la boîte de sardines, portée devant ; les écouteurs, de plus près qu'une écharpe)
  sardines: near(92, 56, -34, 8), audio: near(80, 80, 16, 8),
  mallette: near(104, 54, -40, 8), minaudiere: near(92, 56, -40, 8), docteur: near(100, 54, -40, 8), panier: near(100, 54, -40, 8),
  ecrire: desk(-18), pc: desk(28), lire: desk(-16), peindre: desk(-8, 4), jardiner: desk(12), coudre: desk(-24),
  ranger: desk(-20, 0, 1), cubes: desk(-16, 0, 2), plier: desk(-10), maquette: desk(-18, 0, 4), agenda: desk(-14, 0, 7), appel: desk(-12, 0, 6), comptes: desk(-10, 0, 5),
  signer: desk(-14, 0, 7), visio: desk(-20, 0, 3), echecs: desk(-12, 0, 7),
};
// Le même cadrage à une autre étape (0 à 6). De près, il suit la partie du corps qu'il montre, où elle est et comme elle est
// grande ; à sa table, qui est à sa mesure, la scène entière ; le chat entier, lui, est cadré à mi-chemin : petit, on voit qu'il est petit.
// Le cadre garde sa forme.
const HEAD = (G) => Math.max(G.head[0], G.head[1]), BUST = (G) => Math.max(G.chest[0], G.chest[1]);
const NECK = (G) => (HEAD(G) + BUST(G)) / 2, LEGS = (G) => Math.max(G.hips[0], G.hip / BASE.hip), GOWN = (G) => Math.max(BUST(G), LEGS(G));
const PART = { head: HEAD, buste: HEAD, eyes: HEAD, ears: HEAD, hat: HEAD, bibi: HEAD, glasses: HEAD, neck: NECK, perles: NECK, riviere: NECK, audio: NECK, top: BUST, tailleur: GOWN, bal: GOWN, pois: GOWN, bag: BUST, sacoche: BUST, tote: BUST, mallette: BUST, minaudiere: BUST, docteur: BUST, panier: BUST, sardines: BUST, legs: LEGS, plissee: LEGS, feet: (G) => G.foot };
export function frameOf(name, stage) {
  const s = SHOTS[name], G = growOf(stage), part = PART[name]; if (G === BASE) return s;
  const k = part ? part(G) * G.size : s.cam != null ? riseOf(G, 165, SEATED) / (SEATED + 125) : (1 + G.size) / 2; return { ...s, tall: s.box[1], box: s.box.map((v) => v * k), mid: part ? riseOf(G, s.mid) : s.mid * k, x: (s.x || 0) * k };
}
// Les mêmes cadrages avec le dessin à plat (CatFlat.js) : [sa hauteur, son haut (dans un cadre haut de 1), seulement la tête].
const TOP = [0.93, 0.035, true], ALL = [0.88, 0.06], SKIRT = [1.455, -0.564], GEM = [1.75, -0.43], DRESS = [1.4, -0.4], HELD = [1.4, -0.34];
export const FLATS = {
  full: [1, 0], head: [1, 0, true], buste: [1.36, -0.02], eyes: [1, 0, true], ears: [1, 0, true], tail: [1, 0], sleep: [2.1, -1.1],
  hat: TOP, bibi: TOP, glasses: TOP, neck: [1.36, -0.04], perles: GEM, riviere: GEM, audio: GEM, top: [1.36, -0.09], tailleur: DRESS, bal: DRESS, pois: DRESS, legs: SKIRT, plissee: SKIRT, feet: [1.727, -0.89],
  suit: ALL, bag: ALL, sacoche: ALL, tote: ALL, mallette: HELD, minaudiere: HELD, docteur: HELD, panier: HELD, sardines: HELD,
};
// Le cadrage d'un article de la boutique : le sien, sinon celui de son rayon.
export const shotOf = (id) => { const [c, k] = String(id).split(':'); return SHOTS[k] ? k : SHOTS[c] ? c : 'full'; };
// La place qu'il prend dans la page, pour cette hauteur.
export const placeOf = (name, size) => { const [w, h] = SHOTS[name].box; return { w: (size * w) / h, h: size }; };
// Le haut de sa tenue (crown : celui du chat de toujours debout), là où son étape et sa pose le mettent ; comme pour backOf, debout.
export const topOf = (G, crown, s) => (G === BASE ? crown : crown + riseOf(G, crown, s.pose === 'sit' ? SEATED : G.hip) - riseOf(BASE, crown, s.pose === 'sit' ? SEATED : BASE.hip));
// Un très grand chapeau : on recule juste assez (1 : rien à faire). top : le point le plus haut de sa tenue.
export const backOf = (s, top) => { const sit = s.pose === 'sit'; return (s.tall || s.box[1]) < 150 || (s.pose && !sit) ? 1 : Math.max(1, (top - (sit ? 28 : 0) + 9 + (s.up || 0) - s.mid + s.box[1] / 2) / s.box[1]); };
