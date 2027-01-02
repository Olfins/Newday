// La pièce du chat en volume. On lui donne une toile, le moteur de la pièce (engine.js) et le chat (catSim.js) ; à
// chaque image, elle place chaque chose là où le moteur la met, éclaire, et dessine. Elle ne décide rien : les gestes,
// la physique et la journée du chat restent ailleurs. Une unité de la pièce = une unité de la scène ; z change de sens.
import * as THREE from 'three';
import { isBoard } from '../board.js';
import { PICS, WIN } from '../free.js';
import { DUVETS, itemOf, RUGS, TINTS, WALLS } from '../home.js';
import { floorAt, isRug, kindOf } from '../rugs.js';
import { distPoly, shapeOf } from '../shapes.js';
import { CX, D, EYE, F, formatNow, HY, pr, wallPt } from '../view.js';
import { painted, paintedParts, viewSvg } from '../views.js';
import { U } from './actor.js';
import { createCat3D } from './cat3d.js';
import * as DECOR from './decor.js';
import { linOf } from './light.js';
import { drawn, makeCloth, makePiece, makeShell, makeView } from './matter.js';
import { createNotes } from './notes.js';
import { picTexture, wallPaper } from './paper.js';
import { freeRug, restOn, rug3D } from './rug3d.js';
import { shareOut } from './lamps.js';
import { catBalls, pickIn, touchable } from './pick.js';
import { ART, LIGHTS, SHAPES } from './pieces.js';
import { furball } from './props.js';
import { createRing } from './ring.js';
import { createStage, QUALITY } from './stage.js';

