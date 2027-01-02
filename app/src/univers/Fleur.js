// La fleur de vitrail d'un jour de la semaine : un pétale par habitude active ce jour-là (vitrail.js). Dorée, verte, ou seulement dessinée
// pour un jour à venir. Un jour off montre une lune, et un jour où tout est en vacances un parasol : ce ne sont pas des échecs.
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { flowerOf, petalPath } from './vitrail';
import { Ic } from './Icones';
import { web } from './kit';

export default React.memo(function Fleur({ kind, n, done, size = 62 }) {
  const { petals, lit, full } = flowerOf(n, done), next = kind === 'next', rest = kind === 'off' || kind === 'away', quiet = rest || kind === 'none';
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }, full && !quiet && !next && web && { boxShadow: '0 0 16px rgba(242,178,62,0.42)' }]}>
      <Svg width={size} height={size} viewBox="-31.5 -31.5 63 63">
        <Defs><RadialGradient id="nd-or" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="31"><Stop offset="0.2" stopColor="#F0B54C" /><Stop offset="0.72" stopColor="#F9D684" /><Stop offset="1" stopColor="#F0B851" /></RadialGradient></Defs>
        <Circle r="31.5" fill={rest ? '#1C2A22' : '#0C0A08'} />
        {quiet ? <Circle r="28" fill="none" stroke={rest ? '#5E7A66' : '#6B553E'} strokeWidth="1.2" strokeDasharray={rest ? undefined : '3 4'} /> : Array.from({ length: petals }, (_, i) => (
          <Path key={i} d={petalPath(i, petals)} fill={next ? 'none' : i < lit ? 'url(#nd-or)' : '#34493A'} stroke={next ? '#8A6A4C' : 'none'} strokeWidth="1.4" />
        ))}
        {quiet || petals === 1 ? null : <Circle r="5" fill={full && !next ? '#FFF0C4' : '#1D2A20'} />}
      </Svg>
      {rest ? <View style={{ position: 'absolute' }}><Ic n={kind === 'off' ? 'bed' : 'away'} size={size * 0.44} color="#B9CDB6" /></View> : null}
    </View>
  );
});
