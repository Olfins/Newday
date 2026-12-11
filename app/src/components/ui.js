// Les briques visuelles réutilisées dans tous les écrans.
import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C, TYPES, typeOf } from '../theme';
import { t } from '../i18n';
import { SnowCap } from './Snow';

// Carte. En design « Verre », un léger reflet de verre dépoli éclaire le haut de la carte.
// glow : 'a' (reflet bleu) ou 'b' (reflet ambre) en bas de la carte, comme les widgets iOS.
export const Card = ({ children, style, hero, glow, glowOn = true }) => {
  if (!C.glass) return <View style={[s.card, hero && s.hero, style]}>{children}</View>;
  const rgb = glow === 'a' ? C.glowA : glow === 'b' ? C.glowB : null;
  return (
    <View style={[s.card, hero && s.hero, { overflow: 'hidden' }, style]}>
      <LinearGradient colors={C.sheen} locations={[0, 0.45, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} pointerEvents="none" />
      {/* « Noël » : une congère posée sur le haut de la carte, différente sur chaque carte. */}
      {C.snow ? <SnowCap hero={hero} /> : null}
      {/* Designs de luxe : un filet (or ou chrome) qui s'allume au centre du haut de la carte. */}
      {C.luxe ? (
        <LinearGradient colors={[`rgba(${C.hiRgb},0)`, `rgba(${C.hiRgb},${hero ? 0.9 : 0.55})`, `rgba(${C.hiRgb},0)`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', left: '12%', right: '12%', top: 0, height: 1 }} pointerEvents="none" />
      ) : null}
      {rgb ? (
        <Svg pointerEvents="none" width="100%" height="85%" preserveAspectRatio="none" viewBox="0 0 100 100" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
          <Defs>
            <RadialGradient id={'glow' + glow + (glowOn ? 1 : 0)} cx="50%" cy="100%" r="100%" fx="50%" fy="100%">
              {/* En mode clair, le reflet est bien plus léger pour que le texte foncé reste lisible. */}
              <Stop offset="0" stopColor={`rgb(${rgb})`} stopOpacity={(glowOn ? 0.9 : 0.45) * (C.dark ? 1 : 0.3)} />
              <Stop offset="0.5" stopColor={`rgb(${rgb})`} stopOpacity={(glowOn ? 0.32 : 0.14) * (C.dark ? 1 : 0.3)} />
              <Stop offset="1" stopColor={`rgb(${rgb})`} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#glow${glow}${glowOn ? 1 : 0})`} />
        </Svg>
      ) : null}
      {children}
    </View>
  );
};

// « Chrome » : un fond en chrome poli (dégradé argenté en diagonale) pour les coches et boutons actifs.
export const Metal = ({ radius = 0 }) => (C.metal ? (
  <LinearGradient colors={C.metal} locations={[0, 0.3, 0.52, 0.78, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
    style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius }} pointerEvents="none" />
) : null);

export const H = ({ children, style }) => <Text style={[s.h, style]}>{children}</Text>;
export const Mu = ({ children, style }) => <Text style={[s.mu, style]}>{children}</Text>;
export const Tx = ({ children, style, ...p }) => <Text {...p} style={[s.tx, style]}>{children}</Text>;

export const Row = ({ children, style }) => <View style={[s.row, style]}>{children}</View>;

// Bouton. "active" le colore en doré, "ghost" le rend discret.
export function Btn({ label, onPress, active, ghost, disabled, style, textStyle, a11y }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y || label}
      hitSlop={6} // zone de toucher d'au moins 44 pt, sans changer la taille du bouton
      style={({ pressed }) => [
        s.btn,
        ghost && s.ghost,
        active && s.btnOn,
        disabled && { opacity: 0.4 }, // 40 % : un élément inactif s'efface sans faire « fantôme »
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      {active ? <Metal radius={999} /> : null}
      <Text style={[s.btnTx, active && s.btnTxOn, textStyle]}>{label}</Text>
    </Pressable>
  );
}

// Rond à cocher (habitudes, tâches).
export function Dot({ on, today, onPress, disabled, size = 28, a11y }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!on, disabled: !!disabled }}
      accessibilityLabel={a11y}
      hitSlop={8} // zone de toucher de 44 pt autour du rond de 28
      style={[
        s.dot,
        { width: size, height: size, borderRadius: size / 2 },
        on && s.dotOn,
        today && !on && { borderColor: C.pri },
        disabled && { opacity: 0.4 },
      ]}
    >
      {on ? <Metal radius={size / 2} /> : null}
      {on ? <Text style={[s.dotTx, { fontSize: size * 0.5 }]}>✓</Text> : null}
    </Pressable>
  );
}

// Barre de progression colorée.
export const Bar = ({ pct, style }) => (
  <View style={[s.bar, style]}>
    <View style={[s.barIn, { width: Math.max(0, Math.min(100, pct)) + '%' }]} />
  </View>
);

export function Field({ style, ...p }) {
  return <TextInput placeholderTextColor={C.mu} selectionColor={C.pri} {...p} style={[s.field, style]} />;
}

// Petit bouton "+" ou "✕".
export function Icon({ label, onPress, a11y, gold, style }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={8}
      style={({ pressed }) => [s.icon, gold && s.iconGold, pressed && { opacity: 0.6 }, style]}
    >
      {gold ? <Metal radius={14} /> : null}
      <Text style={[s.iconTx, gold && { color: C.onPri }]}>{label}</Text>
    </Pressable>
  );
}

