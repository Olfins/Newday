// Le geste et la vie de la pièce, sans écran (testé dans scripts/engine.test.mjs).
//
// On touche la pièce en (sx, sy), en unités du dessin (W × H) : down, move, up. Un toucher qui bouge saisit ce
// qu'il touche ; un toucher immobile le choisit (pour le tourner ou le retirer). Ce qui est saisi suit le doigt au
// point près et se pose là où on le lâche. Il tourne comme on veut : saisi par son bouton (rotStart, puis move et up), à
// deux doigts ou à la molette (twist) ; un appui (turn) : le quart de tour suivant. Le moteur (physics.js) fait le reste :
// rien ne passe au travers, ce qui est léger est poussé, ce qui est posé dessus suit ou tombe. Un objet qu'on porte passe
// au-dessus des meubles et se pose sur celui qu'on vise. Les tapis glissent sous les meubles, le dernier touché au-dessus des autres ; les cadres et la fenêtre glissent sur les murs.
// Les petits effets (soulever, balancer, rebondir, s'écraser un peu) ne touchent que l'image.
import { createWorld, G } from './physics.js';
import { isBoard } from './board.js';
import { arrival, hang, hangBoard, PICS, placePic, placeRug, placeWindow, squared, WIN } from './free.js';
import { isRug, kindOf, laidPoly, MAX_RUGS, pileOf, ranked, restRug, rugSpot, rugUnder } from './rugs.js';
import { depthOrder, entriesOf, pickAt } from './scene.js';
import { shapeOf } from './shapes.js';
import { CX, D, EYE, F, HY, k, onPlane, onWall, pr, wallPt, XW } from './view.js';

export const LIFT = 0.18; // un meuble saisi se soulève un peu (à l'écran)
export const HOVER = 0.32; // un objet porté passe au-dessus de ce qu'il survole
const RAISE = 0.12; // un objet qu'on fait tourner décolle à peine
const SLOP = 5; // au-delà de 5 unités de dessin, toucher devient glisser
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const QUARTER = Math.PI / 2;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// L'aimant des quarts de tour : à moins de 5°, le meuble est droit pile ; jusqu'à 12°, il en sort en douceur ; plus loin,
// l'angle est celui du doigt. Rien ne saute.
const HOLD = (5 * Math.PI) / 180, LOOSE = (12 * Math.PI) / 180, quarterOf = (a) => Math.round(a / QUARTER) * QUARTER + 0; // (+ 0 : jamais −0)
export function magnet(a) { const q = quarterOf(a), e = a - q, m = Math.abs(e); return m <= HOLD ? q : m >= LOOSE ? a : q + (Math.sign(e) * (m - HOLD) * LOOSE) / (LOOSE - HOLD); }
const signedArea = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length]; s += x0 * z1 - x1 * z0; } return s / 2; };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };

// Le point du plan y = h sous (sx, sy), gardé dans une profondeur utile (au-delà de l'horizon : tout au fond).
export function planeAt(sx, sy, h) {
  const e = EYE - h, lo = HY + (F / (10 + D)) * e, hi = HY + (F / (D - 3)) * e;
  return onPlane(sx, clamp(sy, lo, hi), h) || [0, 4];
}

// Où le rayon de l'œil par (sx, sy) entre dans ces volumes : { x, y, z, top, y0, n } (top : par le dessus ; sinon
// par un flanc, de normale n, d'un volume qui part de la hauteur y0), ou null.
export function rayEntry(prisms, sx, sy) {
  const a = (sx - CX) / F, b = (sy - HY) / F; // X(t) = a·t, Y(t) = EYE − b·t, Z(t) = t − D
  let best = null;
  for (const p of prisms) {
    let t0 = 1e-4, t1 = Infinity, top = false, n = null;
    if (Math.abs(b) < 1e-9) { if (EYE < p.y0 || EYE > p.y1) continue; } else {
      let lo = (EYE - p.y1) / b, hi = (EYE - p.y0) / b, fromTop = true;
      if (lo > hi) { [lo, hi] = [hi, lo]; fromTop = false; }
      if (lo > t0) { t0 = lo; top = fromTop; }
      t1 = Math.min(t1, hi);
    }
    const P = p.poly, s = signedArea(P) > 0 ? 1 : -1;
    for (let i = 0; i < P.length && t0 <= t1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length];
      const nx = s * (z1 - z0), nz = -s * (x1 - x0), al = nx * a + nz, be = nx * x0 + nz * z0 + nz * D;
      if (Math.abs(al) < 1e-12) { if (be < 0) t0 = Infinity; continue; }
      const tt = be / al;
      if (al > 0) t1 = Math.min(t1, tt); else if (tt > t0) { t0 = tt; top = false; const L = Math.hypot(nx, nz) || 1; n = [nx / L, nz / L]; }
    }
    if (t0 <= t1 && t0 < Infinity && (!best || t0 < best.t)) best = { t: t0, x: a * t0, y: EYE - b * t0, z: t0 - D, top, y0: p.y0, n };
  }
  return best;
}

