// La scène en volume : une seule caméra (celle de view.js, au point près : les gestes et le toucher d'aujourd'hui
// restent justes), les sources de lumière et leurs ombres, l'ombre de contact, puis l'image. La profondeur est celle
// des objets : rien n'est rangé à la main devant ou derrière.
//
// À chaque image : les ombres (seulement si quelque chose a bougé), la profondeur en petit (pour les creux et les
// contacts), puis la pièce. La finesse baisse toute seule si l'appareil peine.
import * as THREE from 'three';
import { D, EYE, F, H, HY, W } from '../view.js';
import { brushStrokes } from './brush.js';
import { HALO, LAMPS } from './glsl.js';
import { lightAt } from './light.js';
import { compiled, createMask } from './mask.js';

const NEAR = 2, FAR = 28;
const MOST = 1.15e6; // (en points : la pièce sur toute la hauteur d'un téléphone ne demande pas trois fois plus de travail que la petite)
// Les finesses, de la plus belle à la plus légère : densité de points, prélèvements des ombres, taille des cartes, contact.
export const QUALITY = [
  { name: 'haute', dpr: 2, taps: 16, look: 9, map: 1024, ao: 0.62, aoTaps: 12 },
  { name: 'moyenne', dpr: 1.6, taps: 12, look: 7, map: 1024, ao: 0.55, aoTaps: 8 },
  { name: 'légère', dpr: 1.4, taps: 8, look: 5, map: 512, ao: 0.5, aoTaps: 6 },
  { name: 'minimale', dpr: 1.2, taps: 6, look: 4, map: 512, ao: 0.5, aoTaps: 0 },
];

// La touche de pinceau (brush.js), en texture qui se répète.
function paintTexture(data, size = 256) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const depthTarget = (w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, stencilBuffer: false }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; return t; };
const v3 = () => new THREE.Vector3(), v4 = (...a) => new THREE.Vector4(...a);

