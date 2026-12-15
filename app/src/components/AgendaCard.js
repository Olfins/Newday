// La carte « Agenda » (dans Réglages) : importer un agenda au format .ics.
import React, { useState } from 'react';
import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { parseICS, mergeICS } from '../ics';
import { Btn, Card, H, Mu } from './ui';
import { readPicked } from './BackupCard';
import { t, tn } from '../i18n';

export default function AgendaCard({ update, T }) {
  const [msg, setMsg] = useState('');
  const importICS = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: Platform.OS === 'web' ? '.ics,text/calendar' : ['text/calendar', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets || !res.assets[0]) return;
      const found = parseICS(await readPicked(res.assets[0]));
      const n = Object.values(found).reduce((a, v) => a + v.length, 0);
      update((s) => mergeICS(s, T, found));
      setMsg(tn(n, 'Agenda importé : {n} événement sur 14 jours.', 'Agenda importé : {n} événements sur 14 jours.'));
    } catch (e) {
      setMsg(t('Fichier .ics illisible.'));
    }
  };
  return (
    <Card>
      <H>{t('Agenda')}</H>
      <Mu>{t('Importe les 14 prochains jours d’un agenda exporté au format .ics (Google, Outlook, iCloud).')}</Mu>
      <Btn label={t('Importer un agenda (.ics)')} ghost onPress={importICS} style={{ marginTop: 10, alignSelf: 'flex-start' }} textStyle={{ fontSize: 13 }} />
      {msg ? <Mu style={{ marginTop: 8 }}>{msg}</Mu> : null}
    </Card>
  );
}
