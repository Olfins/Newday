// Les pièces communes des écrans « Univers » : le fond de noyer, le velours, l'en-tête, les pastilles et les titres.
import React from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { Morph } from '../components/fx';
import { Ic } from './Icones';
import { mat } from './matieres';

export const web = Platform.OS === 'web';
const css = (o) => (web ? o : null); // (ce que seul le web sait faire)
// Le bois du fond, un peu plus sombre vers le bas ; le velours de ce qu'on touche ; le tissu écossais du passeport.
export const noyer = () => mat('noyer', 'linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0.34))');
export const velours = (veil = 'linear-gradient(rgba(29,10,12,0.44),rgba(29,10,12,0.6))', size) => mat('cotele', veil, size);
export const ombre = (v) => css({ boxShadow: v });
export const NUM = css({ fontVariantNumeric: 'lining-nums' });

export const Titre = ({ children, style, ...p }) => <Text accessibilityRole="header" aria-level={2} {...p} style={[{ fontFamily: C.serif, color: C.ti, fontSize: 19, lineHeight: 25 }, NUM, style]}>{children}</Text>;
export const Mot = ({ children, style, ...p }) => <Text {...p} style={[{ color: C.mu, fontSize: 15, lineHeight: 20 }, style]}>{children}</Text>;

// Un bouton rond discret (Réglages, semaine d'avant…) : 44 points à toucher.
export function Rond({ n, label, onPress, size = 22, color = C.mu, style, dark }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(26,17,15,0.72)' : 'transparent', opacity: pressed ? 0.6 : 1 }, style]}>
      <Ic n={n} size={size} color={color} />
    </Pressable>
  );
}
// Une pastille : un petit bouton avec un mot, et une icône s'il le faut.
export function Pastille({ n, label, onPress, a11y, on, style, disabled, tx }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y || label} accessibilityState={{ selected: on == null ? undefined : !!on, disabled: !!disabled }} hitSlop={2}
      style={({ pressed }) => [{ minHeight: 40, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: on ? 'rgba(246,199,104,0.2)' : C.card2, borderWidth: 1, borderColor: on ? C.accLine : C.line, opacity: disabled ? 0.45 : pressed ? 0.65 : 1 }, style]}>
      {n ? <Ic n={n} size={18} color={C.ti} /> : null}
      <Text style={[{ color: C.ti, fontSize: 14.5, lineHeight: 19 }, tx]}>{label}</Text>
    </Pressable>
  );
}

// L'en-tête d'un écran : le titre sur une ou deux lignes, et à droite les Réglages, puis les flèches. small : un petit écran.
export function Tete({ lines, said, onSettings, back, next, small, children }) {
  const size = small ? 27 : 31;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
      <View accessible accessibilityRole="header" aria-level={1} accessibilityLabel={said || lines.join(' ')} style={{ flex: 1, minWidth: 0 }}>
        {lines.map((x, i) => <Morph key={i} numberOfLines={1} adjustsFontSizeToFit style={[{ fontFamily: C.serif, color: C.ti, fontSize: size, lineHeight: Math.round(size * 1.16) }, NUM]}>{x}</Morph>)}
        {children}
      </View>
      <View style={{ alignItems: 'flex-end', marginTop: -5, marginRight: -11 }}>
        {onSettings ? <Rond n="gear" size={24} label={t('Réglages')} onPress={onSettings} /> : null}
        {back ? <View style={{ flexDirection: 'row', marginTop: lines.length > 1 ? -2 : 0 }}><Rond n="left" label={back.label} onPress={back.go} /><Rond n="right" label={next.label} onPress={next.go} /></View> : null}
      </View>
    </View>
  );
}

// Une page entière sur le noyer, par-dessus l'écran : son titre, et la croix. right : à côté du titre (le solde).
export function Page({ visible, title, onClose, right, children }) {
  const insets = useSafeAreaInsets(), calm = useReduceMotion();
  return (
    <Modal visible={visible} aria-label={title} animationType={calm ? 'none' : 'slide'} onRequestClose={onClose}>
      <View accessibilityViewIsModal style={[{ flex: 1 }, noyer()]}>
        <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: insets.top + 10, paddingBottom: 8, paddingLeft: 20, paddingRight: 10 }}>
          <Text accessibilityRole="header" aria-level={1} numberOfLines={1} style={{ flex: 1, fontFamily: C.serif, color: C.ti, fontSize: 28, lineHeight: 35 }}>{title}</Text>
          {right}
          <Rond n="close" label={t('Fermer')} onPress={onClose} color={C.ti} dark />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 2, paddingBottom: insets.bottom + 36, gap: 14 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}