// Marque d'un type d'événement : rond (cours), carré (RDV), losange (examen), anneau (autre).
export function TypeMark({ ty, size = 8 }) {
  const x = typeOf(ty);
  const base = { width: size, height: size };
  if (x.shape === 'square') return <View style={[base, { borderRadius: size * 0.2, backgroundColor: x.color }]} />;
  if (x.shape === 'diamond') {
    const d = size * 0.78; // un carré tourné à 45° : même encombrement que les autres marques
    return <View style={[base, { alignItems: 'center', justifyContent: 'center' }]}><View style={{ width: d, height: d, borderRadius: size * 0.1, backgroundColor: x.color, transform: [{ rotate: '45deg' }] }} /></View>;
  }
  if (x.shape === 'ring') return <View style={[base, { borderRadius: size / 2, borderWidth: Math.max(1.5, size * 0.25), borderColor: x.color }]} />;
  return <View style={[base, { borderRadius: size / 2, backgroundColor: x.color }]} />;
}

// Légende des types d'événements (forme, couleur et nom).
export function TypeLegend({ style }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, style]}>
      {TYPES.map((x) => (
        <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <TypeMark ty={x.id} size={9} />
          <Text style={{ color: C.mu, fontSize: 12 }}>{t(x.label)}</Text>
        </View>
      ))}
    </View>
  );
}

// Bouton ✕ qui supprime en deux temps : le premier toucher le change en « Supprimer » (rouge),
// le deuxième supprime. Sans deuxième toucher, il redevient ✕ au bout de 4 secondes.
export function DeleteBtn({ title, onDelete, style }) {
  const [ask, setAsk] = React.useState(false);
  React.useEffect(() => {
    if (!ask) return;
    const id = setTimeout(() => setAsk(false), 4000);
    return () => clearTimeout(id);
  }, [ask]);
  const a11y = t('Supprimer {x}', { x: title });
  if (!ask) return <Icon label="✕" onPress={() => setAsk(true)} a11y={a11y} style={style} />;
  return (
    <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={8}
      style={({ pressed }) => ({ minHeight: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: C.red, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>{t('Supprimer')}</Text>
    </Pressable>
  );
}

// Champ + bouton "+" pour ajouter quelque chose.
export function AddRow({ value, onChangeText, onAdd, placeholder }) {
  return (
    <Row style={{ marginTop: 12 }}>
      <Field
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        onSubmitEditing={onAdd}
        returnKeyType="done"
        blurOnSubmit={false}
        style={{ flex: 1, marginTop: 0 }}
      />
      <Icon label="+" gold onPress={onAdd} a11y={t('Ajouter')} style={{ width: 44, height: 44, borderRadius: 14 }} />
    </Row>
  );
}

// Sur grand écran, range les cartes sur deux colonnes ; sur téléphone, une seule.
export function Grid({ wide, children }) {
  const items = React.Children.toArray(children).filter(Boolean);
  if (!wide) return <View style={{ gap: 14 }}>{items}</View>;
  const a = [], b = [];
  items.forEach((c, i) => (i % 2 ? b : a).push(c));
  return (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
      <View style={{ flex: 1, gap: 14 }}>{a}</View>
      <View style={{ flex: 1, gap: 14 }}>{b}</View>
    </View>
  );
}

// Styles recalculés à chaque changement de design (voir restyle).
export const s = {};
export const restyle = () => Object.assign(s, makeStyles());
const makeStyles = () => ({
  card: {
    backgroundColor: C.card,
    borderRadius: C.radius,
    padding: 16,
    borderWidth: 1,
    borderColor: C.line,
    ...(C.luxe ? { shadowColor: '#000', shadowOpacity: C.dark ? 0.45 : 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } } : null),
    ...(C.glass ? { backdropFilter: 'blur(24px) saturate(160%)', WebkitBackdropFilter: 'blur(24px) saturate(160%)' } : null),
  },
  hero: { borderColor: C.glass ? C.heroLine : C.accLine },
  h: { color: C.tx, fontSize: C.luxe ? 18 : 17, fontWeight: C.luxe ? (C.metal ? '500' : '600') : '700', fontFamily: C.serif, marginBottom: 4, ...(C.luxe ? { letterSpacing: 0.2 } : null) },
  mu: { color: C.mu, fontSize: 13, lineHeight: 19 }, // interligne 1,5 pour les textes d'explication
  tx: { color: C.tx, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: { backgroundColor: 'transparent' },
  btnOn: { backgroundColor: C.pri, borderColor: C.pri },
  btnTx: { color: C.tx, fontSize: 14, fontWeight: '600' },
  btnTxOn: { color: C.onPri },
  dot: {
    borderWidth: 1,
    borderColor: C.ring,
    backgroundColor: C.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { backgroundColor: C.pri, borderColor: C.pri },
  dotTx: { color: C.onPri, fontWeight: '800' },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.track, overflow: 'hidden', marginTop: 10 },
  barIn: { height: '100%', borderRadius: 4, backgroundColor: C.pri },
  field: {
    minWidth: 0,
    marginTop: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.field,
    color: C.tx,
    fontSize: 15,
  },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  iconGold: { backgroundColor: C.pri },
  iconTx: { color: C.mu, fontSize: 18, fontWeight: '600' },
});
restyle();
