// Les poses du chat, en nombres (voir rig.js) : debout, en marche, assis, roulé en boule, en l'air. Module pur.
// Repère du chat : x à droite de l'image quand il nous regarde, y en haut, z devant lui ; 0 : ce sur quoi il est posé.
import { clonePose, makePose, PF, Q } from './rig.js';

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
export const SLEEP = makePose({ hip: [31, 19, -7], hips: lie, chest: lie2, head: [8, 6, 20], hand: [-12, 6.4, 22], handL: [-32, 6.4, 18], elbow: [0.5, -0.2, -0.8], elbowL: [-0.8, -0.2, -0.5], foot: [33, 7, 16], footL: [24, 14, -4], sole: [2, -40, 0], soleL: [4, -70, 0], knee: [-1, 0.2, 0.1], kneeL: [-1, 0.6, 0.3], tail: [[49, 8, -2], [48, 6, 16], [33, 5, 27], [9, 5, 29]], ears: [-6, 6, -4, 5], lid: 1 });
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

// ---------- Ses postures, d'étape en étape (grow.js) ----------
// Chaton : tout ramassé, les pattes contre lui ; assis, il s'appuie devant.
const KIT = makePose({ hip: [0, 34.6, 0], hips: [3, 0, 0], chest: [-3, 0, 0], head: [-3, 0, 6], hand: [13.5, 52, 16], elbow: [0.9, -0.4, -0.5], foot: [12.6, 8.1, 1], sole: [0, -10, 0], knee: [0, 0, 1], tail: [[11, 27, -22], [22, 27, -26], [31, 38, -24], [33, 58, -18]], ears: [0, 3, 0, 3] });
const KIT_SIT = makePose({ hip: [0, 11.8, 0], hips: [2, 0, 0], chest: [8, 0, 0], head: [-6, 0, 7], hand: [12, 24, 22], elbow: [1, 0.1, -0.4], foot: [23, 9, 22], sole: [-72, 24, 0], knee: [0.8, 1, 0.1], tail: [[17, 7, -12], [30, 7, -10], [40, 14, -6], [44, 26, 0]], ears: [0, 3, 0, 3] });
// Petit curieux : penché en avant, la tête de côté, une patte levée.
const CUR = makePose({ hip: [0, 36, -1], hips: [6, 0, 0], chest: [6, 0, 0], head: [-6, 0, -7], hand: [24, 46, 8], handL: [-13, 66, 21], elbow: [0.75, 0, -1], elbowL: [-1, -0.5, -0.2], foot: [12.6, 8, 0.5], sole: [0, -3, 0], knee: [0.1, 0, 1], tail: [[12, 28, -24], [26, 27, -30], [37, 42, -28], [35, 66, -20]], ears: [3, -2, 3, -2] });
const CUR_SIT = makePose({ hip: [0, 11.8, 0], hips: [-3, 0, 0], chest: [5, 0, 0], head: [-5, 0, -7], hand: [20, 17, 17], handL: [-12, 58, 24], elbow: [0.9, 0.1, -0.7], elbowL: [-1, -0.5, -0.2], foot: [21.5, 8.9, 25], sole: [-76, 18, 0], knee: [0.65, 1, 0.1], tail: [[17, 7, -12], [34, 6, -9], [46, 9, 2], [49, 22, 12]], ears: [3, -2, 3, -2] });
// Jeune explorateur : redressé, les bras un peu ouverts, la queue en l'air.
const EXP = makePose({ hip: [0, 37.6, 0], hips: [-1, 0, 0], chest: [-4, 0, 0], head: [-3, 0, 3], hand: [29, 48, 7], elbow: [0.8, 0, -0.8], foot: [15, 7.6, 0.5], sole: [0, 12, 0], knee: [0.2, 0, 1], tail: [[12, 28, -26], [29, 30, -32], [42, 52, -30], [41, 86, -22]], ears: [2, -1, 2, -1] });
const EXP_SIT = makePose({ hip: [0, 11.6, 0], hips: [-7, 0, 0], chest: [-2, 0, 0], head: [-1, 0, 3], hand: [23, 19, 17], elbow: [0.9, 0.1, -0.7], foot: [21, 8.7, 26], sole: [-78, 16, 0], knee: [0.6, 1, 0.1], tail: [[17, 7, -12], [35, 6, -8], [47, 12, 4], [49, 30, 14]] });
// Chat malin : une patte sur la hanche, le poids sur une jambe.
const SLY = makePose({ hip: [-1.6, 42.3, 0], hips: [-2, 0, 3], chest: [-3, 0, -3], head: [0, 0, 4], hand: [24, 55.5, 5], handL: [-24, 49.5, 4], elbow: [1, 0.15, -0.25], elbowL: [-0.75, 0, -1], foot: [14.5, 7.5, 2], footL: [-11.6, 7.5, 0], sole: [0, 20, 0], soleL: [0, -8, 0], knee: [0.3, 0, 1], tail: [[12, 26, -28], [31, 24, -33], [43, 44, -30], [42, 78, -24]] });
const SLY_SIT = makePose({ hip: [0, 11.6, 0], hips: [-8, 0, 2], chest: [-2, 0, -2], head: [1, 0, 4], hand: [23.5, 21, 16], handL: [-14, 20.5, 19], elbow: [1, 0.25, -0.3], elbowL: [-1, 0.1, -0.5], foot: [20, 8.7, 27], footL: [-15, 8.7, 28], sole: [-80, 14, 0], knee: [0.55, 1, 0.1], tail: [[17, 7, -12], [36, 5, -8], [49, 6, 8], [48, 20, 22]] });
// Grand chat : élancé, le dos droit, les pieds joints.
const TALL = makePose({ hip: [0, 44.8, 0], hips: [-2, 0, 0], chest: [-3, 0, 0], head: [1, 0, 0], hand: [22.5, 52.5, 2], elbow: [0.8, 0, -1], foot: [11, 7.5, 0.5], sole: [0, 6, 0], knee: [0.1, 0, 1], tail: [[10, 26, -28], [27, 25, -36], [38, 46, -34], [34, 82, -30]] });
const TALL_SIT = makePose({ hip: [0, 11.8, 0], hips: [-5, 0, 0], chest: [-3, 0, 0], head: [1, 0, 0], hand: [12, 21, 20], elbow: [1, 0.1, -0.5], foot: [14, 8.8, 29], sole: [-80, 8, 0], knee: [0.2, 1, 0.1], tail: [[17, 7, -12], [36, 5, -8], [48, 6, 10], [44, 14, 28]] });
// Mini-boss : le menton levé, les pattes sur les hanches ; assis, une patte posée sur l'autre.
const BOSS = makePose({ hip: [0, 43.6, 0], hips: [-4, 0, 0], chest: [-7, 0, 0], head: [-7, 0, 0], hand: [25, 58.5, 5], elbow: [1, 0.15, -0.25], foot: [16.5, 7.6, 1], sole: [0, 20, 0], knee: [0.3, 0, 1], tail: [[12, 26, -28], [32, 25, -30], [44, 48, -28], [40, 84, -22]] });
const BOSS_SIT = makePose({ hip: [0, 11.8, 0], hips: [-10, 0, 0], chest: [-5, 0, 0], head: [-6, 0, 0], hand: [-0.5, 48.6, 27.5], handL: [-10.5, 45, 20.5], elbow: [1, -0.4, 0], elbowL: [-1, -0.35, -0.2], foot: [24, 8.8, 26], sole: [-80, 20, 0], knee: [0.8, 1, 0.1], tail: [[17, 7.6, -12], [36, 5.8, -8], [49, 6.6, 8], [50, 18, 22]] });
const AGED = { kit: KIT, kitSit: KIT_SIT, cur: CUR, curSit: CUR_SIT, exp: EXP, expSit: EXP_SIT, sly: SLY, slySit: SLY_SIT, tall: TALL, tallSit: TALL_SIT, boss: BOSS, bossSit: BOSS_SIT };

