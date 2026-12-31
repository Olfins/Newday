// La pièce frappée (une feuille en creux) et la pluie de pièces qui tombe quand on en gagne.
// Les pièces sont argentées (chrome), sauf dans le design « Prestige » où elles sont en or.
// Dessin lofi : un disque plat aux bords peints, la tranche en croissant, un trait d'encre, aucun dégradé.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C } from '../theme';
import { announce, lastTouch, useReduceMotion } from '../motion';
import { arc } from '../anim';
import { Roll } from './fx';
import { INK, painted } from '../bonsai/lofi';
import { rainPlan } from './rainPlan.js';

// Teintes de la pièce : face, tranche, frappe en creux, reflet.
const GOLD = { face: '#D9B566', edge: '#A9822F', stamp: '#8E6A28', hi: '#F3DC9A' };
const CHROME = { face: '#C3C8CC', edge: '#8A9096', stamp: '#6E757C', hi: '#E8EBED' };
// Les formes ne changent jamais : calculées une fois.
// Un disque presque rond : un cercle à peine tremblé au pinceau.
const disc = (cx, cy, r, seed) => painted(Array.from({ length: 36 }, (_, i) => [cx + r * Math.cos((i / 36) * 2 * Math.PI), cy + r * Math.sin((i / 36) * 2 * Math.PI)]), { amp: 0.1, step: 4, seed });
const EDGE = disc(12.3, 12.3, 10.5, 'piece');
const FACE = disc(11.7, 11.7, 10.2, 'piece2');

export function Coin({ size = 18 }) {
  const k = C.coin === 'gold' ? GOLD : CHROME;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* la tranche, visible en bas à droite */}
      <Path d={EDGE} fill={k.edge} />
      <Path d={FACE} fill={k.face} />
      <Circle cx="11.7" cy="11.7" r="7.4" fill="none" stroke={k.stamp} strokeWidth="0.7" opacity="0.5" />
      {/* la feuille frappée en creux, et sa nervure */}
      <Path d="M7.8 15.6c0-4 2.6-6.6 7.6-7.2-.3 5-2.9 7.6-6.6 7.6-.4 0-.7-.1-1-.4z" fill={k.stamp} opacity="0.9" />
      <Path d="M8.4 15.4l4.6-4.6" stroke={k.hi} strokeWidth="0.9" strokeLinecap="round" />
      {/* reflet : un petit croissant en haut à gauche */}
      <Path d="M4.4 10.2 Q5.2 5.3 10 4.2 Q6.6 6.3 5.5 10.4 Z" fill={k.hi} opacity="0.6" />
      <Path d={EDGE} transform={`translate(${INK.dx * 0.5} ${INK.dy * 0.5})`} fill="none" stroke={INK.color} strokeWidth="0.6" opacity="0.6" strokeDasharray="40 2 22 2" />
    </Svg>
  );
}

// La même pièce en texte SVG, pour les calques dessinés à la main (les étiquettes des meubles à l'essai).
export function coinXml(size = 12) {
  const k = C.coin === 'gold' ? GOLD : CHROME;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block;flex-shrink:0" aria-hidden="true"><path d="${EDGE}" fill="${k.edge}"/><path d="${FACE}" fill="${k.face}"/>`
    + `<circle cx="11.7" cy="11.7" r="7.4" fill="none" stroke="${k.stamp}" stroke-width="0.7" opacity="0.5"/><path d="M7.8 15.6c0-4 2.6-6.6 7.6-7.2-.3 5-2.9 7.6-6.6 7.6-.4 0-.7-.1-1-.4z" fill="${k.stamp}" opacity="0.9"/>`
    + `<path d="M8.4 15.4l4.6-4.6" stroke="${k.hi}" stroke-width="0.9" stroke-linecap="round"/><path d="M4.4 10.2 Q5.2 5.3 10 4.2 Q6.6 6.3 5.5 10.4 Z" fill="${k.hi}" opacity="0.6"/></svg>`;
}

