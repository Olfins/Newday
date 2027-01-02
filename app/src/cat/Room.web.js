// La pièce à l'écran, en volume : le chat, les meubles et la lumière dans le même espace (r3d/). Le moteur (engine.js)
// place les choses, le chat vit sa journée (catSim.js), la toile dessine le tout ; derrière la vitre, le paysage et ce
// qui y vit sont des éléments de la page (la fenêtre est un vrai trou dans l'image) : Outside.web.js.
// La 3D (three.js et r3d/) est dans un morceau à part, chargé quand une pièce s'affiche ; en attendant, un écran de
// chargement la couvre (RoomLoader.web.js). Sans carte graphique, la pièce en images (RoomFlat.js) prend le relais.
//
// home : homeOf (mur, tapis, linge, couleurs, paysage) ; L : la pièce (free.js layoutOf, ou tryLayout) ;
// cat : { look, state } ou null ; say : sa bulle (sayId : le numéro de la phrase ; onSaid(sayId) : elle a duré assez longtemps) ;
// onLife({ doing, moving }) : ce qu'il fait a changé (speech.js) ; onPet : une caresse ; still : sans geste ni vie ;
// onSave(L, mine) : la pièce a changé (à garder), par l'utilisateur ou non ; stored : les articles rangés ; onTint(id, k) : une couleur ;
// onNote(texte, refus) : un mot à annoncer (refus : quelque chose n'a pas pu entrer, il faut aussi le montrer) ; cheer : un compteur (une habitude cochée : il saute de joie).
// L'essayage de la boutique (TryRoom.js) : paused (la pièce cachée dort, sans rien perdre) ; api (une réf. : la pièce y met
// ses gestes, pour le catalogue) ; trial(id) : le prix d'un meuble à l'essai ({ price, was } ; rien : il est à toi) ; onChange() : un meuble
// est entré dans la pièce ou en est sorti. bare : pas de réglette (la page du chat) ; un meuble touché montre ses boutons
// en haut de la pièce, et ce qui est rangé se retrouve dans l'inventaire (Shop.js).
// notes : les post-it du tableau de tâches (useNotes.js ; null : pas encore lus ; rien : ceux de tout le monde) ; onBoard() : on l'a touché ;
// boardLabel : son nom, lu à voix haute ; visits : ses visites au tableau, ce qu'il y dit et ce dont il se souvient (useVoice.js, boardVisit.js).
// format : ce que la caméra montre (view.js ; rien : celui de toujours) ; roof : la hauteur couverte en haut par l'en-tête de l'onglet, en pixels
// (les couleurs, les boutons et la bulle restent dessous) ; outside : le ciel d'ici (useMeteo.js : la vraie lune, et la pluie ou la neige) ;
// onFlat() : pas de carte graphique, la pièce passe en images ; round : ses coins.
// Chez un ami (amis/Visite.js) : visit (la mise en scène, duo.js : rien ne se déplace ni ne s'enregistre) ; pal (le deuxième chat, comme cat) ; sayBy
// (lequel parle : 0 ou 1) ; wait (on lit encore sa maison : l'écran de chargement, sans rien dessous).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Text, View } from 'react-native';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { C } from '../theme';
import { follower } from './bubble';
import { SAMPLE } from './board';
import { stillPose } from './catSim';
import { createEngine, picPoly } from './engine';
import { boardIn } from './free';
import { calm, giveUp, has3D, insist, load } from './lazy3d';
import Outside from './Outside.web';
import RoomLoader, { frames } from './RoomLoader.web';
import { EdgeTools, Sound, Tools, Tray } from './RoomUi';
import { isRug, pileOf } from './rugs';
import { shapeOf } from './shapes';
import { idle } from './sound';
import { hourNow, useRoom } from './useRoom';
import { BASE, formatNow, H, setFormat, W, wallPt } from './view';
import { planSrc } from './views';