// Plus lourd (W : 0 à 3) : couché (et tout petit, assis), son ventre plus épais le lève ; debout et assis, ses pattes s'écartent pour rester
// devant un ventre rond. Pour chaque unité de poids : de combien monte le bassin, ou de combien bouge la patte droite (puis
// la gauche ; par défaut, la même en miroir). Change la pose p, qui est la pose name.
const LIFT = { sleep: 2.4, loaf: 2.2, rest: 2.2, curl: 2.2, peek: 2.2, eat: 2.2, kitSit: 0.3, curSit: 0.45 };
const ROUND = { stand: [[4, 3, 0.3]], sit: [[4.2, 3.5, -0.3]], kit: [[5.4, 2.7, 1]], kitSit: [[4, 4, 2]], cur: [[4, 3, 0.3], [-1, 1.3, 2]], curSit: [[5, 4.5, -1], [-3.2, -2.6, 1.6]], exp: [[3.3, 2.7, 0]], expSit: [[4, 4, -1]], sly: [[4.3, 1.5, 1.7], [-4, 3, 0.3]], slySit: [[4, 3.3, -0.3], [-6.5, 3.5, -1.3]], tall: [[4.5, 2.5, 0.7]], tallSit: [[7, 3.3, -1.7]], boss: [[3.5, 2, 2.3]], bossSit: [[1.6, 1.4, 1.1], [-1.4, 1.4, 1.6]] };
export const heavier = (name) => !!(LIFT[name] || ROUND[name]);
export function fatten(p, name, W) {
  const r = ROUND[name]; if (LIFT[name]) p.n[PF.hip + 1] += LIFT[name] * W; if (!r) return p;
  const R = r[0], L = r[1] || [-R[0], R[1], R[2]]; for (let i = 0; i < 3; i++) { p.n[PF.hR + i] += R[i] * W; p.n[PF.hL + i] += L[i] * W; }
  return p;
}
// Habillé et tout rond, il ouvre les jambes quand il s'assoit (k : 0 à 1, wear.js) : ses semelles passent de chaque côté de son ventre, au lieu de
// s'enfoncer dans son haut. De combien de degrés, d'après sa façon de s'asseoir à cet âge (petit, il a les pattes courtes) : par terre, puis sur un
// siège (on : 1), où ses pieds pendent plus loin devant lui, et où il y a des accoudoirs. Change la pose p.
const OPEN = { kitSit: [27, 22], curSit: [16, 11], expSit: [11, 0], sit: [8, 0], tallSit: [7, 0] };
export function opened(p, G, k, on = 0) {
  const a = OPEN[G.sit] ? OPEN[G.sit][on] * k : 0, c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), turn = (at, m, x0) => { const x = m * p.n[at] - x0, z = p.n[at + 2]; p.n[at] = m * (x0 + x * c + z * s); p.n[at + 2] = z * c - x * s; };
  if (a) for (const [n, i, m] of [['L', 3, -1], ['R', 4, 1]]) { turn(PF['f' + n], m, 13.6 * G.hips[0]); turn(PF['k' + n], m, 0); p.q[i] = Q.mul(Q.axis(0, 1, 0, m * a), p.q[i]); }
  return p;
}
// Couché en boule, sa queue passe devant ses pieds : de grosses chaussures (toe : de combien elles dépassent) la repoussent d'autant. Change la pose p.
export const detour = (p, toe) => { for (const [t, k] of toe ? [['t2', 0.5], ['t3', 1], ['t4', 1]] : []) p.n[PF[t] + 2] += toe * k; return p; };
export const POSES = { ...AGED, stand: STAND, sit: SIT, desk: DESK, seat: SEAT, sleep: SLEEP, loaf: LOAF, rest: REST, curl: CURL, peek: PEEK, nest: NEST, doze: DOZE, perch: PERCH, crouch: CROUCH, leap: LEAP, tuck: TUCK, alert: ALERT, eat: EAT };

