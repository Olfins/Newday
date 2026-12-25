// Le studio : le chat en volume hors de sa pièce (création, guide, boutique, minuteur, bilans, jour de repos). Une petite
// scène sans murs : deux lampes douces, et un sol qu'on ne voit pas, qui ne montre que les ombres qu'il reçoit. Sa toile
// n'est jamais dans la page : chaque image s'y fait, puis se recopie là où on l'attend. Un chat vivant y joue sa scène ; une
// image fixe ne se fait qu'une fois, et se garde. Rien ne se dessine hors de l'écran ; sans personne, tout se range.
import * as THREE from 'three';
import { colorsOf } from '../catalog.js';
import { growOf } from '../grow.js';
import { backOf, frameOf, SHOTS, topOf } from '../shots.js';
import { U, wrap } from './actor.js';
import { createCat3D } from './cat3d.js';
import { roleAt } from './crafts.js';
import { COMMON, lightGLSL, passes } from './glsl.js';
import * as mill from './mill.js';
import { createPace } from './pace.js';
import { createQueue } from './queue.js';
import { sceneOf } from './scenes.js';
import { createStage, QUALITY } from './stage.js';

const D = 13, RAD = Math.PI / 180, KEEP = 90, IDLE = 60000; // le recul de la caméra ; combien d'images fixes on garde ; (ms) au repos, tout se range
const SMALL = { g: 2 }; // un pelage peint moins fin, pour les images fixes (elles sont petites) ; le corps, lui, doit garder ses pointes d'oreilles
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), even = (v) => 2 * Math.ceil(v / 2 - 1e-6), near = (dt, r) => 1 - Math.exp(-dt * r), str = JSON.stringify;

// ---------- La lumière : un coin de pièce clair ; une lampe chaude devant, à gauche, une plus froide derrière ----------
const AMB = [[0.42, 0.45, 0.51], [0.66, 0.62, 0.56], [0.88, 0.86, 0.82], [0.48, 0.36, 0.27], [0.585, 0.57, 0.545], [0.42, 0.45, 0.48]].map((c) => c.map((v) => v * 0.9));
const lamp = (p, lin, k) => ({ p, lin, k, up: 1.5, down: -1.5, side: 1, range: 14, on: true });
const LIGHT = { env: { sky: [0, 0, 0], sunDir: [0, 1, 0], sun: [0, 0, 0], amb: AMB, expo: 1, view: [1, 0, 0], lampAuto: 1 }, win: { u: 0, v: 2.75, w: 0.02, h: 0.02 }, lamps: [lamp([-3.3, 4.1, 2.7], [1, 0.9, 0.76], 28), lamp([2.7, 3.4, -2.6], [0.8, 0.9, 1], 26)] };

