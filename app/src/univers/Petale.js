// Une habitude du jour : un pétale de vitrail, son icône et son nom. Cocher l'allume en or, avec un petit ressort ; décocher l'éteint.
// Les deux verres sont l'un sur l'autre : la lumière monte sans rien redessiner.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { Pop } from '../components/fx';
import { isCalm } from '../motion';
import { Ic } from './Icones';
import { web } from './kit';

export const PETALE = 'M0 -40 C15 -32 27 -18 27 2 C27 21 16 34 0 34 C-16 34 -27 21 -27 2 C-27 -18 -15 -32 0 -40Z', LEAD = '#0C0A08';
const GLASS = { on: ['#F3C05B', '#DD9A3C'], off: ['#3D5541', '#33483A'], rest: ['#2C2723', '#26211D'] };
const Glass = React.memo(function Glass({ k, w, h }) {
  const [a, b] = GLASS[k], lit = k === 'on', id = 'ptl-' + k;
  return (
    <Svg width={w} height={h} viewBox="-30 -43 60 80">
      <Defs><ClipPath id={id}><Path d={PETALE} /></ClipPath><RadialGradient id={id + 'm'}><Stop offset="0" stopColor="#FFE9AE" /><Stop offset="1" stopColor="#EFB548" /></RadialGradient></Defs>
      <G clipPath={`url(#${id})`}><Path d="M0 -42L-30 -42V2H0Z" fill={a} /><Path d="M0 -42H30V2H0Z" fill={b} /><Path d="M-30 2H0V36H-30Z" fill={b} /><Path d="M30 2H0V36H30Z" fill={a} /><Path d="M0 -40V36" stroke={LEAD} strokeWidth="2" /></G>
      <Circle cy="2" r="19" fill={lit ? `url(#${id}m)` : '#1D1613'} stroke={LEAD} strokeWidth="2" />
      <Path d={PETALE} fill="none" stroke={k === 'rest' ? '#5A4636' : LEAD} strokeWidth={k === 'rest' ? 1.6 : 3} strokeDasharray={k === 'rest' ? '4 4' : undefined} />
    </Svg>
  );
});
// icon : son icône (Icones.js) ; rest : en vacances ce jour-là (et pas cochée) ; w : la largeur de sa case.
export default React.memo(function Petale({ name, icon, on, rest, w, onPress, disabled, note }) {
  const pw = Math.min(64, w - 8), ph = pw * (80 / 60), ease = web && !isCalm() ? { transitionProperty: 'opacity', transitionDuration: '0.32s' } : null, over = { position: 'absolute', left: 0, top: 0 };
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: !!disabled }} accessibilityLabel={rest ? t('{x}, en vacances', { x: name }) : name}
      style={({ pressed }) => ({ width: w, alignItems: 'center', opacity: pressed ? 0.75 : 1 })}>
      <Pop on={on} style={{ width: pw, height: ph }}>
        {rest ? <Glass k="rest" w={pw} h={ph} /> : <>
          <Glass k="off" w={pw} h={ph} />
          <View style={[over, { opacity: on ? 1 : 0 }, ease, web && { filter: 'drop-shadow(0 0 8px rgba(242,178,62,0.5))' }]}><Glass k="on" w={pw} h={ph} /></View>
        </>}
        <View style={[over, { width: pw, height: ph, alignItems: 'center', paddingTop: ph * (45 / 80) - pw * 0.215 }]}><Ic n={rest ? 'away' : icon} size={Math.round(pw * 0.43)} w={1.7} color={on ? '#3A210B' : rest ? '#B79D7C' : C.mu} /></View>
      </Pop>
      <Text numberOfLines={2} style={[{ marginTop: 5, width: '100%', paddingHorizontal: 1, textAlign: 'center', fontSize: 14.5, lineHeight: 17.5, color: on ? C.ti : C.mu }, web && { overflowWrap: 'anywhere', hyphens: 'auto' }]}>{name}</Text>
      {note ? <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 15, color: C.mu }}>{note}</Text> : null}
    </Pressable>
  );
});