// Les cadres, la fenêtre et les tapis, à l'écran (pour le toucher).
export const picPoly = (id, q) => { const p = PICS[id]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => pr(...wallPt(q.w, q.u + (i * p.w) / 2, q.v + (j * p.h) / 2))); };
const winPoly = (win) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([i, j]) => pr(...wallPt('b', win.u + i * (WIN.w / 2 + 0.25), win.v - 0.3 + j * (WIN.h + 0.5))));
// Le rayon de la base d'un objet (pour le poser juste devant un flanc).
const baseR = (id) => { const sh = shapeOf(id); return sh ? Math.max(0.15, ...sh.prisms.filter((q) => q.y0 < 0.05).flatMap((q) => q.poly.map(([u, t]) => Math.hypot(u, t)))) : 0.3; };
const onFloor = (poly) => poly.map(([x, z]) => pr(x, 0, z));
// Un tapis à l'écran : son vrai contour.
export const rugPoly = (kind, p) => onFloor(laidPoly(kind, p));
// Un petit tapis vu de loin est plus fin qu'un doigt : s'il n'y a rien d'autre dessous, on lui laisse un peu de marge (au plus slim).
const THIN = 60, SLIM = 14;
function nearThin(poly, sx, sy) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const mx = clamp((THIN - (x1 - x0)) / 2, 0, SLIM), my = clamp((THIN - (y1 - y0)) / 2, 0, SLIM); if (!mx && !my) return false;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, kx = 1 + (2 * mx) / (x1 - x0), ky = 1 + (2 * my) / (y1 - y0); return inside(poly, cx + (sx - cx) / kx, cy + (sy - cy) / ky);
}

