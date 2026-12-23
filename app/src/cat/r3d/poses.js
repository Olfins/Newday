// Les poses du chat, en nombres (voir rig.js) : debout, en marche, assis, roulé en boule, en l'air. Module pur.
// Repère du chat : x à droite de l'image quand il nous regarde, y en haut, z devant lui ; 0 : ce sur quoi il est posé.
import { makePose, PF, Q } from './rig.js';

// Debout, tranquille : les bras le long du corps, la queue en point d'interrogation.
export const STAND = makePose({ hip: [0, 38.9, 0], hand: [25.5, 46.5, 5], elbow: [0.75, 0, -1], foot: [13.6, 7.4, 0.5], sole: [0, 10, 0], knee: [0.2, 0, 1], tail: [[12, 27, -25], [31, 24, -31], [43, 42, -26], [45, 74, -20]] });
// Assis comme une peluche : le poids sur le derrière, les jambes devant, les coussinets vers nous.
export const SIT = makePose({ hip: [0, 11.6, 0], hips: [-9, 0, 0], chest: [-1, 0, 0], head: [2, 0, 0], hand: [22.5, 20.5, 15], elbow: [0.9, 0.1, -0.7], foot: [20, 8.6, 27], sole: [-78, 14, 0], knee: [0.55, 1, 0.1], tail: [[17, 7, -12], [36, 5, -8], [49, 6, 8], [50, 18, 22]] });
// À sa table basse : la même, la queue dressée derrière lui (devant, il y a la table).
export const DESK = { ...SIT, n: SIT.n.map((v, i) => { const k = i - PF.t1; return k >= 0 && k < 12 ? [15, 8, -15, 30, 15, -26, 40, 37, -27, 37, 62, -21][k] : v; }) };
// Assis, la queue le long du corps, vers l'avant : sur un canapé, il n'y a pas de place derrière.
export const SEAT = makePose({ hip: [0, 11.6, 0], hips: [-11, 0, 0], chest: [-3, 0, 0], head: [3, 0, 0], hand: [22, 20.5, 14], elbow: [0.9, 0.1, -0.6], foot: [19, 8.8, 27.5], sole: [-76, 13, 0], knee: [0.5, 1, 0.1], tail: [[18, 6, -9], [33, 5, 2], [37, 5, 20], [31, 7, 38]] });
// Roulé en boule : couché sur le côté du ventre, la tête posée sur les pattes, la queue ramenée devant.
const lie = Q.frame([-0.90, 0.05, -0.42], [0.18, -0.90, 0.35]), lie2 = Q.frame([-0.88, -0.05, 0.46], [-0.10, -0.90, 0.40]);
export const SLEEP = makePose({ hip: [31, 19, -7], hips: lie, chest: lie2, head: [8, 6, 20], hand: [-12, 6.4, 22], handL: [-32, 6.4, 18], elbow: [0.5, -0.2, -0.8], elbowL: [-0.8, -0.2, -0.5], foot: [33, 7, 16], footL: [20, 7, -16], sole: [2, -40, 0], soleL: [4, -70, 0], knee: [-1, 0.2, 0.1], kneeL: [-0.8, 0.2, -0.5], tail: [[49, 8, -2], [48, 6, 16], [33, 5, 27], [9, 5, 29]], ears: [-6, 6, -4, 5], lid: 1 });
// En pain de mie : les pattes rentrées, le dos rond, le menton posé devant (dans son panier, sur un coussin) ; éveillé, la tête haute.
const loaf = { hip: [0, 19, -19], hips: Q.frame([0, 0.62, 0.78], [0, -0.78, 0.62]), hand: [15.5, 6.6, 25], elbow: [0.9, 0, -0.5], foot: [21, 6.8, -10], sole: [0, 24, 0], knee: [0.8, 0.5, 0.6], tail: [[16, 7, -38], [37, 5, -30], [45, 5, -8], [42, 6, 16]] };
export const LOAF = makePose({ ...loaf, chest: Q.frame([0, -0.46, 0.89], [0, -0.89, -0.46]), head: [9, 0, 5], ears: [-5, 5, -5, 5], lid: 1 });
export const REST = makePose({ ...loaf, chest: Q.frame([0, 0.12, 0.99], [0, -0.99, 0.12]), head: [1, 0, 0] });
// La même, dans son panier : la queue fait le tour à l'intérieur, contre l'osier.
const inside = { ...loaf, tail: [[13, 9, -33], [30, 8, -25], [39, 9, -8], [35, 11, 10]] };
export const CURL = makePose({ ...inside, chest: Q.frame([0, -0.46, 0.89], [0, -0.89, -0.46]), head: [9, 0, 5], ears: [-5, 5, -5, 5], lid: 1 });
export const PEEK = makePose({ ...inside, chest: Q.frame([0, 0.12, 0.99], [0, -0.99, 0.12]), head: [1, 0, 0] });
// Le nez dans sa gamelle : ramassé, la tête basse.
export const EAT = makePose({ ...loaf, chest: Q.frame([0, -0.18, 0.98], [0, -0.98, -0.18]), head: [6, 0, 0], ears: [-3, 6, -3, 6] });
// Dans un fauteuil étroit, la queue remonte le long du dossier ; assoupi, la tête tombe un peu en avant, sur le côté.
const up = [[15, 9, -14], [21, 24, -15], [23, 44, -14], [17, 62, -9]];
export const NEST = makePose({ hip: [0, 11.6, 0], hips: [-11, 0, 0], chest: [-3, 0, 0], head: [3, 0, 0], hand: [19, 19, 17], elbow: [0.8, 0.1, -0.7], foot: [17, 8.8, 27.5], sole: [-76, 13, 0], knee: [0.4, 1, 0.1], tail: up });
export const DOZE = makePose({ hip: [0, 11.6, 0], hips: [-13, 0, 0], chest: [2, 0, 2], head: [17, -5, 13], hand: [16, 17, 18], elbow: [0.8, 0.1, -0.6], foot: [17, 8.8, 27], sole: [-70, 16, 0], knee: [0.4, 1, 0.1], tail: up, ears: [-5, 5, -5, 5], lid: 1 });
// Assis au bord d'une chaise, d'un tabouret, d'un perchoir : les jambes pendent, la queue aussi.
export const PERCH = makePose({ hip: [0, 11.6, 0], hips: [-7, 0, 0], chest: [-1, 0, 0], head: [3, 0, 0], hand: [19, 19.5, 17], elbow: [0.9, 0.1, -0.6], foot: [12.6, -5, 25], sole: [-26, 9, 0], knee: [0.12, 1, 0.5], tail: [[17, 9, -13], [33, 10, -16], [42, -8, -14], [41, -26, -5]] });
// Ramassé avant de sauter ; en l'air ; à la réception.
export const CROUCH = makePose({ hip: [0, 24, -4], hips: [24, 0, 0], chest: [26, 0, 0], head: [-6, 0, 0], hand: [24, 24, 8], elbow: [0.8, 0.2, -1], foot: [15, 7.4, 1], sole: [0, 12, 0], knee: [0.4, 0, 1], tail: [[4, 22, -28], [10, 20, -48], [16, 24, -64], [18, 34, -76]] });
export const LEAP = makePose({ hip: [0, 42, 0], hips: [14, 0, 0], chest: [8, 0, 0], head: [-8, 0, 0], hand: [33, 86, 20], elbow: [0.9, -0.2, -0.3], foot: [14, 17, -10], sole: [34, 8, 0], knee: [0.25, 0, 1], tail: [[2, 26, -30], [6, 14, -48], [8, 6, -66], [8, 8, -84]], ears: [-10, 0, -10, 0] });
export const TUCK = makePose({ hip: [0, 32, 2], hips: [-6, 0, 0], chest: [4, 0, 0], head: [4, 0, 0], hand: [32, 60, 22], elbow: [1, 0, -0.4], foot: [17, 18, 20], sole: [-42, 12, 0], knee: [0.4, 0.6, 0.8], tail: [[10, 28, -26], [22, 40, -36], [30, 62, -34], [32, 86, -26]], ears: [-14, 4, -14, 4] });
// Surpris : tout droit, les oreilles en arrière, la queue en l'air.
export const ALERT = makePose({ hip: [0, 39.2, -1], hips: [-4, 0, 0], chest: [-6, 0, 0], head: [0, 0, 0], hand: [29, 58, 12], elbow: [1, 0, -0.6], foot: [15.5, 7.4, 1], sole: [0, 14, 0], tail: [[2, 40, -28], [3, 62, -36], [3, 88, -34], [1, 112, -26]], ears: [-26, 14, -26, 14] });
export const POSES = { stand: STAND, sit: SIT, desk: DESK, seat: SEAT, sleep: SLEEP, loaf: LOAF, rest: REST, curl: CURL, peek: PEEK, nest: NEST, doze: DOZE, perch: PERCH, crouch: CROUCH, leap: LEAP, tuck: TUCK, alert: ALERT, eat: EAT };

