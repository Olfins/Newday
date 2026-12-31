// Deux chats dans une pièce, le temps d'une visite : l'arrivée, puis de petites scènes tirées au hasard. Ce module décide (qui, où, quand,
// quelle scène) ; les chats marchent avec catSim.js, et les gestes à deux sont dans r3d/duets.js. Module pur, sans dessin ni réseau, testé
// dans scripts/duo.test.mjs ; le hasard vient de l'extérieur (rand).
//
// Les chats sont numérotés : 0, celui que la pièce connaît déjà (« cat ») ; 1, l'autre (« pal »). host : lequel habite ici.
import { createCat, gridOf, nearestFree, reachOf, stillPose } from './catSim.js';
import { growOf, riseOf, SEATED } from './grow.js';
import { hatRoom } from './duoBrims.js';
import { anchorsOf, goalAt, hiddenAt } from './routine.js';
import { BALL, BOSS, DUETS, KIT, NOSE } from './r3d/duets.js';
import { POSES } from './r3d/poses.js';
import { createRig } from './r3d/rig.js';
import { inPoly } from './shapes.js';
import { D } from './view.js';

const { abs, cos, hypot, max, min, sin } = Math, U = 0.02, RAD = Math.PI / 180, clamp = (v, a, b) => max(a, min(b, v));
const G = 0.25, X0 = -6.25, Z0 = 0.6, NX = 51, NZ = 28; // la grille du sol (catSim.js)
const cellOf = (x, z) => clamp(Math.round((x - X0) / G), 0, NX - 1) + NX * clamp(Math.round((z - Z0) / G), 0, NZ - 1), inGrid = (x, z) => x > X0 - 0.1 && x < X0 + (NX - 1) * G + 0.1 && z > Z0 - 0.1 && z < Z0 + (NZ - 1) * G + 0.1;
export const EVERY = [12, 25]; // une scène toutes les 12 à 25 secondes
const GO = 9, FADE = 0.4; // (s) le temps qu'on leur laisse pour se rejoindre (le double si le téléphone rame : ils marchent alors au ralenti) ; celui d'arrêter un geste en douceur
export const isNight = (h) => h >= 21.5 || h < 6.5;
const RARE = 0.1; // une fin surprise, au plus une fois sur dix

