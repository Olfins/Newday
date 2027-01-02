// Le choix de la langue : français, русский ou English. La liste sert dans la page Réglages
// (LangList) ; LangPicker la montre dans la même petite fenêtre que les couleurs.
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { sheetBg } from './ui';
import { LANGS, t } from '../i18n';
import { CheckIcon } from './icons';

export function LangList({ current, onPick }) {
  return (
    <View style={{ marginTop: 8, borderRadius: 16, backgroundColor: C.rowBg, overflow: 'hidden' }}>
      {LANGS.map((l, i) => {
        const on = l.id === current;
        return (
          <Pressable key={l.id} onPress={() => onPick(l.id)} accessibilityRole="button" accessibilityState={{ selected: on }}
            accessibilityLabel={l.label}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14,
              borderTopWidth: i ? 1 : 0, borderTopColor: C.line, backgroundColor: pressed ? C.rowBg : 'transparent',
            })}>
            <View style={{ width: 32, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: C.chip }}>
              <Text style={{ color: C.tx, fontSize: 12, fontWeight: '600' }}>{l.short}</Text>
            </View>
            <Text style={{ flex: 1, color: C.tx, fontSize: 16 }}>{l.label}</Text>
            {on ? <CheckIcon size={18} color={C.hi} width={2.6} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function LangPicker({ visible, current, onPick, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable onPress={() => {}} style={{
          width: '100%', maxWidth: 520, margin: 0, padding: 20, paddingBottom: 34,
          borderTopLeftRadius: 28, borderTopRightRadius: 28, ...sheetBg(),
          borderWidth: 1, borderColor: C.accLine,
        }}>
          <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: C.ring, alignSelf: 'center', marginBottom: 14 }} />
          <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 20, fontWeight: '500' }}>{t('Langue')}</Text>
          <Text style={{ color: C.mu, fontSize: 13, marginTop: 2 }}>{t('Tes habitudes et tes notes ne changent pas.')}</Text>
          <LangList current={current} onPick={(id) => { onPick(id); onClose(); }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