// La marche : ph, l'avancée dans le pas (0 à 1 : deux pas) ; w : la force (0 à 1) ; stride : la longueur d'un appui.
// Le pied posé recule exactement à la vitesse de la marche : il ne glisse pas.
export function walkInto(P, ph, w, stride = 25) {
  const n = P.n, tau = Math.PI * 2, HOLD = 0.56, put = (k, v) => { for (let i = 0; i < 3; i++) n[PF[k] + i] += (v[i] - n[PF[k] + i]) * w; };
  const c = Math.cos(ph * tau), s = Math.sin(ph * tau), lift2 = Math.cos(ph * tau * 2);
  const foot = (p) => { p = ((p % 1) + 1) % 1; if (p < HOLD) { const u = p / HOLD; return { z: stride * (0.5 - u), y: 7.4 + 2.2 * Math.max(0, u - 0.75) * 4 * 0.5, a: u > 0.7 ? (u - 0.7) * 90 : u < 0.12 ? -(0.12 - u) * 150 : 0 }; } const u = (p - HOLD) / (1 - HOLD), e = u * u * (3 - 2 * u); return { z: stride * (e - 0.5), y: 8.5 + 7.5 * Math.sin(Math.PI * Math.min(1, u * 1.05)), a: 27 * (1 - u) * (1 - u) - 18 * u * u }; };
  const R = foot(ph), L = foot(ph + 0.5);
  put('fR', [11.6, R.y, R.z]); put('fL', [-11.6, L.y, L.z]); put('kR', [0.12, 0, 1]); put('kL', [-0.12, 0, 1]);
  put('hip', [-1.9 * s * -1, 37.6 + 0.9 * -lift2, 1.5]);
  // les bras balancent à l'opposé des jambes
  const sw = 13 * c; put('hR', [25.5 + 1.5 * Math.abs(c), 48.5 + Math.max(0, -sw) * 0.32, 5 - sw * 0.95]); put('hL', [-25.5 - 1.5 * Math.abs(c), 48.5 + Math.max(0, sw) * 0.32, 5 + sw * 0.95]);
  put('eR', [0.8, -0.1, -1]); put('eL', [-0.8, -0.1, -1]);
  const q = [Q.euler(5, 7 * c, 3.4 * s), Q.euler(6.5, -6.5 * c, -2.2 * s), Q.euler(1.5 + 1.2 * lift2, 1.5 * c, -1.4 * s), Q.euler(L.a, -5, 0), Q.euler(R.a, 5, 0)];
  for (let i = 0; i < 5; i++) P.q[i] = Q.mix(P.q[i], q[i], w);
  const k = 9 * s; put('t1', [3 + k * 0.3, 27, -27]); put('t2', [7 + k * 0.8, 25, -45]); put('t3', [9 + k * 1.2, 38, -60]); put('t4', [7 + k * 1.4, 62, -64]);
  return P;
}
