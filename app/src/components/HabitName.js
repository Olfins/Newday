// Nom d'une habitude, suivi (après un espace) d'un petit crayon pour la renommer.
// Le renommage garde l'historique : les jours cochés et les séries suivent l'id, pas le nom.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { renameHabit } from '../store';
import { Field, Row } from './ui';
import { CheckIcon } from './icons';

export const PencilIcon = ({ size = 16, color = C.mu }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" /><Path d="M14.5 5.5l3 3" />
  </Svg>
);

// h : l'habitude ; textStyle : le style du nom ; editing / setEditing : l'habitude en cours de renommage.
export default function HabitName({ h, update, textStyle, editing, setEditing }) {
  const [v, setV] = useState(h.n);
  if (editing) {
    const save = () => {
      const n = v.trim();
      if (n && n !== h.n) update((s) => renameHabit(s, h.id, n));
      setEditing(false);
    };
    return (
      <Row style={{ flex: 1, gap: 6 }}>
        <Field value={v} onChangeText={setV} autoFocus selectTextOnFocus onSubmitEditing={save} onBlur={save}
          returnKeyType="done" maxLength={40} accessibilityLabel={t('Nouveau nom')}
          style={{ flex: 1, marginTop: 0, paddingVertical: 7 }} />
        <Pressable onPress={save} accessibilityRole="button" accessibilityLabel={t('Enregistrer')} hitSlop={8}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pri }}>
          <CheckIcon size={16} color={C.onPri} width={3} />
        </Pressable>
      </Row>
    );
  }
  return (
    <Row style={{ flex: 1, gap: 0, minWidth: 0 }}>
      <Text style={[{ flexShrink: 1 }, textStyle]} numberOfLines={1}>{h.n}</Text>
      <Pressable onPress={() => { setV(h.n); setEditing(true); }} hitSlop={10}
        accessibilityRole="button" accessibilityLabel={t('Renommer {x}', { x: h.n })}
        style={({ pressed }) => ({ marginLeft: 14, padding: 4, opacity: pressed ? 0.5 : 0.8 })}>
        <PencilIcon size={15} />
      </Pressable>
      <View style={{ flex: 1 }} />
    </Row>
  );
}