// Un tableau de tâches vu de loin est plus petit qu'un doigt : on lui laisse un peu de marge.
const nearBoard = (P, sx, sy) => { const mid = (i) => (Math.min(...P.map((p) => p[i])) + Math.max(...P.map((p) => p[i]))) / 2; return Math.abs(sx - mid(0)) < 40 && Math.abs(sy - mid(1)) < 40; };
// L : la pièce (free.js layoutOf) ; opt : { cat: { x, z } (sa place), onSave(L, mine), onEvent(e), pick(sx, sy, slop) (ce qui
// est dessiné sous le doigt, { id } ou null : la pièce en volume répond d'après ses vraies formes), square (la pièce en
// images : quatre vues peintes, donc quatre positions), rug() (le motif du tapis principal), pal (un deuxième chat), visit (chez un
// ami : on ne touche que les chats, et rien ne s'enregistre, même si on lui donne onSave) }.
// Le calme (secondes) avant d'enregistrer la pièce.
const SAVE = 1;
export function createEngine(L, opt = {}) {
  const main = () => (opt.rug && opt.rug()) || 'damier', rugsOf = (at) => new Map(pileOf(ranked(at), main()).map(({ id, p }) => [id, { ...p }]));
  const items = Object.entries(L.at).filter(([id]) => !isRug(id)).map(([id, pose]) => ({ id, pose }));
  const world = createWorld(items, { cat: opt.cat || null, pal: opt.pal || null });
  const st = {
    rugs: rugsOf(L.at), // les tapis posés, de celui du dessous à celui du dessus
    wall: Object.fromEntries(Object.entries(L.wall || {}).map(([id, p]) => [id, { ...p }])),
    win: { ...L.win }, mute: !!L.mute,
  };
  let sel = null, press = null, drag = null, spin = null, ring = null, dirty = false, mine = false, calm = 0, checked = false, now = 0, rev = 0, cached = null, catPose = null, palPose = null, unstuck = 0;
  // dirty : la pièce n'est plus comme on l'a enregistrée ; mine : c'est l'utilisateur qui l'a changée (sinon, le chat a poussé
  // quelque chose en passant : on le garde, mais ce n'est pas une modification à synchroniser).
  const mark = () => { dirty = true; mine = true; rev++; };
  const fx = new Map(); // l'image seulement : lift (hauteur en plus), sw (balancement), sq (écrasement)
  const fxOf = (id) => { let f = fx.get(id); if (!f) { f = { lift: 0, vl: 0, sw: 0, vw: 0, sq: 0, vq: 0, ax: null, vx: 0 }; fx.set(id, f); } return f; };
  const emit = (e) => { if (opt.onEvent) opt.onEvent(e); };

  // ---- La pièce, telle qu'elle est ----
  function layout() {
    const at = world.poses();
    for (const p of Object.values(at)) if (Math.abs(p.a) > Math.PI) p.a = wrapA(p.a); // (après plusieurs tours)
    let n = 0; for (const [id, p] of st.rugs) at[id] = { ...p, y: n++ };
    return { at, wall: Object.fromEntries(Object.entries(st.wall).map(([id, p]) => [id, { ...p }])), win: { ...st.win }, mute: st.mute };
  }
  const pile = () => { let n = 0; return [...st.rugs].map(([id, p]) => ({ id, i: n++, kind: kindOf(id, main()), p })); };
  // Un tapis passe au-dessus des autres (le dernier touché) ; il bouge. Vrai si l'ordre a changé.
  function raise(id) { const p = st.rugs.get(id), top = [...st.rugs.keys()].at(-1); if (!p || top === id) return false; st.rugs.delete(id); st.rugs.set(id, p); mark(); return true; }
  const lay = (id, p) => { st.rugs.set(id, placeRug(p, id)); mark(); };
  // L'ordre de la scène (du fond vers nous), recalculé seulement quand quelque chose a bougé.
  function order() {
    const key = rev + ':' + [catPose, palPose].map((c) => (c ? [c.x, c.y, c.z, c.pose, c.on].join() : '')).join(':');
    if (cached && cached.key === key) return cached.list;
    const list = depthOrder(entriesOf(visPoses(), catPose, palPose));
    cached = { key, list };
    return list;
  }
  // Les poses à l'image : la pose du moteur, plus ce qu'un meuble saisi est soulevé (et ce qui est posé dessus avec lui).
  function visPoses() {
    const at = world.poses();
    for (const [id, p] of Object.entries(at)) { const up = liftOf(id); if (up) at[id] = { ...p, y: p.y + up }; }
    return at;
  }
  // ce dont il est soulevé à l'image : son lift, et celui de ce qui le porte, de proche en proche
  function liftOf(id) {
    let y = 0;
    for (let s = id, n = 0; s && n < 13; s = world.support(s), n++) { const f = fx.get(s); if (f && f.lift) y += f.lift; }
    return y;
  }

  // ---- Ce qui est sous le doigt ----
  function hitAt(sx, sy, slop = 6) {
    const e = opt.pick ? opt.pick(sx, sy, slop) : pickAt(order(), sx, sy, slop);
    if (e && (e.id === 'cat' || e.id === 'pal')) return e.id === 'pal' ? { kind: 'cat', pal: true } : { kind: 'cat' };
    if (opt.visit) return null;
    if (e) return { kind: 'piece', id: e.id };
    for (const [id, q] of Object.entries(st.wall)) if (inside(picPoly(id, q), sx, sy)) return { kind: 'pic', id };
    if (inside(winPoly(st.win), sx, sy)) return { kind: 'win', id: 'win' };
    for (const [id, q] of Object.entries(st.wall)) if (isBoard(id) && nearBoard(picPoly(id, q), sx, sy)) return { kind: 'pic', id };
    // celui du dessus d'abord ; toucher encore celui qui est choisi donne celui qu'il cache
    const under = (after) => rugUnder(pile(), (poly) => inside(onFloor(poly), sx, sy), after) || rugUnder(pile(), (poly) => nearThin(onFloor(poly), sx, sy)), id = under(null);
    return id ? { kind: 'rug', id, next: id === sel ? under(id) : id } : null;
  }
  // Le dessus visible sous (vx, vy), sans compter skip ni ce qui est posé dessus : { x, z, y }.
  function surfaceUnder(vx, vy, skip) {
    const S = new Set(skip ? [skip, ...world.onTop(skip)] : []);
    const e = rayEntry(world.ids().filter((id) => !S.has(id)).flatMap((id) => world.prisms(id)), vx, vy);
    if (e && e.top) return { x: e.x, z: e.z, y: e.y };
    if (e && e.n) {
      // le flanc de quelque chose : juste devant lui, sur ce qui le porte (la radio sur la commode : sur la commode)
      const r = skip ? baseR(skip) + 0.04 : 0.3, x = e.x + e.n[0] * r, z = e.z + e.n[1] * r;
      return { x, z, y: world.surfaceAt(x, z, skip, e.y0 + 0.05).y };
    }
    const q = planeAt(vx, vy, 0);
    return { x: q[0], z: q[1], y: 0 };
  }

  // ---- Le geste ----
  function down(sx, sy) {
    const hit = hitAt(sx, sy);
    press = { sx, sy, hit };
    return hit;
  }
  function move(sx, sy) {
    if (drag) { dragTo(sx, sy); return true; }
    if (!press || Math.hypot(sx - press.sx, sy - press.sy) < SLOP) return false;
    const h = press.hit;
    if (!h || h.kind === 'cat') { press = null; return false; }
    begin(h, press.sx, press.sy);
    dragTo(sx, sy);
    return true;
  }
  // o.tray : lâché sur les affaires (il est rangé).
  function up(sx, sy, o = {}) {
    const was = drag, tap = !drag && press ? press.hit : undefined;
    press = null;
    if (was) { end(o); return { drop: was.id || was.kind }; }
    if (tap === undefined) return {};
    if (!tap || tap.kind === 'cat') { sel = null; rev++; return { tap }; }
    sel = tap.kind === 'win' ? null : tap.next || tap.id;
    if (tap.kind === 'rug') raise(sel);
    rev++;
    return { tap };
  }
  function cancel() { if (drag) end({}); press = null; }

  function begin(h, sx, sy) {
    if (spin) endSpin();
    if (h.kind === 'piece') {
      const id = h.id, sh = shapeOf(id), P = world.pose(id);
      if (!P || !world.grab(id)) return;
      sel = id;
      const f = fxOf(id);
      f.ax = null; f.vx = 0;
      if (sh.carry) {
        const [bx, by] = pr(P.x, P.y, P.z);
        drag = { kind: 'carry', id, dx: bx - sx, dy: by - sy };
        world.drive({ x: P.x, z: P.z, y: P.y + HOVER });
      } else {
        const e = rayEntry(world.prisms(id), sx, sy), yg = clamp(e ? e.y : sh.h / 2, 0.05, EYE - 1.6), q = planeAt(sx, sy, yg);
        drag = { kind: 'piece', id, yg, ox: P.x - q[0], oz: P.z - q[1] };
      }
      emit({ type: 'grab', id, v: sh.mass });
    } else if (h.kind === 'rug') {
      const q = planeAt(sx, sy, 0), id = h.id, p = st.rugs.get(id); if (!p) return;
      raise(id); drag = { kind: 'rug', id, ox: p.x - q[0], oz: p.z - q[1] };
      sel = id;
      emit({ type: 'grab', id, v: 3 });
    } else if (h.kind === 'pic') {
      const q = st.wall[h.id], w = q.w, p = onWall(w, sx, sy);
      sel = h.id;
      drag = { kind: 'pic', id: h.id, w, du: p ? q.u - p.u : 0, dv: p ? q.v - p.v : 0 };
      emit({ type: 'grab', id: h.id, v: 1 });
    } else if (h.kind === 'win') {
      const p = onWall('b', sx, sy);
      drag = { kind: 'win', id: 'win', du: st.win.u - p.u, dv: st.win.v - p.v };
      emit({ type: 'grab', id: 'win', v: 2 });
    }
    drag && (drag.sx = sx, drag.sy = sy);
    rev++;
  }
  function dragTo(sx, sy) {
    const g = drag;
    g.sx = sx; g.sy = sy;
    if (g.kind === 'piece') { const q = planeAt(sx, sy, g.yg); world.drive({ x: q[0] + g.ox, z: q[1] + g.oz }); }
    else if (g.kind === 'rot') {
      // tout près du centre, un rien ferait un demi-tour : il tourne moins
      const q = planeAt(sx, sy, g.at.y), dx = q[0] - g.at.x, dz = q[1] - g.at.z, th = Math.atan2(dz, dx), da = wrapA(th - g.last) * clamp((Math.hypot(dx, dz) - 0.2) / 0.6, 0, 1);
      g.last = th; if (da) turnBy(g, da);
    }
    else if (g.kind === 'carry') {
      // un autre dessus (du sol au dessus d'un meuble, ou l'inverse) ou un saut de profondeur : il y passe d'un
      // coup, si la place est libre ; sinon il y va pour de vrai (il pousse, il passe au-dessus de ce qui est plus bas)
      const s = surfaceUnder(sx + g.dx, sy + g.dy, g.id), P = world.pose(g.id), t = { x: s.x, z: s.z, y: s.y + HOVER };
      if (!((Math.hypot(t.x - P.x, t.z - P.z) > 0.8 || Math.abs(t.y - P.y) > 0.25) && world.hop(t))) world.drive(t);
    }
    else if (g.kind === 'rug') { const q = planeAt(sx, sy, 0); lay(g.id, { ...st.rugs.get(g.id), x: q[0] + g.ox, z: q[1] + g.oz }); }
    else if (g.kind === 'pic') {
      // il passe d'un mur à l'autre : sur le mur que montre le doigt
      const w = wallUnder(sx, sy, g.w);
      if (w !== g.w) { g.w = w; g.du = 0; g.dv = 0; }
      const p = onWall(w, sx, sy);
      if (p) { const q = placePic(layout(), g.id, w, p.u + g.du, p.v + g.dv); if (q) { st.wall[g.id] = q; mark(); } }
    } else if (g.kind === 'win') {
      const p = onWall('b', sx, sy), q = placeWindow(layout(), p.u + g.du, p.v + g.dv);
      if (q) { st.win = q; mark(); }
    }
  }
  function end(o) {
    const g = drag;
    drag = null;
    if (!o.tray && settle(g)) { emit({ type: 'drop', id: g.id }); rev++; return; }
    if (g.kind === 'piece' || g.kind === 'carry' || (g.kind === 'rot' && !isRug(g.id))) {
      world.release(g.a);
      if (o.tray) { putAway(g.id); return; }
      emit({ type: 'drop', id: g.id });
    } else if (o.tray && (g.kind === 'rug' || g.kind === 'pic')) { putAway(g.id); return; }
    mark();
  }
  function wallUnder(sx, sy, was) {
    const b = onWall('b', sx, sy);
    if (b && Math.abs(b.u) <= XW) return 'b';
    return sx < CX ? 'l' : 'r';
  }

  // ---- Tourner ----
  // D'un appui, le quart de tour suivant. Le meuble tourne sur place, avec ce qui est posé dessus ; s'il n'y tient pas, il
  // s'écarte juste ce qu'il faut ; s'il n'y a pas la place non plus, on passe au quart d'après.
  function turn(id = sel) {
    if (!id || drag) return false;
    if (spin) endSpin();
    const next = (a, n) => wrapA((Math.floor(((a || 0) + 0.1) / QUARTER) + n) * QUARTER);
    if (isRug(id)) { const p = st.rugs.get(id); if (!p) return false; raise(id); lay(id, { ...p, a: next(p.a, 1) }); }
    else {
      const P = world.pose(id);
      if (!P || ![1, 2, 3, 4].some((n) => Math.abs(wrapA(next(P.a, n) - P.a)) > 0.01 && world.turn(id, next(P.a, n)))) return false;
      const f = fxOf(id);
      f.ax = null; f.vx = 0; f.vq += 0.8;
    }
    mark();
    emit({ type: 'drop', id });
    return true;
  }
  const poseNow = (id) => (!id || PICS[id] ? null : isRug(id) ? st.rugs.get(id) || null : world.pose(id));
  // Le doigt est sur le bouton « tourner » : g, son cercle ({ id, x, y, z, r } : edge.js) et sa direction th ; null : il l'a quitté.
  function knob(g) { ring = g ? { ...g } : null; rev++; }
  // Le cercle à l'image : le bouton y glisse avec le meuble (th) ; mark : le cran le plus proche (il y en a un à chaque quart
  // de tour) ; snap : il est dessus.
  function ringNow() {
    if (!ring) return null;
    const g = drag && drag.kind === 'rot' && drag.id === ring.id ? drag : null, P = poseNow(ring.id), a = g ? magnet(g.raw) : P ? P.a || 0 : 0, q = quarterOf(a), th = ring.th + (g ? a - g.a0 : 0);
    return { x: ring.x, y: ring.y, z: ring.z, r: ring.r, th, mark: th + q - a, snap: Math.abs(a - q) < 1e-6 };
  }
  // Le bouton glisse : on saisit le meuble par son bord, et ce bord suit le doigt tout autour de lui.
  function rotStart(id, sx, sy) {
    const P = poseNow(id);
    if (opt.square || drag || !P) return false;
    if (spin) endSpin();
    if (isRug(id)) raise(id); else if (!world.grab(id)) return false;
    const q = planeAt(sx, sy, P.y || 0);
    press = null; sel = id;
    drag = { ...held(id, P), last: Math.atan2(q[1] - P.z, q[0] - P.x), sx, sy };
    emit({ type: 'grab', id, v: isRug(id) ? 3 : shapeOf(id).mass }); rev++;
    return true;
  }
  // Tenu pour tourner sur place : son angle de départ, sa place, et l'angle que demande le doigt (raw : sans l'aimant).
  function held(id, P) {
    const f = !isRug(id) && fxOf(id);
    if (f) { f.ax = null; f.vx = 0; if (shapeOf(id).carry) world.drive({ y: P.y + RAISE, free: true }); }
    return { kind: 'rot', id, a0: P.a || 0, raw: P.a || 0, at: { x: P.x, y: P.y || 0, z: P.z }, snap: Math.abs(wrapA(P.a - quarterOf(P.a || 0))) < 1e-3 };
  }
  // Tourner de da ce qu'on tient (g) : l'aimant le cale aux quarts de tour, avec un petit bruit.
  function turnBy(g, da) {
    if (g.raw == null) { const P = isRug(g.id) ? st.rugs.get(g.id) : world.target(); g.raw = P.a || 0; g.snap = Math.abs(g.raw - quarterOf(g.raw)) < 1e-3; }
    g.raw += da;
    const a = magnet(g.raw), snap = Math.abs(a - quarterOf(a)) < 1e-6;
    if (snap && !g.snap) emit({ type: 'tick', id: g.id });
    g.snap = snap; g.a = a;
    if (isRug(g.id)) lay(g.id, { ...st.rugs.get(g.id), ...(g.at ? { x: g.at.x, z: g.at.z } : {}), a: wrapA(a) });
    else if (g.kind === 'rot') world.drive({ a, x: g.at.x, z: g.at.z, free: true });
    else world.drive({ a, firm: true });
    rev++;
  }
  // Deux doigts, la molette, les flèches : tourner de da (dans le sens des aiguilles d'une montre) ce qu'on tient ; sinon id,
  // sur place.
  function twist(da, id = sel) {
    if (opt.square || !da) return false;
    // deux doigts tournent avant d'avoir glissé : on le tient déjà
    if (!drag && press && press.hit && (press.hit.kind === 'piece' || press.hit.kind === 'rug')) begin(press.hit, press.sx, press.sy);
    if (drag) { if (!['piece', 'carry', 'rug'].includes(drag.kind)) return false; turnBy(drag, -da); return true; }
    const P = poseNow(id);
    if (!P) return false;
    if (!spin || spin.id !== id || !spin.hand) { if (spin) endSpin(); if (isRug(id)) raise(id); else if (!world.grab(id)) return false; spin = { ...held(id, P), hand: true }; sel = id; }
    turnBy(spin, -da);
    spin.until = now + 0.35;
    return true;
  }
  // Le geste est fini : s'il restait à tourner (le doigt va plus vite que le meuble), il finit ; s'il a pivoté contre un
  // meuble alors qu'on ne faisait que le glisser, il reprend l'orientation qu'on lui avait donnée ; en images, il va jusqu'au
  // quart de tour le plus proche.
  function settle(g) {
    const P = g.id && !isRug(g.id) && world.pose(g.id);
    if (!P) return false;
    const a = opt.square ? squared(g.id, P.a) : g.raw == null ? world.target().a : magnet(g.raw);
    if (Math.abs(wrapA(a - P.a)) < 1e-3) return false;
    spin = { id: g.id, a, until: now + 0.6 };
    world.drive({ a, ...(g.at || { x: P.x, z: P.z }), y: undefined, free: true });
    return true;
  }
  function endSpin() { if (!spin) return; const s = spin; spin = null; if (!isRug(s.id)) world.release(s.a); mark(); if (s.hand) emit({ type: 'drop', id: s.id }); }

  // ---- Entrer, sortir ----
  // Un article arrive dans la pièce : près du point (sx, sy) de l'écran s'il est donné, sinon au milieu ;
  // o.drag : on le tient déjà (glissé depuis les affaires).
  function bringIn(id, sx, sy, o = {}) {
    if (isRug(id)) {
      if (st.rugs.has(id) || full(id)) return false;
      const q = sx == null ? rugSpot(layout().at, kindOf(id, main()), main()) : (([x, z]) => ({ x, z }))(planeAt(sx, sy, 0));
      lay(id, { ...q, a: 0, y: 0 });
      if (o.drag) begin({ kind: 'rug', id }, sx, sy); else sel = id;
      emit({ type: 'bring', id });
      return true;
    }
    if (PICS[id]) {
      // un cadre va droit au mur : à sa place, ou sur le mur que montre le doigt
      const w = sx == null ? null : wallUnder(sx, sy), p = w && onWall(w, sx, sy);
      const M = isBoard(id) ? hangBoard(layout(), id) : layout(); if (!M) return false; // (un tableau prend la place de l'autre)
      const q = (p && placePic(M, id, w, p.u, p.v)) || M.wall[id] || hang(M, id);
      if (!q) return false;
      st.wall = { ...M.wall, [id]: q }; mark();
      // (on le tient par son milieu : le doigt vient d'en bas, du sol, et l'emmène où il veut sur les murs)
      if (o.drag) { begin({ kind: 'pic', id }, sx, sy); drag.du = 0; drag.dv = 0; }
      emit({ type: 'bring', id });
      return true;
    }
    const sh = shapeOf(id);
    if (!sh || world.has(id)) return false;
    const near = sx == null ? arrival(id) : (([x, z]) => ({ x, z }))(planeAt(sx, sy, 0));
    // un petit objet arrive d'en haut et tombe : sa place est libre là où il tombera (jamais sur ce qui est déjà posé)
    const drop = sh.carry && !o.drag ? 1.4 : 0;
    const p = world.freeSpot(id, { x: clamp(near.x, -5.8, 5.8), z: clamp(near.z, 0.8, 7.2) }, 0, drop ? { from: drop } : undefined);
    if (!p) return false;
    world.add(id, { ...p, y: drop ? Math.max(drop, p.y) : 0 }, { awake: true, drop: true });
    if (!sh.carry && !o.drag) { const f = fxOf(id); f.lift = 0.7; f.vl = 0; }
    mark();
    emit({ type: 'bring', id });
    if (o.drag) {
      // on le tient par son milieu, là où est le doigt
      const [cx, cy] = pr(p.x, sh.h * 0.4, p.z);
      begin({ kind: 'piece', id }, cx, cy);
      dragTo(sx, sy);
    }
    return true;
  }
  // Trop de tapis pour en ajouter un : il faut d'abord en ranger un.
  const full = (id) => isRug(id) && !st.rugs.has(id) && st.rugs.size >= MAX_RUGS;
  function putAway(id) {
    if (drag && drag.id === id) { drag = null; world.release(); }
    if (spin && spin.id === id) endSpin();
    if (isRug(id)) { if (!st.rugs.delete(id)) return false; }
    else if (PICS[id]) delete st.wall[id];
    else { if (!world.has(id)) return false; world.remove(id); fx.delete(id); }
    if (sel === id) sel = null;
    if (ring && ring.id === id) ring = null;
    mark();
    emit({ type: 'store', id });
    return true;
  }
  // La pièce a changé ailleurs (un achat, une autre fenêtre) : on reprend ce qui diffère.
  function sync(L2) {
    if (drag) return;
    if (spin) endSpin();
    const want = Object.entries(L2.at).filter(([id]) => !isRug(id));
    for (const id of world.ids()) if (!L2.at[id]) { world.remove(id); fx.delete(id); }
    for (const [id, p] of want) {
      const q = world.pose(id);
      if (!q) world.add(id, p);
      else if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) + Math.abs(wrapA(q.a - p.a)) + Math.abs(q.y - p.y) > 0.01) { world.remove(id); world.add(id, p); }
    }
    st.rugs = rugsOf(L2.at); if (isRug(sel || '') && !st.rugs.has(sel)) sel = null;
    st.wall = Object.fromEntries(Object.entries(L2.wall || {}).map(([id, p]) => [id, { ...p }]));
    st.win = { ...L2.win }; st.mute = !!L2.mute;
    rev++;
  }

  // ---- Le temps ----
  // dt : le temps écoulé ; la physique avance d'au plus 1/30 s, le chat du temps vrai (il réfléchit même au ralenti).
  function step(dt = 1 / 60) {
    const real = Math.min(dt, 0.5);
    dt = Math.min(dt, 1 / 30);
    now += dt;
    if (spin && (now > spin.until || (!spin.hand && Math.abs(wrapA(spin.a - world.pose(spin.id).a)) < 1e-3))) endSpin();
    const events = world.step(dt);
    const held = world.held();
    let busy = false;
    for (const e of events) {
      if (e.type === 'land') { const f = fxOf(e.id); f.vq += Math.min(1.6, e.v * 0.22); emit(e); }
      else if (e.type === 'hit') emit(e);
    }
    for (const id of world.ids()) {
      const f = fxOf(id), sh = shapeOf(id), isHeld = id === held && (!!drag || !!spin.hand);
      // soulever (un meuble ; un objet porté monte pour de vrai)
      if (!sh.carry) {
        if (isHeld) { f.vl += (140 * (LIFT - f.lift) - 18 * f.vl) * dt; f.lift += f.vl * dt; }
        else if (f.lift > 0 || f.vl !== 0) {
          f.vl -= G * dt; f.lift += f.vl * dt;
          if (f.lift <= 0) {
            const v = -f.vl; f.lift = 0;
            if (v > 0.9) { f.vl = v * 0.3; } else f.vl = 0;
            if (v > 0.4) { f.vq += Math.min(1.2, v * 0.35); emit({ type: 'land', id, v: v * 2.2 }); }
          }
        }
      }
      // se balancer : il traîne un peu derrière le doigt, puis revient
      const P = world.pose(id), ax = pr(P.x, P.y, P.z)[0];
      if (f.ax != null) f.vx += ((ax - f.ax) / dt - f.vx) * Math.min(1, dt * 18);
      f.ax = ax;
      const amp = sh.carry ? 0.11 : 0.045, want = isHeld ? clamp(-f.vx * (sh.carry ? 0.0007 : 0.0003), -amp, amp) : 0;
      f.vw += (90 * (want - f.sw) - 9 * f.vw) * dt; f.sw += f.vw * dt;
      // s'écraser un peu en touchant le sol, puis reprendre sa forme
      f.vq += (-320 * f.sq - 16 * f.vq) * dt; f.sq += f.vq * dt;
      if (Math.abs(f.sw) < 1e-4 && Math.abs(f.vw) < 1e-3) { f.sw = 0; f.vw = 0; } else busy = true;
      if (Math.abs(f.sq) < 1e-4 && Math.abs(f.vq) < 1e-3) { f.sq = 0; f.vq = 0; } else busy = true;
      if (f.lift || f.vl) busy = true;
    }
    if (opt.cat && opt.cat.step) { const c = opt.cat.step(real, api); if (c) catPose = c; }
    if (opt.pal && opt.pal.step) { const c = opt.pal.step(real, api); if (c) palPose = c; }
    const mv = world.moving();
    if (mv.length || busy) rev++;
    if (mv.some((id) => id !== held)) dirty = true;
    // tout est posé, rien ne bouge (l'image peut encore se balancer : peu importe pour ce qu'on garde) : on enregistre,
    // une seconde plus tard (l'enregistrement redessine toute l'app : jamais pendant qu'un meuble tombe, ni au moment
    // où l'on attrape le suivant ; flush() l'avance quand on quitte la pièce)
    if (dirty && !drag && !spin && !mv.length) {
      calm += real; // le vrai temps : au repos, la boucle ne passe que quatre fois par seconde
      // (le filet d'abord : si deux choses s'étaient enfoncées l'une dans l'autre, on les écarte, puis on attend)
      if (calm > 0.2 && !checked) { checked = true; if (unstuck < 3 && world.unstick()) { unstuck++; rev++; calm = 0; checked = false; } }
      if (calm > SAVE) save();
    } else { calm = 0; checked = false; }
    return events;
  }
  function save() {
    if (opt.visit) { dirty = false; mine = false; return; }
    const by = mine || !!drag || !!spin; // (ce qu'on tient encore, ou ce qui finit de tourner, vient de lui aussi)
    calm = 0; checked = false; unstuck = 0; dirty = false; mine = false;
    if (opt.onSave) opt.onSave(layout(), by);
  }
  const awake = () => !!drag || !!spin || world.moving().length > 0 || [...fx.values()].some((f) => f.lift || f.vl || f.sw || f.vw || f.sq || f.vq);

  // L'image de chaque chose : sa pose (soulevée), son balancement autour du doigt, son écrasement.
  function viewOf(id) {
    const P = world.pose(id);
    if (!P) return null;
    const f = fx.get(id) || {}, g = drag && drag.id === id ? drag : null, up = liftOf(id);
    // posé sur ce qu'on tient : il se balance avec lui, autour du même doigt
    let sway = f.sw || 0, pivot = g ? [g.sx, g.sy] : null;
    if (!g && drag && drag.id) for (let s = world.support(id), n = 0; s && n < 12; s = world.support(s), n++) if (s === drag.id) { sway = (fx.get(s) || {}).sw || 0; pivot = [drag.sx, drag.sy]; break; }
    return { pose: up ? { ...P, y: P.y + up } : P, sway, squash: f.sq || 0, pivot, held: !!g };
  }

  const api = {
    world, layout, order, hitAt, down, move, up, cancel, turn, rotStart, twist, knob, ring: ringNow, square: !!opt.square, bringIn, putAway, sync, step, awake, viewOf, surfaceUnder,
    pile, rug: (id = 'rug') => st.rugs.get(id) || null, full, restRug: () => restRug(Object.fromEntries(st.rugs)), wall: () => st.wall, win: () => st.win,
    selected: () => sel, select: (id) => { sel = id; rev++; },
    dragging: () => (drag ? { kind: drag.kind, id: drag.id, sx: drag.sx, sy: drag.sy } : null),
    rev: () => rev, setCat: (c) => { catPose = c; }, cat: () => catPose, pal: () => palPose, visit: !!opt.visit,
    setMute: (m) => { st.mute = !!m; mark(); },
    // enregistrer tout de suite ce qui ne l'est pas encore (on quitte la pièce, l'app passe en arrière-plan)
    flush: () => { if (dirty) save(); },
    muted: () => st.mute,
    scale: (z) => k(z),
  };
  return api;
}
