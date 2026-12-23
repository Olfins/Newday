// La pièce du chat en volume. On lui donne une toile, le moteur de la pièce (engine.js) et le chat (catSim.js) ; à
// chaque image, elle place chaque chose là où le moteur la met, éclaire, et dessine. Elle ne décide rien : les gestes,
// la physique et la journée du chat restent ailleurs. Une unité de la pièce = une unité de la scène ; z change de sens.
import * as THREE from 'three';
import { PICS, WIN } from '../free.js';
import { colorsOf } from '../catalog.js';
import { DUVETS, itemOf, TINTS, WALLS } from '../home.js';
import { distPoly, shapeOf } from '../shapes.js';
import { CX, D, EYE, F, HY, pr, wallPt } from '../view.js';
import { painted, paintedParts, viewSvg } from '../views.js';
import { createActor, U } from './actor.js';
import { makeCat } from './catMesh.js';
import * as DECOR from './decor.js';
import { linOf } from './light.js';
import { drawn, makeCloth, makePiece, makeRug, makeShell, makeView } from './matter.js';
import { picTexture, rugTexture, wallPaper } from './paper.js';
import { catBalls, pickIn, touchable } from './pick.js';
import { ART, LIGHTS, SHAPES } from './pieces.js';
import { furball, ink, mug, page, pen } from './props.js';
import { createPuffs } from './puffs.js';
import { createStage, QUALITY } from './stage.js';

