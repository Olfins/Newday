// Le chat vivant, posé dans la pièce : il respire, cligne des yeux, marche sur le tapis, boit son café,
// s'étire, dort (avec ses « z »), et saute de joie quand on le caresse. Tout est léger : chaque image du
// chat est dessinée une fois, puis seulement montrée ou cachée ; les mouvements passent par Animated.
// « Réduire les animations » : il reste immobile, dans la bonne pose.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import Cat from './CatFlat';
import { tallOf } from './draw';
import { useReduceMotion } from '../motion';

const native = Platform.OS !== 'web';
const BW = 152, BH = 196, FEET = 186; // la boîte du chat (draw.js BOX) et la ligne de ses pieds
const HIGH = { sleep: 62, sit: 146, front: 168, walk: 164 };

// Une valeur qui va de 0 à 1 en boucle.
function useLoop(ms, on, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) { v.setValue(0); return undefined; }
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: native })]));
    a.start();
    return () => a.stop();
  }, [on]);
  return v;
}

// act : voir routine.js (pose, cup, wave, do, to) ; px(x) : abscisse à l'écran d'un point du sol à cette profondeur ;
// at : [gauche, haut] de la boîte du chat à l'écran ; s : taille ; say, room : la bulle et la largeur de la pièce.
// walk : { moving, left, side } — sa marche vient d'ailleurs (catSim.js : la pièce le déplace ; side : debout, de profil) ; noBubble : la bulle est dessinée ailleurs.
export default function Life({ look, state, act, at, s, px, still, say, room, pets = 0, onPet, petLabel, walk: walkProp, noBubble }) {
  const calm = useReduceMotion() || still, live = !calm;
  const [blink, setBlink] = useState(false);
  const [flick, setFlick] = useState(false); // un petit coup de queue
  const [walkSt, setWalk] = useState({ moving: false, left: false, frame: 0 });
  const [stepF, setStepF] = useState(0); // le pas, quand sa marche vient d'ailleurs
  const walk = walkProp ? { moving: !!walkProp.moving, left: !!walkProp.left, frame: stepF } : walkSt, side = !!walkProp && !!walkProp.side && !walk.moving, face = !walk.moving && !side;
  const tx = useRef(new Animated.Value(0)).current, hop = useRef(new Animated.Value(0)).current, heart = useRef(new Animated.Value(0)).current;
  const breathe = useLoop(act.pose === 'sleep' ? 4200 : 3200, live);
  const steam = useLoop(2600, live && act.cup);
  const zz = useLoop(3600, live && act.pose === 'sleep');
  const stretch = useRef(new Animated.Value(0)).current;
  const W = BW * s, H = BH * s, top = (FEET - HIGH[act.pose] * tallOf(state.stage, act.pose)) * s;
  const walking = act.do === 'walk' && live && !walkProp;
  useEffect(() => {
    if (!walkProp || !walkProp.moving || !live) return undefined;
    const id = setInterval(() => setStepF((f) => 1 - f), 260);
    return () => clearInterval(id);
  }, [walkProp && walkProp.moving, live]);

  // Cligner des yeux, de temps en temps.
  useEffect(() => {
    if (!live || act.pose === 'sleep') return undefined;
    let t1, t2, gone = false;
    const next = () => { t1 = setTimeout(() => { if (gone) return; setBlink(true); t2 = setTimeout(() => { setBlink(false); next(); }, 150); }, 2600 + Math.random() * 3600); };
    next();
    return () => { gone = true; clearTimeout(t1); clearTimeout(t2); };
  }, [live, act.pose]);

  // Un coup de queue, de temps en temps (pas en dormant ni en marchant).
  useEffect(() => {
    if (!live || act.pose === 'sleep') return undefined;
    let t1, t2, gone = false;
    const next = () => { t1 = setTimeout(() => { if (gone) return; setFlick(true); t2 = setTimeout(() => { setFlick(false); next(); }, 320); }, 3800 + Math.random() * 4200); };
    next();
    return () => { gone = true; clearTimeout(t1); clearTimeout(t2); };
  }, [live, act.pose]);

  // S'étirer au réveil : un grand étirement toutes les sept secondes, les yeux fermés.
  useEffect(() => {
    if (!live || act.do !== 'stretch') return undefined;
    const a = Animated.loop(Animated.sequence([
      Animated.delay(4000),
      Animated.timing(stretch, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      Animated.delay(700),
      Animated.timing(stretch, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
    ]));
    a.start();
    const id = stretch.addListener(({ value }) => setBlink(value > 0.5));
    return () => { a.stop(); stretch.removeListener(id); };
  }, [live, act.do]);

  // Marcher : une pause, un aller sur le tapis, une pause, un retour.
  useEffect(() => {
    tx.setValue(0);
    if (!walking) { setWalk({ moving: false, left: false, frame: 0 }); return undefined; }
    const d = px(act.to) - px(act.x);
    let gone = false, tick;
    const go = (to, left) => new Promise((ok) => {
      setWalk((w) => ({ ...w, moving: true, left }));
      tick = setInterval(() => setWalk((w) => ({ ...w, frame: 1 - w.frame })), 280);
      Animated.timing(tx, { toValue: to, duration: Math.abs(d) * 26 + 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: native }).start(() => { clearInterval(tick); setWalk((w) => ({ ...w, moving: false })); ok(); });
    });
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    (async () => { while (!gone) { await wait(2800); if (gone) break; await go(d, false); await wait(2600); if (gone) break; await go(0, true); } })();
    return () => { gone = true; clearInterval(tick); tx.stopAnimation(); };
  }, [walking, act.x, act.to, Math.round(px(1))]);

  // Une caresse : un petit saut et un cœur.
  useEffect(() => {
    if (!pets || calm) return;
    hop.setValue(0); heart.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: native }),
        Animated.timing(hop, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver: native }),
      ]),
      Animated.timing(heart, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    ]).start();
  }, [pets]);

  const pose = walk.moving ? 'walk' : act.pose === 'walk' ? 'front' : act.pose;
  const base = { ...state, pose: act.pose === 'walk' ? 'front' : act.pose, cup: !!act.cup, wave: !!(act.wave || state.wave) && act.pose !== 'sleep' };
  const layer = (st, on, key) => (
    <View key={key} style={{ position: 'absolute', left: 0, top: 0, opacity: on ? 1 : 0 }}><Cat look={look} state={st} size={H} view="full" real /></View>
  );
  const sx = stretch.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  const slump = state.mood === 'low' ? 0.975 : 1; // las, il se tasse un peu
  const sy = Animated.add(breathe.interpolate({ inputRange: [0, 0.5, 1], outputRange: [slump, slump * (act.pose === 'sleep' ? 1.04 : 1.018), slump] }), stretch.interpolate({ inputRange: [0, 1], outputRange: [0, -0.08] }));
  const lift = hop.interpolate({ inputRange: [0, 1], outputRange: [0, -Math.max(8, 30 * s)] });

  // La bulle : au-dessus de sa tête, ou à côté s'il est tout en haut de la pièce.
  const headY = at[1] + top, centre = at[0] + W / 2, high = headY < 62, leftSide = centre < room / 2;
  const bubbleW = room * 0.62, off = leftSide ? Math.max(8 - at[0], W / 2 - 42) : Math.max(8 - (room - at[0] - W), W / 2 - 42);
  const tail = Math.max(6, Math.min(bubbleW - 20, W / 2 - off - 5.5));
  const bubble = say ? (
    <View pointerEvents="none" style={{
      position: 'absolute', width: bubbleW, alignItems: leftSide ? 'flex-start' : 'flex-end',
      ...(high ? { top: 6 - at[1] } : { bottom: H - top + 9 }),
      ...(high ? (leftSide ? { left: W * 0.8 } : { right: W * 0.8 }) : leftSide ? { left: off } : { right: off }),
    }}>
      <View style={{ maxWidth: bubbleW }}>
        {high ? null : <View style={{ position: 'absolute', bottom: -4, [leftSide ? 'left' : 'right']: tail, width: 11, height: 11, backgroundColor: '#F6EEDC', transform: [{ rotate: '45deg' }] }} />}
        <View style={{ backgroundColor: '#F6EEDC', borderRadius: 14, paddingVertical: 7, paddingHorizontal: 11 }}>
          <Text style={{ color: '#2A2320', fontSize: 14, lineHeight: 19 }}>{say}</Text>
        </View>
      </View>
    </View>
  ) : null;

  return (
    <Animated.View style={{ position: 'absolute', left: at[0], top: at[1], width: W, height: H, transform: [{ translateX: tx }, { translateY: lift }] }}>
      <Animated.View pointerEvents="none" style={{ width: W, height: H, transformOrigin: 'bottom', transform: [{ scaleX: walk.left ? -1 : 1 }, { scaleX: sx }, { scaleY: sy }] }}>
        {walking || walkProp
          ? [layer(base, face && !blink && !flick, 'f'), layer({ ...base, blink: true }, face && blink, 'b'), layer({ ...base, flick: 1 }, face && flick && !blink, 'k'),
            layer({ ...state, pose: 'walk', step: 0 }, side || (walk.moving && walk.frame === 0), 'w0'), layer({ ...state, pose: 'walk', step: 0.5 }, walk.moving && walk.frame === 1, 'w1')]
          : [layer(base, !blink && !(flick && live), 'f'), live && pose !== 'sleep' ? layer({ ...base, blink: true }, blink, 'b') : null, live && pose !== 'sleep' ? layer({ ...base, flick: 1 }, flick && !blink, 'k') : null]}
      </Animated.View>
      {act.cup && live ? [0, 1].map((i) => {
        const v = Animated.modulo(Animated.add(steam, i * 0.5), 1);
        return <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: W / 2 + 15 * s, top: (FEET - 84) * s, width: Math.max(4, 11 * s), height: Math.max(4, 11 * s), borderRadius: 9, backgroundColor: '#FFFFFF',
          opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.55, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -Math.max(14, 40 * s)] }) }, { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 3 - i * 6, 0] }) }] }} />;
      }) : null}
      {act.pose === 'sleep' && live ? [0, 1, 2].map((i) => {
        const v = Animated.modulo(Animated.add(zz, i / 3), 1);
        return <Animated.Text key={i} pointerEvents="none" style={{ position: 'absolute', left: W * 0.62, top: top - 4, color: '#F0E6CC', fontWeight: '700', fontSize: 9 + i * 2,
          opacity: v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.9, 0.6, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -30] }) }, { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) }] }}>z</Animated.Text>;
      }) : null}
      {pets && !calm ? (
        <Animated.Text pointerEvents="none" style={{ position: 'absolute', left: W * 0.72, top: top + 6, fontSize: 18, color: '#E36B7E',
          opacity: heart.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: heart.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }}>♥</Animated.Text>
      ) : null}
      {noBubble ? null : bubble}
      {onPet ? <Pressable onPress={onPet} accessibilityRole="button" accessibilityLabel={petLabel}
        style={{ position: 'absolute', left: W * 0.18, top: Math.min(top, H - 44), width: W * 0.64, height: Math.max(44, H - top) }} /> : null}
    </Animated.View>
  );
}