// Une pastille « 120 » avec une pièce. Quand le nombre change, il défile ; seen : même s'il a changé pendant qu'on était ailleurs (fx.js).
export function CoinPill({ n, style, textColor, bg, seen }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingLeft: 6, paddingRight: 10, borderRadius: 999, backgroundColor: bg || 'rgba(255,255,255,0.65)' }, style]}>
      <Coin size={16} />
      <Roll value={n} seen={seen} style={{ color: textColor || '#22302A', fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }} />
    </View>
  );
}

// Une pièce qui descend doucement en se balançant une fois (plus de retournement rapide).
function Falling({ x, delay, dur, h, size, sway, onDone }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: dur, delay, easing: Easing.out(Easing.quad), useNativeDriver: false }).start(onDone);
  }, []);
  return (
    <Animated.View style={{
      position: 'absolute', left: x, top: -size,
      opacity: v.interpolate({ inputRange: [0, 0.05, 0.8, 1], outputRange: [0, 1, 1, 0] }),
      transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, h] }) },
        { rotate: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', sway + 'deg', -sway * 0.4 + 'deg'] }) },
      ],
    }}>
      <Coin size={size} />
    </Animated.View>
  );
}

// Une pièce qui saute de la case touchée jusqu'à la pastille du gain, en arc de cercle.
function Hop({ path, delay }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 620, delay, easing: Easing.inOut(Easing.quad), useNativeDriver: false }).start(); }, []);
  const of = (outputRange, inputRange = path.at) => v.interpolate({ inputRange, outputRange });
  return (
    <Animated.View style={{ position: 'absolute', left: -9, top: -9, opacity: of([0, 1, 1, 0], [0, 0.08, 0.9, 1]),
      transform: [{ translateX: of(path.x) }, { translateY: of(path.y) }, { scale: of([0.6, 1.25, 0.8], [0, 0.5, 1]) }] }}>
      <Coin size={18} />
    </Animated.View>
  );
}

// Nombre de pluies depuis l'ouverture de l'app (chaque pluie a son propre tirage).
let rains = 0;

// amount : pièces gagnées ; label : pourquoi (« Habitude », « Tâche faite »…).
export function CoinRain({ amount, label, onDone }) {
  const { width, height } = useWindowDimensions();
  const pill = useRef(new Animated.Value(0)).current;
  const still = useReduceMotion();
  const coins = useMemo(() => rainPlan(amount, width, rains++), []);
  // Gagnées en touchant l'écran : trois pièces partent du doigt vers la pastille, du côté où il y a de la place.
  const hop = useMemo(() => { const p = lastTouch(); return p && arc(p, { x: width / 2 - 30, y: 90 }, p.x > width / 2 ? -1 : 1); }, []);
  useEffect(() => {
    // VoiceOver / TalkBack lit le gain, qui sinon ne se voit qu'à l'écran.
    announce('+' + amount + (label ? ', ' + label : ''));
    Animated.sequence([
      Animated.timing(pill, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      // la pastille reste jusqu'à ce que la dernière pièce soit tombée
      Animated.delay(Math.max(2200, Math.max(...coins.map((c) => c.delay + c.dur)) - 560)),
      Animated.timing(pill, { toValue: 0, duration: 300, useNativeDriver: false }),
    ]).start(() => onDone && onDone());
  }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 50, overflow: 'hidden' }}>
      {/* « Réduire les animations » activé : seule la pastille du gain s'affiche, sans pluie de pièces. */}
      {still ? null : coins.map((c) => <Falling key={c.id} {...c} h={height * 0.85} />)}
      {still || !hop ? null : [0, 1, 2].map((i) => <Hop key={'h' + i} path={hop} delay={i * 90} />)}
      <Animated.View style={{
        position: 'absolute', top: 70, alignSelf: 'center',
        opacity: pill, transform: [{ scale: pill.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.sheet, borderWidth: 1, borderColor: C.luxe ? C.accLine : 'rgba(255,255,255,0.14)', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}>
          <Coin size={22} />
          <Roll value={'+' + amount} from="+0" style={{ color: C.luxe ? C.hi : '#FFFFFF', fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] }} />
          {label ? <Text style={{ color: C.mu, fontSize: 14, fontWeight: '600' }}>{label}</Text> : null}
        </View>
      </Animated.View>
    </View>
  );
}
