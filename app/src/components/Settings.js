// La page « Réglages » (roue dentée en haut à droite) : tout ce qui se règle une fois,
// regroupé au même endroit. Apparence (design, langue), écran Jour, agenda, rappels,
// synchronisation et sauvegarde. Ouverte depuis « Personnaliser cet écran » (focus = 'day'),
// elle commence par l'écran Jour.
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, DESIGN_ORDER, SEASON_ORDER } from '../theme';
import { t } from '../i18n';
import { Card, Mu, Row, pageBg } from './ui';
import { Group } from './PalettePicker';
import { LangList } from './LangPicker';
import RemindersCard from './RemindersCard';
import SyncCard from './SyncCard';
import BackupCard from './BackupCard';
import AgendaCard from './AgendaCard';
import DayLayoutCard from './DayLayoutCard';
import { MeteoCard } from '../univers/FenetreMeteo';

export function SectionTitle({ children }) {
  return (
    <Text accessibilityRole="header" style={{ color: C.acc, fontSize: 12, fontWeight: '600', marginTop: 10, marginLeft: 4 }}>
      {children}
    </Text>
  );
}

export default function Settings({ visible, focus, onClose, S, update, replace, T, sync, rem, agenda, theme, lang, onPalette, onLang }) {
  const day = (
    <>
      <SectionTitle>{t('Écran Jour')}</SectionTitle>
      {C.univers ? <MeteoCard /> : null}
      <DayLayoutCard S={S} update={update} />
    </>
  );
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={{ flex: 1, ...pageBg(), paddingTop: insets.top }}>
        <Row style={{ paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <Text accessibilityRole="header" style={{ flex: 1, fontFamily: C.serif, color: C.ti || C.tx, fontSize: 30, fontWeight: C.titleW }}>{t('Réglages')}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={8}
            style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.pri, opacity: pressed ? 0.8 : 1 })}>
            <Text style={{ color: C.onPri, fontWeight: '600' }}>{t('OK')}</Text>
          </Pressable>
        </Row>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40 + insets.bottom, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' }}
          keyboardShouldPersistTaps="handled">
          {focus === 'day' ? day : null}
          <SectionTitle>{t('Apparence')}</SectionTitle>
          <Card>
            <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{t('Design')}</Text>
            <Group names={DESIGN_ORDER} current={theme} onPick={onPalette} sub />
            <Mu style={{ fontSize: 12, marginTop: 12, marginLeft: 4 }}>{t('Thème de saison')}</Mu>
            <Group names={SEASON_ORDER} current={theme} onPick={onPalette} sub />
            <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600', marginTop: 16 }}>{t('Langue')}</Text>
            <LangList current={lang} onPick={onLang} />
          </Card>

          {focus !== 'day' ? day : null}

          <SectionTitle>{t('Organisation')}</SectionTitle>
          <AgendaCard update={update} T={T} agenda={agenda} />
          <RemindersCard rem={rem} />

          <SectionTitle>{t('Tes données')}</SectionTitle>
          <SyncCard sync={sync} />
          <BackupCard S={S} replace={replace} />
        </ScrollView>
      </View>
    </Modal>
  );
}