let last = null; // la dernière image de la pièce du chat : de retour sur l'onglet, elle est là tout de suite
let Flat = null; // la pièce en images (RoomFlat.js), une fois son code arrivé
let view = null; // l'image de son paysage, demandée d'avance : la fenêtre n'est jamais noire quand la pièce se découvre
// Dès que l'app est ouverte et au calme, le morceau 3D arrive, puis ce qu'il faut pour cette pièce et ce chat (foresee.js) :
// ils sont prêts quand on vient les voir.
export async function ahead(home, L, cat) {
  try {
    if (!has3D()) return; await calm(); frames(); if (home.land) { view = new Image(); view.src = planSrc(home.land); } const m = await load(), who = cat && catOf(cat); await m.cook({ ids: Object.keys(L.at), cat: who, rugs: pileOf(L.at, home.rug).map((r) => r.kind) });
    // (puis la toile, la carte graphique et une première image, que personne ne voit : par petits bouts, et seulement tant qu'aucune pièce n'est à l'écran)
    if ((navigator.deviceMemory || 4) < 3) return; const go = async () => { await calm(); return m.free(); };
    if (!(await go()) || m.known()) return; const { R } = m.open(); if (!(await go())) return; setFormat(BASE);
    R.setHome(dressOf(home)); if (who) { R.setCat(who); R.setState(cat.state); } R.setHour(hourNow()); if (!(await go())) return;
    const E = createEngine(L, { rug: () => home.rug }), w = Math.min(window.innerWidth, 560) - 62, c = who ? { left: false, moving: false, ...stillPose(L, null, hourNow()) } : null; R.resize(w, (w * H) / W); await R.ready(E, calm); if (!(await go())) return;
    R.adopt(E, c); R.lampNow(); R.frame(1 / 60, E, c, { still: true });
  } catch (e) { /* tant pis : elle se préparera en s'ouvrant */ }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FULL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none' };
const HOURS = { day: 13, dusk: 19.4, night: 22.5 };
const dressOf = (home) => ({ wall: home.wall, rug: home.rug, duvet: home.duvet, land: home.land, tint: home.tint || {} });
const catOf = (cat) => ({ look: cat.look, weight: (cat.state || {}).weight || 0, wear: (cat.state || {}).wear || null, stage: (cat.state || {}).stage });

// L'écran de chargement couvre la pièce tant qu'elle n'est pas prête, entière : le même du début à la fin, quoi qu'on attende (son
// code, les meubles, la carte graphique). Elle dit quand elle l'est, ou ne l'est plus (onReady), et si son code manque (onLost).
export default function Room({ style, ...P }) {
  const [flat, setFlat] = useState(() => !has3D()), [ready, setReady] = useState(() => !flat && !P.still && !!P.bare && !!last), [lost, setLost] = useState(false);
  const Q = { ...P, onReady: setReady, onLost: setLost, onFail: () => { giveUp(); setReady(false); setFlat(true); } };
  useEffect(() => { if (flat && P.onFlat) P.onFlat(); }, [flat]);
  return (
    <View style={[{ width: '100%' }, style]}>
      {P.wait ? <Frame format={P.format} /> : flat ? <Pictures {...Q} /> : P.still ? <Still {...Q} /> : <Live {...Q} />}
      <RoomLoader ready={ready} lost={lost} paused={P.paused} format={P.format} round={P.round} />
    </View>
  );
}

const Frame = React.forwardRef(function Frame({ onLayout, label, children, format = BASE, round = 16 }, ref) {
  return <View ref={ref} onLayout={onLayout} accessibilityLabel={label} style={{ width: '100%', aspectRatio: format.W / format.H, borderRadius: round, overflow: 'hidden', backgroundColor: C.bg }}>{children}</View>;
});

// Sans carte graphique : la pièce en images, dont le code arrive à part, lui aussi.
function Pictures(P) {
  const [, setHere] = useState(!!Flat);
  useEffect(() => (Flat ? undefined : insist(() => import('./RoomFlat'), (m) => { Flat = m.default; setHere(true); }, P.onLost)), []);
  return Flat ? <Flat {...P} /> : <Frame format={P.format} round={P.round} />;
}

// Au calme, l'app garde les vignettes des meubles et les paysages, pour s'en servir sans internet (public/sw.js).
let kept = false;
const keepPieces = async () => { if (kept) return; kept = true; try { const w = navigator.serviceWorker, r = w && !(navigator.connection || {}).saveData && (await w.ready); if (r && r.active) r.active.postMessage('pieces'); } catch (e) { /* tant pis */ } };

function Live(P) {
  const { home, L, phase, cat, say, petLabel, onPet, stored = [], owned, paused = false, bare = false, onReady, onLost, onFail, format = BASE, roof = 0 } = P; if (!paused) setFormat(format);
  const [w, setW] = useState(0), [laid, setLaid] = useState(false), [ready, setReady] = useState(false), [again, setAgain] = useState(0), [mix, setMix] = useState(phase === 'night' ? [0, 0, 1] : phase === 'dusk' ? [0, 1, 0] : [1, 0, 0]);
  const calm = useReduceMotion(), me = useRef(null), lp = useRef({ raf: 0, last: 0, warm: 0, on: false, seen: true, hour: 0, keep: 0, was: false, js: 0 }).current;
  if (!me.current) me.current = { R: null, m: null, node: null };
  const M = me.current;
  // La pièce se découvre, ou se couvre : dans l'image même (sans quoi, le temps d'une image, on verrait le cadre sans elle).
  const show = (on) => flushSync(() => { setReady(on); onReady(on); });

  // ---- Ce que l'image fait des événements : la poussière, son regard, ses joies ----
  const react = (e) => {
    const R = M.R; lp.warm = performance.now() + 1500; if (!R || !R.actor()) return;
    if (e.type === 'pet') { if (e.pal) { if (R.pal()) R.pal().pet(e.side); } else R.pet(e.side); }
    else if (e.type === 'cheer') R.cheer();
    else if (e.type === 'soon') R.prepare(e.id);
    else if (e.type === 'land') {
      const sh = shapeOf(e.id), p = E.world.pose(e.id), c = E.cat(); if (!sh || !p) return;
      if (!sh.carry && e.v > 0.9) R.dust(E, e.id, clamp(e.v / 4, 0.35, 1.2));
      if (c && c.on !== e.id && e.v > 1.2) { const near = Math.hypot(p.x - c.x, p.z - c.z) < 2.4; R.actor().notice([p.x, (p.y || 0) + 0.8, p.z], 1.3); if (near && sh.mass > 12 && e.v > 2) R.actor().frighten(0.3); }
    }
  };
  const land = useRef(null); // déplacer la vue avec la fenêtre (Outside.web.js)
  const core = useRoom(P, { w, calm, react, pick: (sx, sy, slop) => (M.R ? M.R.pick(M.E, sx, sy, slop) : null) });
  const { E, sim, duo, u, h, props, root, tray, nodes, reg, fns, trayApi, uiRef, kickRef, burst, endBurst } = core;
  M.E = E; M.calm = calm; M.format = format; M.talk = M.talk || follower();

  // ---- Une image ----
  const tick = useRef(null); if (!tick.current) tick.current = (now) => tick.frame(now);
  kickRef.current = () => { lp.warm = performance.now() + 1500; wakeLoop(); };
  function wakeLoop() { if (lp.on && lp.seen && !lp.raf) { lp.last = 0; lp.raf = requestAnimationFrame(tick.current); } }
  const env = () => {
    const g = E.dragging(), p = g && g.id !== 'win' ? (isRug(g.id) ? E.rug(g.id) : E.world.pose(g.id)) : null, q = g && E.wall()[g.id], hr = lp.hour;
    const e = { look: p ? [p.x, (p.y || 0) + 1.1, p.z] : q ? wallPt(q.w, q.u, q.v) : null, drowsy: hr >= 21.5 || hr < 6 ? 1 : 0, still: M.calm && !sim.busy() };
    return duo ? visiting({ ...e, drowsy: e.drowsy * 0.3 }) : e;
  };
  // Pendant une visite : ce que joue chacun, et où est la tête de l'autre ; les gestes que la scène demande partent d'ici.
  function visiting(e) {
    const R = M.R || (M.m && M.m.known() && M.m.known().R), P2 = E.pal(), who = R ? [R.main, R.pal()] : [], mate = (i) => { const o = who[i]; return o && o.seen() ? (v) => o.atHead(v) : null; };
    for (const q of duo.cues()) { const a = who[q.i] && who[q.i].actor(); if (a) { if (q.act === '!') a.frighten(0.7); else a.play(q.act); } }
    return { ...e, ...duo.env(0, mate(1)), pops: duo.pops, pal: P2 ? { c: P2, env: { ...e, ...duo.env(1, mate(0)) } } : null };
  }
  function look(now) {
    // le paysage suit l'heure ; la fenêtre, le doigt
    const v = M.R.view().map((x) => (x < 0.01 ? 0 : x > 0.99 ? 1 : Math.round(x * 50) / 50)), key = v.join(); if (key !== lp.mix) { lp.mix = key; setMix(v); }
    const q = E.win(), at = q.u + ',' + q.v; if (lp.win !== at && land.current) { lp.win = at; land.current(q); }
    const bn = nodes.current.get('board'), bw = E.wall()[boardIn({ wall: E.wall() })], bk = bw ? [bw.w, bw.u, bw.v, u].join() : ''; // le bouton du tableau (clavier, lecteur d'écran), là où il est
    if (bn && bn._k !== bk) { bn._k = bk; if (bw) { const q = picPoly(boardIn({ wall: E.wall() }), bw), xs = q.map((p) => p[0] * u), ys = q.map((p) => p[1] * u), x = Math.min(...xs), y = Math.min(...ys); Object.assign(bn.style, { left: x + 'px', top: y + 'px', width: Math.max(...xs) - x + 'px', height: Math.max(...ys) - y + 'px' }); } }
    const order = E.order(), f = M.R.faceAt(); core.drawUi(order, f && { x: f.x * u, y: f.y * u, r: f.r * u }); core.drawTags(order); core.tellLife(E.cat()); bubble();
    lp.now = now;
  }
  // Sa bulle suit sa tête ; elle attend qu'il soit posé, et s'efface pendant qu'on arrange la pièce.
  function bubble() {
    const n = nodes.current.get('bubble'); if (!n) return; const two = props.current.sayBy === 1, c = two ? E.pal() : E.cat(), at = M.R.headAt(two), on = core.aloud(!!at && !!c && !c.moving && !c.air && !c.waking && !E.selected() && !E.dragging());
    if (n._on !== on) { n._on = on; n.style.opacity = on ? 1 : 0; } if (at) M.talk.place(n, [at[0] * u, at[1] * u - 9], w, roof);
  }
  tick.frame = frame;
  function frame(now) {
    lp.raf = 0; if (!lp.on || !lp.seen || !M.R || M.m.fell()) return; setFormat(M.format); lp.raf = requestAnimationFrame(tick.current);
    // dès que ça bouge, toutes les images (au plus 90 par seconde) ; au repos, trente ; quand il dort, vingt
    const g = E.dragging(), c0 = E.cat(), busy = !!g || E.awake() || sim.busy() || M.R.busy() || now < lp.warm, gap = busy ? 10 : c0 && c0.pose === 'sleep' ? 46 : 30;
    const ms = lp.last ? now - lp.last : 16.7; if (lp.last && ms < gap) return; lp.last = now;
    if (busy && lp.was) M.pace.tick(ms, lp.js); lp.was = busy; const t0 = performance.now();
    if (now - (lp.clock || -1e9) > 5000) { lp.clock = now; lp.hour = hourNow(); M.R.setHour(lp.hour); }
    E.step(Math.min(0.5, ms / 1000)); M.R.frame(Math.min(0.1, ms / 1000), E, E.cat(), env()); look(now); lp.js = performance.now() - t0;
    if (!busy) { idle(E.muted(), () => !E.dragging() && !E.awake()); if (bare && now > lp.keep) { lp.keep = Infinity; keepPieces(); } }
  }
  M.paint = () => { setFormat(M.format); if (M.R && (E.cat() || duo)) M.R.frame(1 / 240, E, E.cat(), env()); };
  const pin = (R) => { const N = props.current.notes; return N === null ? false : R.setNotes(N || SAMPLE, { own: !!N, calm: M.calm }); };
  const dress = (R) => { setFormat(M.format); const Q = props.current; R.setHome(dressOf(Q.home)); if (Q.cat) { R.setCat(catOf(Q.cat)); R.setState(Q.cat.state); } pin(R); R.setPal(duo && Q.pal ? catOf(Q.pal) : null); R.setHour(lp.hour = hourNow()); R.resize(w, h); };
  M.again = (R) => { dress(R); M.paint(); };
  // on nous prend la toile (l'essayage s'ouvre) : il reste la dernière image
  M.left = (img) => { stop(); if (img && M.keep) { Object.assign(img.style, FULL); M.keep.replaceChildren(img); } };
  M.lost = (n) => { stop(); show(false); if (n > 3) onFail(); else M.m.painted(() => setAgain((x) => x + 1)); };
  function stop() { lp.on = false; if (lp.raf) cancelAnimationFrame(lp.raf); lp.raf = 0; M.R = null; }

  // ---- Prendre la toile, la rendre ----
  useEffect(() => { M.gone = false; return () => { M.gone = true; M.talk.stop(); }; }, []);
  // Mesurée avant même la première image : dans l'essayage, la réglette est là d'emblée et ne pousse rien ; de retour sur
  // l'onglet, la dernière image de la pièce aussi. (à la première ouverture, le fond sombre d'abord : il répond plus vite au doigt)
  useLayoutEffect(() => { if (!bare || last) setW(root.current.offsetWidth); }, []);
  useLayoutEffect(() => { if (bare && last && last.format === format.H && M.keep) { Object.assign(last.style, FULL); M.keep.replaceChildren(last); } }, [!!w]);
  // (laid : cette première image est à l'écran. Le plus lourd ne vient qu'ensuite)
  useEffect(() => {
    if (paused || !laid) return undefined;
    let dead = false;
    const quit = insist(load, async (m) => {
      try {
        const who = props.current.cat && catOf(props.current.cat); await m.cook({ ids: E.world.ids(), rugs: E.pile().map((r) => r.kind), cat: who && !(m.known() && m.known().R.wears(who)) ? who : null, pal: duo && props.current.pal ? catOf(props.current.pal) : null }); if (dead) return;
        const { R, pace } = m.take(M); M.m = m; M.pace = pace; dress(R); E.step(1 / 60); R.setLamp('auto'); R.adopt(E, E.cat(), env());
        await R.ready(E); if (dead || !m.mine(M)) return;
        M.R = R; if (typeof __DEV__ !== 'undefined' && __DEV__ && window.__room) Object.assign(window.__room, { R, pace }); R.adopt(E, E.cat(), env()); R.lampNow(); M.paint(); look(performance.now());
        lp.on = true; lp.last = 0; lp.was = false; lp.warm = performance.now() + 2500; lp.keep = performance.now() + 4000; wakeLoop(); show(true); if (duo) duo.start();
        requestAnimationFrame(() => { if (M.keep) M.keep.replaceChildren(); });
      } catch (e) { if (!dead) { if (typeof __DEV__ !== 'undefined' && __DEV__) console.error(e); onFail(); } }
    }, onLost);
    return () => { dead = true; quit(); if (M.R && M.m.mine(M)) { const img = M.m.shot(M); if (!M.gone) M.left(img); else if (bare && img) { last = img; last.format = M.format.H; } } stop(); if (duo && M.m && M.m.known()) M.m.known().R.setPal(null); if (M.m) M.m.leave(M); };
  }, [paused, laid, again]);
  useEffect(() => { if (M.R) { M.R.resize(w, h); M.paint(); lp.win = null; look(performance.now()); } }, [w, format]);
  // ce qui change la pièce : la maison, le chat
  const homeKey = JSON.stringify(dressOf(home)), catKey = cat ? JSON.stringify(catOf(cat)) : '', stateKey = cat ? JSON.stringify([cat.state.mood, cat.state.care]) : '';
  useEffect(() => { if (M.R) { M.R.setHome(dressOf(home)); kickRef.current(); } }, [homeKey]);
  useEffect(() => {
    if (!M.R || !cat) return undefined; let dead = false; const a = catOf(cat); // une autre tenue : elle se coud à part, puis il la porte
    (M.R.wears(a) ? Promise.resolve() : M.m.cook({ cat: a }).then(() => !dead && M.R && M.R.fit(a))).then(() => { if (!dead && M.R) { M.R.setCat(a); kickRef.current(); } }); return () => { dead = true; };
  }, [catKey]);
  useEffect(() => { if (M.R && cat) M.R.setState(cat.state); }, [stateKey]);
  useEffect(() => { if (M.R && pin(M.R)) kickRef.current(); }, [P.notes]);
  // hors de l'écran, ou l'app derrière une autre : elle dort (et garde ce qui ne l'était pas encore)
  useEffect(() => {
    const el = root.current; if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((es) => { const on = es[es.length - 1].isIntersecting; if (on === lp.seen) return; lp.seen = on; if (on) wakeLoop(); else { E.flush(); if (lp.raf) cancelAnimationFrame(lp.raf); lp.raf = 0; } }, { rootMargin: '40px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  // la densité de l'écran change (une fenêtre qui passe d'un écran à l'autre, un zoom) : même taille, autre finesse
  useEffect(() => { let d = window.devicePixelRatio; const f = () => { if (window.devicePixelRatio !== d) { d = window.devicePixelRatio; if (M.R) { M.R.resize(w, h); M.paint(); } } }; window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [w, format]);

  const pet = () => { react({ type: 'pet', side: 1 }); if (onPet) onPet(); };
  return (
    <>
      <Frame ref={root} format={format} round={P.round} onLayout={(e) => { setW(e.nativeEvent.layout.width); setLaid(true); }} label={duo ? P.label : t('La pièce : fais glisser un meuble du doigt pour le déplacer.')}>
        {w ? <>
          <Outside hold={land} format={format} sky={P.outside} home={home} win={E.win()} u={u} mix={mix} phase={phase} live={!calm} burst={burst} onBurstEnd={endBurst} />
          <div ref={(n) => { M.keep = n; }} style={{ ...FULL, zIndex: 2 }} />
          <div ref={(n) => { M.node = n; }} style={{ ...FULL, zIndex: 3, opacity: ready ? 1 : 0 }} />
          <div ref={reg('tags')} style={{ ...FULL, zIndex: 940 }} />
          {duo ? null : <EdgeTools reg={reg} fns={fns} />}
          {say ? <div ref={reg('bubble')} style={{ ...FULL, zIndex: 980, opacity: 0, transition: 'opacity .25s ease-out' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 'max-content', maxWidth: Math.min(w * 0.62, 260), boxSizing: 'border-box', background: '#F6EEDC', borderRadius: 14, padding: '7px 11px', zIndex: 1 }}><Text style={{ color: '#2A2320', fontSize: 14, lineHeight: 19 }}>{say}</Text></div>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 11, height: 11, background: '#F6EEDC' }} />
          </div> : null}
          {onPet && cat && !duo ? <button type="button" data-tool="pet" aria-label={petLabel} onClick={pet} style={{ position: 'absolute', left: '50%', top: '60%', width: 1, height: 1, padding: 0, border: 0, opacity: 0, overflow: 'hidden', pointerEvents: 'none' }} /> : null}
          {P.onBoard && boardIn(L) ? <button ref={reg('board')} type="button" data-tool="board" aria-label={P.boardLabel} onClick={P.onBoard} style={{ position: 'absolute', zIndex: 930, padding: 0, border: 0, borderRadius: 4, background: 'transparent', outlineOffset: 3, outlineColor: '#F6EEDC', pointerEvents: 'none' }} /> : null}
        </> : null}
        {w && !duo ? <Tools api={trayApi} uiRef={uiRef} fns={fns} tints={home.tint} top={roof + 8} /> : null}
        {w && bare ? <Sound E={E} fns={fns} corner left={!!roof} /> : null}
      </Frame>
      {w && !bare && !duo ? <Tray trayRef={tray} fns={fns} E={E} home={home} stored={stored} owned={owned} /> : null}
    </>
  );
}

// ---- La pièce figée (le guide) : une seule image, à l'heure de sa phase ----
function Still({ home, L, phase, cat, onReady, onLost, onFail }) {
  const [w, setW] = useState(0), box = useRef(null), key = JSON.stringify([dressOf(home), L.at, L.wall, L.win, cat && catOf(cat), phase]);
  useEffect(() => {
    if (!w) return undefined; let dead = false;
    const quit = insist(load, async (m) => {
      try {
        const E = createEngine(L, { rug: () => home.rug }), c = cat ? { left: false, moving: false, face: 0, ...stillPose(L, phase) } : null;
        await m.cook({ ids: E.world.ids(), cat: cat && !(m.known() && m.known().R.wears(catOf(cat))) ? catOf(cat) : null }); if (dead) return;
        const dress = (R) => { R.setHome(dressOf(home)); R.setNotes(SAMPLE, { own: false }); if (cat) { R.setCat(catOf(cat)); R.setState(cat.state); } }; if (!m.known()) { dress(m.open().R); await m.open().R.ready(E); if (dead) return; }
        setFormat(BASE); const img = m.picture(E, c, { hour: HOURS[phase], w, height: (w * H) / W, dpr: 2 }, dress); Object.assign(img.style, FULL); if (box.current) box.current.replaceChildren(img); onReady(true);
      } catch (e) { if (!dead) onFail(); }
    }, onLost);
    return () => { dead = true; quit(); };
  }, [w, key]);
  return (
    <Frame onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? <Outside home={home} win={L.win} u={w / BASE.W} phase={phase} mix={phase === 'night' ? [0, 0, 1] : phase === 'dusk' ? [0, 1, 0] : [1, 0, 0]} /> : null}
      <div ref={box} style={{ ...FULL, zIndex: 2 }} />
    </Frame>
  );
}