// ---------- Les scènes ----------
// can(o) : possible ? o : { hour, st : [étape, étape], flat } ; calm : elle convient au soir ; sit : ils y sont assis ; lead(o) : qui commence (0 ou 1 ;
// sinon, au hasard) ; plan(o) : ce qui est tiré au sort, avec dur (secondes) ; spots(o) : leurs deux places autour d'un point : [à gauche, à droite], { dx, dz, face } ;
// beats(plan) : [quand, quoi ('heart', 'spark'), où ('M' : le point où ils se touchent ; 0 ou 1 : au-dessus de l'un d'eux)] ; cues(plan) : [quand, qui ('lead',
// 'mate'), geste de gestures.js].
// (face2 : l'un vers l'autre, tournés de a degrés, r : ce qui sépare chacun du point où ils se touchent ; clear : sans que leurs têtes se cognent)
const face2 = (r, a, clear) => (L, R) => { const s = sin(a * RAD), c = cos(a * RAD), k = clear ? max(1, (heads(L, R) * 1.04) / ((r(L) + r(R)) * s)) : 1; return [{ dx: -r(L) * s * k, dz: r(L) * c, face: a * RAD }, { dx: r(R) * s * k, dz: r(R) * c, face: -a * RAD }]; };
const beside = (d, a = 10) => (L, R) => { const s = d(L, R) / 2; return [{ dx: -s, dz: 0, face: a * RAD }, { dx: s, dz: 0, face: -a * RAD }]; };
const hands = (c) => max(0.78, 0.17 + c.arm * 0.92), heads = (L, R) => max(1.1, L.wide + R.wide); // (leurs têtes, ou leurs chapeaux, se frôlent sans se cogner)
const kid = (c) => c.st <= KIT, boss = (c) => c.st >= BOSS, day = (o) => !isNight(o.hour);
export const SCENES = {
  nez: { can: () => true, calm: true, spots: face2((c) => c.nose, 72), plan: (o) => ({ dur: 5, sneeze: o.rare }), beats: () => [[1.6, 'heart', 'M'], [2.3, 'heart', 'M']] },
  tape: {
    can: day, spots: face2(hands, 47, true),
    plan: (o) => { const miss = o.cats.some(kid) && o.rand() < 0.75 ? 1.35 : 0, hit = miss ? 3.5 : o.cats.some(boss) ? 1.8 : 1.45; return { hit, miss, end: hit + 2.3, dur: hit + 2.4 }; }, beats: (p) => [[p.hit, 'spark', 'M']],
  },
  toilette: { can: () => true, calm: true, sit: true, lead: (o) => (abs(o.cats[0].tall - o.cats[1].tall) < 0.12 ? null : o.cats[0].tall > o.cats[1].tall ? 0 : 1), plan: () => ({ dur: 7.4 }), spots: (L, R, o) => { const lead = o.lead === L.i ? L : R, a = 66 * RAD, d = lead.sitNose * sin(a) + 0.42; return [{ dx: -d / 2, dz: lead === L ? 0.16 : 0, face: lead === L ? a : 14 * RAD }, { dx: d / 2, dz: lead === R ? 0.16 : 0, face: lead === R ? -a : -14 * RAD }]; }, beats: () => [[2.6, 'heart', 'mate'], [5, 'heart', 'mate']] },
  pelote: {
    can: day, spots: face2(() => 1.5, 80),
    // (quatre passes ; le petit en rate une ; rarement, la dernière lui rebondit sur le nez)
    plan: (o) => {
      const fly = 0.95, wait = 0.62, hits = [], kicks = [[], []]; let t = 0.9, who = 0; for (let i = 0; i < 4; i++) { const c = o.cats[who ? 1 - o.lead : o.lead], miss = kid(c) && (i === 1 || i === 2); if (miss) { kicks[who].push([t, false]); t += 1.15; } const pop = o.rare && i === 3 ? 1 : 0; kicks[who].push([t, true]); who = 1 - who; hits.push([t, who, pop]); t += fly + wait; }
      const end = t + 0.9; return { fly, hits, kicks, end, dur: end + 0.1, bonk: o.rare ? { who, t: hits[3][0] + fly } : null };
    },
  },
  danse: { can: day, spots: beside(() => 1.75, 20), plan: () => ({ dur: 7.5 }), beats: () => [[2.8, 'spark', 0], [2.8, 'spark', 1]] },
  bouh: { can: (o) => day(o) && o.cats.some((c) => c.st <= 2), lead: (o) => { const y = o.cats.map((c) => c.st <= 2); return y[0] && y[1] ? null : y[0] ? 0 : 1; }, plan: () => ({ dur: 5.3 }), spots: (L, R, o) => (o.lead === L.i ? [{ dx: -0.95, dz: 0.55, face: 62 * RAD }, { dx: 0.55, dz: -0.25, face: 0.35 }] : [{ dx: -0.55, dz: -0.25, face: -0.35 }, { dx: 0.95, dz: 0.55, face: -62 * RAD }]), cues: () => [[1.52, 'mate', '!']] },
  cafe: { can: (o) => o.hour >= 6.5 && o.hour < 11, spots: face2((c) => hands(c) + 0.1, 44, true), plan: () => ({ dur: 6.2 }), beats: () => [[1.45, 'spark', 'M']] },
  fenetre: { can: (o) => o.hour >= 7.5 && o.hour < 20, sit: true, window: true, plan: () => ({ dur: 8.6 }), spots: (L, R) => { const s = heads(L, R) / 2; return [{ dx: -s, dz: 0, face: Math.PI - 0.1 }, { dx: s, dz: 0, face: -Math.PI + 0.1 }]; }, beats: () => [[4, 'heart', 'mate']] },
  sieste: { can: (o) => isNight(o.hour) || (o.hour >= 13 && o.hour < 16), calm: true, lie: true, keep: 20, plan: () => ({ dur: 9.8 }), spots: beside((L, R) => heads(L, R) * 1.2, 8), beats: () => [[5, 'heart', 'mate']] },
  etirement: { can: () => true, calm: true, spots: beside(() => 1.9, 24), plan: (o) => ({ dur: 7.2, rare: o.rare }), cues: () => [[0.3, 'lead', 'stretch'], [2.9, 'mate', 'stretch']] },
  poignee: { can: (o) => day(o) && o.cats.every(boss), spots: face2((c) => hands(c) + 0.02, 47, true), plan: () => ({ dur: 5.4 }) },
  photo: { can: () => true, calm: true, spots: beside((L, R) => heads(L, R) * 1.2, 6), plan: (o) => ({ dur: 5.2, blink: o.rare }), beats: () => [[2.5, 'spark', 0], [2.5, 'spark', 1]] },
};
const SOLO = { coucou: { spots: face2(() => 1.15, 42), plan: () => ({ dur: 2.4 }), cues: () => [[0.05, 'lead', 'hello'], [0.55, 'mate', 'hello']] }, ensemble: { sit: true, spots: beside((L, R) => heads(L, R) * 1.2, 8), plan: () => ({ dur: Infinity }) } };
const FLAT = ['nez', 'photo', 'etirement']; // la pièce en images (RoomFlat.js) : se rejoindre, se tourner l'un vers l'autre, un cœur
const sceneOf = (name) => SCENES[name] || SOLO[name];