// Le sol : un disque transparent, sombre là où une ombre tombe ; il s'efface vers les bords (uWide : jusqu'où il va).
function makeGround(shared, uWide) {
  const N = 40, R = 8, pos = [0, 0, 0], nor = [0, 1, 0], idx = [];
  for (let j = 1; j <= R; j++) for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI, r = (j / R) * 3.4; pos.push(r * Math.sin(a), 0, r * Math.cos(a)); nor.push(0, 1, 0); }
  for (let i = 0; i < N; i++) idx.push(0, 1 + i, 1 + ((i + 1) % N)); for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const a = 1 + j * N + i, b = 1 + j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  const P = passes('void deform(inout vec3 p, inout vec3 n) {} float lineK() { return 0.0; }'), uniforms = { ...shared, uWide }, mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: v, fragmentShader: f, ...o });
  const main = mat(`${COMMON} varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `${COMMON}${lightGLSL()} uniform vec2 uWide; varying vec3 vP;
void main() { float ao; vec4 sh; maskAt(ao, sh); float k = 1.0 - smoothstep(0.35, 1.0, length(vP.xz / uWide)), a = 1.0 - mix(0.45, 1.0, sh.b) * mix(0.5, 1.0, ao); gl_FragColor = vec4(vec3(0.02, 0.03, 0.03), clamp(a * 0.8, 0.0, 0.7) * k); }`, { transparent: true, depthWrite: false });
  return { parts: [{ geo, mats: { main, depth: mat(P.depth.v, P.depth.f) }, order: 2 }] };
}

let it = null, opening = null, falls = 0, tidy = 0, count = 0;
const people = new Set(), kept = new Map(); // ceux qui attendent une image ; les images fixes déjà faites
const FIN = 'newday.finesse', saved = () => { try { const n = parseInt(localStorage.getItem(FIN), 10); return n >= 0 && n < QUALITY.length ? n : null; } catch (e) { return null; } };

// Le premier appel prépare la toile, la lumière et le sol ; les suivants rendent les mêmes.
function open() {
  if (it) return Promise.resolve(it); if (opening) return opening;
  return opening = mill.ask('brush', 'touche', []).then(() => {
    const canvas = document.createElement('canvas'), slow = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3, level = saved() ?? (slow ? 1 : 0);
    const st = createStage(canvas, { alpha: true, exact: true, bare: true, level, brush: mill.take('touche') }), uWide = { value: new THREE.Vector2(1.55, 1.2) }; st.shared.uBulb = { value: new THREE.Vector3() };
    st.setLight(LIGHT); const ground = st.add(makeGround(st.shared, uWide)); st.resize(480, 480, 1);
    const h = { st, canvas, uWide, ground, lamps: null, cast: new Set(), last: 0, pace: createPace({ levels: QUALITY.length, level, set: (n) => { st.setLevel(n); for (const p of people) p.fit(); } }) }; h.photo = createCat3D(st); h.cast.add(h.photo);
    // la carte graphique peut nous lâcher : on refait tout, pour ceux qui sont là
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (it !== h) return; close(); falls++; setTimeout(() => { for (const p of people) if (falls > 2) p.lost(); else p.again(); }, 400); });
    it = h; opening = null; return h;
  }, (e) => { opening = null; throw e; });
}
function close() { const h = it; it = null; if (!h) return; for (const p of people) p.cat = null; try { for (const c of h.cast) c.dispose(); h.st.dispose(); } catch (e) { /* rien à sauver */ } }
// Plus personne depuis un moment : la carte graphique retrouve sa place.
function rest() { clearTimeout(tidy); if (!people.size) tidy = setTimeout(() => { if (people.size || !it) return; const x = it.st.gl.getContext().getExtension('WEBGL_lose_context'); close(); if (x) x.loseContext(); }, IDLE); }

// Un chat pour ce qu'on demande : seul, ou à sa table avec ce qu'il fait (scenes.js).
function hire(h, w) {
  if (!w.work) return createCat3D(h.st); const G = growOf(w.stage), S = sceneOf(w.work, { weight: w.weight, fur: colorsOf(w.look).base, G }), K = createCat3D(h.st, { props: S.props }), L = S.still(h.st.shared); for (const { o, z, k } of L) { const n = h.st.add(o); n.position.set(0, 0, z); n.scale.setScalar(k); }
  return { ...K, size: G.size, lamps: S.lamps, away(on) { K.away(on); for (const { o } of L) h.st.show(o, !on); }, dispose() { K.dispose(); for (const { o } of L) { h.st.remove(o); o.geo.dispose(); Object.values(o.mats).forEach((m) => m.dispose()); } } };
}

// ---------- Faire une image ----------
const farOf = (s, K) => backOf(s, topOf(K.grow(), K.crown(), s)); // de combien reculer pour sa tenue
// D'où on regarde ce cadrage (mid : la hauteur visée), puis ce que cela fait au chat : où est notre œil, où il est, ce qu'il fait.
const eyeOf = (s, mid) => { const p = s.pitch * RAD, a = (s.cam || 0) * RAD; return [D * Math.cos(p) * Math.sin(a), mid + D * Math.sin(p), D * Math.cos(p) * Math.cos(a)]; };
const envOf = (s) => { const [x, y, z] = eyeOf(s, s.mid * U); return { eye: [x, y, -z] }; };
const MAT = 1.9 * U; // l'épaisseur de son tapis : le sol est dessous
const roleOf = (s, w, turn = 0) => (w.work ? roleAt(w.work, w.weight, growOf(w.stage)) : { x: 0, y: 0, z: 0, pose: s.pose || 'stand', moving: false, air: false, on: null, seat: null, face: s.yaw * RAD + turn, cup: !!w.cup });
// Le chat K vu par le cadrage s, dans une image de W × H points ; box : la place du cadre dedans ; px : la densité ; back : de
// combien on recule. Rend où l'image se trouve dans la toile.
function shoot(h, K, s, { W, H, box, px }, back, t) {
  const { st, canvas } = h; if (canvas.width < W || canvas.height < H) st.resize(Math.max(canvas.width, W), Math.max(canvas.height, H), 1);
  const cw = canvas.width, ch = canvas.height, mid = (s.mid + ((back - 1) * s.box[1]) / 2) * U, [x, y, z] = eyeOf(s, mid), a = (s.cam || 0) * RAD, rx = (s.x || 0) * U * Math.cos(a), rz = -(s.x || 0) * U * Math.sin(a);
  st.shared.uRes.value.z = px; h.uWide.value.set(...(s.ground || [1.55, 1.2]));
  // (le cadre n'est pas toujours au milieu de l'image : la vue glisse, sans changer de perspective)
  st.setLens((2 * D * box.w) / (s.box[0] * U * back * cw), (2 * D * box.h) / (s.box[1] * U * back * ch), (2 * box.y + box.h - H) / ch); st.setCam(x + rx, y, z + rz, rx, mid, rz);
  for (const c of h.cast) c.away(c !== K); if (h.lamps !== (K.lamps || null)) { h.lamps = K.lamps || null; st.setLight({ ...LIGHT, lamps: [...LIGHT.lamps, ...(K.lamps || [])] }); h.ground.position.y = K.lamps ? -MAT * K.size : 0; }
  if (h.cast.size > 1) st.dirty(); st.render(t, true);
  return [(cw - W) / 2, (ch - H) / 2, W, H];
}
const copy = (to, img, [x, y, w, h]) => { const g = to.getContext('2d'); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, to.width, to.height); g.drawImage(img, x, y, w, h, 0, 0, to.width, to.height); };

// ---------- Fabriquer les corps, dans l'ordre où l'on en a besoin ----------
const forge = createQueue(async ({ name, who, fine, ok }) => { await mill.ask('cat', name, [who.look, who.weight || 0, who.wear || null, fine, who.stage]); const F = mill.take(name); if (F) await ok(F); }, 2);
const wanted = (k) => { for (const p of people) if (p.asked === k) return true; return false; };

// ---------- Une image fixe ----------
// Une à la fois, chacune entre deux images de la page.
const BEST = { ecrire: 5, pc: 2, lire: 2.2, peindre: 28, jardiner: 4.2, coudre: 13.2, ranger: 11.3, cubes: 9.6, plier: 2.7, maquette: 21, agenda: 7.6, appel: 5.2, comptes: 7.2, signer: 5.6, visio: 6.6, echecs: 1.9 }, at = (actor, t) => { for (const h of Object.values(actor.state.hold)) h.t = t; }; // l'instant où chaque activité se comprend le mieux
let line = Promise.resolve(); const frame = () => new Promise((ok) => { requestAnimationFrame(ok); setTimeout(ok, 120); });
async function snap(w, F) { await (await open()).photo.fit(F); const p = line.then(async () => { const h = await open(); await frame(); return develop(h, w, F); }); line = p.catch(() => {}); return p; } // (elle attend ses tissus avant de prendre son tour)
async function develop(h, w, F) {
  const s = frameOf(w.shot, w.stage), K = w.work ? hire(h, w) : h.photo; if (w.work) h.cast.add(K); K.set(w, F); K.setState(w); const warm = h.st.warm(); if (warm) await warm; if (it !== h) throw new Error('parti');
  const back = K.understudy(() => 0.37), c = roleOf(s, w), env = { ...envOf(s), still: true }, a = K.actor(); env.look = env.eye;
  K.settle(c, env); Object.assign(a.state, { blink: 99, bt: 9, ear: 99, et: 9 }); if (w.work) at(a, w.at ?? BEST[w.work]); if (w.wave) { a.play('hello', 1); for (let i = 0; i < 26; i++) K.step(1 / 30, c, env); }
  K.step(1 / 60, c, env); K.finish(1 / 60, c, env); h.st.dirty(); const rect = shoot(h, K, s, w.size, farOf(s, K), 1), out = document.createElement('canvas'); out.width = w.size.w; out.height = w.size.h; copy(out, h.canvas, rect); back(); if (w.work) { h.cast.delete(K); K.dispose(); }
  if (s.fade) { const g = out.getContext('2d'), y = (s.fade / s.box[1]) * out.height, f = g.createLinearGradient(0, 0, 0, y); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, 0, out.width, y); }
  return out;
}

// ---------- Les chats vivants ----------
let raf = 0; const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
function tick(now) {
  raf = 0; const h = it; if (!h) return; let any = false, did = 0; const t0 = performance.now();
  for (const p of people) { if (!p.live || !p.cat || !p.made || !p.seen) continue; any = true; if (now < p.due - 3 || did > 1) continue; p.due = Math.max(now, p.due + 1000 / p.rate()); p.play(h, now); did++; }
  if (h.last) h.pace.tick(now - h.last, performance.now() - t0); h.last = any ? now : 0; if (any) wake();
}
// Où il regarde quand sa tenue change : son chapeau, ses pieds, ou sa poitrine.
const glance = (a, b) => { const k = Object.keys({ ...a, ...b }).find((x) => str((a || {})[x]) !== str((b || {})[x])) || ''; return /^hat/.test(k) ? [0.3, 5.2, -2.2] : /^(feet|legs)/.test(k) ? [0.1, 0, -1.3] : [-0.2, 0.7, -1.2]; };

// Quelqu'un veut voir le chat dans sa toile : { set(spec), turn(dx), let(), pet(side), leave() }.
// spec : { shot (shots.js), w, h (la place de son cadre, en points de la page), over: [côtés, haut, bas] (de combien l'image en
// dépasse), look, weight, wear, stage (son étape), mood, care, wave, cup, live,
// work (ce qu'il fait à sa table, work.js) } ; on.first(tout de suite ?) : la première image est là ; on.lost() : plus de 3D.
export function show(canvas, on) {
  const id = ++count; let spec = null, key = '', begun = false;
  const me = { live: false, seen: false, near: false, cat: null, made: '', asked: '', due: 0, last: 0, spin: 0, held: false, idle: 0, wait: 0, back: 0, look: null, play, want, lost: () => on.lost(),
    rate: () => (me.held || Math.abs(me.spin) > 0.01 || me.cat.actor().state.act ? 60 : spec.shot === 'sleep' ? 20 : spec.work && it.st.level() < 2 ? 60 : 30), again: () => { me.made = me.asked = ''; want(); }, fit: () => { if (spec && me.live) spec.size = sizeOf(spec); } };
  // La taille de l'image, en points de l'écran ; (sur un écran peu dense, on dessine deux fois plus fin, puis on réduit)
  function sizeOf(s) {
    const d = window.devicePixelRatio || 1, [ox, ot, ob] = s.over || [0, 0, 0], w = Math.round((s.w + 2 * ox) * d), h = Math.round((s.h + ot + ob) * d), most = s.live && it ? QUALITY[it.st.level()].dpr : 2.5, px = d < 1.5 ? Math.min(2 * d, most) : Math.min(d, most), q = px / d;
    return { w, h, W: even(w * q), H: even(h * q), px, box: { x: ox * px, y: ot * px, w: s.w * px, h: s.h * px } };
  }
  const put = (img, rect) => { const z = spec.size; if (canvas.width !== z.w || canvas.height !== z.h) { canvas.width = z.w; canvas.height = z.h; } copy(canvas, img, rect); };
  const arrived = (now) => { if (!begun) { begun = true; on.first(now); } };
  const drop = () => { const k = me.asked; me.asked = ''; if (k && !wanted(k)) forge.drop(k); };
  const keyOf = (w) => str([w.shot, w.stage, w.size.w, w.size.h, w.look, w.weight, w.wear, w.mood, w.care, w.wave, w.cup, w.work, w.at]);

  function set(s) {
    const was = spec; spec = { ...s, size: sizeOf(s) }; const k = keyOf(spec) + !!s.live; if (k === key) return; key = k; me.live = !!s.live;
    if (was && me.live && me.cat) { me.cat.setState(spec); if (str(was.wear) !== str(spec.wear) && !SHOTS[spec.shot].pose) me.look = glance(was.wear, spec.wear); }
    want(true);
  }
  // Demander ce qui manque ; rien tant qu'il n'est pas à l'écran, ou presque.
  function want(now) {
    if (!spec || !people.has(me)) return; if (me.live) { wantCat(); return; }
    const w = spec, k = keyOf(w), got = kept.get(k);
    if (got) { kept.delete(k); kept.set(k, got); me.asked = ''; put(got, [0, 0, got.width, got.height]); arrived(!!now); return; }
    if (!me.near) return; if (me.asked !== k) drop(); me.asked = k;
    forge.ask(k, { name: 'portrait ' + k, who: w, fine: SMALL, ok: async (F) => { if (!wanted(k)) return; const img = await snap(w, F); kept.set(k, img); if (kept.size > KEEP) kept.delete(kept.keys().next().value); for (const p of people) if (p.asked === k) p.want(); } }, me.seen ? 1 : 2);
  }
  function wantCat() {
    const w = spec, k = 'vivant ' + id + str([w.look, w.weight || 0, w.wear || null, w.stage]); if (me.made === k) { wake(); return; } if (!me.near || me.asked === k) return; drop(); me.asked = k;
    forge.ask(k, { name: k, who: w, ok: async (F) => {
      const h = await open(); await h.photo.fit(F); if (me.asked !== k || it !== h) return; const fresh = !me.cat, s = frameOf(spec.shot, spec.stage); if (fresh) { me.cat = hire(h, w); h.cast.add(me.cat); }
      me.cat.set(w, F); me.cat.setState(spec); const warm = h.st.warm(); if (warm) await warm; if (it !== h || !me.cat) return; me.made = k; if (me.asked === k) me.asked = '';
      if (fresh) { me.cat.settle(roleOf(s, spec), envOf(s)); if (w.work) at(me.cat.actor(), BEST[w.work] - 2); me.wait = 0.5; me.back = 0; } else if (!s.pose) { const a = me.cat.actor(); a.state.qv += 1.7; if (me.look) a.notice(me.look, 1.2); } // (il sursaute un peu, et regarde ce qui a changé)
      me.look = null; me.last = 0; wake();
    } }, 0);
  }
  // Une image de sa vie : il respire, regarde ailleurs, fait coucou de temps en temps ; tourné du doigt, il se remet de face.
  function play(h, now) {
    const s = frameOf(spec.shot, spec.stage), K = me.cat, a = K.actor(), dt = me.last ? Math.min(0.1, (now - me.last) / 1000) : 1 / 60, env = envOf(s); me.last = now;
    if (me.held) env.look = env.eye; else { me.idle += dt; if (me.idle > 1.6) me.spin *= Math.exp(-dt * 2.4); if (Math.abs(me.spin) < 0.004) me.spin = 0; }
    if (spec.wave && (me.wait -= dt) <= 0) { me.wait = 7.5 + Math.random() * 5; if (!a.state.act && Math.abs(me.spin) < 0.5) a.play('hello', 1); }
    const c = roleOf(s, spec, me.spin), to = farOf(s, K); me.back = me.back ? me.back + (to - me.back) * near(dt, 7) : to;
    K.step(dt, c, env); K.finish(dt, c, env); K.signs.step(dt); put(h.canvas, shoot(h, K, s, spec.size, me.back, now / 1000)); arrived(false);
  }
  const eye = new IntersectionObserver((L) => { me.seen = L[L.length - 1].isIntersecting; if (me.seen) { me.last = me.due = 0; want(); wake(); } });
  const around = new IntersectionObserver((L) => { me.near = L[L.length - 1].isIntersecting; if (me.near) want(); else drop(); }, { rootMargin: '260px', scrollMargin: '260px' }); // (scrollMargin : l'avance vaut aussi dans une page qui défile à l'intérieur de l'écran)
  people.add(me); clearTimeout(tidy); eye.observe(canvas); around.observe(canvas);
  return {
    set, turn(dx) { if (!me.held) { me.held = true; me.spin = wrap(me.spin); } me.idle = 0; me.spin += dx; }, let() { me.held = false; me.idle = 0; me.spin = wrap(me.spin); }, pet(side) { if (me.cat && me.made) me.cat.pet(side); },
    leave() { people.delete(me); eye.disconnect(); around.disconnect(); drop(); if (me.cat && it) { it.cast.delete(me.cat); me.cat.dispose(); } me.cat = null; rest(); },
  };
}
// (pour les essais)
export const inside = () => ({ people: people.size, kept: kept.size, waiting: forge.size(), open: !!it, info: it && it.st.info(), level: it && it.st.level() });