const RUG_H = 0.045; export const PLANTS = [[-5.85, 0.9, 11], [5.9, 0.85, 23]]; // les plantes suspendues : x, z, leur graine
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexMix = (a, b, t) => { const p = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const MOTIFS = { fleurs: 1, carreaux: 2, etoiles: 3 };
// La couleur d'un meuble : celle qu'on a choisie, sinon la première de son nuancier.
export const tintHex = (id, key) => { const set = TINTS[(itemOf(id) || {}).tints]; return set ? (set[key] || Object.values(set)[0]).c : '#8E3F36'; };
const tiny = (id) => id.startsWith('obj:') || id.startsWith('floor:');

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
  let home = { wall: 'base', rug: 'damier', duvet: 'bleu', land: 'jardin', tint: {} }, hour = 13, lampMode = 'auto', lampK = 0, time = 0, cat = null, actor = null, last = null, win = null, chosen = null; const mill = opt.mill || null;
  const wallC = () => (WALLS[home.wall] || WALLS.base).c, changed = () => { if (opt.onChange) opt.onChange(); };
  const single = (m) => ({ parts: m.glass ? [m, m.glass] : [m], ...m });
  const forget = (o) => { st.remove(o); for (const p of o.parts) { p.geo.dispose(); Object.values(p.mats).forEach((x) => x.dispose()); } };

  // ---- Le décor : murs, plinthes, fenêtre, rideaux, guirlande, plantes suspendues, dehors ----
  const fixed = {}, winNodes = [], plants = [], deco = (name, ...args) => (mill && mill.take(mill.decorName(name, args))) || DECOR[name](...args); let built = false;
  function buildFixed() {
    if (built) return; built = true;
    const put = (m, o) => { const obj = single(m); st.add(obj, o); return obj; };
    fixed.paper = wallPaper(home.wall, wallC()); fixed.shell = put(makeShell(shared, { wall: wallC(), paper: fixed.paper }), { order: 2 });
    fixed.skirt = put(makePiece(deco('skirting'), shared, { tint: hexMix(wallC(), '#FFFFFF', 0.3), line: 0 }), { order: 1 });
    fixed.frame = put(makePiece(deco('windowFrame'), shared, { ink: '#4A3426', line: 0.8 }), { order: 1 }); fixed.cloth = put(makeCloth(deco('curtains'), shared), { order: 1 }); winNodes.push(fixed.frame.node, fixed.cloth.node);
    fixed.garland = put(makePiece(deco('garland'), shared, { ink: '#2E2A1C', line: 0.4 }), { order: 1 });
    for (const [x, z, seed] of PLANTS) { const o = put(makePiece(deco('hanging', seed), shared, { line: 0.8 })); o.node.position.set(x, 10, -z); plants.push(o); }
    if (!opt.hole) { fixed.view = put(makeView(shared), { order: 3 }); setLand(); }
  }
  function setWall() { if (!built) return; const was = fixed.paper; fixed.paper = wallPaper(home.wall, wallC()); fixed.shell.paint(wallC(), fixed.paper); if (was) was.tex.dispose(); fixed.skirt.u.uTint.value.set(...linOf(hexMix(wallC(), '#FFFFFF', 0.3))); }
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
    const L = LIGHTS[id] || null, shape = (mill && mill.take(id)) || SHAPES[id](), m = makePiece(shape, shared, { tint: tintHex(id, (home.tint || {})[id]), line: tiny(id) ? 0.9 : 1.1, lift: tiny(id) ? 0.045 : 0.12, pic: ART[id] ? drawn(...ART[id]) : null, ...(L ? { glowY: L.glowY } : {}) });
    return { id, obj: single(m), node: null, m, shape, light: L, line: m.u.uLine.value, touch: null };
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
  const gone = (t) => { if (things.has(t.id) || !t.m || !SHAPES[t.id]) free3(t); else park(t); };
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
  // ---- Le tapis, choisi dans la boutique ----
  let rug = null;
  function setRug(r, dt) {
    if (rug && (!r || rug.kind !== home.rug)) { rug.tex.dispose(); forget(rug); rug = null; } if (!r) return;
    if (!rug) { const sh = deco('rugShape', home.rug), tex = rugTexture(home.rug); for (let i = 1; i < sh.pos.length; i += 3) sh.pos[i] *= RUG_H / 0.075; rug = { ...single(makeRug(sh, shared, tex)), tex, kind: home.rug }; st.add(rug, { order: 1 }); }
    rug.node.position.set(r.x, 0, -r.z); spin(rug, r.a || 0, dt); rug.node.rotation.y = rug.a; rug.at = r; const s = chosen === 'rug' ? 1 : 0; rug.u.uSel.value = s; rug.u.uLine.value = s ? 2.1 : 0.9;
  }
  // La hauteur du sol sous un point : le tapis a une épaisseur (celui de jute est ovale).
  function ground(x, z) {
    const r = rug && rug.at; if (!r) return 0; const c = Math.cos(r.a || 0), s = Math.sin(r.a || 0), dx = x - r.x, dz = z - r.z, u = dx * c + dz * s, t = dx * s - dz * c;
    const e = rug.kind === 'jute' ? (1 - Math.hypot(u / 2.9, t / 1.925)) * 2.2 : Math.min(2.9 - Math.abs(u), 1.925 - Math.abs(t)); return RUG_H * clamp(e / 0.12, 0, 1);
  }
  // ---- Les tableaux, accrochés à leur mur ----
  const FACE = { b: 0, l: Math.PI / 2, r: -Math.PI / 2 };
  function setFrames(wall) {
    for (const [id, t] of frames) if (!wall[id]) { frames.delete(id); t.m = t.obj; t.a = t.node.rotation.y; t.k = 0; t.wallAt = t.node.position.clone(); leaving.push(t); }
    for (const [id, q] of Object.entries(wall)) {
      const p = PICS[id]; if (!p) continue; let t = frames.get(id);
      if (!t) { const obj = single(makePiece(deco('picFrame', p.w, p.h), shared, { pic: picTexture(id, p), line: 0.9 })); t = { id, obj, node: st.add(obj) }; frames.set(id, t); }
      const [x, y, z] = wallPt(q.w, q.u, q.v), s = id === chosen ? 1 : 0; t.node.position.set(x, y, -z); t.node.rotation.y = FACE[q.w]; t.obj.u.uSel.value = s; t.obj.u.uLine.value = s ? 2.1 : 0.9;
    }
  }
  // ---- Le chat ----
  // who : { look, weight, wear (wearOf, home.js) } ; rien n'est refait si rien n'a changé. Une autre tenue ne coupe pas son geste.
  let who = '', body = '';
  function setCat({ look, weight = 0, wear = null }) {
    const b = JSON.stringify(look), key = b + weight + JSON.stringify(wear || 0); if (key === who) return false; who = key;
    const next = makeCat(look, weight, shared, wear, (mill && mill.take(mill.catName(look, weight, wear))) || undefined); if (cat) { st.remove(cat); cat.dispose(); } cat = next; st.add(cat); cat.node.matrixAutoUpdate = true; fur = colorsOf(look).base; for (const t of tufts) t.m.u.uTint.value.set(...linOf(fur)); care.now = null;
    if (!actor || b !== body) { const was = actor && actor.state; actor = createActor(look, { rand: opt.rand }); if (was) actor.state.yaw = was.yaw; body = b; }
    whole = { look, mount: cat.mount, fold: cat.fold, twist: cat.twist, weight }; crown = topOf(cat); actor.dress(whole); return true;
  }
  let whole = null, crown = 165;
  function topOf(o) { let y = 150; for (const p of o.parts) { const A = p.geo.attributes, P = A.position, I = A.aI, W = A.aW; if (!P || !I || !W) continue; for (let i = 0; i < P.count; i++) if (P.getY(i) > y && P.getY(i) < 260 && I.getX(i) === o.head && W.getX(i) > 0.6) y = P.getY(i); } return y; }
  const faceAt = () => { if (!cat || !cat.node || !cat.node.visible || !last) return null; const [x, y, z] = atHead([0, 122, 6]), k = F / (z + D), [sx, sy] = pr(x, y, z); return { x: sx, y: sy, r: 40 * U * k }; };
  const headAt = () => { if (!cat || !cat.node || !cat.node.visible || !last) return null; const [x, y, z] = atHead([0, crown, 0]); return pr(x, y, z); };

  // ---- Son état : l'humeur (repas), le poil (soins) ----
  const care = { want: 1, now: null, mood: 'happy' }, tufts = []; let fur = '#D9874A', tuftT = 0;
  function setState({ mood = 'happy', care: k = 1 } = {}) { care.mood = mood; care.want = k; }
  // son poil retrouve (ou perd) son éclat en une seconde, sous nos yeux
  function coatNow(dt) {
    const c = care.now = care.now == null ? care.want : care.now + clamp(care.want - care.now, -dt * 0.9, dt * 0.9), u = cat.u, bad = clamp((0.5 - c) / 0.05, 0, 1); u.uCare.value.set(clamp(1 - c, 0, 1), bad); u.uRough.value = bad;
  }
  // Des boules de poils par terre, quand il n'a plus été brossé : deux, là où il n'y a pas de meuble.
  const NOOKS = [[-2.1, 1.0], [2.5, 1.3], [-4.4, 1.7], [4.7, 2.2], [0.5, 4.6], [-3.4, 4.4], [3.6, 5.2], [-5.4, 3.4], [5.5, 4.2]];
  function litter(E, dt) {
    const want = care.now != null && care.now < 0.4 ? 2 : 0; if (!want && !tufts.length) return;
    while (tufts.length < want) { const m = makePiece(furball(tufts.length + 2), shared, { tint: fur, line: 0.8 }), obj = single(m); st.add(obj); tufts.push({ obj, m, k: 0, at: null }); }
    if ((tuftT -= dt) <= 0) { tuftT = 1; const P = E.world.ids().flatMap((id) => E.world.prisms(id)), free = NOOKS.filter(([x, z]) => !P.some((p) => distPoly(p.poly, x, z) < 0.24)); tufts.forEach((t, i) => { t.next = i < want ? free[i] || null : null; }); }
    for (const t of tufts) { const ok = t.next && t.at && t.next[0] === t.at[0] && t.next[1] === t.at[1]; t.k = clamp(t.k + (ok ? dt : -dt) * 4, 0, 1); if (t.k <= 0) t.at = t.next || null; st.show(t.obj, t.k > 0); if (t.at) { t.obj.node.position.set(t.at[0], ground(t.at[0], t.at[1]), -t.at[1]); t.obj.node.scale.setScalar(Math.max(0.01, t.k) * (t === tufts[0] ? 1.6 : 1.25)); } }
  }

  // ---- Ce qu'il tient, ce qui flotte autour de lui ----
  const held = {}, signs = createPuffs(shared, opt.rand); st.add(signs); const Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), beat = { z: 0.6, steam: 0, smell: 1 };
  const SHAPE = { mug: () => makePiece(mug(), shared, { line: 0.9 }), pen: () => makePiece(pen(), shared, { line: 0.75 }), page: () => makePiece(page(), shared, { line: 0.8, pic: drawn(256, 216, (g, w, h) => ink(g, w, h)) }) };
  function hold(name, on) { let o = held[name]; if (!o && on) { const m = SHAPE[name](); o = held[name] = { ...single(m), m, was: '' }; st.add(o); o.node.matrixAutoUpdate = false; } if (o) st.show(o, !!on); return o; }
  // un point du chat au repos, porté par sa tête : où il est dans la pièce [x, y, z]
  function atHead(v) { const h = actor.rig.at.head, m = actor.rig.turn.head, n = cat.node, d = [v[0], v[1] - 93, v[2]], p = [0, 1, 2].map((i) => h[i] + m[i * 3] * d[0] + m[i * 3 + 1] * d[1] + m[i * 3 + 2] * d[2]); V.set(...p).applyMatrix4(n.matrixWorld); return [V.x, V.y, -V.z]; }
  function carry(a, c) {
    const H = a.held, n = cat.node; n.updateMatrixWorld();
    for (const k of ['mug', 'pen']) { const o = hold(k, H[k] && H[k].k > 0.02); if (!o || !H[k]) continue; const { p, q, k: s } = H[k]; o.node.matrix.compose(V.set(...p), Q4.set(...q), S3.setScalar(Math.max(0.01, s) / U)).premultiply(n.matrixWorld); o.node.matrixWorldNeedsUpdate = true; }
    const o = hold('page', H.page && H.page.k > 0.02 && c.desk); if (!o || !H.page || !c.desk) return;
    const d = H.page.z * U, s = Math.min(1, H.page.k * 1.6); M.makeRotationY(a.yaw).scale(V.set(s, 1, s)); M.setPosition(a.x + d * Math.sin(a.yaw), c.desk[1] + 0.003, -a.z + d * Math.cos(a.yaw)); o.node.matrix.copy(M); o.node.matrixWorldNeedsUpdate = true;
    if (H.ink) { const key = H.ink.n + ':' + Math.floor(H.ink.rows * 8); if (key !== o.was) { o.was = key; const t = o.m.u.uPic.value, g = t.image.getContext('2d'); ink(g, t.image.width, t.image.height, H.ink); t.needsUpdate = true; } }
  }
  function float(dt, a, c, still) {
    if (still) return; const asleep = c.pose === 'sleep' && !c.moving && !c.air && a.lid > 0.9;
    if (asleep && (beat.z -= dt) <= 0) { beat.z = 1.25; signs.spawn('z', atHead([16, 146, 14])); } if (beat.slept && !asleep) signs.hush('z'); beat.slept = asleep;
    if (a.held.mug && a.held.mug.k > 0.7 && (beat.steam -= dt) <= 0) { beat.steam = 0.42; V.set(...a.held.mug.p).applyMatrix4(cat.node.matrixWorld); signs.spawn('steam', [V.x, V.y + 0.13, -V.z - 0.1]); } // (devant son museau : elle monte en venant vers nous)
    if (care.now < 0.45 && !asleep && (beat.smell -= dt) <= 0) { beat.smell = 1.5; signs.spawn('smell', atHead([26, 100, 34])); }
  }
  // Une caresse (side : de quel côté), une habitude cochée, un coucou, un meuble qui se pose.
  const hearts = (n) => { for (let i = 0; i < n; i++) signs.spawn('heart', atHead([(i % 2 ? -1 : 1) * (10 + 16 * i), 158 + 4 * i, 20]), { d: i * 0.17, s: 1 - 0.2 * i, v: [(i % 2 ? -1 : 1) * 0.1 * i, 0, 0] }); };
  function petCat(side) { if (!cat || !cat.node) return; actor.pet(side); hearts(2); }
  function cheer() { if (!cat || !cat.node) return; actor.play('cheer'); hearts(1); for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.28 + 0.3; signs.spawn('spark', atHead([34 * Math.sin(q), 128 + 26 * Math.cos(q), 10]), { v: [1.1 * Math.sin(q), 0.9 * Math.cos(q) + 0.3, 0], d: 0.05 * (i % 3), s: 0.8 + 0.5 * ((i * 7) % 3) / 2 }); } }
  function dust(E, id, force = 1) {
    if (!E.world.has(id)) return; const P = E.world.pose(id), low = E.world.prisms(id).filter((p) => p.y0 < (P.y || 0) + 0.2); if (!low.length) return; let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const p of low) for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const n = Math.round(clamp(5 + (x1 - x0 + z1 - z0) * 1.4, 6, 13)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, front = i % 3 !== 2, z = front ? z0 - 0.05 : cz; const xx = front ? x : i % 2 ? x0 - 0.05 : x1 + 0.05; signs.spawn('dust', [xx, (P.y || 0) + 0.09, z], { v: [(xx - cx) * 0.55 * force, 0.1, front ? -0.45 * force : 0], s: (0.7 + 0.5 * ((i * 5) % 3) / 2) * clamp(0.6 + force * 0.5, 0.6, 1.3) }); }
  }

  function lampList(E) {
    const out = [];
    for (const t of things.values()) if (t.light) {
      const L = t.light, v = E.viewOf(t.id), P = v ? v.pose : { x: 0, y: 0, z: 0, a: 0 }, c = Math.cos(P.a), s = Math.sin(P.a), [x, y, z] = L.at;
      const p = [P.x + x * c + z * s, (P.y || 0) + y, -P.z - x * s + z * c]; out.push({ p, lin: linOf(L.c), k: L.k * lampK, up: L.up, down: L.down, side: L.side, range: L.range, on: lampK > 0.01, obj: t.obj, t });
    }
    return out;
  }
  const shrink = (x, y, z, a, q) => { M.makeRotationY(a); M.scale(V.set(q, q, q)); M.setPosition(x, y, z); return M; };
  // Une image : dt, le moteur, ce que fait le chat (c), et ce qui l'entoure (env : voir actor.js).
  function frame(dt, E, c, env = {}) {
    buildFixed();
    time += dt; const w = E.win(); chosen = E.selected(); if (!win || win.u !== w.u || win.v !== w.v) placeWindow(w);
    const ids = new Set(E.world.ids()); for (const id of [...things.keys()]) if (!ids.has(id)) drop(id, true);
    // la place de chacun : la sienne, plus son balancement autour du doigt et son petit écrasement
    for (const id of ids) {
      const t = ensure(id); if (!t) continue; const v = E.viewOf(id), P = v.pose, sq = clamp((v.squash || 0) + (t.hue ? dyeing(t, dt) : 0), -0.12, 0.12);
      const up = spin(t, P.a || 0, dt); M.makeRotationY(t.a); M.scale(V.set(1 - sq * 0.4, 1 + sq * 0.75, 1 - sq * 0.4)); M.setPosition(P.x, (P.y || 0) + 0.16 * up, -P.z); t.at = P;
      if (v.sway && v.pivot) { const k = F / (P.z + D), px = (v.pivot[0] - CX) / k, py = EYE - (v.pivot[1] - HY) / k; M2.makeTranslation(px, py, -P.z).multiply(M3.makeRotationZ(-v.sway)).multiply(M3.makeTranslation(-px, -py, P.z)); M.premultiply(M2); }
      t.node.matrix.copy(M); t.node.matrixWorldNeedsUpdate = true;
      const s = id === chosen ? 1 : 0; t.m.u.uSel.value = s; t.m.u.uLine.value = s ? 2.1 : t.line;
    }
    for (let i = leaving.length - 1; i >= 0; i--) { const t = leaving[i]; t.k += dt / 0.2; if (t.k >= 1) { leaving.splice(i, 1); gone(t); continue; } t.node.matrixAutoUpdate = false; const q = 1 - t.k * t.k, P = t.wallAt; t.node.matrix.copy(P ? shrink(P.x, P.y, P.z, t.a, q) : shrink(t.at.x, (t.at.y || 0) + 0.5 * t.k, -t.at.z, t.a, q)); t.node.matrixWorldNeedsUpdate = true; }
    setRug(E.rug(), dt); setFrames(E.wall());
    plants.forEach((o, i) => { o.node.rotation.set(0.012 * Math.sin(time * 0.5 + i), 0.05 * Math.sin(time * 0.23 + 2 * i), 0.014 * Math.sin(time * 0.62 + 1.7 * i)); });
    const envL = lampMode === 'auto' ? null : lampMode ? 1 : 0, e0 = st.env(), want = envL == null ? (e0 ? e0.lampAuto : 0) : envL; if (Math.abs(want - lampK) > 0.003) lampK += (want - lampK) * Math.min(1, dt * 9); else lampK = want;
    const lamps = lampList(E), env2 = st.setLight({ hour, wall: wallC(), win: { u: w.u, v: w.v, w: WIN.w, h: WIN.h }, lamps });
    for (const l of lamps) { const g = 1.15 * lampK * (1 + 0.012 * Math.sin(time * 13)); l.t.m.u.uGlow.value.set(l.lin[0] * g * 1.15, l.lin[1] * g * 1.2, l.lin[2] * g * 1.35); }
    const bulb = 0.55 + 0.6 * (e0 ? e0.lampAuto : 0); fixed.garland.u.uGlow.value.set(1.0 * bulb, 0.72 * bulb, 0.36 * bulb); shared.uBulb.value.set(0.060, 0.036, 0.015).multiplyScalar(bulb * 0.9);
    if (fixed.view) fixed.view.u.uMix.value.set(...env2.view);
    // le chat
    if (cat && c) {
      const lift = c.on || c.air ? 0 : ground(c.x, c.z), a = actor.update(dt, c, { eye: [0, EYE - 1.2, -6], happy: care.mood === 'happy' ? 1 : 0, low: care.mood === 'low' ? 1 : 0, ...env }), n = cat.node; last = a; coatNow(dt);
      n.position.set(a.x, a.y + lift * (c.air ? 0 : 1), -a.z); n.rotation.y = a.yaw; n.scale.set(U * (1 + a.squash * 0.5), U * (1 - a.squash), U * (1 + a.squash * 0.5)); st.show(cat, true);
      const u = cat.u; u.uBones.value.set(actor.rig.skin); u.uLid.value.set(a.lid, a.lid); u.uGaze.value.set(a.gaze[0], a.gaze[1], 0, 0); u.uMouth.value = a.mouth; u.uGlad.value = a.glad; u.uOff.value.set(a.off[0], a.off[1]); u.uPupil.value = a.pupil * (env2.expo > 1.2 ? 1.06 : 0.98);
      const h = actor.rig.turn.head, cy = Math.cos(a.yaw), sy = Math.sin(a.yaw); u.uSide.value.set(h[0] * cy + h[6] * sy, h[3], -h[0] * sy + h[6] * cy);
      for (const t of things.values()) { const d = t.m.u.uDent.value; if (a.dent && c && (c.on === t.id || t.dented)) { const P = E.world.pose(t.id); if (P) { const ca = Math.cos(P.a), sa = Math.sin(P.a), wx = a.dent.x - P.x, wz = -(a.dent.z - P.z); d.set(wx * ca - wz * sa, wx * sa + wz * ca, a.dent.depth, a.dent.r); t.dented = true; } } else if (t.dented) { d.set(0, 0, 0, 1); t.dented = false; } }
      carry(a, c); float(dt, a, c, env.still); litter(E, dt);
    } else if (cat) { st.show(cat, false); for (const k of Object.keys(held)) hold(k, false); }
    signs.step(dt); st.render(time, true);
    return last;
  }
  // Ce qui est sous le point (sx, sy) du dessin : { id } ('cat' : le chat), ou null. (engine.js : opt.pick)
  function pick(E, sx, sy, slop) {
    const list = []; for (const t of things.values()) { const v = E.viewOf(t.id), sh = shapeOf(t.id); if (!v || !sh) continue; if (!t.touch) t.touch = [t.shape, t.shape.glass].filter(Boolean).map((g) => touchable(g.pos, g.idx)); list.push({ id: t.id, pose: v.pose, shapes: t.touch, small: !!sh.carry && sh.h < 1.2, prisms: E.world.prisms(t.id) }); }
    return pickIn(list, last && cat && cat.node && cat.node.visible ? catBalls(actor.rig.at, actor.rig.turn, last, U) : null, sx, sy, slop);
  }
  // Une autre pièce prend la toile (l'essayage, puis l'accueil) : ce qui n'y est pas sort d'un coup, rien ne tourne ni ne
  // glisse depuis la pièce d'avant, et le chat est déjà installé.
  function adopt(E, c, env = {}) {
    const ids = new Set(E.world.ids()), wall = E.wall(); for (const id of [...things.keys()]) if (!ids.has(id)) drop(id);
    for (const t of leaving.splice(0)) gone(t);
    for (const t of things.values()) { t.a = null; t.spin = 0; }
    for (const [id, t] of [...frames]) if (!wall[id]) { frames.delete(id); if (t.obj.u.uPic && t.obj.u.uPic.value) t.obj.u.uPic.value.dispose(); forget(t.obj); }
    if (rug) { rug.a = null; rug.spin = 0; } win = null; last = null; signs.clear();
    if (actor) { actor.wake(); if (c) for (let i = 0; i < 40; i++) actor.update(1 / 30, c, { ...env, still: true }); }
  }
  // Une image seule (le guide) : la pièce figée à une heure donnée. La pièce vivante reprend ensuite où elle en était.
  function picture(E, c, { hour: h = 13, w, height, dpr = 2, env = {} }) {
    const was = { actor, last, time, hour, lampMode, lampK, size: st.size() };
    if (cat) { actor = createActor(whole.look, { rand: () => 0.37 }); actor.dress(whole); }
    hour = h; lampMode = 'auto'; st.resize(w, height, dpr); adopt(E, c, env); st.setLight({ hour, wall: wallC(), win: { u: 0, v: 2.75, w: WIN.w, h: WIN.h }, lamps: [] }); lampK = st.env().lampAuto; frame(1 / 60, E, c, { ...env, still: true });
    const out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height; out.getContext('2d').drawImage(canvas, 0, 0);
    ({ actor, last, time, hour, lampMode, lampK } = was); st.resize(...was.size); win = null; signs.clear(); for (const t of things.values()) { t.a = null; t.spin = 0; } if (rug) { rug.a = null; rug.spin = 0; }
    return out;
  }
  const breath = () => new Promise((r) => setTimeout(r, 0));
  const api = {
    // tout préparer d'avance, un meuble à la fois (la page reste vivante), puis la carte graphique ; la première image vient ensuite, d'un coup
    async ready(E, calm) { if (mill) await Promise.all(E.world.ids().map((id) => (SHAPES[id] && !things.has(id) && !parked.has(id) ? mill.askPiece(id).then(() => (calm ? null : ensure(id))) : null))); let t0 = performance.now(); for (const id of E.world.ids()) { ensure(id); if (performance.now() - t0 > 12) { await (calm || breath)(); t0 = performance.now(); } } for (const f of [buildFixed, () => setRug(E.rug(), 0), () => setFrames(E.wall())]) { await (calm || breath)(); f(); } await (calm || breath)(); return st.warm(); },
    stage: st, frame, pick, adopt, picture, headAt, faceAt, resize: st.resize, setCat, setState,
    // le paysage derrière la vitre : ce qu'il y faut de jour, de crépuscule et de nuit [j, c, n] (la page le peint)
    view: () => (st.env() ? st.env().view : [1, 0, 0]),
    // construire d'avance ce qui va sans doute entrer (la vignette qu'on touche)
    prepare: (id) => { const due = () => SHAPES[id] && !things.has(id) && !parked.has(id), go = () => { if (due()) parked.set(id, make(id)); }; if (!due()) return; if (mill) mill.askPiece(id).then(go); else go(); },
    owns: (id) => things.has(id) || parked.has(id), wears: (a) => who === JSON.stringify(a.look) + (a.weight || 0) + JSON.stringify(a.wear || 0),
    actor: () => actor, QUALITY, pet: petCat, cheer, dust, hello: () => { if (actor) actor.play('hello'); },
    setHour: (h) => { hour = ((h % 24) + 24) % 24; }, hour: () => hour, setLamp: (m) => { lampMode = m; }, lampOn: () => lampK > 0.5, lampNow: () => { const e = st.env(); lampK = lampMode === 'auto' ? (e ? e.lampAuto : 0) : lampMode ? 1 : 0; },
    // la maison : { wall, rug, duvet, land, tint } (home.js, homeOf) ; seul ce qui change est refait
    setHome(h) { const a = home; home = { ...home, ...h }; if (a.land !== home.land) setLand(); if (a.wall !== home.wall) setWall(); if (a.duvet !== home.duvet) setDuvet(); for (const t of things.values()) dye(t, !win); },
    setLevel: (n) => st.setLevel(n), // une autre finesse (le téléphone peine, ou souffle)
    busy: () => leaving.length > 0 || signs.lively() || !!(actor && actor.state.act) || [...things.values(), rug].some((t) => t && (t.spin || t.hue)),
    dispose() { for (const id of [...things.keys()]) drop(id); leaving.forEach(free3); for (const t of parked.values()) free3(t); parked.clear(); for (const t of frames.values()) forget(t.obj); if (rug) forget(rug); if (cat) cat.dispose(); for (const o of Object.values(held)) { if (o.m.u.uPic.value) o.m.u.uPic.value.dispose(); forget(o); } for (const t of tufts) forget(t.obj); signs.dispose(); for (const f of [...Object.values(fixed), ...plants]) if (f && f.parts) forget(f); st.dispose(); },
  };
  shared.uBulb = { value: new THREE.Vector3() };
  setDuvet();
  return api;
}
