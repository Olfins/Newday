// Les petites animations de l'interface : l'anneau qui devient une coche, l'écrasement, le compteur à rouleaux, le texte et
// l'icône qui se transforment, les cartes qui arrivent, la lueur du contour, la fenêtre « génie ». Les calculs : src/anim.js.
// Au repos, chacune rend exactement le dessin fixe (rien de plus à l'écran) ; avec « Réduire les animations », elle ne joue pas.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { SQUASH, genie, perimeter, riseDelay, rollPlan } from '../anim';
import { isCalm, lastTouch } from '../motion';
import { CheckIcon } from './icons';
import { mat } from '../univers/matieres';

const ND = Platform.OS !== 'web'; // (le web n'a pas de pilote natif ; sur téléphone, les déplacements passent par lui)
const ACircle = Animated.createAnimatedComponent(Circle), APath = Animated.createAnimatedComponent(Path), ARect = Animated.createAnimatedComponent(Rect);
const of = (v, inputRange, outputRange) => v.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

// Joue une fois, de 0 à 1, quand key change (et que when(avant, après) le veut). Rend { on, v, was } : was, la valeur d'avant.
function usePlay(key, dur, { when, easing = Easing.linear, native = ND } = {}) {
  const [p, setP] = useState({ key, was: key, n: 0, on: false });
  let now = p;
  if (key !== p.key) { now = { key, was: p.key, n: p.n + 1, on: !isCalm() && (!when || when(p.key, key)) }; setP(now); }
  const v = useMemo(() => new Animated.Value(0), [now.n]);
  useEffect(() => {
    if (!now.on) return undefined;
    const a = Animated.timing(v, { toValue: 1, duration: dur, easing, useNativeDriver: native });
    a.start(({ finished }) => { if (finished) setP((x) => (x.n === now.n ? { ...x, on: false } : x)); });
    return () => a.stop();
  }, [now.n]);
  return { on: now.on, v, was: now.was };
}

const squash = (v) => [{ scaleX: of(v, SQUASH.at, SQUASH.x) }, { scaleY: of(v, SQUASH.at, SQUASH.y) }];

// ---------- L'anneau qui devient une coche ----------
// On coche : un trait fait le tour de l'anneau, le rond se remplit en s'écrasant un peu, la coche se dessine. On décoche : tout de suite.
// under : ce qui se pose sous la coche (le métal du design Chrome). scope : le jour montré (en changer n'anime rien).
export function Tick({ scope, ...p }) { return <TickIn key={scope} {...p} />; }
function TickIn({ on, size, ring = C.ring, fill = C.pri, off = 'transparent', color = C.onPri, width = 3, border = 1.4, k = 0.6, under }) {
  const { on: play, v } = usePlay(!!on, 460, { when: (a, b) => b, native: false });
  const box = { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: border };
  if (!play) return (
    <View style={[box, { backgroundColor: on ? fill : off, borderColor: on ? fill : ring }]}>
      {on ? under : null}
      {on ? <CheckIcon size={size * k} color={color} width={width} /> : null}
    </View>
  );
  const r = (size - border) / 2, L = 2 * Math.PI * r, s = size * k;
  const pop = v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0, 1] });
  return (
    <Animated.View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: squash(pop) }}>
      <View style={[box, { position: 'absolute', left: 0, top: 0, backgroundColor: off, borderColor: ring }]} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: fill, transform: [{ scale: of(v, [0, 0.3, 0.55], [0, 0, 1]) }] }}>{under}</Animated.View>
      <Svg width={size} height={size} style={{ position: 'absolute', left: 0, top: 0, transform: [{ rotate: '-90deg' }] }}>
        <ACircle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={fill} strokeWidth={border + 0.8} strokeLinecap="round"
          strokeDasharray={[L, L]} strokeDashoffset={of(v, [0, 0.42], [L, 0])} />
      </Svg>
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <APath d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={[20, 20]} strokeDashoffset={of(v, [0.48, 0.85], [20, 0])} strokeOpacity={of(v, [0.46, 0.5], [0, 1])} />
      </Svg>
    </Animated.View>
  );
}

// ---------- Écraser puis étirer ----------
// Ce qu'on vient de choisir (un onglet, une humeur) s'écrase puis reprend sa forme.
export function Pop({ on, style, children }) {
  const { on: play, v } = usePlay(!!on, 380, { when: (a, b) => b });
  return <Animated.View style={[style, play ? { transform: squash(v) } : null]}>{children}</Animated.View>;
}

