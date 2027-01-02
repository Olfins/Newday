// La pièce en images : hors du web, et dans les navigateurs sans carte graphique (sinon : Room.web.js, en volume).
// Chaque chose posée est une image à part (un calque) que le moteur (engine.js) déplace au doigt ; l'ordre des calques
// suit la profondeur (scene.js) et le chat (Life.js) passe entre les meubles.
// Sur le web, les calques sont des éléments du document : on les déplace sans les redessiner (transformations),
// et on ne redessine un meuble que lorsqu'il a assez tourné ou bougé pour que sa perspective change.
// Les propriétés : voir Room.web.js. Les gestes et les boutons : useRoom.js et RoomUi.js.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { WindowLife } from '../bonsai/Window';
import { Coin } from '../components/Coin';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { C } from '../theme';
import { SAMPLE } from './board';
import { stillPose } from './catSim';
import { colorsOf } from './catalog';
import { tallOf } from './draw';
import { boardIn, isPic, PICS } from './free';
import Life from './Life';
import { pileOf } from './rugs';
import { ambient, catScale, glassBox, picArt, pieceArt, rugArt, shellSvg, windowArt } from './roomArt';
import { Bubble, EdgeTools, Sound, Tools, Tray } from './RoomUi';
import { depthOrder, entriesOf } from './scene';
import { shapeOf } from './shapes';
import { idle } from './sound';
import { picPoly } from './engine';
import { useRoom } from './useRoom';
import { H, k as kz, pr, W } from './view';
import './lands';
import { painted, VH, viewSvg, VW, VY } from './views';
import { FRAMES, workSvg } from './work';

