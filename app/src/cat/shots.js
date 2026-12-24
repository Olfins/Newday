// Les cadrages du chat hors de sa pièce (Cat.web.js, r3d/studio.js) : d'où on le regarde et ce que l'image montre de lui, en
// unités du chat (debout, il en fait 165 de haut). Module pur, testé dans scripts/r3dPortrait.test.mjs.
// box : [largeur, hauteur] du cadre ; mid : la hauteur qu'on vise ; pitch : de combien on le regarde d'en haut, yaw : de quel
// côté il est tourné (degrés) ; x : le milieu de l'image, vers la droite ; pose ; cam : la caméra tourne autour de lui ;
// fade : l'image s'efface vers le haut, sur cette hauteur.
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
// Le cadrage d'un article de la boutique : le sien, sinon celui de son rayon.
export const shotOf = (id) => { const [c, k] = String(id).split(':'); return SHOTS[k] ? k : SHOTS[c] ? c : 'full'; };
// La place qu'il prend dans la page, pour cette hauteur.
export const placeOf = (name, size) => { const [w, h] = SHOTS[name].box; return { w: (size * w) / h, h: size }; };
// Un très grand chapeau : on recule juste assez (1 : rien à faire). top : le point le plus haut de sa tenue.
export const backOf = (s, top) => { const sit = s.pose === 'sit'; return s.box[1] < 150 || (s.pose && !sit) ? 1 : Math.max(1, (top - (sit ? 28 : 0) + 9 - s.mid + s.box[1] / 2) / s.box[1]); };
