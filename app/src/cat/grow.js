// Comment le chat grandit : ses proportions, sa posture et le rythme de ses gestes à chaque étape (stages.js). Module pur,
// testé dans scripts/grow.test.mjs. Il n'y a qu'une sculpture (r3d/catBody.js), celle du « Bon compagnon » : à chaque étape,
// chaque os l'étire à sa façon (r3d/rig.js), et les vêtements, cousus sur les mêmes os, suivent sans retouche.
// Rien ici ne touche à ce que le joueur a choisi : ni paupières, ni forme des yeux, ni sourire. Une mine, c'est un geste
// qui passe (r3d/gestures.js), jamais son visage au repos.
//
// size : sa taille ; head, hips, spine, chest, neck : [largeur, hauteur, épaisseur] de chaque partie ; ear, arm, leg, tail :
// [longueur, grosseur] ; hand, foot ; eye : la taille de ses yeux, eyeAt : [écart, hauteur] de combien ils bougent ;
// whisk : ses moustaches ; jaw : des joues plus carrées ; pupil ; gaze : [côté, hauteur] de son regard au repos ;
// stand, sit : sa posture debout et assis (r3d/poses.js), hip : la hauteur de son bassin, debout ; tempo : la vitesse de ses gestes ;
// own : le petit geste de son âge.
export const BASE = { size: 1, head: [1, 1, 1], ear: [1, 1], hips: [1, 1, 1], spine: [1, 1, 1], chest: [1, 1, 1], neck: [1, 1, 1], arm: [1, 1], hand: 1, leg: [1, 1], foot: 1, tail: [1, 1], eye: 1, eyeAt: [0, 0], whisk: 1, jaw: 0, pupil: 1, gaze: [0, 0], stand: 'stand', sit: 'sit', hip: 38.9, tempo: 1, own: null };
const GROW = [
  { size: 0.78, head: [1.3, 1.24, 1.24], ear: [0.8, 1], hips: [1.04, 0.9, 1.06], spine: [1, 0.9, 1.04], chest: [0.94, 0.9, 0.96], arm: [0.86, 1.04], hand: 1.1, leg: [0.82, 1.06], foot: 1.1, tail: [0.62, 0.86], eye: 1.2, eyeAt: [0.8, -2.4], whisk: 0.72, pupil: 1.06, stand: 'kit', sit: 'kitSit', hip: 34.6, tempo: 1.22, own: 'oops' },
  { size: 0.86, head: [1.2, 1.16, 1.16], ear: [0.88, 1], hips: [1.02, 0.94, 1.03], spine: [0.99, 0.94, 1.02], chest: [0.96, 0.94, 0.97], arm: [0.92, 1.02], hand: 1.07, leg: [0.88, 1.04], foot: 1.07, tail: [0.76, 0.9], eye: 1.13, eyeAt: [0.5, -1.5], whisk: 0.82, pupil: 1.04, stand: 'cur', sit: 'curSit', hip: 36, tempo: 1.14, own: 'oops' },
  { size: 0.94, head: [1.09, 1.07, 1.07], ear: [0.96, 1], hips: [1, 0.97, 1.01], spine: [0.99, 0.97, 1], chest: [0.98, 0.97, 0.98], arm: [0.97, 1], hand: 1.03, leg: [0.95, 1.01], foot: 1.03, tail: [0.9, 0.95], eye: 1.06, eyeAt: [0.2, -0.7], whisk: 0.92, pupil: 1.02, stand: 'exp', sit: 'expSit', hip: 37.6, tempo: 1.06 },
  {},
  { head: [0.94, 0.955, 0.95], ear: [1.04, 0.98], hips: [0.94, 1.04, 0.95], spine: [0.92, 1.07, 0.95], chest: [0.99, 1.05, 1], arm: [1.05, 0.98], leg: [1.1, 0.98], tail: [1.06, 0.95], eye: 0.97, whisk: 1.04, stand: 'sly', sit: 'slySit', hip: 42.3, tempo: 0.94 },
  { head: [0.9, 0.93, 0.915], ear: [1.06, 0.97], hips: [0.93, 1.06, 0.95], spine: [0.92, 1.1, 0.95], chest: [1.05, 1.09, 1.03], neck: [1.04, 1.02, 1.04], arm: [1.1, 0.99], leg: [1.2, 0.99], tail: [1.12, 0.96], eye: 0.95, eyeAt: [0, 0.2], whisk: 1.1, stand: 'tall', sit: 'tallSit', hip: 44.8, tempo: 0.88 },
  { head: [0.98, 0.955, 0.98], ear: [1.02, 1], hips: [0.98, 1.05, 0.99], spine: [1.08, 1.1, 1.06], chest: [1.28, 1.12, 1.2], neck: [1.2, 1.02, 1.15], arm: [1.08, 1.12], hand: 1.08, leg: [1.16, 1.05], foot: 1.05, tail: [1.06, 1.06], eye: 0.94, eyeAt: [0, 0.4], whisk: 1.16, jaw: 1.8, gaze: [0, -0.1], stand: 'boss', sit: 'bossSit', hip: 43.6, tempo: 0.78, own: 'poise' },
].map((g) => (Object.keys(g).length ? { ...BASE, ...g } : BASE));
// Le chat de l'étape st (0 à 6) ; sans étape connue, celui de toujours.
export const growOf = (st) => GROW[st] || BASE;

// Où arrive, debout, une hauteur y du chat de toujours (165 de haut), en unités du chat de toujours : pour cadrer (shots.js),
// placer sa bulle, savoir jusqu'où monte un chapeau.
const JOINTS = [[40, 'hips'], [53, 'spine'], [69, 'chest'], [84, 'neck'], [93, 'head']];
export function riseOf(G, y) {
  if (y <= 40) return ((y * G.hip) / 40) * G.size;
  let h = G.hip; JOINTS.forEach(([from, k], i) => { const to = JOINTS[i + 1] ? JOINTS[i + 1][0] : Infinity; if (y > from) h += (Math.min(y, to) - from) * G[k][1]; });
  return h * G.size;
}