const web = Platform.OS === 'web';
const BW = 152, BH = 196, FEET = 186, HIGH = { sleep: 62, sit: 146, front: 168, walk: 164 };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const f2 = (n) => Math.round(n * 100) / 100;
// La place d'un cadre à l'écran (pour son bouton : clavier, lecteur d'écran ; au doigt, c'est la pièce qui répond).
const onWall = (id, q, u) => { const P = picPoly(id, q), xs = P.map((p) => p[0] * u), ys = P.map((p) => p[1] * u), left = Math.min(...xs), top = Math.min(...ys); return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top }; };
// Un dessin qui remplit son calque.
const fill = (svg) => svg.replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="none" style="display:block;overflow:visible" ');
const full = (inner) => fill(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${inner}</svg>`);
const Drawing = React.memo(SvgXml);

// Un calque fixe, de la taille de la pièce.
const Flat = React.memo(({ xml, w, h, z }) => (web
  ? <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: z, pointerEvents: 'none' }} dangerouslySetInnerHTML={{ __html: xml }} />
  : <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: z }}><Drawing xml={xml} width={w} height={h} /></View>));

// La transformation d'un calque : de la pose où il a été dessiné à la pose du moment, avec l'écrasement
// (autour de son pied) et le balancement (autour du doigt). u : pixels par unité de dessin.
function placeOf(A, v, u) {
  const P = v.pose, a = pr(P.x, P.y || 0, P.z), s = kz(P.z) / A.k0, q = v.squash || 0, th = v.sway || 0;
  const sx = s * (1 + q * 0.5), sy = s * (1 - q), ux = u * a[0], uy = u * a[1];
  const bx = u * (A.box[0] - A.a0[0]) * sx, by = u * (A.box[1] - A.a0[1]) * sy;
  let tx = ux + bx, ty = uy + by;
  if (th) { const G = v.pivot ? [v.pivot[0] * u, v.pivot[1] * u] : [ux, uy], c = Math.cos(th), n = Math.sin(th), rx = tx - G[0], ry = ty - G[1]; tx = G[0] + c * rx - n * ry; ty = G[1] + n * rx + c * ry; }
  return { tx, ty, th, sx, sy };
}
const css = (m) => `translate(${m.tx.toFixed(1)}px,${m.ty.toFixed(1)}px) rotate(${m.th.toFixed(4)}rad) scale(${m.sx.toFixed(4)},${m.sy.toFixed(4)})`;
const rn = (m) => [{ translateX: m.tx }, { translateY: m.ty }, { rotate: m.th + 'rad' }, { scaleX: m.sx }, { scaleY: m.sy }];

export default function RoomFlat(P0) {
  const { home, L, phase, cat, say, petLabel, onPet, still, stored = [], owned, style, paused = false, bare = false, onReady } = P0;
  const [w, setW] = useState(0);
  const calm = useReduceMotion(), highOf = (pose) => (HIGH[pose] || 160) * tallOf(cat && cat.state && cat.state.stage, pose); // (la bulle suit sa taille)
  const [pets, setPets] = useState(0);
  const [keys, setKeys] = useState([]); // les calques des meubles, dans l'ordre de la scène
  const [act, setAct] = useState(null); // ce que fait le chat (pour Life), changé seulement quand ça change
  const [s0, setS0] = useState(0.8); // l'échelle où Life est dessiné ; le calque du chat s'agrandit autour
  const [, setTick] = useState(0); // natif : on redessine à chaque image
  const [act2, setAct2] = useState(null), [s2, setS2] = useState(0.8), [pets2, setPets2] = useState(0); // l'autre chat, en visite (pal)
  const [wf, setWf] = useState(0); // l'image du travail à la table
  const arts = useRef(new Map()), extra = useRef({}), keysRef = useRef([]), frameRef = useRef({ list: [] }); // (frameRef : natif, ce qu'on dessine)
  const loop = useRef({ raf: 0, timer: 0, last: 0, on: true, done: false });
  // la boucle d'images passe par ce relais : chaque image prend la fonction du dernier rendu (sinon, tant qu'elle
  // tourne, elle garderait les valeurs du rendu qui l'a lancée : l'échelle du chat, la taille de la pièce…)
  const tick = useRef(null);
  if (!tick.current) tick.current = (now) => tick.frame && tick.frame(now);
  const core = useRoom(P0, { w, calm, square: true, react: (e) => { if (e.type === 'pet' || e.type === 'cheer') (e.pal ? setPets2 : setPets)((n) => n + 1); } });
  const { live, E, sim, duo, u, h, props, root, tray, nodes, reg, fns, trayApi, uiRef, kickRef, pan, measure, burst, endBurst, Lkey } = core;
  kickRef.current = kick;

  // La pièce figée : les poses de L, le chat à sa place du moment.
  const Ljson = JSON.stringify(L);
  const still0 = useMemo(() => {
    if (live) return null;
    const c = cat ? stillPose(L, phase) : null, at = { ...L.at };
    const order = depthOrder(entriesOf(at, c));
    return { order, cat: c, view: (id) => (L.at[id] ? { pose: L.at[id], sway: 0, squash: 0 } : null) };
  }, [live, Ljson, phase, !!cat]);
  const src = live ? { order: () => E.order(), view: (id) => E.viewOf(id), rugs: () => E.pile(), wall: () => E.wall(), win: () => E.win(), cat: () => E.cat() }
    : { order: () => still0.order, view: still0.view, rugs: () => pileOf(L.at, home.rug), wall: () => L.wall, win: () => L.win, cat: () => still0.cat };

  // ---- Les dessins fixes ----
  const tints = JSON.stringify(home.tint || {});
  const shell = useMemo(() => full(shellSvg(home.wall, phase)), [home.wall, phase]);
  // tout ce qui change le dessin d'un meuble : on oublie les dessins faits
  useEffect(() => { arts.current.clear(); extra.current = {}; for (const n of nodes.current.values()) { n._svg = null; n._tr = null; n._z = null; n._u = null; } kick(); }, [phase, tints, home.duvet, home.rug, w, Ljson && still ? Ljson : 0]);

  // ---- Une image : le moteur avance, les calques suivent ----
  function kick() {
    const lp = loop.current;
    if (!lp.on || lp.raf) return;
    if (lp.timer) { clearTimeout(lp.timer); lp.timer = 0; }
    lp.last = 0;
    lp.raf = requestAnimationFrame(tick.current);
  }
  tick.frame = frame;
  function frame(now) {
    const lp = loop.current;
    lp.raf = 0;
    if (!lp.on) return;
    const dt = lp.last ? Math.min(0.5, (now - lp.last) / 1000) : 1 / 60;
    lp.last = now;
    if (E) E.step(dt);
    const busy = draw(), c = src.cat(), P = props.current;
    if (live) { core.tellLife(c); if (P.say) core.aloud(!!c && !c.moving && !c.air); }
    // tout est dessiné, le chat aussi : la pièce peut se montrer (sur le web, un écran de chargement la couvre jusque-là)
    if (onReady && !lp.done && w && !busy && (!cat || nodes.current.get('cat')) && (!duo || !P0.pal || nodes.current.get('pal'))) { lp.done = true; onReady(true); }
    if (duo && lp.done) { // (la visite commence ; un cœur, un coucou)
      duo.start(); const X = extra.current; if (duo.pops().some((p) => p.k === 'heart')) { setPets((n) => n + 1); setPets2((n) => n + 1); } for (const q of duo.cues()) if (q.act === 'hello') (X.hello = X.hello || [0, 0])[q.i] = now + 1900;
    }
    const moving = E && (E.awake() || (sim && sim.busy()));
    if (moving || busy) lp.raf = requestAnimationFrame(tick.current);
    else if (live && E && !E.dragging()) idle(E.muted(), () => !E.dragging() && !E.awake());
    if (!(moving || busy) && live) lp.timer = setTimeout(() => { lp.timer = 0; lp.last = performance.now() - 250; lp.raf = requestAnimationFrame(tick.current); }, 250); // au repos : il réfléchit, quatre fois par seconde
  }

  // Redessine un meuble à sa pose du moment (sans son ombre s'il est soulevé : son ombre est à part).
  function artOf(key, pose, lifted) {
    const [id, part] = key.split('#'), P = props.current;
    const a = pieceArt(id, pose, { phase: P.phase, part: part || 'main', tint: (P.home.tint || {})[id], duvet: P.home.duvet, shadow: !lifted });
    if (!a) return null;
    return { p: { ...pose }, a0: a.anchor, k0: a.k, box: a.box, svg: fill(a.svg), lifted };
  }
  // Tous les calques à leur place ; renvoie vrai s'il reste des dessins à refaire.
  function draw() {
    if (!w) return false;
    const order = src.order(), list = [], seen = new Set();
    let redraws = 0, pending = false;
    const g = E ? E.dragging() : null, heldId = g ? g.id : null;
    order.forEach((e, i) => {
      if (e.key === 'cat' || e.key === 'pal') return;
      seen.add(e.key);
      const v = src.view(e.id);
      if (!v) return;
      const lifted = !!v.held || (v.pose.y > 0.001 && !!v.squash && shapeOf(e.id).carry);
      let A = arts.current.get(e.key);
      const P = v.pose, d = A ? Math.abs(P.x - A.p.x) + Math.abs(P.z - A.p.z) : 9, da = A ? Math.abs(wrapA(P.a - A.p.a)) : 9, rest = !v.held && !v.squash && !v.sway;
      const want = !A || A.lifted !== lifted || da > 0.03 || d > 0.45 || (rest && (d > 0.002 || da > 0.002 || Math.abs((P.y || 0) - (A.p.y || 0)) > 0.01));
      if (want) {
        if (!A || redraws < (e.id === heldId ? 3 : 2)) { const B = artOf(e.key, P, lifted); if (B) { A = B; arts.current.set(e.key, A); redraws++; } }
        else pending = true;
      }
      if (!A) return;
      const m = placeOf(A, v, u), z = 20 + 2 * i;
      list.push({ key: e.key, A, m, z });
      if (web) {
        const n = nodes.current.get(e.key);
        if (!n) { pending = true; return; }
        if (n._svg !== A.svg) { n.innerHTML = A.svg; n._svg = A.svg; }
        if (n._u !== u || n._box !== A.box) { n.style.width = (A.box[2] - A.box[0]) * u + 'px'; n.style.height = (A.box[3] - A.box[1]) * u + 'px'; n._u = u; n._box = A.box; }
        const tr = css(m);
        if (n._tr !== tr) { n.style.transform = tr; n._tr = tr; }
        if (n._z !== z) { n.style.zIndex = z; n._z = z; }
      }
    });
    // les calques suivent la liste des meubles
    const ks = order.filter((e) => e.key !== 'cat' && e.key !== 'pal').map((e) => e.key);
    if (ks.length !== keysRef.current.length || ks.some((k2) => !keysRef.current.includes(k2))) { keysRef.current = ks; setKeys(ks); pending = true; }
    for (const k2 of [...arts.current.keys()]) if (!seen.has(k2)) arts.current.delete(k2);
    drawWall(); drawCat(order); if (duo) drawPal(order); core.drawUi(order, (cat && extra.current.cat && extra.current.cat.head) || null);
    const tags = core.drawTags(order);
    if (!web) { frameRef.current = { list, tags }; setTick((n) => (n + 1) % 1e6); }
    return pending;
  }

  // Les tapis, les cadres, la fenêtre (et le paysage derrière), redessinés quand ils bougent.
  function drawWall() {
    const X = extra.current, P = props.current, rugs = src.rugs(), wall = src.wall(), win = src.win();
    const rk = JSON.stringify(rugs.map(({ id, kind, p }) => [kind, p.x, p.z, p.a, P.home.tint[id]]));
    if (X.rug !== rk) { X.rug = rk; X.rugSvg = rugs.length ? full(rugs.map(({ id, kind, p }) => rugArt(kind, p, P.phase, P.home.tint[id]).inner).join('')) : ''; }
    setNode('rug', X.rugSvg);
    const notes = P.notes === null ? [] : P.notes || SAMPLE, wk = JSON.stringify([wall, notes]);
    if (X.wall !== wk) { X.wall = wk; X.wallSvg = full(Object.entries(wall).filter(([id]) => isPic(id) && PICS[id]).map(([id, at]) => picArt(id, at, P.phase, notes).inner).join('')); }
    setNode('pics', X.wallSvg);
    const nk = JSON.stringify(win);
    if (X.win !== nk) { X.win = nk; X.winSvg = full(windowArt(win, P.phase).inner); X.glass = glassBox(win); }
    setNode('win', X.winSvg);
    const n = nodes.current.get('glass'), gb = X.glass;
    if (n && web && gb && n._gb !== nk + u) { n._gb = nk + u; n.style.left = gb.x * u + 'px'; n.style.top = gb.y * u + 'px'; }
  }
  function setNode(k2, svg) { const n = nodes.current.get(k2); if (n && web && n._svg !== svg) { n.innerHTML = svg || ''; n._svg = svg; } }

  // Le chat : son calque à sa place, à sa profondeur ; Life ne change que si sa pose change.
  function drawCat(order) {
    const c = src.cat();
    if (!c || !cat) return;
    const i = order.findIndex((e) => e.key === 'cat'), z = 20 + 2 * Math.max(0, i), cz = i >= 0 ? order[i].pose.z : c.z, s = catScale(cz), [cx, cy] = pr(c.x, c.y, cz);
    const f = s / s0, tx = (cx - 76 * s) * u, ty = (cy - 186 * s) * u;
    const X = extra.current;
    const hy = ty + (FEET - highOf(c.pose)) * s * u; // (le haut de sa tête)
    X.cat = { tx, ty, f, z, s, c, head: { x: cx * u, y: hy + 44 * s * u, r: 40 * s * u } };
    if (web) {
      const n = nodes.current.get('cat');
      if (n) { const tr = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${f.toFixed(4)})`; if (n._tr !== tr) { n.style.transform = tr; n._tr = tr; } if (n._z !== z) { n.style.zIndex = z; n._z = z; } }
      const b = nodes.current.get('bubble');
      if (b) b.style.transform = `translate(${f2(cx * u)}px,${f2(hy - 9)}px)`;
      const wk = nodes.current.get('work');
      if (wk) { wk.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${f.toFixed(4)})`; const ti = order.findIndex((e) => e.key === (c.behind || '') + '#main' || e.key === c.behind); wk.style.zIndex = ti >= 0 ? 21 + 2 * ti : z + 1; }
    }
    if (f < 0.86 || f > 1.16) setS0(s);
    const work = Math.abs(Math.sin(c.face || 0)) < 0.5 ? c.work : null; // (à plat, il n'a que sa face : au bout de sa table, il est assis, sans écrire)
    const wave = !!c.wave || (!!duo && waves(0)), side = !!c.board, key = [c.pose, c.moving, c.left, c.do, !!c.cup, wave, work || '', c.behind || '', side].join(); // (side : à plat, il regarde son tableau de profil)
    if (!X.act || X.actKey !== key) { X.actKey = key; X.act = { do: c.do, pose: c.pose, cup: !!c.cup, wave, work, behind: c.behind, desk: c.desk, moving: !!c.moving, left: !!c.left, side }; setAct(X.act); }
  }

  // L'autre chat, pendant une visite : le même calque, en plus simple.
  const waves = (i) => !!(extra.current.hello && extra.current.hello[i] > performance.now());
  function drawPal(order) {
    const c = E.pal(), X = extra.current; if (!c || !P0.pal) return;
    const i = order.findIndex((e) => e.key === 'pal'), z = 20 + 2 * Math.max(0, i), cz = i >= 0 ? order[i].pose.z : c.z, s = catScale(cz), [cx, cy] = pr(c.x, c.y, cz), f = s / s2, tx = (cx - 76 * s) * u, ty = (cy - 186 * s) * u;
    X.pal = { tx, ty, f, z }; const n = nodes.current.get('pal'), tr = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${f.toFixed(4)})`; if (web && n) { if (n._tr !== tr) { n.style.transform = tr; n._tr = tr; } if (n._z !== z) { n.style.zIndex = z; n._z = z; } }
    if (P0.sayBy === 1 && web) { const b = nodes.current.get('bubble'); if (b) b.style.transform = `translate(${f2(cx * u)}px,${f2(ty + (FEET - (HIGH[c.pose] || 160) * tallOf(P0.pal.state.stage, c.pose)) * s * u - 9)}px)`; }
    if (f < 0.86 || f > 1.16) setS2(s);
    const wave = !!c.wave || waves(1), key = [c.pose, c.moving, c.left, c.do, !!c.cup, wave].join(); if (X.palKey !== key) { X.palKey = key; setAct2({ do: c.moving ? 'walk' : 'day', pose: c.pose === 'walk' && !c.moving ? 'front' : c.pose, cup: !!c.cup, wave, moving: !!c.moving, left: !!c.left }); }
  }

  // La boucle : elle tourne tant que quelque chose bouge, puis s'endort (quatre coups par seconde pour le chat).
  // (en pause, cachée sous l'essayage : elle ne dessine plus rien)
  useEffect(() => {
    const lp = loop.current;
    if (paused) return undefined;
    lp.on = true;
    kick();
    return () => { lp.on = false; if (lp.raf) cancelAnimationFrame(lp.raf); if (lp.timer) clearTimeout(lp.timer); lp.raf = 0; lp.timer = 0; };
  }, [w, still, paused]);
  useEffect(() => { kick(); }, [keys, act, s0, Lkey, say, P0.notes]);
  // à sa table, il écrit : la feuille, ses pattes, son stylo
  const working = !!(act && act.work && act.desk && cat);
  useEffect(() => { if (!working || still || calm) return undefined; const id = setInterval(() => setWf((x) => (x + 1) % FRAMES), 450); return () => clearInterval(id); }, [working, still, calm]);

  // ---- Le dessin ----
  const view = useMemo(() => (home.land ? viewSvg(home.land, phase) : null), [home.land, phase]);
  const X = extra.current;
  if (w && !X.win) drawWall(); // le premier dessin, avant la boucle
  const gb = X.glass || glassBox(src.win()), g = Math.max(gb.h / VH, gb.w / VW) * u;
  const c = X.cat, a = act;
  const winLife = useMemo(() => (still || calm || !home.land ? null : <WindowLife id={home.land} painted={painted(home.land)} phase={phase} s={g} burst={burst} onBurstEnd={endBurst} />), [still, calm, home.land, phase, g, burst, endBurst]);
  const walkOn = !!(a && a.moving) && !calm, walkLeft = !!(a && a.left), aside = !!(a && a.side), petFn = !web && onPet ? onPet : null;
  const lifeEl = useMemo(() => {
    if (!cat || !a) return null;
    const lifeAct = { do: a.do === 'walk' ? 'day' : a.do, pose: a.pose === 'walk' ? (a.moving ? 'walk' : 'front') : a.pose, cup: a.cup, wave: a.wave };
    return <Life look={cat.look} state={{ ...cat.state, amb: ambient(phase) }} act={lifeAct} s={s0 * u} still={still} room={w} at={ORIGIN} px={same}
      walk={{ moving: walkOn, left: walkLeft, side: aside }} noBubble pets={pets} petLabel={petLabel} onPet={petFn ? () => { setPets((n) => n + 1); petFn(); } : null} />;
  }, [cat && cat.look, cat && cat.state, phase, a, s0, u, still, w, walkOn, walkLeft, aside, pets, petLabel, petFn]);
  const palEl = useMemo(() => (P0.pal && act2 && duo ? <Life look={P0.pal.look} state={{ ...P0.pal.state, amb: ambient(phase) }} act={{ do: 'day', pose: act2.pose, cup: act2.cup, wave: act2.wave }} s={s2 * u} room={w} at={ORIGIN} px={same} walk={{ moving: act2.moving && !calm, left: act2.left }} noBubble pets={pets2} petLabel="" /> : null), [P0.pal, phase, act2, s2, u, w, calm, pets2]);
  const nat = frameRef.current;
  const deskY = working && c ? (pr(c.c.x, act.desk[1], act.desk[2])[1] - pr(c.c.x, c.c.y, c.c.z)[1]) / c.s + 36 : 0;
  const workXml = useMemo(() => (working && cat ? fill(workSvg(act.work, still || calm ? 1 : wf, colorsOf(cat.look).base, { desk: false, dy: deskY })) : null), [working, act && act.work, wf, Math.round(deskY), cat && JSON.stringify(cat.look)]);

  return (
    <View style={[{ width: '100%' }, style]}>
      <View ref={root} onLayout={(e) => { setW(e.nativeEvent.layout.width); measure(); }} {...(pan ? pan.panHandlers : null)} accessibilityLabel={duo ? P0.label : live ? t('La pièce : fais glisser un meuble du doigt pour le déplacer.') : undefined}
        style={{ width: '100%', aspectRatio: W / H, borderRadius: 16, overflow: 'hidden', backgroundColor: C.bg }}>
        {w ? <>
          <Flat xml={shell} w={w} h={h} z={0} />
          <View ref={reg('glass')} pointerEvents="none" style={{ position: 'absolute', left: gb.x * u, top: gb.y * u, width: gb.w * u, height: gb.h * u, overflow: 'hidden', zIndex: 1 }}>
            <View style={{ position: 'absolute', left: (gb.w * u - 86 * g) / 2, top: (gb.h * u - VH * g) / 2 - VY * g, width: VW * g, height: 165 * g }}>
              {view ? <View style={{ position: 'absolute', left: 0, top: VY * g }}><Drawing xml={view} width={VW * g} height={VH * g} /></View> : null}
              {winLife}
            </View>
          </View>
          {web ? <>
            <div ref={reg('win')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 2, pointerEvents: 'none' }} />
            <div ref={reg('pics')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 3, pointerEvents: 'none' }} />
            <div ref={reg('rug')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 4, pointerEvents: 'none' }} />
            {keys.map((k2) => <div key={k2} ref={reg(k2)} style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', pointerEvents: 'none', willChange: 'transform' }} />)}
          </> : <>
            {X.winSvg ? <Flat xml={X.winSvg} w={w} h={h} z={2} /> : null}
            {X.wallSvg ? <Flat xml={X.wallSvg} w={w} h={h} z={3} /> : null}
            {X.rugSvg ? <Flat xml={X.rugSvg} w={w} h={h} z={4} /> : null}
            {(nat.list || []).map((p) => (
              <View key={p.key} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: p.z, transformOrigin: 'left top', transform: rn(p.m) }}>
                <Drawing xml={p.A.svg} width={(p.A.box[2] - p.A.box[0]) * u} height={(p.A.box[3] - p.A.box[1]) * u} />
              </View>
            ))}
          </>}
          {cat && a && c ? (
            <View ref={reg('cat')} pointerEvents={web ? 'none' : 'box-none'}
              style={{ position: 'absolute', left: 0, top: 0, width: BW * s0 * u, height: BH * s0 * u, zIndex: c.z, transformOrigin: 'left top', ...(web ? {} : { transform: [{ translateX: c.tx }, { translateY: c.ty }, { scale: c.f }] }) }}>
              {lifeEl}
            </View>
          ) : null}
          {web && duo && P0.pal ? <div ref={reg('pal')} style={{ position: 'absolute', left: 0, top: 0, width: BW * s2 * u, height: BH * s2 * u, transformOrigin: '0 0', pointerEvents: 'none' }}>{palEl}</div> : null}
          {workXml && c ? (web
            ? <div ref={reg('work')} style={{ position: 'absolute', left: 0, top: 0, width: BW * s0 * u, height: BH * s0 * u, transformOrigin: '0 0', pointerEvents: 'none', zIndex: c.z + 1 }} dangerouslySetInnerHTML={{ __html: workXml }} />
            : <View pointerEvents="none" style={{ position: 'absolute', left: c.tx, top: c.ty, zIndex: c.z + 1 }}><Drawing xml={workXml} width={BW * c.s * u} height={BH * c.s * u} /></View>) : null}
          {web && live ? <>
            <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, zIndex: 950, pointerEvents: 'none', overflow: 'visible' }}>
              <path ref={reg('outline')} d="" fill="none" stroke="#F6EEDC" strokeOpacity="0.85" strokeWidth="2" strokeDasharray="6 5" strokeLinejoin="round" />
            </svg>
            <div ref={reg('tags')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 940, pointerEvents: 'none' }} />
            {duo ? null : <EdgeTools reg={reg} fns={fns} />}
          </> : null}
          {!web && live && nat.tags ? nat.tags.map((q) => (
            <View key={'tag' + q.id} pointerEvents="none" style={{ position: 'absolute', left: q.x - q.tw / 2, top: q.y - 18, zIndex: 940, height: 18, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, borderRadius: 9, backgroundColor: 'rgba(246,238,220,0.92)' }}>
              {q.was ? <Text style={{ color: 'rgba(42,35,32,0.66)', fontSize: 11, fontWeight: '500', textDecorationLine: 'line-through' }}>{q.was}</Text> : null}
              <Coin size={12} />
              <Text style={{ color: '#2A2320', fontSize: 11, fontWeight: '700' }}>{q.n}</Text>
            </View>
          )) : null}
          {say && c && a && !a.moving ? (
            <View ref={reg('bubble')} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: 980, ...(web ? {} : { transform: [{ translateX: c.tx + 76 * c.s * u }, { translateY: c.ty + (FEET - highOf(a.pose)) * c.s * u - 9 }] }) }}>
              <Bubble text={say} w={w} x={c.tx + 76 * c.s * u} />
            </View>
          ) : null}
        </> : null}
        {live && P0.onBoard && boardIn(L) ? <Pressable onPress={P0.onBoard} pointerEvents="none" accessibilityRole="button" accessibilityLabel={P0.boardLabel} style={{ position: 'absolute', ...onWall(boardIn(L), L.wall[boardIn(L)], u), zIndex: 930 }} /> : null}
        {live && w && !duo ? <Tools api={trayApi} uiRef={uiRef} fns={fns} tints={home.tint} /> : null}
        {live && w && bare ? <Sound E={E} fns={fns} corner /> : null}
      </View>
      {live && w && !bare && !duo ? <Tray trayRef={tray} fns={fns} E={E} home={home} stored={stored} owned={owned} /> : null}
    </View>
  );
}

const ORIGIN = [0, 0], same = (x) => x;