// ---------- Le compteur à rouleaux ----------
// Les chiffres qui changent défilent, ceux de droite d'abord. seen : un nom, pour repartir du dernier nombre vu sous ce nom,
// même après avoir changé d'onglet. from : le nombre de départ, la première fois.
const memo = {};
export function Roll({ value, style, seen, from }) {
  const to = String(value);
  const [p, setP] = useState(() => { const a = seen && memo[seen] != null ? memo[seen] : from != null ? String(from) : to; return { to, plan: isCalm() ? null : rollPlan(a, to), n: 0 }; });
  let now = p;
  if (to !== p.to) { now = { to, plan: isCalm() ? null : rollPlan(p.to, to), n: p.n + 1 }; setP(now); }
  useEffect(() => { if (seen) memo[seen] = to; }, [seen, to]);
  const v = useMemo(() => new Animated.Value(0), [now.n]);
  useEffect(() => {
    if (!now.plan) return undefined;
    const a = Animated.timing(v, { toValue: 1, duration: 720, easing: Easing.linear, useNativeDriver: ND });
    a.start(({ finished }) => { if (finished) setP((x) => (x.n === now.n ? { ...x, plan: null } : x)); });
    return () => a.stop();
  }, [now.n]);
  if (!now.plan) return <Text style={style}>{to}</Text>;
  const lh = Math.round((StyleSheet.flatten(style).fontSize || 14) * 1.21), tx = [style, { lineHeight: lh, height: lh }];
  let late = now.plan.filter((x) => x.reel).length;
  return (
    <View accessible accessibilityLabel={to} style={{ flexDirection: 'row', height: lh }}>
      {now.plan.map((x, i) => {
        if (!x.reel) return <Text key={i} style={[tx, Platform.OS === 'web' && { whiteSpace: 'pre' }]}>{x.c}</Text>;
        const d = --late * 0.12, list = x.up ? x.reel : [...x.reel].reverse(), far = -(list.length - 1) * lh;
        const e = v.interpolate({ inputRange: [d, d + (1 - d) * 0.35, d + (1 - d) * 0.7, 1], outputRange: x.up ? [0, far * 0.7, far * 0.96, far] : [far, far * 0.3, far * 0.04, 0], extrapolate: 'clamp' });
        return (
          <View key={i} style={{ height: lh, overflow: 'hidden' }}>
            <Animated.View style={{ transform: [{ translateY: e }] }}>
              {list.map((c, j) => <Text key={j} style={[tx, { textAlign: 'center' }]}>{c || ' '}</Text>)}
            </Animated.View>
          </View>
        );
      })}
    </View>
  );
}

// ---------- Le texte et l'icône qui se transforment ----------
// L'ancien texte se brouille en montant, le nouveau se précise à sa place. children : le texte ; align : comment il est placé.
export function Morph({ children, style, align = 'left', ...rest }) {
  const text = Array.isArray(children) ? children.join('') : children;
  const { on, v, was } = usePlay(text, 260, { easing: Easing.out(Easing.quad) });
  if (!on) return <Text {...rest} style={style}>{text}</Text>;
  const blur = (a) => (Platform.OS === 'web' ? { filter: a } : null);
  return (
    <View>
      <Animated.Text {...rest} style={[style, { opacity: of(v, [0.2, 1], [0, 1]), transform: [{ translateY: of(v, [0, 1], [6, 0]) }] }, blur(of(v, [0.2, 1], ['blur(4px)', 'blur(0px)']))]}>{text}</Animated.Text>
      <Animated.Text aria-hidden {...rest} accessibilityRole={undefined} style={[style, { position: 'absolute', left: -40, right: -40, top: 0, textAlign: align, opacity: of(v, [0, 0.6], [1, 0]), transform: [{ translateY: of(v, [0, 1], [0, -6]) }] }, { paddingHorizontal: 40 }, blur(of(v, [0, 0.6], ['blur(0px)', 'blur(4px)']))]}>{was}</Animated.Text>
    </View>
  );
}

// L'ancienne icône rétrécit en tournant, la nouvelle prend sa place. id : ce qui dit laquelle est montrée.
export function Swap({ id, children }) {
  const { on, v } = usePlay(id, 300);
  const cur = useRef({ id, node: children }), old = useRef(null);
  if (cur.current.id !== id) old.current = cur.current.node;
  cur.current = { id, node: children };
  if (!on) return children;
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ opacity: of(v, [0.3, 0.7], [0, 1]), transform: [{ scale: of(v, [0.3, 0.8, 1], [0.3, 1.12, 1]) }, { rotate: of(v, [0.3, 1], ['-60deg', '0deg']) }] }}>{children}</Animated.View>
      <Animated.View aria-hidden pointerEvents="none" style={{ position: 'absolute', opacity: of(v, [0, 0.5], [1, 0]), transform: [{ scale: of(v, [0, 0.5], [1, 0.3]) }, { rotate: of(v, [0, 0.5], ['0deg', '60deg']) }] }}>{old.current}</Animated.View>
    </View>
  );
}