// La prochaine scène : un sac mélangé. possible : celles qu'on peut jouer ; seen : les dernières vues, la plus récente à la fin. Jamais deux fois la même de
// suite, et tout ce qui est possible passe avant que rien ne revienne. Rend { name, seen } (name : null s'il n'y a rien d'autre à jouer).
export function draw(possible, seen, rand) {
  const last = seen[seen.length - 1], fresh = possible.filter((n) => !seen.includes(n)), pool = fresh.length ? fresh : possible.filter((n) => n !== last);
  if (!pool.length) return { name: null, seen }; const name = pool[min(pool.length - 1, Math.floor(rand() * pool.length))];
  return { name, seen: fresh.length ? [...seen, name] : [...seen.filter((n) => !possible.includes(n) || n === last), name] };
}
export const playable = (o) => Object.keys(SCENES).filter((n) => (!isNight(o.hour) || SCENES[n].calm) && (!o.flat || FLAT.includes(n)) && SCENES[n].can(o));

// Les mesures d'un chat, dans la pièce : son museau (debout, assis), ses bras, sa hauteur, sa largeur (avec son chapeau).
export function sizesOf({ look, stage, wear }, i) {
  const st = stage ?? 3, g = growOf(stage), u = U * g.size, rig = createRig(look, g), hat = hatRoom(wear), at = (pose, v) => rig.where(POSES[pose], 'head', v).map((x) => x * u);
  return { i, st, u, g, nose: at(g.stand, NOSE)[2] + 0.04, noseY: at(g.stand, NOSE)[1], sitNose: at(g.sit, NOSE)[2] + 0.06, arm: 33 * g.arm[0] * min(g.soft, 1.16) * u, shoulder: rig.where(POSES[g.stand], 'chest', [14, 78, 0])[1] * u, tall: riseOf(g, 150) * U, wide: max(37 * g.head[0], hat.side) * u, brim: hat.brim, hat: hat.on };
}

