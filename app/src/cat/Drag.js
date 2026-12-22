// Aménager au glisser (doigt ou souris) : on saisit un meuble ou un objet, il suit le point saisi,
// soulevé, avec son ombre ; sa future place est en pointillés sur la grille du sol ; au relâchement,
// il glisse à la place libre la plus proche avec un petit rebond (ou revient doucement, en disant pourquoi).
// Pendant le geste, seul le meuble saisi bouge (transform : déplacement et mise à l'échelle selon la
// profondeur). Son dessin n'est refait que quand il change de mur, s'éloigne beaucoup, ou quand le doigt
// s'arrête un instant : pas d'à-coup à chaque case.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { dropSpot, holds, specOf, tryHome } from './home';
import { faceOf, footprint, placeFor } from './places';
import { anchors, depthScale, drawOrder, footPt, ghostSvg, gridSvg, H as HH, hitBoxes, itemSvg, objAt, pickAt, pieceSvg, toFloor, W as WW } from './roomArt';

const Svg = React.memo(SvgXml);
const NATIVE = Platform.OS !== 'web';
const MIN = 44; // la plus petite cible au doigt, en pixels
const IDLE = 90; // ms sans changer de case avant de redessiner le meuble à sa case exacte
const midZ = (spot, sp) => { const f = footprint(spot, sp); return (f[2] + f[3]) / 2; };
const midX = (spot, sp) => { const f = footprint(spot, sp); return (f[0] + f[1]) / 2; };

