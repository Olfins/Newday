// Petites icônes dessinées en traits (pas d'images).
import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Path, Rect, Circle, Line, Ellipse } from 'react-native-svg';
import { C } from '../theme';
import { CAT_LOGO } from './logo';

const base = (size, color) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
  stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
});

// Icônes des onglets, esprit fournitures de bureau.
// Aujourd'hui : la tasse de café du matin.
export const HomeIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><Path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" />
    <Path d="M8 3.5c-.8 1 .8 1.8 0 3M12 3.5c-.8 1 .8 1.8 0 3" />
  </Svg>
);
// Semaine : un carnet à spirale.
export const WeekIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Rect x="6" y="3" width="14" height="18" rx="2" />
    <Line x1="3.5" y1="7" x2="7.5" y2="7" /><Line x1="3.5" y1="12" x2="7.5" y2="12" /><Line x1="3.5" y1="17" x2="7.5" y2="17" />
    <Line x1="10.5" y1="8" x2="16.5" y2="8" /><Line x1="10.5" y1="12" x2="15" y2="12" />
  </Svg>
);
// Calendrier : un calendrier de bureau à anneaux.
export const CalIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Rect x="3" y="5" width="18" height="16" rx="2.5" /><Line x1="3" y1="10" x2="21" y2="10" />
    <Line x1="8" y1="3" x2="8" y2="7" /><Line x1="16" y1="3" x2="16" y2="7" />
    <Rect x="7" y="13.5" width="3.5" height="3.5" rx="0.8" />
  </Svg>
);
// Progrès : un porte-bloc avec un petit graphique.
export const ChartIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Rect x="4.5" y="4.5" width="15" height="17" rx="2" /><Rect x="9" y="2.5" width="6" height="4" rx="1" />
    <Line x1="9" y1="18" x2="9" y2="14" /><Line x1="12" y1="18" x2="12" y2="10.5" /><Line x1="15" y1="18" x2="15" y2="12.5" />
  </Svg>
);
export const PawIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Path d="M12 13.5c-3 0-5.5 2.6-5.5 4.6 0 1.6 1.3 2.4 2.8 2.4 1.1 0 1.8-.6 2.7-.6s1.6.6 2.7.6c1.5 0 2.8-.8 2.8-2.4 0-2-2.5-4.6-5.5-4.6z" />
    <Circle cx="5.5" cy="10" r="1.8" /><Circle cx="9.5" cy="5.5" r="1.8" /><Circle cx="14.5" cy="5.5" r="1.8" /><Circle cx="18.5" cy="10" r="1.8" />
  </Svg>
);
// Bonsaï : un petit arbre dans son pot.
export const TreeIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Path d="M12 17v-5c0-1.6-1-2.6-2.6-3" />
    <Path d="M12 13c1-.9 2.2-1.3 3.6-1.3" />
    <Path d="M5.5 9c0-1.6 1.6-2.8 3.4-2.8.6-1.7 2.2-2.7 4-2.4 1.7.2 2.9 1.4 3.1 3 1.6.2 2.6 1.3 2.5 2.6-.1 1.2-1.2 2-2.6 2H8c-1.5 0-2.5-1-2.5-2.4z" />
    <Path d="M6.5 17h11l-1.2 3.5H7.7z" />
  </Svg>
);
// Le chat : une tête aux oreilles pointues.
export const CatIcon = ({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Path d={CAT_LOGO} />
  </Svg>
);
// Réglages : une roue dentée.
export const GearIcon = ({ size = 20, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Svg>
);
// Clochette des rappels de tâches : pleine quand un rappel est programmé.
export const BellIcon = ({ size = 18, color = C.tx, filled }) => (
  <Svg {...base(size, color)}>
    <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" fill={filled ? color : 'none'} />
    <Path d="M10 20.5a2 2 0 0 0 4 0" />
  </Svg>
);
export const PlusIcon =({ size = 22, color = C.tx }) => (
  <Svg {...base(size, color)}><Line x1="12" y1="5" x2="12" y2="19" /><Line x1="5" y1="12" x2="19" y2="12" /></Svg>
);
// Un petit crayon : ceci se modifie en le touchant.
export const PencilIcon = ({ size = 15, color = C.mu }) => (
  <Svg {...base(size, color)}><Path d="M4 20l1.1-4.6L16.300 4.200a2.100 2.100 0 0 1 3 0l.500.500a2.100 2.100 0 0 1 0 3L8.600 18.900 4 20z" /><Path d="M14 6.500l3.500 3.500" /></Svg>
);
// Un cintre : l'onglet des collections.
export const HangerIcon = ({ size = 14, color = C.tx }) => (
  <Svg {...base(size, color)} strokeWidth={2.2}><Path d="M9.7 5.6a2.4 2.4 0 1 1 3.7 2c-.9.6-1.4 1.1-1.4 2.2l8.8 6.1c1.2.9.6 2.7-.9 2.7H4.1c-1.5 0-2.1-1.8-.9-2.7L12 9.8" /></Svg>
);
// Une petite planche de skate pleine : la collection Skater.
export const BoardIcon = ({ size = 14, color = '#C6E24C' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M1.9 8.1C1.3 7.6 1.2 6.8 1.7 6.2 2.2 5.6 3 5.5 3.6 6 5 7.1 6.2 9.5 8 9.5h8c1.8 0 3-2.4 4.4-3.5.6-.5 1.4-.4 1.9.2.5.6.4 1.4-.2 1.9-1.6 1.4-2.8 3.6-4.7 4.3v1.3a2.7 2.7 0 1 1-2.2 0v-1.1H8.8v1.1a2.7 2.7 0 1 1-2.2 0v-1.3C4.700 11.700 3.500 9.500 1.900 8.100Z" fill={color} /></Svg>
);
// Une petite couronne pleine : la collection Boss.
export const CrownIcon = ({ size = 14, color = '#E0B23E' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M3.4 20 L1.6 7.6 L7.6 11.6 L12 4 L16.4 11.6 L22.4 7.6 L20.6 20Z" fill={color} /></Svg>
);
// Flèche vers le bas (pour ouvrir/fermer un bloc).
export const ChevronIcon = ({ size = 18, color = C.tx }) => (
  <Svg {...base(size, color)}><Path d="M6 9l6 6 6-6" /></Svg>
);
// Croix (fermer, retirer, effacer).
export const CloseIcon = ({ size = 16, color = C.mu }) => (
  <Svg {...base(size, color)} strokeWidth={1.8}><Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></Svg>
);
export const CheckIcon = ({ size = 22, color = C.tx, width = 2.4 }) => (
  <Svg {...base(size, color)} strokeWidth={width}><Path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
);
export const DumbbellIcon = ({ size = 18, color = C.pri }) => (
  <Svg {...base(size, color)}>
    <Line x1="7" y1="12" x2="17" y2="12" /><Rect x="3" y="8" width="4" height="8" rx="1.5" /><Rect x="17" y="8" width="4" height="8" rx="1.5" />
  </Svg>
);
// Les catégories d'habitudes : cerveau, assiette, visage qui brille, trois petits points cerclés (pour ne pas les confondre avec le menu « ⋯ ») (et l'haltère ci-dessus).
export const BrainIcon = ({ size = 18, color = C.pri }) => (
  <Svg {...base(size, color)}>
    <Path d="M12 5.6a2.9 2.9 0 0 0-5.5-1A3 3 0 0 0 4 8.8a3.4 3.4 0 0 0 .2 5.4 3.2 3.2 0 0 0 3.2 4.6A2.7 2.7 0 0 0 12 18.4z" />
    <Path d="M12 5.6a2.9 2.9 0 0 1 5.5-1A3 3 0 0 1 20 8.8a3.4 3.4 0 0 1-.2 5.4 3.2 3.2 0 0 1-3.2 4.6A2.7 2.7 0 0 1 12 18.4z" />
    <Path d="M8 9.4q1.7.1 2 1.7M7.2 14.6q1.8.1 2.5-1.3M16 9.4q-1.7.1-2 1.7M16.8 14.6q-1.8.1-2.5-1.3" />
  </Svg>
);
export const PlateIcon = ({ size = 18, color = C.pri }) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="5" /><Circle cx="12" cy="12" r="2.3" />
    <Path d="M2.5 5v3.6a1.5 1.5 0 0 0 3 0V5M4 5v14" /><Path d="M20.5 19V5q-2 2-2 7h2" />
  </Svg>
);
export const GlowFaceIcon = ({ size = 18, color = C.pri }) => (
  <Svg {...base(size, color)}>
    <Path d="M14.6 6.2a7.3 7.3 0 1 0 3.2 4.2" /><Path d="M8 14.8q2.8 2.8 5.6 0" /><Path d="M7.4 11.4q.9-.9 1.8 0M12.4 11.4q.9-.9 1.8 0" />
    <Path d="M19 2.4l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" />
  </Svg>
);
export const MoreIcon = ({ size = 18, color = C.pri }) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="9" />
    <Circle cx="7.8" cy="12" r="1.2" fill={color} stroke="none" /><Circle cx="12" cy="12" r="1.2" fill={color} stroke="none" /><Circle cx="16.2" cy="12" r="1.2" fill={color} stroke="none" />
  </Svg>
);
// Parasol de plage planté dans le sable : une habitude en vacances.
export const UmbrellaIcon = ({ size = 16, color = C.tx }) => (
  <Svg {...base(size, color)}>
    <Path d="M3 11.5a9 7.5 0 0 1 18 0q-2.25-1.8-4.5 0q-2.25-1.8-4.5 0q-2.25-1.8-4.5 0q-2.25-1.8-4.5 0z" />
    <Path d="M12 4v-1" /><Path d="M12 11.5l1.6 8.5" /><Path d="M7.5 20.5h10" />
  </Svg>
);
export const MoodIcon = ({ size = 18, color = C.pri }) => (
  <Svg {...base(size, color)}><Circle cx="12" cy="12" r="8.5" /><Path d="M9 14.6q3 2.6 6 0" /><Circle cx="9.3" cy="10.2" r=".7" /><Circle cx="14.7" cy="10.2" r=".7" /></Svg>
);

// Humeur de 1 (mal) à 5 (super) : un visage rond et sobre, dessiné au trait.
const HEAD = 'M12 2.6a9.4 9.4 0 1 0 0.01 0z';
const EMOJI = ['', '😞', '😕', '😐', '🙂', '😊'];
export function Face({ level, size = 28, on }) {
  if (C.emoji) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 1.5 : 0, borderColor: C.hi }}>
        <Text style={{ fontSize: size * (on ? 0.66 : 0.76), lineHeight: size, textAlign: 'center' }}>{EMOJI[level]}</Text>
      </View>
    );
  }
  const f = on ? C.onPri : C.mu;
  const line = { stroke: f, strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
  const dots = (r = 1.15) => (<><Circle cx="9" cy="12.6" r={r} fill={f} /><Circle cx="15" cy="12.6" r={r} fill={f} /></>);
  const parts = {
    1: (<>
      {dots(1)}
      <Path d="M7.4 11.1L10.1 10.1M16.6 11.1L13.9 10.1" {...line} />
      <Path d="M10.1 17.7q1.9-1.7 3.8 0" {...line} />
    </>),
    2: (<>
      <Path d="M7.8 12.8h2.4M13.8 12.8h2.4" {...line} />
      <Path d="M10 17q1-0.8 2 0q1 0.8 2 0" {...line} />
    </>),
    3: (<>
      {dots()}
      <Path d="M10.4 16.8h3.2" {...line} />
    </>),
    4: (<>
      {dots()}
      <Path d="M9.8 15.9q1.1 1.3 2.2 0q1.1 1.3 2.2 0" {...line} />
    </>),
    5: (<>
      <Path d="M7.7 13.2q1.3-1.8 2.6 0M13.7 13.2q1.3-1.8 2.6 0" {...line} />
      <Path d="M9.9 15.7q2.1 3.1 4.2 0z" fill={f} />
    </>),
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={HEAD} fill={on ? C.pri : C.card} stroke={on ? C.pri : C.ring} strokeWidth="1.3" strokeLinejoin="round" />
      {parts[level]}
    </Svg>
  );
}
export const MOOD_LABELS = ['', 'Mal', 'Bof', 'Moyen', 'Bien', 'Super'];

