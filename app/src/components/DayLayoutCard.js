// Réglages > Écran Jour : afficher ou masquer chaque carte, et changer leur ordre.
// Règles dans src/layout.js ; le réglage est gardé dans S.lay (synchronisé).
import React from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { dayOrder, moveCard, toggleCard, UNIVERS_FIRST } from '../layout';
import { Btn, Card, H, Mu } from './ui';

function Arrow({ label, a11y, disabled, onPress }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ disabled }} hitSlop={4}
      style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.field, opacity: disabled ? 0.3 : pressed ? 0.6 : 1 })}>
      <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export default function DayLayoutCard({ S, update }) {
  const first = C.univers ? UNIVERS_FIRST : undefined, list = dayOrder(S.lay, first);
  const set = (fn) => update((s) => { s.lay = fn(s.lay); });
  const custom = !!(S.lay && ((S.lay.hide || []).length || (S.lay.order || []).length));
  return (
    <Card>
      <H>{t('Écran Jour')}</H>
      <Mu style={{ fontSize: 12 }}>{t('Choisis les cartes affichées et leur ordre. Masquer une carte ne supprime rien.')}</Mu>
      <View style={{ marginTop: 10, borderRadius: 16, backgroundColor: C.rowBg, overflow: 'hidden' }}>
        {list.map((c, i) => {
          const name = t(c.label);
          return (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <Switch value={!c.hide} onValueChange={() => set((l) => toggleCard(l, c.id, first))} accessibilityLabel={t('Afficher {x}', { x: name })}
                trackColor={{ false: C.line, true: C.accLine }} thumbColor={!c.hide ? C.pri : '#FFFFFF'} activeThumbColor={C.pri} />
              <Text style={{ flex: 1, color: c.hide ? C.mu : C.tx, fontSize: 15 }}>{name}</Text>
              <Arrow label="↑" a11y={t('Monter {x}', { x: name })} disabled={i === 0} onPress={() => set((l) => moveCard(l, c.id, -1, first))} />
              <Arrow label="↓" a11y={t('Descendre {x}', { x: name })} disabled={i === list.length - 1} onPress={() => set((l) => moveCard(l, c.id, 1, first))} />
            </View>
          );
        })}
      </View>
      {custom ? <Btn label={t('Revenir à l’ordre d’origine')} ghost onPress={() => update((s) => { delete s.lay; })} style={{ marginTop: 10, alignSelf: 'flex-start' }} textStyle={{ fontSize: 13 }} /> : null}
    </Card>
  );
}