// ---------- Trouver leurs places ----------
// Un point de la pièce où les deux tiennent, où chacun peut aller à pied, où rien ne les cache et où rien n'est entre eux. spots(L, R) : SCENES. Rend [place du
// chat 0, place du chat 1] ({ x, z, face, sd }), ou null. Loin du milieu, leur petit groupe tourne un peu vers nous : sinon, l'un des deux nous montrerait son dos.
const facing = (x, z, s, sd) => { const a = Math.atan2(x, z + D), c = cos(a), n = sin(a); return { x: x + s.dx * c + s.dz * n, z: z - s.dx * n + s.dz * c, face: s.face - a, sd }; };
export function placesFor(E, cats, me, spots, o = {}) {
  const at = E.world.poses(), g = gridOf(at, null), A = anchorsOf(at), F = me.map((p) => { const c = cellOf(p.x, p.z), s = g[c] ? nearestFree(g, p.x, p.z) : c; return s < 0 ? null : reachOf(at, g, s); }); if (F.some((f) => !f)) return null;
  const orders = [[0, 1], [1, 0]].map(([l, r]) => ({ l, r, S: spots(cats[l], cats[r]) })), walls = Object.values(A).flatMap((a) => a.prisms), list = [], w = o.window ? E.win() : null, rows = w ? [6.7, 6.4, 6, 5.6] : null;
  const open = (a, b) => { const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / 0.15); for (let i = 1; i < n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (walls.some((p) => p.y0 < 1.4 && inPoly(p.poly, x, z))) return false; } return true; };
  for (const z of rows || [1.4, 1.9, 2.4, 2.9, 3.4, 3.9, 4.5, 5.2]) for (const x of w ? [0, -0.6, 0.6, -1.2, 1.2, -1.8, 1.8].map((d) => w.u + d) : [-4.8, -4, -3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4, 3.2, 4, 4.8]) for (const { l, r, S } of orders) {
    const P = []; if (w) { P[l] = { x: x + S[0].dx, z, face: S[0].face, sd: 1 }; P[r] = { x: x + S[1].dx, z, face: S[1].face, sd: -1 }; } else { P[l] = facing(x, z, S[0], 1); P[r] = facing(x, z, S[1], -1); }
    if (P.some((p, i) => { const c = cellOf(p.x, p.z); return !inGrid(p.x, p.z) || g[c] || !Number.isFinite(F[i][c]); })) continue;
    const walk = P.map((p, i) => F[i][cellOf(p.x, p.z)]), cross = (me[l].x - me[r].x) * 0.25; // (sans se croiser, si possible)
    list.push({ P, cost: 0.6 * max(...walk) + 0.25 * min(...walk) + (w ? 1.2 * abs(x - w.u) - 0.8 * z : 0.9 * abs(z - 2.2) + 0.5 * abs(x)) + max(0, cross) + 0.02 * list.length });
  }
  list.sort((a, b) => a.cost - b.cost); let near = null;
  for (const { P } of list.slice(0, 70)) { if (!open(P[0], P[1])) continue; const hid = max(...P.map((p) => hiddenAt(A, p.x, p.z))); if (!hid) return P; if (hid === 1 && !near) near = P; }
  return near;
}
// Par où entre l'invité : la place libre la plus près d'un bord de l'image, sans meuble entre elle et le bord. { x, z, from : de quel côté (-1, 1), ou 0 : de devant }.
export function doorOf(E, avoid) {
  const g = gridOf(E.world.poses(), null), free = (i, j) => !g[i + j * NX], far = (x, z) => !avoid || hypot(x - avoid.x, z - avoid.z) > 1.6; let best = null;
  for (const s of [-1, 1]) for (let j = 0; j < 14; j++) { let i = s < 0 ? 0 : NX - 1; while (i >= 0 && i < NX && !free(i, j)) i -= s; if (i < 0 || i >= NX) continue; const x = X0 + i * G, z = Z0 + j * G; if (!far(x, z)) continue; const cost = (6.2 - abs(x)) * 3 + abs(z - 1.8); if (abs(x) > 4.6 && (!best || cost < best.cost)) best = { x, z, from: s, cost }; }
  if (best) return best;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (free(i, j)) { const x = X0 + i * G, z = Z0 + j * G; if (!far(x, z)) continue; const cost = z * 3 + abs(x) * 0.4; if (!best || cost < best.cost) best = { x, z, from: 0, cost }; }
  return best;
}