// home, phase, k (pixels par unité du dessin), calm (réduire les animations), on (aménagement en cours).
// onMove(id, spot) : le meuble ou l'objet est posé ; onPick(id) : toucher sans glisser ; onNote(why) : pourquoi pas pile là.
export function useDrag({ home, phase, k, calm, onMove, onPick, onNote, on }) {
  const [drag, setDrag] = useState(null); // { kind, id, from, cell, drawn, spot, why, o, carry, ob }
  const t1 = useRef(new Animated.ValueXY()).current, t2 = useRef(new Animated.ValueXY()).current, sc = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const live = useRef({}), g = useRef(null), shown = useRef(null), settle = useRef(null), drawnNow = useRef(null), idle = useRef(null), lastA = useRef(null), node = useRef(null);
  const boxes = useMemo(() => (on ? hitBoxes(home) : []), [on, JSON.stringify(home.at), JSON.stringify(home.on)]);
  live.current = { home, k, calm, onMove, onPick, onNote, on, boxes };

  // La pièce sans ce qu'on tient.
  const without = useMemo(() => {
    if (!drag) return home;
    const out = { ...home, at: { ...home.at }, on: { ...home.on } };
    if (drag.kind === 'on') delete out.on[drag.from]; else { delete out.at[drag.from]; if (drag.carry) delete out.on[drag.from]; }
    return out;
  }, [drag && drag.id, drag && drag.from, home]);

  const pick = (x, y) => pickAt(live.current.boxes, x, y, MIN / live.current.k);
  // Le point d'appui (unités du dessin) du dessin affiché.
  const base = (d) => (d.kind === 'on' ? [d.o.x, d.o.y] : footPt(drawnNow.current || d.from, specOf(d.id)));
  // Le meuble dessiné à sa case B est montré au point A, à l'échelle de la profondeur de A.
  const place = (d, ax, ay, s) => {
    const K = live.current.k, [bx, by] = base(d), cx = WW / 2, cy = HH / 2;
    t1.setValue({ x: (ax - cx) * K, y: (ay - cy) * K });
    t2.setValue({ x: (cx - bx) * K, y: (cy - by) * K });
    sc.setValue(s);
  };
  const scaleAt = (d, ay) => { // la taille au point A, par rapport à la case dessinée
    if (d.kind === 'on') return 1;
    const fl = toFloor(WW / 2, Math.max(ay, 170)), zd = midZ(drawnNow.current || d.from, specOf(d.id));
    return depthScale(fl[1]) / depthScale(zd);
  };
  const follow = (d, ax, ay) => { lastA.current = [ax, ay]; place(d, ax, ay, scaleAt(d, ay)); };
  const redraw = (cell) => { const d = shown.current; if (!d || !cell || d.drawn === cell) return; const n = { ...d, drawn: cell }; shown.current = n; setDrag(n); };

  const step = (ax, ay) => { // le doigt a bougé : la case sous le meuble, et sa vraie place
    const L = live.current, d = shown.current;
    if (!d) return;
    if (d.kind === 'on') {
      const A = anchors(L.home);
      let best = null, bd = 70 / L.k;
      Object.keys(L.home.at).filter((z) => holds(L.home.at[z])).forEach((z) => { const o = objAt(A, z), dd = Math.hypot(o.x - ax, o.y - ay + 6); if (dd < bd) { bd = dd; best = z; } });
      if (best !== d.spot) { const n = { ...d, spot: best }; shown.current = n; setDrag(n); }
      follow(shown.current, ax, ay);
      return;
    }
    const fl = toFloor(ax, Math.max(ay, 170)), sp = specOf(d.id), cell = placeFor(sp, fl[0], fl[1]);
    if (cell !== d.cell) {
      const r = dropSpot(L.home, d.id, ...fl), dr = d.drawn;
      // un autre mur (le meuble tourne) ou loin sur le côté (la perspective change) : on redessine tout de suite
      const now = faceOf(cell) !== faceOf(dr) || Math.abs(midX(cell, sp) - midX(dr, sp)) > 2.5;
      const n = { ...d, cell, spot: r.spot, why: r.why, drawn: now ? cell : dr };
      shown.current = n; setDrag(n);
      clearTimeout(idle.current);
      if (!now) idle.current = setTimeout(() => redraw(shown.current && shown.current.cell), IDLE);
    }
    follow(shown.current, ax, ay);
  };
  // Le meuble vient d'être redessiné à une autre case : on recale le transform, sans saut.
  useLayoutEffect(() => {
    drawnNow.current = drag && drag.kind !== 'on' ? drag.drawn || drag.from : null;
    if (drag && lastA.current && !settle.current) follow(drag, ...lastA.current);
  }, [drag && drag.drawn]);

  const spring = (v, to, done) => {
    if (live.current.calm) { v.setValue(to); done && done(); return; }
    Animated.spring(v, { toValue: to, friction: 7, tension: 180, restDisplacementThreshold: 0.5, restSpeedThreshold: 2, useNativeDriver: NATIVE }).start(() => done && done());
  };
  const release = () => {
    const L = live.current, d = shown.current;
    if (!d) return;
    clearTimeout(idle.current);
    const sp = specOf(d.id), toPt = d.kind === 'on' ? (d.spot ? (() => { const o = objAt(anchors(L.home), d.spot); return [o.x, o.y]; })() : [d.o.x, d.o.y]) : footPt(d.spot || d.from, sp);
    const toS = d.kind === 'on' ? 1 : depthScale(midZ(d.spot || d.from, sp)) / depthScale(midZ(drawnNow.current || d.from, sp));
    let over = false;
    const end = (forced) => {
      if (over) return; over = true;
      if (forced === true && d.spot && d.spot !== d.from) { const nh = tryHome(L.home, d.id, d.spot); live.current.home = nh; live.current.boxes = hitBoxes(nh); } // saisi pendant le rebond : on part de la pièce à jour
      settle.current = null; t1.stopAnimation(); sc.stopAnimation(); lift.stopAnimation(); shown.current = null; lastA.current = null;
      if (d.spot && d.spot !== d.from) L.onMove(d.id, d.spot);
      setDrag(null); lift.setValue(0);
    };
    settle.current = end; // une nouvelle saisie pendant le rebond le termine aussitôt
    if (!d.spot) L.onNote && L.onNote(d.why || 'full'); else if (d.why) L.onNote && L.onNote(d.why);
    const K = L.k;
    spring(lift, 0);
    spring(sc, toS);
    spring(t1, { x: (toPt[0] - WW / 2) * K, y: (toPt[1] - HH / 2) * K }, end);
  };

  const begin = (G) => {
    const L = live.current, h = G.hit, d = h.kind === 'on'
      ? { kind: 'on', id: h.id, from: h.key, spot: h.key, o: h.o }
      : { kind: 'at', id: h.id, from: h.key, cell: h.key, drawn: h.key, spot: h.key, carry: !!L.home.on[h.key], ob: L.home.on[h.key] };
    drawnNow.current = d.kind === 'on' ? null : h.key;
    const [bx, by] = base(d);
    G.off = [G.x - bx, G.y - by]; // accroché au point saisi
    shown.current = d; setDrag(d); L.onNote && L.onNote(null);
    follow(d, bx, by);
    spring(lift, 1);
  };

  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: (e) => {
      const L = live.current;
      if (!L.on) return false;
      if (settle.current) settle.current(true);
      if (shown.current) return false;
      const x = e.nativeEvent.locationX / L.k, y = e.nativeEvent.locationY / L.k, hit = pick(x, y);
      if (!hit) return false;
      g.current = { hit, x, y, moved: false };
      return true;
    },
    onMoveShouldSetPanResponder: () => false,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderMove: (e, s) => {
      const L = live.current, G = g.current;
      if (!G) return;
      if (!G.moved) {
        if (Math.hypot(s.dx, s.dy) < 6) return;
        G.moved = true;
        begin(G);
      }
      step(G.x + s.dx / L.k - G.off[0], G.y + s.dy / L.k - G.off[1]);
    },
    onPanResponderRelease: () => {
      const G = g.current, L = live.current;
      g.current = null;
      if (G && !G.moved) { L.onPick && L.onPick(G.hit.id); return; }
      release();
    },
    onPanResponderTerminate: () => { g.current = null; release(); },
  })).current;

  // Sur le web : la page ne défile pas quand le doigt part d'un meuble ; ailleurs dans la pièce, elle défile normalement.
  const [el, setEl] = useState(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !on || !el || !el.addEventListener) return undefined;
    let hold = false;
    const start = (e) => {
      const t = e.touches && e.touches[0], b = el.getBoundingClientRect(), K = live.current.k;
      hold = !!(t && K && pick((t.clientX - b.left) / K, (t.clientY - b.top) / K));
    };
    const move = (e) => { if (hold && e.cancelable) e.preventDefault(); };
    const stop = () => { hold = false; };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', stop); el.addEventListener('touchcancel', stop);
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', stop); el.removeEventListener('touchcancel', stop); };
  }, [on, el]);

  return { drag, without, handlers: on ? responder.panHandlers : {}, ref: setEl, layer: { t1, t2, sc, lift } };
}

