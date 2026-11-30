// Animation du bonsaï pendant un pomodoro.
// - Temps de travail : des feuilles (ou des pétales, selon le feuillage) tombent doucement de l'arbre.
// - Pause : de petites lueurs montent du feuillage, le bonsaï se repose.
// C'est une couche posée par-dessus le dessin (Views animées), pour ne pas redessiner tout le SVG.
// Si le téléphone demande de réduire les animations, rien ne bouge.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import { C } from '../theme';
import { artBox, canopyBox, leafColors, TreeArt } from './Bonsai';

const native = Platform.OS !== 'web';

// Petit générateur stable : les mêmes positions à chaque rendu.
const rnd = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function useReduceMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    let alive = true;
    try {
      const p = AccessibilityInfo.isReduceMotionEnabled && AccessibilityInfo.isReduceMotionEnabled();
      if (p && p.then) p.then((v) => alive && setR(!!v)).catch(() => {});
    } catch (e) {}
    let sub;
    try { sub = AccessibilityInfo.addEventListener && AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setR(!!v)); } catch (e) {}
    return () => { alive = false; try { sub && sub.remove && sub.remove(); } catch (e) {} };
  }, []);
  return r;
}

function Particle({ i, mode, start, fall, color, scale }) {
  const v = useRef(new Animated.Value(0)).current;
  const work = mode === 'work';
  const dur = (work ? 5200 : 3200) + rnd(i, 3) * (work ? 3200 : 1600);
  const delay = rnd(i, 4) * (work ? 5000 : 2600);
  useEffect(() => {
    v.setValue(0);
    const a = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: dur, easing: work ? Easing.linear : Easing.out(Easing.quad), useNativeDriver: native }),
    ]));
    a.start();
    return () => a.stop();
  }, [mode]);

  if (work) {
    const drift = (6 + rnd(i, 5) * 10) * scale * (rnd(i, 6) > 0.5 ? 1 : -1);
    const spin = rnd(i, 7) > 0.5 ? 1 : -1;
    const w = (5 + rnd(i, 8) * 3) * scale, h = w * 0.55;
    return (
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', left: start.x - w / 2, top: start.y - h / 2, width: w, height: h,
        backgroundColor: color, borderTopLeftRadius: w, borderBottomRightRadius: w, borderTopRightRadius: 1, borderBottomLeftRadius: 1,
        opacity: v.interpolate({ inputRange: [0, 0.08, 0.8, 1], outputRange: [0, 1, 0.9, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, fall] }) },
          { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, drift, drift * 0.2, -drift * 0.6, drift * 0.4] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', spin * (200 + rnd(i, 9) * 200) + 'deg'] }) },
        ],
      }} />
    );
  }
  const s = (2.6 + rnd(i, 8) * 2) * scale;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: start.x - s / 2, top: start.y - s / 2, width: s, height: s, borderRadius: s,
      backgroundColor: '#FFE3A0',
      shadowColor: '#FFD27A', shadowOpacity: 0.9, shadowRadius: 4 * scale, shadowOffset: { width: 0, height: 0 },
      opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.95, 0] }),
      transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -(18 + rnd(i, 10) * 18) * scale] }) },
        { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (rnd(i, 11) - 0.5) * 10 * scale, (rnd(i, 12) - 0.5) * 6 * scale] }) },
        { scale: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.4, 1, 0.6] }) },
      ],
    }} />
  );
}

// vb : le viewBox du dessin en dessous ({ x, y, w }) ; box : la zone du feuillage, dans les mêmes unités ;
// yEnd : où les feuilles finissent leur chute. colors : couleurs des feuilles qui tombent.
export function PomoAnim({ mode, vb, box, yEnd, colors, n = 9 }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const scale = width / vb.w;
  const parts = useMemo(() => [...Array(n)].map((_, i) => ({
    x: box.x0 + rnd(i, 1) * (box.x1 - box.x0),
    y: box.y0 + rnd(i, 2) * (box.y1 - box.y0),
  })), [n, box.x0, box.x1, box.y0, box.y1]);
  if (!mode || reduce) return null;
  return (
    <View pointerEvents="none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {width ? parts.map((p, i) => (
        <Particle key={mode + i} i={i} mode={mode} scale={scale}
          start={{ x: (p.x - vb.x) * scale, y: (p.y - vb.y) * scale }}
          fall={Math.max(10, (yEnd - p.y) * scale)}
          color={colors[i % colors.length]} />
      )) : null}
    </View>
  );
}

// Le bonsaï seul, animé, dans la carte du pomodoro (on le voit même en bas de l'écran).
export function PomoScene({ g, health, setup, pomo, bud, size = 150 }) {
  const { H, W } = artBox(g, setup.stand, setup.deco, bud);
  const b = canopyBox(g, setup.stand);
  const col = leafColors(setup.leaf, health);
  return (
    <View style={{ width: size, marginTop: 8 }}>
      <TreeArt g={g} health={health} pot={setup.pot} stand={setup.stand} leaf={setup.leaf} deco={setup.deco} bud={bud} size={size} dark={C.dark} />
      <PomoAnim mode={pomo} vb={{ x: -W / 2, y: -H, w: W }} box={b} yEnd={0} colors={[col.petals, col.light, col.main]} n={7} />
    </View>
  );
}