// Assis à sa table, encore petit (k : 0 à 1, desk.big de grow.js) : elle est basse, la pointe de ses pieds part sur les côtés pour tenir dessous.
export const splayed = (p, k) => { if (!k) return p; const q = clonePose(p); for (const [f, i, s] of [['fL', 3, 1], ['fR', 4, -1]]) { q.n[PF[f]] += 5 * s * k; q.q[i] = Q.mul(Q.axis(0, 0, 1, 58 * s * k), q.q[i]); } return q; };

// La même pose, le bassin plus haut de dy (de plus longues jambes, ou de plus courtes).
export const raised = (p, dy) => { if (!dy) return p; const q = clonePose(p); q.n[PF.hip + 1] += dy; return q; };
// La marche : ph, l'avancée dans le pas (0 à 1 : deux pas) ; w : la force (0 à 1) ; stride : la longueur d'un appui ; tall : de
// combien son bassin est plus haut que celui du chat de toujours.
// Le pied posé recule exactement à la vitesse de la marche : il ne glisse pas.
export function walkInto(P, ph, w, stride = 25, tall = 0) {
  const n = P.n, tau = Math.PI * 2, HOLD = 0.56, put = (k, v) => { for (let i = 0; i < 3; i++) n[PF[k] + i] += (v[i] - n[PF[k] + i]) * w; };
  const c = Math.cos(ph * tau), s = Math.sin(ph * tau), lift2 = Math.cos(ph * tau * 2);
  const foot = (p) => { p = ((p % 1) + 1) % 1; if (p < HOLD) { const u = p / HOLD; return { z: stride * (0.5 - u), y: 7.4 + 2.2 * Math.max(0, u - 0.75) * 4 * 0.5, a: u > 0.7 ? (u - 0.7) * 90 : u < 0.12 ? -(0.12 - u) * 150 : 0 }; } const u = (p - HOLD) / (1 - HOLD), e = u * u * (3 - 2 * u); return { z: stride * (e - 0.5), y: 8.5 + 7.5 * Math.sin(Math.PI * Math.min(1, u * 1.05)), a: 27 * (1 - u) * (1 - u) - 18 * u * u }; };
  const R = foot(ph), L = foot(ph + 0.5);
  put('fR', [11.6, R.y, R.z]); put('fL', [-11.6, L.y, L.z]); put('kR', [0.12, 0, 1]); put('kL', [-0.12, 0, 1]);
  put('hip', [-1.9 * s * -1, 37.6 + tall + 0.9 * -lift2, 1.5]);
  // les bras balancent à l'opposé des jambes
  const sw = 13 * c; put('hR', [25.5 + 1.5 * Math.abs(c), 48.5 + tall + Math.max(0, -sw) * 0.32, 5 - sw * 0.95]); put('hL', [-25.5 - 1.5 * Math.abs(c), 48.5 + tall + Math.max(0, sw) * 0.32, 5 + sw * 0.95]);
  put('eR', [0.8, -0.1, -1]); put('eL', [-0.8, -0.1, -1]);
  const q = [Q.euler(5, 7 * c, 3.4 * s), Q.euler(6.5, -6.5 * c, -2.2 * s), Q.euler(1.5 + 1.2 * lift2, 1.5 * c, -1.4 * s), Q.euler(L.a, -5, 0), Q.euler(R.a, 5, 0)];
  for (let i = 0; i < 5; i++) P.q[i] = Q.mix(P.q[i], q[i], w);
  const k = 9 * s; put('t1', [3 + k * 0.3, 27, -27]); put('t2', [7 + k * 0.8, 25, -45]); put('t3', [9 + k * 1.2, 38, -60]); put('t4', [7 + k * 1.4, 62, -64]);
  return P;
}