// Ce qu'on dessine pendant le glisser, au-dessus de la pièce : la grille, la future place, l'ombre, le meuble
// soulevé, puis ce qui est devant lui.
export function DragLayer({ drag, without, home, phase, w, h, layer }) {
  const { t1, t2, sc, lift } = layer;
  const id = drag.id, sp = specOf(id), isObj = drag.kind === 'on', drawn = drag.drawn || drag.from;
  const pieceXml = useMemo(() => {
    if (isObj) return null;
    const at = { ...without.at, [drawn]: id }, on2 = drag.ob ? { ...without.on, [drawn]: drag.ob } : without.on;
    return pieceSvg({ ...without, at, on: on2 }, phase, [drawn]);
  }, [drawn, without, phase]);
  // devant lui : ce qui est plus près de nous que sa case (recalculé par case, redessiné seulement si la liste change)
  const front = useMemo(() => { if (isObj) return []; const o = drawOrder({ ...without, at: { ...without.at, [drag.cell]: id } }); return o.slice(o.indexOf(drag.cell) + 1); }, [drag.cell, without]);
  const frontXml = useMemo(() => (front.length ? pieceSvg(without, phase, front) : null), [front.join(), phase, without]);
  const ghost = useMemo(() => (isObj ? null : drag.spot ? ghostSvg(drag.spot, sp, true) : ghostSvg(drag.cell, sp, false)), [drag.spot, drag.cell]);
  const shadow = useMemo(() => (isObj ? null : ghostSvg(drag.cell, sp, true).replace(/#F0D69A/g, '#0A0806').replace('fill-opacity="0.22"', 'fill-opacity="0.28"').replace(/stroke-width="2"/, 'stroke-width="0"')), [drag.cell]);
  const objXml = useMemo(() => (isObj ? itemSvg(id) : null), [id]);
  const full = { position: 'absolute', left: 0, top: 0, width: w, height: h };
  const up = { transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) }] };
  const k = w / WW;
  let target = null;
  if (isObj && drag.spot) { const o = objAt(anchors(home), drag.spot); target = { left: (o.x - 20 * o.s) * k, top: (o.y - 6 * o.s) * k, width: 40 * o.s * k, height: 12 * o.s * k }; }
  const move = { transform: [{ translateX: t1.x }, { translateY: t1.y }, { scale: sc }, { translateX: t2.x }, { translateY: t2.y }] };
  return (
    <>
      <View style={full} pointerEvents="none"><Svg xml={gridSvg()} width={w} height={h} /></View>
      {ghost ? <View style={full} pointerEvents="none"><Svg xml={ghost} width={w} height={h} /></View> : null}
      {shadow ? <View style={full} pointerEvents="none"><Svg xml={shadow} width={w} height={h} /></View> : null}
      {target ? <View pointerEvents="none" style={{ position: 'absolute', ...target, borderRadius: 99, borderWidth: 2, borderStyle: 'dashed', borderColor: '#F0D69A', backgroundColor: 'rgba(240,214,154,0.22)' }} /> : null}
      <Animated.View pointerEvents="none" style={[full, move]}>
        <Animated.View style={[full, up]}>
          {pieceXml ? <Svg xml={pieceXml} width={w} height={h} /> : null}
          {objXml ? <View style={{ position: 'absolute', left: (drag.o.x - 24 * drag.o.s) * k, top: (drag.o.y - 38 * drag.o.s) * k }}><Svg xml={objXml} width={48 * drag.o.s * k} height={42 * drag.o.s * k} /></View> : null}
        </Animated.View>
      </Animated.View>
      {frontXml ? <View style={full} pointerEvents="none"><Svg xml={frontXml} width={w} height={h} /></View> : null}
    </>
  );
}
