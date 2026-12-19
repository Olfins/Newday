// En haut de l'écran Jour : rappel de sauvegarde (sans synchro, plus de 14 jours sans sauvegarde)
// et, sur iPhone dans Safari, le conseil d'ajouter Newday à l'écran d'accueil.
// Règle du rappel dans src/nudge.js.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { backupNudge, SNOOZE_DAYS } from '../nudge';
import { getLast, iosNotInstalled, markSaved, saveFile } from '../backup';
import { Btn, Card, Mu, Row } from './ui';
import { CloseIcon } from './icons';

const SNOOZE_KEY = 'newday.backupSnooze';
const IOS_KEY = 'newday.iosHint';

export default function BackupBanner({ S, sync }) {
  const [st, setSt] = useState(null); // { last, snooze, ios }
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([getLast(), AsyncStorage.getItem(SNOOZE_KEY).catch(() => null), AsyncStorage.getItem(IOS_KEY).catch(() => null)])
      .then(([last, sn, ios]) => setSt({ last, snooze: Number(sn) || 0, ios: !ios }));
  }, []);

  if (!st || !S || (sync && !sync.ready)) return null;
  const now = Date.now();
  const nudge = backupNudge({ syncOn: !!(sync && sync.on), last: st.last, snoozeUntil: st.snooze, since: S.tree && S.tree.since, now });
  const showIos = st.ios && iosNotInstalled();
  if (!nudge && !showIos && !msg) return null;

  const later = () => {
    const until = now + SNOOZE_DAYS * 86400000;
    AsyncStorage.setItem(SNOOZE_KEY, String(until)).catch(() => {});
    setSt((s) => ({ ...s, snooze: until }));
  };
  const save = async () => {
    const j = JSON.stringify(S);
    try {
      if (Platform.OS !== 'web') {
        await Clipboard.setStringAsync(j);
        setMsg(t('Sauvegarde copiée. Colle-la dans une note ou un mail pour la garder.'));
      } else {
        const r = await saveFile(j);
        if (r === 'cancel') return;
        setMsg(r === 'shared' ? t('Sauvegarde prête. Garde-la dans Fichiers, Notes ou un mail.') : t('Fichier de sauvegarde téléchargé.'));
      }
      const last = await markSaved();
      setSt((s) => ({ ...s, last }));
    } catch (e) {
      setMsg(t('Impossible de créer le fichier. Utilise la carte Sauvegarde, dans Réglages (roue dentée en haut).'));
    }
  };
  const closeIos = () => { AsyncStorage.setItem(IOS_KEY, '1').catch(() => {}); setSt((s) => ({ ...s, ios: false })); };

  return (
    <View style={{ gap: 10 }}>
      {nudge ? (
        <Card style={{ borderColor: C.accLine }}>
          <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>
            {nudge.days == null ? t('Tu n’as encore jamais sauvegardé tes données') : tn(nudge.days, 'Ta dernière sauvegarde date de {n} jour', 'Ta dernière sauvegarde date de {n} jours')}
          </Text>
          <Mu style={{ fontSize: 12, marginTop: 4 }}>{t('Garde une copie pour ne rien perdre si le navigateur efface ses données. Avec la synchro, plus besoin d’y penser.')}</Mu>
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Sauvegarder')} active onPress={save} style={{ flex: 1 }} />
            <Btn label={t('Plus tard')} ghost onPress={later} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : null}
      {msg ? <Mu style={{ textAlign: 'center' }}>{msg}</Mu> : null}
      {showIos ? (
        <Card>
          <Row style={{ gap: 10, alignItems: 'flex-start' }}>
            <Text style={{ flex: 1, color: C.tx, fontSize: 13 }}>
              {t('Ajoute Newday à l’écran d’accueil pour que Safari n’efface pas tes données : Partager, puis « Sur l’écran d’accueil ».')}
            </Text>
            <Pressable onPress={closeIos} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Fermer')}>
              <CloseIcon size={16} color={C.mu} />
            </Pressable>
          </Row>
        </Card>
      ) : null}
    </View>
  );
}