// o : { level (la finesse), alpha (fond transparent), keep (l'image reste dans la toile), exact (la densité demandée, telle quelle),
// bare (ni soleil ni objet à choisir : ce qui sert à ça n'est pas préparé), brush (la touche de pinceau, déjà faite) }
export function createStage(canvas, o = {}) {
  let level = o.level || 0, q = QUALITY[level];
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!o.alpha, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false; gl.shadowMap.enabled = false; const VOID = o.alpha ? 0 : 1, BG = o.alpha ? 0 : o.bg ?? 0x0a0806; gl.setClearColor(BG, VOID);
  gl.debug.checkShaderErrors = !!o.debug; gl.capabilities.getMaxAnisotropy(); // (demandé tout de suite : plus tard, la page attendrait la carte graphique)
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
  const shared = {
    uEye: { value: v3() }, uRes: { value: v4(1, 1, 1, 1) }, uTime: { value: 0 }, uAmb: { value: Array.from({ length: 6 }, v3) }, uWin: { value: v4(-1.55, 1.55, 2.75, 7.55) }, uSky: { value: v3() }, uSun: { value: v3() }, uSunC: { value: v3() },
    uSunMap: { value: blank }, uSunM: { value: new THREE.Matrix4() }, uSunK: { value: new THREE.Vector2(6, 24) }, uSkyMap: { value: blank }, uLampMap: { value: blank },
    uLP: { value: Array.from({ length: LAMPS }, () => v4()) }, uLC: { value: Array.from({ length: LAMPS }, v3) }, uLK: { value: Array.from({ length: LAMPS }, () => v4(1, 1, 0, -1)) }, uLN: { value: 0 },
    uAO: { value: blank }, uSh: { value: blank }, uAOn: { value: 0 }, uFar: { value: FAR }, uBias: { value: 0.03 }, uPaint: { value: paintTexture(o.brush || brushStrokes()) }, uExpo: { value: 1 },
    uDuv: { value: [new THREE.Vector3(0.1, 0.19, 0.32), new THREE.Vector3(0.86, 0.78, 0.6)] }, uDuvK: { value: 0 },
    uL: { value: v3() }, uLB: { value: new THREE.Matrix3() }, uLR: { value: new THREE.Vector2(16, 1.1) },
  };
  // la caméra : la même perspective que le dessin et que le toucher
  const cam = new THREE.Camera();
  // (les vignettes regardent un objet seul, avec une focale plus longue : setLens)
  const lens = v4(), setLens = (a = (2 * F) / W, b = (2 * F) / H, c = (2 * HY) / H - 1) => { lens.set(a, b, 0, c); cam.projectionMatrix.set(a, 0, 0, 0, 0, b, c, 0, 0, 0, -(FAR + NEAR) / (FAR - NEAR), (-2 * FAR * NEAR) / (FAR - NEAR), 0, 0, -1, 0); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }; setLens();
  cam.matrixAutoUpdate = false;
  const setCam = (x = 0, y = EYE, z = D, tx = null, ty = 0, tz = 0) => { const m = new THREE.Matrix4(); if (tx != null) m.lookAt(new THREE.Vector3(x, y, z), new THREE.Vector3(tx, ty, tz), new THREE.Vector3(0, 1, 0)); m.setPosition(x, y, z); cam.matrix.copy(m); cam.matrixWorld.copy(m); cam.matrixWorldInverse.copy(m).invert(); shared.uEye.value.set(x, y, z); };
  setCam();
  const sunCam = new THREE.OrthographicCamera(-3, 3, 3, -3, 0, 24); sunCam.matrixAutoUpdate = false;
  // une scène par passe ; les objets partagent leur place
  const world = new THREE.Scene(), S = { round: new THREE.Scene(), flat: new THREE.Scene(), depth: new THREE.Scene() };
  for (const s of Object.values(S)) { s.matrixWorldAutoUpdate = false; }
  let maps = {}, dirtyShadow = true, cssW = 1, cssH = 1, cold = true; // cold : il y a du nouveau, que la carte graphique n'a pas encore préparé
  function makeMaps() {
    for (const t of Object.values(maps)) if (t && t.dispose) t.dispose();
    maps = { sun: depthTarget(q.map, q.map), sky: depthTarget(q.map / 2, q.map / 2), lamp: depthTarget(q.map * 2, q.map) };
    shared.uSunMap.value = maps.sun.depthTexture; shared.uSkyMap.value = maps.sky.depthTexture; shared.uLampMap.value = maps.lamp.depthTexture; dirtyShadow = true;
  }
  const ao = { pre: null, a: null, b: null, out: null }; // la profondeur en petit, les calculs, le résultat lissé
  function resize(w, h, dpr) {
    cssW = w; cssH = h; const d = (o.keep || o.exact) && dpr ? dpr : Math.min(dpr || (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), q.dpr, Math.max(1, Math.sqrt(MOST / (w * h)) * (q.dpr / 2))), pw = Math.max(2, Math.round(w * d)), ph = Math.max(2, Math.round(h * d));
    gl.setPixelRatio(1); gl.setSize(pw, ph, false); shared.uRes.value.set(pw, ph, d, 1);
    for (const k of Object.keys(ao)) if (ao[k]) { ao[k].dispose(); ao[k] = null; }
    const aw = Math.max(2, Math.round(pw * q.ao)), ah = Math.max(2, Math.round(ph * q.ao)), rt = (count) => new THREE.WebGLRenderTarget(aw, ah, { count, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
    ao.pre = depthTarget(aw, ah); ao.a = rt(1); ao.b = rt(1); ao.out = rt(2); shared.uAO.value = ao.out.textures[0]; shared.uSh.value = ao.out.textures[1]; shared.uAOn.value = 1;
  }
  // ---- Ajouter, retirer : obj = { parts: [{ geo, mats, order }], … } ; rend son nœud (place, sens, taille). ----
  function add(obj, opt = {}) {
    const node = new THREE.Group(), twins = []; node.matrixAutoUpdate = true;
    for (const p of obj.parts) {
      const m = new THREE.Mesh(p.geo, p.mats.main); m.renderOrder = p.order || opt.order || 0; m.frustumCulled = false; node.add(m);
      for (const [k, at] of [['veil', 0.45], ['line', 0.5], ['halo', 0.6]]) if (p.mats[k] && (!o.bare || k === 'line')) { const l = k === 'halo' ? new THREE.InstancedMesh(p.geo, p.mats[k], HALO) : new THREE.Mesh(p.geo, p.mats[k]); l.frustumCulled = false; l.renderOrder = (opt.order || 0) + at; l.visible = k === 'line'; node.add(l); }
      for (const k of ['round', 'flat', 'depth']) if (p.mats[k]) { const t = new THREE.Mesh(p.geo, p.mats[k]); t.frustumCulled = false; t.matrixAutoUpdate = false; t.matrixWorldAutoUpdate = false; t.matrixWorld = m.matrixWorld; if (p.skip === k || (o.bare && k === 'flat')) continue; S[k].add(t); twins.push([k, t]); }
    }
    world.add(node); obj.node = node; obj.twins = twins; dirtyShadow = true; cold = true;
    return node;
  }
  function remove(obj) { if (!obj.node) return; choose(obj, false); world.remove(obj.node); for (const m of obj.node.children) if (m.isInstancedMesh) m.dispose(); for (const [k, t] of obj.twins) S[k].remove(t); obj.node = null; dirtyShadow = true; }

  // Choisir un objet : un trait clair en fait le tour ; à l'intérieur, rien ne change. Le pochoir (stencil) retient sa
  // silhouette : le trait clair ne se pose que hors d'elle, son trait d'encre que dedans.
  function choose(obj, on) {
    if (!obj.node || !!obj.chosen === !!on) return; obj.chosen = !!on;
    const pen = (m, func, op) => { if (m) Object.assign(m, { stencilWrite: !!on, stencilRef: 1, stencilFunc: on ? func : THREE.AlwaysStencilFunc, stencilZPass: on ? op : THREE.KeepStencilOp, stencilZFail: on ? op : THREE.KeepStencilOp }); };
    for (const { mats: { main, line, veil, halo } } of obj.parts) { pen(veil || main, THREE.AlwaysStencilFunc, THREE.ReplaceStencilOp); pen(line, THREE.EqualStencilFunc, THREE.KeepStencilOp); pen(halo, THREE.NotEqualStencilFunc, THREE.KeepStencilOp); for (const m of obj.node.children) if (m.material === veil || m.material === halo) m.visible = !!on; }
  }

  // Montrer, cacher : l'objet et ses ombres.
  function show(obj, on) { if (!obj.node || obj.node.visible === on) return; obj.node.visible = on; for (const [, t] of obj.twins) t.visible = on; dirtyShadow = true; }

  // ---- La lumière de l'heure ----
  let lamps = [], env = null;
  // L : { hour, wall, floor, win: { u, v, w, h }, lamps: [{ p: [x, y, z], c: '#…', k, up, down, side, range, on }] } ;
  // ou, hors de la pièce, sa propre lumière : { env (ce que rend lightAt), win, lamps }
  function setLight(L) {
    lamps = L.lamps || []; const lampsLin = lamps.map((l) => ({ ...l, c: l.lin }));
    env = L.env || lightAt({ hour: L.hour, wall: L.wall, floor: L.floor, lamps: lampsLin });
    env.amb.forEach((c, i) => shared.uAmb.value[i].set(...c)); shared.uSky.value.set(...env.sky); shared.uSun.value.set(...env.sunDir); shared.uSunC.value.set(...env.sun); shared.uExpo.value = env.expo;
    const w = L.win; shared.uWin.value.set(w.u - w.w / 2, w.u + w.w / 2, w.v, w.v + w.h);
    const on = lamps.filter((l) => l.on).slice(0, LAMPS); shared.uLN.value = on.length; for (let i = 0; i < LAMPS; i++) { const l = on[i]; if (!l) { shared.uLC.value[i].set(0, 0, 0); continue; } shared.uLP.value[i].set(...l.p, l.range); shared.uLC.value[i].set(l.lin[0] * l.k, l.lin[1] * l.k, l.lin[2] * l.k); shared.uLK.value[i].set(l.up, l.down, l.side, i < 2 ? i : -1); }
    dirtyShadow = true;
    return env;
  }
  // La carte du soleil : juste ce que voit le carreau, vu du soleil.
  function aimSun() {
    const d = shared.uSun.value, w = shared.uWin.value, z = d.clone(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x).normalize(), c = new THREE.Vector3((w.x + w.y) / 2, (w.z + w.w) / 2, -8);
    let hx = 0, hy = 0; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const p = new THREE.Vector3((sx * (w.y - w.x)) / 2 + sx * 0.5, (sy * (w.w - w.z)) / 2 + sy * 0.5, 0); hx = Math.max(hx, Math.abs(p.dot(x))); hy = Math.max(hy, Math.abs(p.dot(y))); }
    const half = Math.max(hx, hy), range = 26, at = c.clone().addScaledVector(d, 4);
    sunCam.left = -half; sunCam.right = half; sunCam.top = half; sunCam.bottom = -half; sunCam.near = 0; sunCam.far = range; sunCam.updateProjectionMatrix();
    const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(at); sunCam.matrix.copy(m); sunCam.matrixWorld.copy(m); sunCam.matrixWorldInverse.copy(m).invert();
    const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    shared.uSunM.value.copy(bias).multiply(sunCam.projectionMatrix).multiply(sunCam.matrixWorldInverse); shared.uSunK.value.set(2 * half, range);
  }
  const DOWN = new THREE.Matrix3().set(1, 0, 0, 0, -1, 0, 0, 0, 1), INTO = new THREE.Matrix3().set(1, 0, 0, 0, 0, 1, 0, 1, 0);
  // Les cartes d'ombre : toutes quand la lumière ou la pièce change (all) ; quand ça bouge, à tour de rôle, la moitié à chaque
  // image. Une ombre douce en retard d'une image ne se voit pas, et le processeur souffle.
  let turn = 0;
  function shadows(all) {
    turn ^= 1; const mine = (i) => all || (i & 1) === turn;
    if (shared.uSunC.value.length() > 0.004 && mine(0)) { aimSun(); gl.setRenderTarget(maps.sun); gl.clear(); gl.render(S.flat, sunCam); }
    if (shared.uSky.value.length() > 0.02 && mine(1)) { const w = shared.uWin.value; shared.uL.value.set((w.x + w.y) / 2, (w.z + w.w) / 2, -8); shared.uLB.value.copy(INTO); shared.uLR.value.set(16, 1.1); gl.setRenderTarget(maps.sky); gl.clear(); gl.render(S.round, sunCam); }
    let any = false;
    for (let i = 0; i < 2; i++) if (shared.uLC.value[i].x > 0 && mine(i)) {
      const p = shared.uLP.value[i], T = maps.lamp; shared.uL.value.set(p.x, p.y, p.z); shared.uLB.value.copy(DOWN); shared.uLR.value.set(p.w, 2.3);
      T.viewport.set((i * T.width) / 2, 0, T.width / 2, T.height); T.scissor.copy(T.viewport); T.scissorTest = true; gl.setRenderTarget(T); gl.clear(); hideLamp(i, true); gl.render(S.round, sunCam); hideLamp(i, false); any = true;
    }
    if (any) { const T = maps.lamp; T.viewport.set(0, 0, T.width, T.height); T.scissor.copy(T.viewport); T.scissorTest = false; }
    dirtyShadow = false;
  }
  // une lampe ne se fait pas d'ombre à elle-même
  const hideLamp = (i, h) => { const l = lamps.filter((x) => x.on)[i]; if (l && l.obj && l.obj.twins) for (const [k, t] of l.obj.twins) if (k === 'round') t.visible = !h; };

  const mask = createMask(shared, lens, NEAR, FAR); mask.setQuality(q);
  function contact() {
    gl.setRenderTarget(ao.pre); gl.setClearColor(0x8080ff, 1); gl.clear(); gl.render(S.depth, cam);
    mask.render(gl, ao.pre, ao, cam); gl.setClearColor(BG, VOID);
  }
  // Une image. moved : quelque chose a bougé (les ombres sont à refaire).
  function render(t, moved = true) {
    shared.uTime.value = t; world.updateMatrixWorld();
    if (moved || dirtyShadow) shadows(dirtyShadow);
    contact();
    gl.setRenderTarget(null); gl.clear(); gl.render(world, cam);
  }
  // Préparer la carte graphique avant la première image, sans figer la page : tous les programmes à la fois.
  const warm = () => { if (!cold) return null; cold = false; return Promise.all([...[world, S.round, S.flat, S.depth].map((s) => compiled(gl, s, cam)), mask.warm(gl)]); };
  // Des matières à garder prêtes (les tissus du chat) : chacune se prépare une fois, sans figer la page, et reste là même quand plus
  // rien ne s'en sert. list : [[son nom, comment la faire (shared)]] ; tenue quand elles sont toutes prêtes.
  // (three.js ne reprend un programme que pour une forme qui a les mêmes attributs : celle-ci les a, sans un seul point)
  const none = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) none.setAttribute(k, new THREE.BufferAttribute(new Float32Array(0), 3));
  const kept = new Map(), learn = (list) => Promise.all(list.map(([name, make]) => {
    if (!kept.has(name)) { const s = new THREE.Scene(), m = make(shared); s.add(new THREE.Mesh(none, m)); kept.set(name, { m, done: compiled(gl, s, cam) }); } return kept.get(name).done;
  }));
  function setLevel(n) { level = Math.max(0, Math.min(QUALITY.length - 1, n)); q = QUALITY[level]; makeMaps(); mask.setQuality(q); resize(cssW, cssH, o.exact ? 1 : undefined); return q; }
  makeMaps();
  return { THREE, gl, shared, world, cam, setCam, setLens, size: () => [cssW, cssH, o.keep ? shared.uRes.value.z : undefined], add, remove, show, choose, setLight, render, resize, setLevel, warm, learn, level: () => level, q: () => q, env: () => env, dirty: () => { dirtyShadow = true; }, info: () => ({ ...gl.info.render, programs: gl.info.programs.length }), dispose() { for (const { m } of kept.values()) m.dispose(); for (const t of Object.values(maps)) t.dispose(); for (const t of Object.values(ao)) if (t) t.dispose(); shared.uPaint.value.dispose(); blank.dispose(); mask.dispose(); gl.dispose(); } };
}
