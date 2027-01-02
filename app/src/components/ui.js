// Les briques visuelles réutilisées dans tous les écrans.
import React from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, TYPES, typeOf } from '../theme';
import { t } from '../i18n';
import { SnowCap } from './Snow';
import { CloseIcon, PlusIcon } from './icons';
import { Morph, Rise, Tick } from './fx';
import { mat } from '../univers/matieres';

// Carte : une surface sobre avec un filet. Un léger dégradé de ton (même teinte) éclaire le haut.
// glow et glowOn sont acceptés mais ignorés : plus de lueur colorée sur les cartes.
export const Card = ({ children, style, hero }) => {
  if (C.univers) return <View style={[s.card, hero && s.hero, { overflow: 'hidden' }, style]}>{children}</View>; // (une pièce de feutre)
  if (!C.glass) return <View style={[s.card, hero && s.hero, style]}>{children}</View>;
  return (
    <View style={[s.card, hero && s.hero, { overflow: 'hidden' }, style]}>
      <LinearGradient colors={C.sheen} locations={[0, 0.45, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} pointerEvents="none" />
      {/* « Noël » : une congère posée sur le haut de la carte, différente sur chaque carte. */}
      {C.snow ? <SnowCap hero={hero} /> : null}
      {children}
    </View>
  );
};

// Le fond d'une page et celui d'une fenêtre : la couleur du design ; dans « Univers », du bois de noyer.
export const pageBg = () => (C.univers ? mat('noyer', 'linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0.34))') : { backgroundColor: C.bg });
export const sheetBg = (flat = C.sheet) => (C.univers ? mat('noyer', 'linear-gradient(rgba(255,232,196,0.05),rgba(0,0,0,0.16))') : { backgroundColor: flat });

export const cardBg = () => (C.univers ? mat('feutre') : { backgroundColor: C.card });

// « Chrome » : un fond en chrome poli (dégradé argenté en diagonale) pour les coches et boutons actifs.
export const Metal = ({ radius = 0 }) => (C.metal ? (
  <LinearGradient colors={C.metal} locations={[0, 0.3, 0.52, 0.78, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
    style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius }} pointerEvents="none" />
) : null);

export const H = ({ children, style }) => <Text style={[s.h, style]}>{children}</Text>;
export const Mu = ({ children, style }) => <Text style={[s.mu, style]}>{children}</Text>;
export const Tx = ({ children, style, ...p }) => <Text {...p} style={[s.tx, style]}>{children}</Text>;

// Un texte court sur deux ou trois lignes : le navigateur leur donne des longueurs proches (pas de mot tout seul à la fin).
export const EVEN = Platform.OS === 'web' ? { textWrap: 'balance' } : null;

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
      {active ? <Metal radius={12} /> : null}
      <Morph align="center" style={[s.btnTx, active && s.btnTxOn, textStyle]}>{label}</Morph>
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
      style={disabled ? { opacity: 0.4 } : null}
    >
      <Tick on={on} size={size} border={1} width={2.2} off={C.track} ring={today ? C.pri : C.ring} under={<Metal radius={size / 2} />} />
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

// Petit bouton « + » ou « ✕ » : les deux sont dessinés en icônes, pas en caractères.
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
      {label === '✕' ? <CloseIcon size={16} color={gold ? C.onPri : C.mu} />
        : label === '+' ? <PlusIcon size={18} color={gold ? C.onPri : C.mu} />
        : <Text style={[s.iconTx, gold && { color: C.onPri }]}>{label}</Text>}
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
// (la zone à toucher fait 40 points, mais n'en occupe que 32 dans la ligne)
// wide : dans une fenêtre, le même en toutes lettres : « Supprimer », puis « Vraiment supprimer ? » sur fond rouge.
export function DeleteBtn({ title, onDelete, style, wide }) {
  const [ask, setAsk] = React.useState(false);
  React.useEffect(() => {
    if (!ask) return;
    const id = setTimeout(() => setAsk(false), 4000);
    return () => clearTimeout(id);
  }, [ask]);
  const a11y = t('Supprimer {x}', { x: title });
  if (wide) return (
    <Pressable onPress={ask ? onDelete : () => setAsk(true)} accessibilityRole="button" accessibilityLabel={ask ? t('Vraiment supprimer ?') : a11y}
      style={({ pressed }) => [s.btn, { minHeight: 44, borderColor: 'transparent', backgroundColor: ask ? C.red : 'transparent' }, pressed && { opacity: 0.7 }, style]}>
      {/* (encre foncée sur le rouge : 5,5:1 au moins dans les quatre designs ; du blanc ne donnait que 2,8:1) */}
      <Morph align="center" style={[s.btnTx, { color: ask ? '#1A0605' : C.red }]}>{ask ? t('Vraiment supprimer ?') : t('Supprimer')}</Morph>
    </Pressable>
  );
  if (!ask) return <Icon label="✕" onPress={() => setAsk(true)} a11y={a11y} style={[{ width: 40, height: 40, margin: -4 }, style]} />;
  return (
    <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={8}
      style={({ pressed }) => ({ minHeight: 40, marginVertical: -4, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <View style={{ minHeight: 32, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center', backgroundColor: C.red }}>
        <Text style={{ color: C.univers ? '#1A0605' : '#FFFFFF', fontSize: 13, fontWeight: '600' }}>{t('Supprimer')}</Text>
      </View>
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
      <Icon label="+" gold onPress={onAdd} a11y={t('Ajouter')} style={{ width: 44, height: 44, borderRadius: 12 }} />
    </Row>
  );
}

// Sur grand écran, range les cartes sur deux colonnes ; sur téléphone, une seule. rise : elles arrivent l'une après l'autre.
export function Grid({ wide, rise, children }) {
  const items = React.Children.toArray(children).filter(Boolean).map((c, i) => (rise ? <Rise key={c.key} i={i}>{c}</Rise> : c));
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
    ...(C.univers ? { ...mat('feutre', 'linear-gradient(rgba(255,255,255,0.045),rgba(0,0,0,0.06))'), padding: 20, boxShadow: '0 10px 24px rgba(0,0,0,0.32)' }
      : C.glass ? { backdropFilter: 'blur(24px) saturate(160%)', WebkitBackdropFilter: 'blur(24px) saturate(160%)' } : null),
  },
  hero: { borderColor: C.glass ? C.heroLine : C.accLine },
  h: { color: C.ti || C.tx, fontSize: C.luxe ? 18 : 17, fontWeight: C.luxe ? (C.metal ? '500' : '600') : '700', fontFamily: C.serif, marginBottom: 4, ...(C.univers ? null : C.luxe ? { letterSpacing: 0.2 } : null) },
  mu: { color: C.mu, fontSize: 13, lineHeight: 19 }, // interligne 1,5 pour les textes d'explication
  tx: { color: C.tx, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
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
  dotTx: { color: C.onPri, fontWeight: '600' },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.track, overflow: 'hidden', marginTop: 10 },
  barIn: { height: '100%', borderRadius: 4, backgroundColor: C.pri },
  field: {
    minWidth: 0,
    marginTop: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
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
