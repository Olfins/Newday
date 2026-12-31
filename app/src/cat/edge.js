// La place des boutons de ce qui est choisi, en pixels de la pièce, sans écran (testé dans scripts/edge.test.mjs).
//   tourner : au sol, devant à gauche, sur le cercle autour du meuble où il glisse quand on le fait tourner ;
//   retirer : la croix rouge, à son coin en haut à droite (à côté de lui, s'il est petit).
// Ils restent dans la pièce, ils laissent libre là où le doigt prend le meuble, de son haut à son milieu (la croix posée sur
// un petit cadre empêchait de le glisser), ils ne couvrent ni la tête du chat ni l'un l'autre.
import { prismsAt, shapeOf } from './shapes.js';
import { k, pr } from './view.js';

export const TOOL = 44; // la taille au doigt ; le rond dessiné est plus petit
export const GRIP = 12; // ce qui reste libre, en plus : l'épaisseur du doigt
const R0 = TOOL / 2, deg = Math.PI / 180, far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// où il se met sur le cercle, dans l'ordre (0 : à droite, 90 : au fond, 180 : à gauche, 270 : vers nous)
const AROUND = [210, 225, 195, 240, 180, 330, 315, 345, 300, 0, 255, 285, 270, 160, 20, 140, 40, 120, 60, 90].map((d) => d * deg);

// Le cercle au sol autour d'un meuble posé en P : il passe juste hors de ses coins ; plus grand pour un petit objet, assez
// pour que le doigt ne le couvre pas. u : la taille d'une unité du dessin, en pixels.
const reach = new Map();
function reachOf(id) {
  if (!reach.has(id)) { const sh = shapeOf(id); reach.set(id, sh && sh.edge ? Math.max(...sh.edge.map(([u, t]) => Math.hypot(u, t))) : sh ? Math.max(0, ...prismsAt(sh, { x: 0, z: 0, a: 0, y: 0 }).flatMap((q) => q.poly.map(([x, z]) => Math.hypot(x, z)))) : 0); }
  return reach.get(id);
}
export function ringOf(id, P, u) {
  return { x: P.x, y: P.y || 0, z: P.z, r: Math.max(reachOf(id) + 0.3, (R0 + GRIP + 5) / (Math.cos(30 * deg) * k(P.z) * u)) };
}
export const spotOn = (g, th, u) => pr(g.x + g.r * Math.cos(th), g.y, g.z + g.r * Math.sin(th)).map((v) => v * u);
const inside = ([x, y], w, h, up = R0 + 2) => [Math.max(R0 + 2, Math.min(w - R0 - 2, x)), Math.max(up, Math.min(h - R0 - 2, y))];
// pendant qu'on tourne : il suit son cercle, sans sortir de la pièce (celui du tapis passe sous le bord)
export const slideOn = (g, th, u, w, h) => inside(spotOn(g, th, u), w, h);

// o : { id, w, h (la pièce), u, box ({ x0, x1, y0, y1 } : le meuble à l'écran), ring (ringOf, ou null : un cadre ne tourne
// pas), face ({ x, y, r } : la tête du chat, ou null), top (rien au-dessus : les couleurs y sont), was (la réponse d'avant),
// hold (le chat bouge : ils attendent) } ; rend { turn, th (sa direction sur le cercle), remove, … }.
export function placeTools(o) {
  const { w, h, u, box: b, ring, was } = o, up = Math.max(R0 + 2, o.top || 0), key = [o.id, ...[b.x0, b.x1, b.y0, b.y1, up, w, ...(ring ? [ring.x * 20, ring.y * 20, ring.z * 20] : [])].map(Math.round)].join(), same = !!was && was.key === key;
  if (same && o.hold) return was;
  // sans le chat, leur place ; il y a la tête : la plus proche qui la dégage. Ils n'en changent que s'il le faut, et reviennent
  // quand il s'est vraiment écarté : ils ne dansent pas.
  const calm = same ? was.calm : choose(o, up, null), clear = (t, more) => [t.turn, t.remove].every((q) => !q || hides(q, o.face, more) <= 0);
  if (clear(calm, same && was.moved ? 8 : 0)) return { ...calm, key, calm, moved: false };
  if (same && clear(was, 0)) return was;
  return { ...choose(o, up, o.face), key, calm, moved: true };
}
const hides = (q, face, more = 0) => (face ? face.r + 16 + more - far(q, [face.x, face.y]) : -1);

function choose({ w, h, u, box: b, ring }, up, face) {
  const within = (q) => inside(q, w, h, up);
  // le milieu de ce qu'on voit de lui
  const mid = [(Math.max(0, b.x0) + Math.min(w, b.x1)) / 2, (Math.max(0, b.y0) + Math.min(h, b.y1)) / 2];
  // (là où on le prend : de son haut, un peu sous le bord, à son milieu)
  const high = Math.min(mid[1], b.y0 + 12), grip = (q) => Math.hypot(q[0] - mid[0], q[1] - Math.max(high, Math.min(mid[1], q[1])));
  // ce qui ne va pas à cette place (0 : rien) ; le pire : hors de la pièce, l'un sur l'autre, puis sur la prise du meuble
  const bad = (q, other) => { const over = (n, base) => (n > 0.01 ? base + n : 0); return over(far(q, within(q)), 100) + over(R0 + GRIP - grip(q), 50) + over(hides(q, face), 20) + over(other ? TOOL - far(q, other) : 0, 100); };
  // la première place qui va ; sinon la moins mauvaise
  const best = (list, other) => { let n = 0, cost = Infinity; for (let i = 0; i < list.length && cost > 0; i++) { const c = bad(list[i], other); if (c < cost) { cost = c; n = i; } } return { n, cost, q: list[n] }; };
  const t = ring ? best(AROUND.map((th) => spotOn(ring, th, u))) : null, turn = t && within(t.q), y = Math.max(b.y0, up), side = R0 + GRIP, yc = b.y1 - b.y0 > TOOL ? y : mid[1];
  // son coin en haut à droite, poussé vers le dehors si le meuble est étroit (à mi-hauteur s'il est petit) ; sinon au-dessus, à gauche…
  const r = best([
    [b.x1, y], [Math.max(b.x1, mid[0] + side), yc], [Math.max(b.x1 + 6, mid[0] + side), mid[1]], [mid[0], Math.min(b.y0 - R0 - 2, high - side)], [Math.min(b.x0, mid[0] - side), yc], [Math.min(b.x0 - 6, mid[0] - side), mid[1]], [mid[0], Math.max(b.y1 + R0 + 2, mid[1] + side)],
    ...(face ? [[face.x + face.r + 17, y], [face.x - face.r - 17, y], [face.x + face.r + 17, face.y], [face.x - face.r - 17, face.y], [face.x, face.y - face.r - 17]] : []),
  ].map(within), turn);
  // tout est pris (un coin de la pièce) : la place libre la plus proche de son coin
  if (r.cost > 0) { const c0 = within([b.x1, y]); let cost = Infinity; for (let x = R0 + 2; x <= w - R0 - 2; x += 8) for (let v = up; v <= h - R0 - 2; v += 8) { const c = bad([x, v], turn) * 10 + far([x, v], c0); if (c < cost) { cost = c; r.q = [x, v]; } } }
  return { turn, th: t && AROUND[t.n], remove: r.q };
}