const RUG_H = 0.045; /* un tapis simple */ export const PLANTS = [[-5.85, 0.9, 11], [5.9, 0.85, 23]]; // les plantes suspendues : x, z, leur graine
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexMix = (a, b, t) => { const p = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const MOTIFS = { fleurs: 1, carreaux: 2, etoiles: 3 };
// La couleur d'un meuble : celle qu'on a choisie, sinon la première de son nuancier.
export const tintHex = (id, key) => { const set = TINTS[(itemOf(id) || {}).tints]; return set ? (set[key] || Object.values(set)[0]).c : '#8E3F36'; };
const tiny = (id) => /^(obj|floor|sol|mur|board):/.test(id);

// Une image (peinte, ou du dessin SVG) en texture.
function landTexture(src, w, h, done) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  const im = new Image(); im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, w, h); t.needsUpdate = true; if (done) done(); }; im.src = src.startsWith('<svg') ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src.replace('<svg ', `<svg width="${w}" height="${h}" `)) : src;
  return t;
}
// opt.hole : la fenêtre est un vrai trou dans l'image ; le paysage et ce qui y vit (oiseaux, neige, étoile filante…) sont
// des éléments de la page, posés derrière la toile. Sinon (l'atelier, les vignettes) le paysage est peint dans la scène.
// opt.mill : le moulin (mill.js), qui prépare les formes sans faire attendre la page ; sinon tout se fait sur place.
export function createRoom3D(canvas, opt = {}) {
  const st = createStage(canvas, opt.hole ? { ...opt, alpha: true } : opt), { shared } = st, things = new Map(), parked = new Map(), frames = new Map(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), V = new THREE.Vector3();
  let seen = formatNow(), home = { wall: 'base', rug: 'damier', duvet: 'bleu', land: 'jardin', tint: {} }, hour = 13, lampMode = 'auto', lampK = 0, time = 0, win = null, chosen = null; const mill = opt.mill || null;
  const wallC = () => (WALLS[home.wall] || WALLS.base).c, jamb = () => hexMix(wallC(), '#EFE4D2', 0.36), changed = () => { if (opt.onChange) opt.onChange(); };
  const single = (m) => ({ parts: m.glass ? [m, m.glass] : [m], ...m });
  const forget = (o) => { st.remove(o); for (const p of o.parts) { p.geo.dispose(); Object.values(p.mats).forEach((x) => x.dispose()); } };

  // ---- Le décor : murs, plinthes, fenêtre, rideaux, guirlande, plantes suspendues, dehors ----
  const fixed = {}, winNodes = [], plants = [], deco = (name, ...args) => (mill && mill.take(mill.decorName(name, args))) || DECOR[name](...args); let built = false;
  function buildFixed() {
    if (built) return; built = true;
    const put = (m, o) => { const obj = single(m); st.add(obj, o); return obj; };
    fixed.paper = wallPaper(home.wall, wallC()); fixed.shell = put(makeShell(shared, { wall: wallC(), paper: fixed.paper }), { order: 2 });
    fixed.skirt = put(makePiece(deco('skirting'), shared, { tint: hexMix(wallC(), '#FFFFFF', 0.3), line: 0 }), { order: 1 });
    fixed.frame = put(makePiece(deco('windowFrame'), shared, { tint: jamb(), ink: '#4A3426', line: 0.8 }), { order: 1 }); fixed.cloth = put(makeCloth(deco('curtains'), shared), { order: 1 }); winNodes.push(fixed.frame.node, fixed.cloth.node);
    fixed.garland = put(makePiece(deco('garland'), shared, { ink: '#2E2A1C', line: 0.4 }), { order: 1 });
    for (const [x, z, seed] of PLANTS) { const o = put(makePiece(deco('hanging', seed), shared, { line: 0.8 })); o.node.position.set(x, 10, -z); plants.push(o); }
    if (!opt.hole) { fixed.view = put(makeView(shared), { order: 3 }); setLand(); }
  }
  function setWall() { if (!built) return; const was = fixed.paper; fixed.paper = wallPaper(home.wall, wallC()); fixed.shell.paint(wallC(), fixed.paper); if (was) was.tex.dispose(); fixed.skirt.u.uTint.value.set(...linOf(hexMix(wallC(), '#FFFFFF', 0.3))); fixed.frame.u.uTint.value.set(...linOf(jamb())); }
  function setLand() {
    if (!fixed.view) return;
    const u = fixed.view.u; for (const k of ['uDay', 'uDusk', 'uNight']) if (u[k].value) u[k].value.dispose();
    const one = painted(home.land), P = one ? paintedParts(home.land) : null, W = 430, H = 665, pic = (s) => landTexture(s, W, H, changed); u.uOne.value = one ? 1 : 0;
    // (l'image peinte seule, et la lune à part : certains navigateurs oublient une image rangée dans un dessin SVG)
    u.uDay.value = pic(one ? P.src : viewSvg(home.land, 'day')); u.uDusk.value = pic(one ? P.dusk.over : viewSvg(home.land, 'dusk')); u.uNight.value = pic(one ? P.night.over : viewSvg(home.land, 'night'));
    if (one) for (const [m, a, q] of [[u.uMD, u.uAD, P.dusk.m], [u.uMN, u.uAN, P.night.m]]) { m.value.set(...q.slice(0, 9)); a.value.set(...q.slice(9)); }
  }
  // le paysage est loin derrière le carreau : il glisse un peu quand la fenêtre (ou l'œil) bouge
  function placeWindow(w) {
    win = { u: w.u, v: w.v }; for (const n of winNodes) n.position.set(w.u, w.v, -8); if (!fixed.view) return;
    const dz = 3, k = (D + 8 + dz) / (D + 8), cx = w.u, cy = w.v + WIN.h / 2, n = fixed.view.node, s = fixed.view.u.uSpan.value; n.position.set(cx * k, EYE + (cy - EYE) * k, -8 - dz); n.scale.set(WIN.w * k * 1.06 * s.x, WIN.h * k * 1.06 * s.y, 1);
  }
  // La couette, la même pour tous les lits : ses deux couleurs et son motif.
  function setDuvet() { const d = DUVETS[home.duvet] || DUVETS.bleu; shared.uDuv.value[0].set(...linOf(d.c)); shared.uDuv.value[1].set(...linOf(d.m || '#F2E8D0')); shared.uDuvK.value = MOTIFS[d.motif] || 0; }

  // ---- Les meubles et les objets ----
  function make(id) {
    const L = LIGHTS[id] || null, shape = (mill && mill.take(id)) || SHAPES[id](), m = makePiece(shape, shared, { tint: tintHex(id, (home.tint || {})[id]), line: tiny(id) ? 0.9 : 1.1, lift: PICS[id] ? 0 : tiny(id) ? 0.045 : 0.12, pic: ART[id] ? drawn(...ART[id]) : null, ...(L ? { glowY: L.glowY } : {}) });
    return { id, obj: single(m), node: null, m, shape, light: L, touch: null };
  }
  function ensure(id) {
    let t = things.get(id); if (t) return t;
    if (!SHAPES[id]) return null;
    t = parked.get(id); if (t) parked.delete(id); else if (mill && !mill.has(id)) { mill.askPiece(id); return null; } else t = make(id); // (il arrive : on le verra à une prochaine image)
    t.node = st.add(t.obj); t.node.matrixAutoUpdate = false; t.a = null; t.spin = 0; t.at = null; t.k = 0; t.dented = false; t.hue = null; t.m.u.uDent.value.set(0, 0, 0, 1); t.m.u.uTint.value.set(...linOf(tintHex(id, (home.tint || {})[id]))); things.set(id, t);
    return t;
  }
  function dye(t, now) { const c = linOf(tintHex(t.id, (home.tint || {})[t.id])), v = t.m.u.uTint.value; if (Math.abs(v.x - c[0]) + Math.abs(v.y - c[1]) + Math.abs(v.z - c[2]) < 1e-4) return; if (now) { v.set(...c); return; } t.hue = { a: [v.x, v.y, v.z], b: c, k: 0 }; }
  function dyeing(t, dt) { const h = t.hue; h.k = Math.min(1, h.k + dt / 0.34); const s = h.k * h.k * (3 - 2 * h.k); t.m.u.uTint.value.set(...h.a.map((x, i) => x + (h.b[i] - x) * s)); if (h.k >= 1) t.hue = null; return 0.055 * Math.sin(h.k * Math.PI * 2.5) * (1 - h.k); }
  // Ce qui sort de la pièce attend dans la remise : le ressortir (ou passer de l'accueil à l'essayage) est immédiat.
  const PARK = 14;
  function park(t) { st.remove(t.obj); t.node = null; parked.set(t.id, t); if (parked.size > PARK) { const o = parked.values().next().value; parked.delete(o.id); free3(o); } }
  const leaving = []; // ce qu'on vient de ranger : il se referme en un clin d'œil
  const free3 = (t) => { if (t.m.u.uPic && t.m.u.uPic.value) t.m.u.uPic.value.dispose(); forget(t.obj); };
  const gone = (t) => { if (PICS[t.id] && SHAPES[t.id]) { if (frames.has(t.id)) { free3(t); return; } st.remove(t.obj); t.node = null; const o = hooked.get(t.id); if (o && o !== t) free3(o); hooked.set(t.id, t); return; } if (things.has(t.id) || !t.m || !SHAPES[t.id]) free3(t); else park(t); };
  function drop(id, soft) { const t = things.get(id); if (!t) return; things.delete(id); if (soft && t.at) { t.k = 0; leaving.push(t); poof(t); } else gone(t); }
  function poof(t) { const sh = shapeOf(t.id), w = Math.min(1.5, (sh && sh.w ? sh.w : 1.2) / 2), n = tiny(t.id) ? 4 : 8, y = (t.at.y || 0) + 0.35; for (let i = 0; i < n; i++) { const q = (i / n) * 6.28 + 0.5, c = Math.cos(q), s = Math.sin(q); signs.spawn('dust', [t.at.x + c * w * 0.6, y + 0.35 * w * (1 + s), t.at.z - 0.25], { v: [c * 1.1 * w, s * 0.7 * w, -0.2], s: (tiny(t.id) ? 0.7 : 1.15) * (0.8 + 0.3 * (i % 3)), d: 0.02 * (i % 3) }); } }
  // Son sens à l'image : il suit la physique, mais un quart de tour se fait en un tiers de seconde, avec un peu d'élan.
  function spin(t, a, dt) {
    const wr = (v) => Math.atan2(Math.sin(v), Math.cos(v)); if (t.a == null) { t.a = a; t.av = 0; }
    let e = wr(a - t.a); if (Math.abs(e) > 0.25) t.spin = 1; if (!t.spin) { t.a = a; return 0; }
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { e = wr(a - t.a); t.av += (190 * e - 19 * t.av) * h; t.a += t.av * h; }
    if (Math.abs(e) < 0.002 && Math.abs(t.av) < 0.02) { t.spin = 0; t.a = a; }
    return Math.min(1, Math.abs(e) / 1.2);
  }
  // ---- Les tapis, de celui du dessous à celui du dessus ----
  const rugs = new Map(), rolled = new Map(), RE = Math.hypot(6.6, 4.3); let laid = [], rush = false; // rolled : rangés, prêts à ressortir ; rush : l'image n'attend pas (picture)
  const burn = (r) => { freeRug(r); forget(r); };
  function roll(id) { const r = rugs.get(id); rugs.delete(id); st.remove(r); r.a = null; r.spin = 0; rolled.set(r.kind, r); if (rolled.size > 4) { const [k, o] = rolled.entries().next().value; rolled.delete(k); burn(o); } }
  function unroll(id, kind) {
    let r = rolled.get(kind); if (r) rolled.delete(kind);
    else { const n = mill && mill.rugName(kind); if (mill && !rush && !mill.has(n)) { mill.askRug(kind).then(changed); return null; } r = rug3D(kind, shared, (mill && mill.take(n)) || undefined); r.id = 'rug:' + kind; r.m = r; r.wool = !!TINTS[RUGS[kind].tints]; } // (en attendant sa laine, la pièce reste vive)
    st.add(r, { order: 1 }); rugs.set(id, r); if (r.wool) dye(r, true); return r;
  }
  function setRugs(E, dt) {
    const pile = E.pile(), want = new Map(pile.map((x) => [x.id, x.kind])); for (const [id, r] of [...rugs]) if (want.get(id) !== r.kind) roll(id);
    laid = [];
    for (const { id, kind, p } of pile) {
      const r = rugs.get(id) || unroll(id, kind); if (!r) continue;
      r.node.position.set(p.x, 0, -p.z); spin(r, p.a || 0, dt); r.node.rotation.y = r.a; if (r.hue) dyeing(r, dt); st.choose(r, chosen === id);
      restOn(r, laid.filter((o) => Math.hypot(o.p.x - p.x, o.p.z - p.z) < RE + 0.5).map((o) => ({ r: o.r, ...o.p }))); laid.push({ id, kind, r, p: { x: p.x, z: p.z, a: r.a } });
    }
  }
  // La hauteur du sol sous un point : les tapis ont une épaisseur, et s'ajoutent.
  const ground = (x, z) => (laid.length ? floorAt(laid, x, z) : 0);
  // Un petit objet posé par terre monte avec eux (sur un seul tapis simple, il s'y enfonce à peine, comme toujours).
  function perch(t, P, dt) { const want = tiny(t.id) && (P.y || 0) < 0.02 ? Math.max(0, ground(P.x, P.z) - RUG_H) : 0; t.up = t.up == null || !dt ? want : t.up + (want - t.up) * Math.min(1, dt * 18); return t.up; }
  // ---- Les tableaux, accrochés à leur mur ----
  const FACE = { b: 0, l: Math.PI / 2, r: -Math.PI / 2 }, hooked = new Map(), notes = createNotes(st, shared); // notes : les post-it du tableau de tâches ; hooked : décrochés, prêts à être raccrochés
  function setFrames(wall) {
    let board = null;
    for (const [id, t] of frames) if (!wall[id]) { frames.delete(id); t.m = t.m || t.obj; t.a = t.node.rotation.y; t.k = 0; t.wallAt = t.node.position.clone(); leaving.push(t); }
    for (const [id, q] of Object.entries(wall)) {
      const p = PICS[id]; if (!p) continue; let t = frames.get(id);
      if (!t) { // (la déco murale a sa forme à elle ; elle arrive dès que le moulin l'a faite)
        if (SHAPES[id]) { t = hooked.get(id); if (t) hooked.delete(id); else if (mill && !rush && !mill.has(id)) { mill.askPiece(id).then(changed); continue; } else t = make(id); t.node = st.add(t.obj); t.k = 0; t.wallAt = null; }
        else { const obj = single(makePiece(deco('picFrame', p.w, p.h, p.wood), shared, { pic: picTexture(id, p), line: 0.9 })); t = { id, obj, node: st.add(obj) }; }
        frames.set(id, t); }
      const [x, y, z] = wallPt(q.w, q.u, q.v); t.node.position.set(x, y, -z); t.node.rotation.y = FACE[q.w]; st.choose(t.obj, id === chosen); if (isBoard(id)) board = { k: id.slice(6), x, y, z: -z, a: FACE[q.w] };
    }
    notes.place(board);
  }
  const ring = createRing(st, shared); // autour de ce qu'on fait tourner
  // ---- Le chat (cat3d.js), et où on voit sa tête sur le dessin ----
  const cat = createCat3D(st, { rand: opt.rand }), { signs } = cat;
  // Un deuxième chat, le temps d'une visite (env.pal : { c, env }) ; il emporte sa pelote. Rien de tout cela n'existe dans ma pièce de tous les jours.
  let pal = null; const catsOf = () => (pal ? [cat, pal] : [cat]);
  function setPal(who) { if (!who) { if (pal) pal.dispose(); pal = null; return false; } if (!pal) pal = createCat3D(st, { rand: opt.rand, props: { pelote: (sh) => makePiece(SHAPES['floor:laine'](), sh, { tint: '#C4523E', line: 0.9 }) } }); return pal.set(who, mill && (mill.take(mill.catName(who)) || undefined)); }
  function setCat(who) { const F = mill && mill.take(mill.catName(who)); if (!cat.set(who, F)) return false; for (const t of tufts) t.m.u.uTint.value.set(...linOf(cat.fur())); return true; }
  const fit = (who) => cat.fit(mill && mill.peek(mill.catName(who))); // sa nouvelle tenue, prête à être portée sans figer la page
  const faceAt = () => { if (!cat.seen()) return null; const [x, y, z] = cat.atHead([0, 122, 6]), k = F / (z + D), [sx, sy] = pr(x, y, z); return { x: sx, y: sy, r: 40 * U * cat.grow().size * cat.grow().head[0] * k }; };
  const headAt = (two) => { const o = two ? pal : cat; return o && o.seen() ? pr(...o.atHead([0, o.crown(), 0])) : null; };

  const tufts = []; let tuftT = 0;
  // Des boules de poils par terre, quand il n'a plus été brossé : deux, là où il n'y a pas de meuble.
  const NOOKS = [[-2.1, 1.0], [2.5, 1.3], [-4.4, 1.7], [4.7, 2.2], [0.5, 4.6], [-3.4, 4.4], [3.6, 5.2], [-5.4, 3.4], [5.5, 4.2]];
  function litter(E, dt) {
    const k = cat.care.now, want = k != null && k < 0.4 ? 2 : 0; if (!want && !tufts.length) return;
    while (tufts.length < want) { const m = makePiece(furball(tufts.length + 2), shared, { tint: cat.fur(), line: 0.8 }), obj = single(m); st.add(obj); tufts.push({ obj, m, k: 0, at: null }); }
    if ((tuftT -= dt) <= 0) { tuftT = 1; const P = E.world.ids().flatMap((id) => E.world.prisms(id)), free = NOOKS.filter(([x, z]) => !P.some((p) => distPoly(p.poly, x, z) < 0.24)); tufts.forEach((t, i) => { t.next = i < want ? free[i] || null : null; }); }
    for (const t of tufts) { const ok = t.next && t.at && t.next[0] === t.at[0] && t.next[1] === t.at[1]; t.k = clamp(t.k + (ok ? dt : -dt) * 4, 0, 1); if (t.k <= 0) t.at = t.next || null; st.show(t.obj, t.k > 0); if (t.at) { t.obj.node.position.set(t.at[0], ground(t.at[0], t.at[1]), -t.at[1]); t.obj.node.scale.setScalar(Math.max(0.01, t.k) * (t === tufts[0] ? 1.6 : 1.25)); } }
  }

  // La poussière d'un meuble qui se pose.
  function dust(E, id, force = 1) {
    if (!E.world.has(id)) return; const P = E.world.pose(id), low = E.world.prisms(id).filter((p) => p.y0 < (P.y || 0) + 0.2); if (!low.length) return; let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const p of low) for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const n = Math.round(clamp(5 + (x1 - x0 + z1 - z0) * 1.4, 6, 13)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, front = i % 3 !== 2, z = front ? z0 - 0.05 : cz; const xx = front ? x : i % 2 ? x0 - 0.05 : x1 + 0.05; signs.spawn('dust', [xx, (P.y || 0) + 0.09, z], { v: [(xx - cx) * 0.55 * force, 0.1, front ? -0.45 * force : 0], s: (0.7 + 0.5 * ((i * 5) % 3) / 2) * clamp(0.6 + force * 0.5, 0.6, 1.3) }); }
  }

  // ---- Les lampes ----
  // La carte graphique en éclaire LAMPS à la fois. S'il y en a plus, ce sont les plus fortes (lamps.js), chacune dans sa case ; les autres
  // gardent leur abat-jour lumineux. Une lampe qui prend ou rend sa case le fait en douceur.
  let cases = [];
  function lampList(E, dt) {
    const all = [], wall = E.wall();
    for (const t of [...things.values(), ...frames.values()]) if (t.light && !t.light.flame) {
      const L = t.light, q = wall[t.id], v = q ? null : E.viewOf(t.id), [x, y, z] = L.at; let P = v ? v.pose : { x: 0, y: 0, z: 0, a: 0 }; if (q) { const [X, Y, Z] = wallPt(q.w, q.u, q.v); P = { x: X, y: Y, z: Z, a: FACE[q.w] }; }
      const c = Math.cos(P.a), s = Math.sin(P.a), p = [P.x + x * c + z * s, (P.y || 0) + y, -P.z - x * s + z * c]; all.push({ id: t.id, p, lin: linOf(L.c), force: L.k, up: L.up, down: L.down, side: L.side, range: L.range, obj: t.obj, t });
    }
    cases = shareOut(cases, all, dt);
    return { all, on: cases.map((c) => { const l = c && all.find((o) => o.id === c.id); return l ? { ...l, k: l.force * lampK * c.k, on: lampK > 0.01 } : { p: [0, 0, 0], lin: [0, 0, 0], k: 0, up: 1, down: 1, side: 0, range: 1, on: lampK > 0.01 }; }) };
  }
  // Le coussin où l'autre chat s'est installé (jamais le même que le premier : duo.js).
  const dentOf = (a, c) => { const t = c.on && things.get(c.on); if (!t || !a.dent) return; const P = t.at; if (!P) return; const ca = Math.cos(P.a), sa = Math.sin(P.a), wx = a.dent.x - P.x, wz = -(a.dent.z - P.z); t.m.u.uDent.value.set(wx * ca - wz * sa, wx * sa + wz * ca, a.dent.depth, a.dent.r); t.dented = true; };
  const shrink = (x, y, z, a, q) => { M.makeRotationY(a); M.scale(V.set(q, q, q)); M.setPosition(x, y, z); return M; };
  // Une image : dt, le moteur, ce que fait le chat (c), et ce qui l'entoure (env : voir actor.js).
  function frame(dt, E, c, env = {}) {
    if (seen !== formatNow()) { seen = formatNow(); st.setLens(); st.setCam(); win = null; } // (une autre pièce a pris la toile, avec son format)
    buildFixed();
    time += dt; const w = E.win(); chosen = E.selected(); if (!win || win.u !== w.u || win.v !== w.v) placeWindow(w);
    const ids = new Set(E.world.ids()); for (const id of [...things.keys()]) if (!ids.has(id)) drop(id, true);
    setRugs(E, dt);
    // la place de chacun : la sienne, plus son balancement autour du doigt et son petit écrasement
    for (const id of ids) {
      const t = ensure(id); if (!t) continue; const v = E.viewOf(id), P = v.pose, sq = clamp((v.squash || 0) + (t.hue ? dyeing(t, dt) : 0), -0.12, 0.12);
      const up = spin(t, P.a || 0, dt); M.makeRotationY(t.a); M.scale(V.set(1 - sq * 0.4, 1 + sq * 0.75, 1 - sq * 0.4)); M.setPosition(P.x, (P.y || 0) + 0.16 * up + perch(t, P, dt), -P.z); t.at = P;
      if (v.sway && v.pivot) { const k = F / (P.z + D), px = (v.pivot[0] - CX) / k, py = EYE - (v.pivot[1] - HY) / k; M2.makeTranslation(px, py, -P.z).multiply(M3.makeRotationZ(-v.sway)).multiply(M3.makeTranslation(-px, -py, P.z)); M.premultiply(M2); }
      t.node.matrix.copy(M); t.node.matrixWorldNeedsUpdate = true;
      st.choose(t.obj, id === chosen);
    }
    for (let i = leaving.length - 1; i >= 0; i--) { const t = leaving[i]; t.k += dt / 0.2; if (t.k >= 1) { leaving.splice(i, 1); gone(t); continue; } t.node.matrixAutoUpdate = false; const q = 1 - t.k * t.k, P = t.wallAt; t.node.matrix.copy(P ? shrink(P.x, P.y, P.z, t.a, q) : shrink(t.at.x, (t.at.y || 0) + 0.5 * t.k, -t.at.z, t.a, q)); t.node.matrixWorldNeedsUpdate = true; }
    setFrames(E.wall()); notes.step(dt); ring.set(E.ring(), dt);
    plants.forEach((o, i) => { o.node.rotation.set(0.012 * Math.sin(time * 0.5 + i), 0.05 * Math.sin(time * 0.23 + 2 * i), 0.014 * Math.sin(time * 0.62 + 1.7 * i)); });
    const envL = lampMode === 'auto' ? null : lampMode ? 1 : 0, e0 = st.env(), want = envL == null ? (e0 ? e0.lampAuto : 0) : envL; if (Math.abs(want - lampK) > 0.003) lampK += (want - lampK) * Math.min(1, dt * 9); else lampK = want;
    const { all: lamps, on } = lampList(E, dt), env2 = st.setLight({ hour, wall: wallC(), win: { u: w.u, v: w.v, w: WIN.pane[0], h: WIN.pane[1] }, lamps: on });
    for (const l of lamps) { const g = 1.15 * lampK * (1 + 0.012 * Math.sin(time * 13)); l.t.m.u.uGlow.value.set(l.lin[0] * g * 1.15, l.lin[1] * g * 1.2, l.lin[2] * g * 1.35); }
    for (const t of [...things.values(), ...frames.values()]) if (t.light && t.light.flame) { const c = linOf(t.light.c), g = (0.62 + 0.55 * lampK) * (env.still ? 1 : 1 + 0.05 * Math.sin(time * 9) + 0.035 * Math.sin(time * 14.3 + 1)); t.m.u.uGlow.value.set(c[0] * g * 1.15, c[1] * g * 1.2, c[2] * g * 1.35); } // (une bougie brille, le jour aussi)
    const bulb = 0.55 + 0.6 * (e0 ? e0.lampAuto : 0); fixed.garland.u.uGlow.value.set(1.0 * bulb, 0.72 * bulb, 0.36 * bulb); shared.uBulb.value.set(0.060, 0.036, 0.015).multiplyScalar(bulb * 0.9);
    if (fixed.view) fixed.view.u.uMix.value.set(...env2.view);
    // le chat
    const lift = (q) => (q.on ? (things.get(q.on) || {}).up || 0 : q.air ? 0 : ground(q.x, q.z)), eye = [0, EYE - 1.2, -6], dim = env2.expo > 1.2, two = pal && pal.has() && env.pal ? env.pal : null;
    if (cat.has() && c) {
      const a = cat.step(dt, c, { eye, ...env }, { lift: lift(c), dim });
      if (two) dentOf(pal.step(dt, two.c, { eye, ...two.env }, { lift: lift(two.c), dim }), two.c);
      for (const t of things.values()) { const d = t.m.u.uDent.value; if (two && two.c.on === t.id) continue; if (a.dent && c && (c.on === t.id || t.dented)) { const P = E.world.pose(t.id); if (P) { const ca = Math.cos(P.a), sa = Math.sin(P.a), wx = a.dent.x - P.x, wz = -(a.dent.z - P.z); d.set(wx * ca - wz * sa, wx * sa + wz * ca, a.dent.depth, a.dent.r); t.dented = true; } } else if (t.dented) { d.set(0, 0, 0, 1); t.dented = false; } }
      cat.finish(dt, c, env); litter(E, dt); if (two) { pal.finish(dt, two.c, two.env); for (const s of env.pops ? env.pops() : []) signs.spawn(s.k, s.at, s.o); }
    } else cat.hide();
    if (pal) { if (!two) pal.hide(); pal.signs.step(dt); }
    signs.step(dt); st.render(time, true);
    return cat.last();
  }
  // Ce qui est sous le point (sx, sy) du dessin : { id } ('cat' : le chat), ou null. (engine.js : opt.pick)
  function pick(E, sx, sy, slop) {
    const list = []; for (const t of things.values()) { const v = E.viewOf(t.id), sh = shapeOf(t.id); if (!v || !sh) continue; if (!t.touch) t.touch = [t.shape, t.shape.glass].filter(Boolean).map((g) => touchable(g.pos, g.idx)); list.push({ id: t.id, pose: v.pose, shapes: t.touch, small: !!sh.carry && sh.h < 1.2, prisms: E.world.prisms(t.id) }); }
    const balls = (o) => { const a = o && o.actor(); return o && o.seen() ? catBalls(a.rig.at, a.rig.turn, o.last(), o.grow()) : null; }; return pickIn(list, balls(cat), sx, sy, slop, balls(pal));
  }
  // Une autre pièce prend la toile (l'essayage, puis l'accueil) : ce qui n'y est pas sort d'un coup, rien ne tourne ni ne
  // glisse depuis la pièce d'avant, et le chat est déjà installé.
  function adopt(E, c, env = {}) {
    const ids = new Set(E.world.ids()), wall = E.wall(); for (const id of [...things.keys()]) if (!ids.has(id)) drop(id);
    for (const t of leaving.splice(0)) gone(t);
    for (const t of things.values()) { t.a = null; t.spin = 0; }
    for (const [id, t] of [...frames]) if (!wall[id]) { frames.delete(id); if (SHAPES[id]) { gone(t); continue; } if (t.obj.u.uPic && t.obj.u.uPic.value) t.obj.u.uPic.value.dispose(); forget(t.obj); }
    for (const r of rugs.values()) { r.a = null; r.spin = 0; } win = null; cases = []; ring.clear(); notes.settle(); cat.forget(); signs.clear();
    cat.settle(c, env); if (pal && env.pal) { pal.forget(); pal.signs.clear(); pal.settle(env.pal.c, env.pal.env); }
  }
  // Une image seule (le guide) : la pièce figée à une heure donnée. La pièce vivante reprend ensuite où elle en était.
  function picture(E, c, { hour: h = 13, w, height, dpr = 2, env = {} }) {
    const was = { time, hour, lampMode, lampK, size: st.size() }, back = cat.understudy(() => 0.37);
    hour = h; lampMode = 'auto'; rush = true; st.resize(w, height, dpr); adopt(E, c, env); st.setLight({ hour, wall: wallC(), win: { u: 0, v: 2.75, w: WIN.pane[0], h: WIN.pane[1] }, lamps: [] }); lampK = st.env().lampAuto; frame(1 / 60, E, c, { ...env, still: true });
    const out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height; out.getContext('2d').drawImage(canvas, 0, 0);
    back(); ({ time, hour, lampMode, lampK } = was); st.resize(...was.size); rush = false; win = null; signs.clear(); for (const t of [...things.values(), ...rugs.values()]) { t.a = null; t.spin = 0; }
    return out;
  }
  const breath = () => new Promise((r) => setTimeout(r, 0));
  const api = {
    // tout préparer d'avance, un meuble à la fois (la page reste vivante), puis la carte graphique ; la première image vient ensuite, d'un coup
    async ready(E, calm) { if (mill) await Promise.all(E.pile().map(({ id, kind }) => (rugs.has(id) || rolled.has(kind) ? null : mill.askRug(kind)))); if (mill) await Promise.all(Object.keys(E.wall()).map((id) => (isBoard(id) && !api.owns(id) ? mill.askPiece(id) : null))); if (mill) await Promise.all(E.world.ids().map((id) => (SHAPES[id] && !things.has(id) && !parked.has(id) ? mill.askPiece(id).then(() => (calm ? null : ensure(id))) : null))); let t0 = performance.now(); for (const id of E.world.ids()) { ensure(id); if (performance.now() - t0 > 12) { await (calm || breath)(); t0 = performance.now(); } } for (const f of [buildFixed, () => setRugs(E, 0), () => setFrames(E.wall())]) { await (calm || breath)(); f(); } await (calm || breath)(); return st.warm(); },
    stage: st, frame, pick, adopt, picture, headAt, faceAt, resize: st.resize, setCat, setPal, pal: () => pal, main: cat, fit, setState: cat.setState,
    // le paysage derrière la vitre : ce qu'il y faut de jour, de crépuscule et de nuit [j, c, n] (la page le peint)
    view: () => (st.env() ? st.env().view : [1, 0, 0]),
    // construire d'avance ce qui va sans doute entrer (la vignette qu'on touche)
    prepare: (id) => { if (PICS[id]) { if (mill && SHAPES[id] && !api.owns(id)) mill.askPiece(id); return; } if (isRug(id)) { const k = kindOf(id, home.rug); if (mill && !api.owns('rug:' + k)) mill.askRug(k); return; } const due = () => SHAPES[id] && !things.has(id) && !parked.has(id), go = () => { if (due()) parked.set(id, make(id)); }; if (!due()) return; if (mill) mill.askPiece(id).then(go); else go(); },
    owns: (id) => things.has(id) || parked.has(id) || frames.has(id) || hooked.has(id) || (isRug(id) && (rolled.has(id.slice(4)) || [...rugs.values()].some((r) => r.kind === id.slice(4)))), wears: cat.wears,
    actor: cat.actor, QUALITY, pet: cat.pet, cheer: cat.cheer, dust, hello: () => { const a = cat.actor(); if (a) a.play('hello'); },
    setHour: (h) => { hour = ((h % 24) + 24) % 24; }, hour: () => hour, setLamp: (m) => { lampMode = m; }, lampOn: () => lampK > 0.5, lampNow: () => { const e = st.env(); lampK = lampMode === 'auto' ? (e ? e.lampAuto : 0) : lampMode ? 1 : 0; },
    // la maison : { wall, rug, duvet, land, tint } (home.js, homeOf) ; seul ce qui change est refait
    setHome(h) { const a = home; home = { ...home, ...h }; if (a.land !== home.land) setLand(); if (a.wall !== home.wall) setWall(); if (a.duvet !== home.duvet) setDuvet(); for (const t of things.values()) dye(t, !win); for (const r of [...rugs.values(), ...rolled.values()]) if (r.wool) dye(r, !win || !r.node); },
    setNotes: notes.set, // les post-it (board.js, notesOf)
    setLevel: (n) => st.setLevel(n), // une autre finesse (le téléphone peine, ou souffle)
    busy: () => leaving.length > 0 || notes.busy() || ring.busy() || signs.lively() || catsOf().some((o) => o.actor() && o.actor().state.act) || !!(pal && pal.signs.lively()) || [...things.values(), ...rugs.values()].some((t) => t && (t.spin || t.hue)),
    dispose() { for (const id of [...things.keys()]) drop(id); leaving.forEach(free3); for (const t of [...parked.values(), ...hooked.values()]) free3(t); parked.clear(); hooked.clear(); for (const t of frames.values()) forget(t.obj); for (const r of [...rugs.values(), ...rolled.values()]) burn(r); for (const o of catsOf()) o.dispose(); for (const t of tufts) forget(t.obj); for (const f of [...Object.values(fixed), ...plants]) if (f && f.parts) forget(f); ring.dispose(); notes.dispose(); st.dispose(); },
  };
  shared.uBulb = { value: new THREE.Vector3() };
  setDuvet();
  return api;
}
