// Le choix de la langue : français, русский ou English. Même petite fenêtre que les couleurs.
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { LANGS, t } from '../i18n';
import { CheckIcon } from './icons';

export default function LangPicker({ visible, current, onPick, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable onPress={() => {}} style={{
          width: '100%', maxWidth: 520, margin: 0, padding: 20, paddingBottom: 34,
          borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#1C1C1E',
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
        }}>
          <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', alignSelf: 'center', marginBottom: 14 }} />
          <Text style={{ fontFamily: C.serif, color: '#FFFFFF', fontSize: 20, fontWeight: '700' }}>{t('Langue')}</Text>
          <Text style={{ color: 'rgba(235,235,245,0.6)', fontSize: 13, marginTop: 2 }}>{t('Tes habitudes et tes notes ne changent pas.')}</Text>
          <View style={{ marginTop: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
            {LANGS.map((l, i) => {
              const on = l.id === current;
              return (
                <Pressable key={l.id} onPress={() => { onPick(l.id); onClose(); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                  accessibilityLabel={l.label}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14,
                    borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.08)', backgroundColor: pressed ? 'rgba(255,255,255,0.06)' : 'transparent',
                  })}>
                  <View style={{ width: 32, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.10)' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{l.short}</Text>
                  </View>
                  <Text style={{ flex: 1, color: '#FFFFFF', fontSize: 16 }}>{l.label}</Text>
                  {on ? <CheckIcon size={18} color="#FFFFFF" width={2.6} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