// ---------- La visite ----------
// cats : [{ look, stage, wear, host }] (aucun, un ou deux) ; hour() ; rand ; seen : les dernières scènes vues ; calm : « réduire les animations » ; flat : la pièce en images ;
// on : { scene(nom, qui commence), end(), arrive(), seen(liste), jealous(qui) }. Rend de quoi vivre dans la pièce : voir la fin.
export function createDuo({ cats, hour, rand = Math.random, seen = [], calm = false, flat = false, on = {} }) {
  const C = cats.map(sizesOf), two = C.length > 1, host = max(0, cats.findIndex((c) => c.host)), guest = cats.findIndex((c) => !c.host), say = (k, ...a) => { if (on[k]) on[k](...a); };
  const pos = [], life = [], glance = [0, 0], sims = []; let E = null, time = 0, phase = 'wait', next = 0, S = null, enter = null, keep = null, n = 0, bag = seen.filter((x) => SCENES[x]), pops = [], cues = [], held = false, visitor = null;
  const other = (i) => 1 - i, headOf = (i) => { const p = pos[i], up = p.pose === 'sleep' ? 0.8 : (riseOf(C[i].g, 112, p.pose === 'sit' ? SEATED : C[i].g.hip) * U); return [p.x, p.y + up, p.z]; };

  // ---- Leur vie, entre deux scènes : une activité, puis une autre ; jamais les deux au même endroit ----
  const LIFE = { day: [9.6, 9.6, 12.2, 14.2, 15.2, 17.5, 18.2], night: [18.2, 12.2, 9.6] };
  const clash = (a, b) => !!a && !!b && !a.wander && !b.wander && ((a.on && a.on === b.on) || hypot(a.x - b.x, a.z - b.z) < 1.5);
  function live(i, ctx) {
    const l = life[i]; if (l && time < l.until && (!two || !clash(l.goal, life[other(i)] && life[other(i)].goal) || i === host)) return l.goal;
    const list = [...LIFE[isNight(hour()) ? 'night' : 'day']], mate = two && life[other(i)] ? life[other(i)].goal : null; let goal = null;
    while (list.length && !goal) { const [h] = list.splice(Math.floor(rand() * list.length), 1), g = goalAt(h, ctx); if (!clash(g, mate) && !(g.wander && l && l.goal.wander) && g.pose !== 'sleep') goal = g; }
    life[i] = { goal: goal || { ...goalAt(9.6, ctx) }, until: time + 16 + rand() * 16 }; return life[i].goal;
  }
  // Où va le chat i (catSim.js, goal) : la scène d'abord, sinon sa vie.
  function goal(i, ctx) {
    if (enter && i === guest) return { do: 'enter', pose: 'front', x: enter.x, y: 0, z: enter.z, on: null };
    if (S && S.P) { const p = S.P[i]; return { do: 'duo' + S.id, pose: S.def.sit ? 'sit' : S.def.lie ? (i === S.lead || S.t > 1.4 ? 'sleep' : 'sit') : 'front', x: p.x, y: 0, z: p.z, on: null, face: p.face, leap: true }; }
    if (visitor && visitor.i === i && time < visitor.until) return visitor.goal;
    if (keep && time < keep.until) { const p = keep.P[i]; return { do: 'dodo' + keep.id, pose: 'sleep', x: p.x, y: 0, z: p.z, on: null, face: p.face }; }
    if (phase === 'wait' && i === host) return start0; return live(i, ctx);
  }
  let start0 = null;

  // ---- Une scène ----
  const ask = (lead) => ({ cats: C, hour: hour(), rand, lead, rare: rand() < RARE, flat });
  function begin(name) {
    const def = sceneOf(name), o0 = ask(null), picked = def.lead ? def.lead(o0) : null, lead = picked == null ? (name === 'coucou' ? guest : rand() < 0.5 ? 0 : 1) : picked, o = { ...o0, lead };
    const P = placesFor(E, C, pos, (L, R) => def.spots(L, R, o), { window: def.window }); if (!P) return false;
    S = { id: ++n, name, def, lead, P, plan: { ...def.plan(o) }, t: -1, w: 0, go: time, walk: 0, off: false, beats: null, cues: null }; S.beats = def.beats ? [...def.beats(S.plan)] : []; S.cues = def.cues ? [...def.cues(S.plan)] : []; keep = null; visitor = null; phase = 'go'; sims.forEach((s) => s.rethink()); return true;
  }
  const gap = () => EVERY[0] + rand() * (EVERY[1] - EVERY[0]);
  function finish(cut) { const s = S; S = null; phase = 'idle'; next = time + (cut ? 6 + rand() * 6 : gap()); if (s && s.def.keep && !cut && isNight(hour())) keep = { P: s.P, id: s.id, until: time + s.def.keep }; for (const i of [0, 1]) life[i] = null; sims.forEach((x) => x.rethink()); if (s && s.told) say('end', s.name); }
  // L'arrêter en douceur : le geste s'efface, et les deux reprennent leur vie, tout de suite.
  function stop() { if (S && !S.off) S.off = true; }
  function pick() {
    let list = playable(ask(null)); while (list.length) { const d = draw(list, bag, rand); if (!d.name) return false; if (begin(d.name)) { bag = d.seen; return true; } list = list.filter((x) => x !== d.name); } return false; // (pas la place : une autre)
  }
  const point = (s) => { // le point où ils se touchent, au milieu de leurs portées
    const [l, r] = s.P[0].sd > 0 ? [0, 1] : [1, 0], a = pos[l], b = pos[r], k = hands(C[l]) / (hands(C[l]) + hands(C[r])), low = min(C[0].noseY, C[1].noseY), hi = max(C[0].noseY, C[1].noseY), sh = [C[0], C[1]].map((c) => c.shoulder), q = s.name === 'poignee' ? -0.12 : s.name === 'cafe' ? 0.02 : 0.24;
    if (s.name === 'nez') { const tip = (p, i) => [p.x + C[i].nose * sin(s.P[i].face), p.z - C[i].nose * cos(s.P[i].face)], A = tip(a, l), B = tip(b, r); return [(A[0] + B[0]) / 2, min(low + 0.2, (low + hi) / 2), (A[1] + B[1]) / 2]; }
    const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, d = hypot(x, z + D); return [x - (0.16 * x) / d, min(...sh) + q + 0.2 * abs(sh[0] - sh[1]), z - (0.16 * (z + D)) / d];
  };
  // Il regarde l'autre, en se tournant un rien vers nous : on voit leurs deux visages.
  const eyesOf = (j) => { const h = headOf(j), d = hypot(h[0], h[2] + D), k = S ? 0.6 : 0; return [h[0] - (k * h[0]) / d, h[1], h[2] - (k * (h[2] + D)) / d]; };
  function play(dt) {
    if (S.t < 0) { // ils se rejoignent
      const here = sims.map((s) => s.at()), ok = here.every((p) => p.there && String(p.do).startsWith('duo' + S.id)); S.walk += min(dt, 1 / 40); if (S.off || S.walk > GO || time - S.go > 2 * GO) { finish(true); return; } if (!ok) return;
      if (hypot(pos[0].x - pos[1].x, pos[0].z - pos[1].z) < 0.75 && !S.def.lie) { finish(true); return; } S.t = 0; phase = 'play'; S.told = S.name !== 'ensemble' && S.name !== 'coucou'; if (S.told) { say('scene', S.name, S.lead); say('seen', bag); }
    }
    S.t += dt; S.w = clamp(S.w + (S.off ? -dt : dt) / FADE, 0, 1); S.M = point(S); const { t, plan } = S;
    if (!S.off) {
      while (S.beats.length && S.beats[0][0] <= t) { const [, k, where] = S.beats.shift(), p = where === 'M' ? S.M : headOf(where === 'mate' ? other(S.lead) : where); burst(k, where === 'M' ? [p[0], p[1] + 0.12, p[2] - 0.15] : [p[0], p[1] + 0.75, p[2] - 0.2]); }
      while (S.cues.length && S.cues[0][0] <= t) { const [, who, act] = S.cues.shift(); cues.push({ i: who === 'lead' ? S.lead : other(S.lead), act }); }
    }
    if (t >= plan.dur || (S.off && S.w <= 0) || sims.some((s, i) => { const p = s.at(); return p.on || p.air || hypot(p.x - S.P[i].x, p.z - S.P[i].z) > 0.7; })) finish(S.off);
  }
  function burst(k, at) { if (k === 'heart') pops.push({ k, at, o: { s: 1.5 } }); else for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + 0.4; pops.push({ k: 'spark', at, o: { v: [1.2 * sin(a), 0.9 * cos(a) + 0.2, 0], s: 0.7 + 0.2 * (i % 3), d: 0.03 * (i % 2) } }); } }

  function tick(dt) {
    time += dt; if (!two || phase === 'calm') return;
    if (S) play(dt); else if (phase === 'idle' && time >= next && !held) { if (keep && time < keep.until) return; if (!pick()) next = time + 5; }
    for (const i of [0, 1]) if ((glance[i] -= dt) < -1.6) glance[i] = 5 + rand() * 8; // de temps en temps, un coup d'œil à l'autre
  }
  // Ce que le chat i montre : sa marche (catSim.js), avec son entrée par le bord, et sa pose de sieste.
  function shown(i, c, dt) {
    if (enter && i === guest) {
      if (phase !== 'wait') enter.off = max(0, enter.off - dt * 2.1 * C[i].g.walk); const d = enter.off, k = d / enter.long, x = c.x + enter.from * d, z = c.z - (enter.from ? 0 : d); if (!d) { enter = null; arrived(); }
      return { ...c, x, z, moving: phase !== 'wait', pose: k ? 'walk' : c.pose, left: enter ? enter.from > 0 : c.left };
    }
    const lying = c.pose === 'sleep' && !c.on && !c.moving && !c.air; return lying ? { ...c, seat: { pose: 'loaf', soft: 0.6, sink: 0, x: c.x, y: 0, z: c.z, side: 1 } } : c;
  }
  function arrived() { say('arrive'); if (!two) { phase = 'idle'; return; } if (!begin('coucou')) { cues.push({ i: guest, act: 'hello' }, { i: host, act: 'hello' }); phase = 'idle'; } next = time + 6 + rand() * 4; if (S) S.first = true; }

  // Installer la visite dans la pièce E (engine.js le fait vivre) : rend { cat, pal } pour createEngine.
  function open(L) {
    if (!C.length) { phase = 'calm'; return { cat: null, pal: null }; } // (personne n'a de chat : une pièce, et c'est tout)
    const h = hour(), still = stillPose(L, null, h), world = { world: { poses: () => L.at }, win: () => L.win }, me = [{ x: -1, z: 2.6 }, { x: 1, z: 2.6 }], start = []; start0 = { ...still, do: 'chezlui' };
    if (calm && two) { const P = placesFor(world, C, me, SOLO.ensemble.spots, {}); if (P) { S = { id: ++n, name: 'ensemble', def: SOLO.ensemble, lead: host, P, plan: { dur: Infinity }, t: 1, w: 1, beats: [], cues: [] }; P.forEach((p, i) => { start[i] = { x: p.x, z: p.z, pose: 'sit' }; }); } phase = 'calm'; }
    if (!start[host]) start[host] = { x: still.x, z: still.z, y: still.y, on: still.on, pose: still.pose };
    if (guest >= 0 && !start[guest]) { const d = doorOf(world, start[host] && host !== guest && !still.on ? still : null) || { x: 0.5, z: 1, from: 0 }; start[guest] = { x: d.x, z: d.z, pose: 'front' }; if (!calm) { const long = d.from ? 8.3 - abs(d.x) : d.z + 3.2; enter = { ...d, off: long, long }; } else if (phase !== 'calm') phase = 'calm'; }
    if (guest < 0 || cats.length < 2) { if (guest < 0) phase = calm ? 'calm' : phase; }
    C.forEach((c, i) => {
      pos[i] = { x: start[i].x, y: start[i].on ? start[i].y || 0 : 0, z: start[i].z, pose: start[i].pose };
      sims[i] = createCat({ ...start[i], rand, hour, pace: () => c.g.walk, goal: (_, ctx) => goal(i, ctx), body: i ? (W) => W.pal : (W) => W.cat, other: () => (two && !(enter && i !== guest && enter.off > 0) ? { ...pos[other(i)], r: S ? 0.8 : 1.12 } : null) });
    });
    const run = (i) => ({ x: sims[i].x, z: sims[i].z, step(dt, engine) { E = engine; if (!i) tick(dt); const c = shown(i, sims[i].step(dt, engine), dt); pos[i] = { x: c.x, y: c.y, z: c.z, pose: c.pose }; if (i || !two) apart(); return c; } });
    return { cat: run(0), pal: two ? run(1) : null };
  }
  // Blottis l'un contre l'autre, leurs corps ne se poussent pas ; ensuite, ils ne se cognent de nouveau qu'une fois séparés.
  let tight = false; function apart() { if (!two || !E.world.pal) return; const want = !!S || !!keep || !!enter || hypot(pos[0].x - pos[1].x, pos[0].z - pos[1].z) < 1.06; if (want !== tight) { tight = want; E.world.cat.close(want); E.world.pal.close(want); } }

  return {
    open, sizes: C,
    // la pièce est à l'écran : la visite commence
    start() { if (phase !== 'wait') return; phase = 'enter'; if (!enter) { phase = 'idle'; next = time + 5; } },
    // on caresse le chat i : la scène s'arrête en douceur ; l'autre, une fois sur deux, vient voir, un peu jaloux.
    pet(i) {
      stop(); keep = null; if (!two || phase === 'calm' || phase === 'enter' || phase === 'wait') return; next = max(next, time + 6); const j = other(i); if (rand() > 0.5 || flat) return;
      const P = placesFor(E, C, pos, (L, R) => { const s = i === L.i ? 0 : 1; return [{ dx: s ? -1.35 : 0, dz: 0, face: s ? 1 : 0.2 }, { dx: s ? 0 : 1.35, dz: 0, face: s ? -0.2 : -1 }]; }), p = pos[i], side = pos[j].x < p.x ? -1 : 1; if (!P) return;
      visitor = { i: j, until: time + 6.5, goal: { do: 'jaloux' + ++n, pose: 'sit', x: clamp(p.x + side * 1.4, -5.4, 5.4), y: 0, z: clamp(p.z, 1, 6), on: null, face: -side * 1.05, watch: [p.x, 1.5, p.z] } }; sims[j].rethink(); say('jealous', j);
    },
    stop, hold: (x) => { held = !!x; },
    // ce que la pièce donne au comédien du chat i (actor.js) ; mate(v) : où est un point de la tête de l'autre
    env(i, mate) {
      const o = {}; if (!two) return o; const j = other(i);
      if (S && S.t >= 0) {
        const q = { t: S.t, w: S.w, sd: S.P[i].sd, lead: i === S.lead, st: C[i].st, other: C[j].st, brim: C[i].brim, hat: C[i].hat, M: S.M || point(S), mate: mate || (() => headOf(j)), at: [pos[i], pos[j]], plan: S.name === 'toilette' ? { ...S.plan, cheek: C[j].hat } : S.plan };
        if (S.name === 'pelote') { q.ball = i === 1 ? balls(S) : null; } o.duet = (X, rig, H) => DUETS[S ? S.name : 'coucou'](X, rig, H, q);
        if (S.w > 0.3 && S.name !== 'fenetre' && S.name !== 'photo' && S.name !== 'ensemble' && !S.def.lie && !(S.name === 'bouh' && i !== S.lead && S.t < 1.5) && !(S.name === 'danse' && S.t < 5.5)) o.look = eyesOf(j);
      } else if (S || (enter && i === host && enter.off < 1.6 && phase !== 'wait') || (glance[i] < 0 && phase === 'idle') || (visitor && visitor.i === i && time < visitor.until)) o.look = headOf(j);
      return o;
    },
    pops: () => { const p = pops; pops = []; return p; }, cues: () => { const c = cues; cues = []; return c; },
    busy: () => phase === 'enter' || !!S && phase !== 'calm' || sims.some((s) => s.busy()), scene: () => (S ? { name: S.name, t: S.t, lead: S.lead, plan: S.plan, P: S.P, M: S.M, w: S.w } : null), phase: () => phase, seen: () => bag, at: () => pos.map((p) => ({ ...p })), sims, begin: (name) => begin(name),
  };
  // Les deux arrêts de la pelote, devant le pied de chacun : [chez celui qui commence, chez l'autre].
  function balls(s) { const at = (i) => { const p = pos[i], a = s.P[i].face, f = 0.44 + 13 * C[i].u + BALL * 0.8, l = 13 * C[i].u; return [p.x + f * sin(a) - s.P[i].sd * l * cos(a), p.z - f * cos(a) - s.P[i].sd * l * sin(a)]; }; return [at(s.lead), at(other(s.lead))]; }
}