// ---------- Les cartes qui arrivent l'une après l'autre ----------
// Une seule fois par onglet et par lancement : la dixième fois, on veut voir l'écran, pas le regarder arriver.
const opened = new Set(['day']);
let start = null;
export function openScreen(id) { start = opened.has(id) ? 0 : null; opened.add(id); }
export function Rise({ i = 0, style, children }) {
  const [on, setOn] = useState(() => { if (start == null) start = Date.now(); return !isCalm() && Date.now() - start < 300; });
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return undefined;
    const a = Animated.timing(v, { toValue: 1, duration: 340, delay: riseDelay(i), easing: Easing.out(Easing.cubic), useNativeDriver: ND });
    a.start(({ finished }) => { if (finished) setOn(false); });
    return () => a.stop();
  }, []);
  return <Animated.View style={[style, on ? { opacity: v, transform: [{ translateY: of(v, [0, 1], [18, 0]) }] } : null]}>{children}</Animated.View>;
}

// ---------- La lueur du contour ----------
// Un trait de lumière fait une fois le tour de la carte quand on (toutes les habitudes du jour sont faites) devient vrai.
export function EdgeGlow({ on, radius = C.radius }) {
  const { on: play, v } = usePlay(!!on, 1700, { when: (a, b) => b, easing: Easing.inOut(Easing.quad), native: false });
  const [box, setBox] = useState(null);
  const L = box ? perimeter(box.width - 2, box.height - 2, radius) : 0, seg = L * 0.22;
  return (
    <View pointerEvents="none" aria-hidden onLayout={(e) => setBox(e.nativeEvent.layout)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {play && box ? (
        <Svg width={box.width} height={box.height}>
          {[[14, 0.12], [7, 0.25], [2, 1]].map(([w, o]) => (
            <ARect key={w} x={1} y={1} width={box.width - 2} height={box.height - 2} rx={radius} ry={radius} fill="none" stroke={C.hi || C.acc} strokeWidth={w} strokeLinecap="round"
              strokeDasharray={[seg, L - seg]} strokeDashoffset={of(v, [0, 1], [seg, seg - L])} strokeOpacity={of(v, [0, 0.12, 0.8, 1], [0, o, o, 0])} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

// ---------- La fenêtre « génie » ----------
// Une fenêtre posée en bas de l'écran, qui sort de l'endroit touché (à défaut, du bouton + en haut à droite) et y retourne.
// Le contenu garde sa place dans la mise en page : seul le dessin se déforme, on peut donc écrire dès l'ouverture.
export function GenieSheet({ visible, onClose, label, bottom, children }) {
  const insets = useSafeAreaInsets(), win = useWindowDimensions();
  const [shown, setShown] = useState(visible), [box, setBox] = useState(null);
  const v = useRef(new Animated.Value(0)).current, from = useRef(null), ready = !!box;
  if (visible && !shown) setShown(true);
  if (visible && !from.current) from.current = lastTouch() || { x: win.width - 36, y: insets.top + 38 };
  useEffect(() => {
    if (!shown || (visible && !ready)) return undefined;
    const end = () => { if (!visible) { from.current = null; setShown(false); setBox(null); v.setValue(0); } };
    if (isCalm()) { v.setValue(visible ? 1 : 0); end(); return undefined; }
    const a = Animated.timing(v, { toValue: visible ? 1 : 0, duration: visible ? 380 : 260, easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.quad), useNativeDriver: ND });
    a.start(({ finished }) => { if (finished) end(); });
    return () => a.stop();
  }, [visible, shown, ready]);
  const g = box && from.current ? genie(from.current, box) : null;
  const move = g ? { opacity: of(v, [0, 0.12], [0, 1]), transform: [{ translateX: of(v, g.at, g.x) }, { translateY: of(v, g.at, g.y) }, { scaleX: of(v, g.at, g.sx) }, { scaleY: of(v, g.at, g.sy) }] } : { opacity: 0 };
  return (
    <Modal visible={shown} transparent aria-label={label} animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView pointerEvents={visible ? 'auto' : 'none'} behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top + 12, overflow: 'hidden' }}>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', opacity: v }}>
          <Pressable onPress={onClose} accessibilityLabel={t('Fermer')} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View onLayout={(e) => setBox(e.nativeEvent.layout)} style={[{
          ...(C.univers ? mat('noyer', 'linear-gradient(rgba(255,232,196,0.05),rgba(0,0,0,0.16))') : { backgroundColor: C.card }), borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: C.accLine,
          padding: 20, paddingBottom: bottom, width: '100%', maxWidth: 560, maxHeight: '100%', alignSelf: 'center', // (petit écran : c'est le milieu qui défile)
        }, move]}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginBottom: 14 }} />
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
