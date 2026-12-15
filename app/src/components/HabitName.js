// Nom d'une habitude, suivi d'un bouton « ⋯ » qui ouvre deux choix : Renommer ou Supprimer.
// Le renommage garde l'historique : les jours cochés et les séries suivent l'id, pas le nom.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { removeHabit, renameHabit } from '../store';
import { Field, Row } from './ui';
import { CheckIcon } from './icons';

export const DotsIcon = ({ size = 16, color = C.mu }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Circle cx={5} cy={12} r={2} /><Circle cx={12} cy={12} r={2} /><Circle cx={19} cy={12} r={2} />
  </Svg>
);

const Pill = ({ label, onPress, a11y, danger }) => (
  <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={a11y || label}
    style={({ pressed }) => ({ minHeight: 28, paddingHorizontal: 10, borderRadius: 14, justifyContent: 'center', backgroundColor: danger ? C.red : C.field, opacity: pressed ? 0.7 : 1 })}>
    <Text style={{ color: danger ? '#FFFFFF' : C.tx, fontSize: 12, fontWeight: '700' }}>{label}</Text>
  </Pressable>
);

// h : l'habitude ; textStyle : le style du nom ; editing / setEditing : l'habitude en cours de renommage.
export default function HabitName({ h, update, textStyle, editing, setEditing }) {
  const [v, setV] = useState(h.n);
  const [menu, setMenu] = useState(false); // les choix Renommer / Supprimer sont ouverts
  useEffect(() => {
    if (!menu) return;
    const id = setTimeout(() => setMenu(false), 6000); // se referme tout seul
    return () => clearTimeout(id);
  }, [menu]);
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
      {menu ? (
        <Row style={{ marginLeft: 8, gap: 6 }}>
          <Pill label={t('Renommer')} a11y={t('Renommer {x}', { x: h.n })} onPress={() => { setMenu(false); setV(h.n); setEditing(true); }} />
          <Pill label={t('Supprimer')} a11y={t('Supprimer {x}', { x: h.n })} danger onPress={() => update((s) => removeHabit(s, h.id))} />
          <Pressable onPress={() => setMenu(false)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Fermer')}
            style={({ pressed }) => ({ padding: 4, opacity: pressed ? 0.5 : 0.8 })}>
            <Text style={{ color: C.mu, fontSize: 14, fontWeight: '700' }}>✕</Text>
          </Pressable>
        </Row>
      ) : (
        <Pressable onPress={() => setMenu(true)} hitSlop={10}
          accessibilityRole="button" accessibilityLabel={t('Options de {x}', { x: h.n })}
          style={({ pressed }) => ({ marginLeft: 10, padding: 4, opacity: pressed ? 0.5 : 0.8 })}>
          <DotsIcon size={16} />
        </Pressable>
      )}
      <View style={{ flex: 1 }} />
    </Row>
  );
}
