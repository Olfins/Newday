// La carte « Agenda » (dans Réglages) : s'abonner à un agenda par son lien iCal (mis à jour
// tout seul, voir src/agenda.js), ou importer une fois un fichier .ics.
import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { parseICS, mergeICS } from '../ics';
import { Btn, Card, Field, H, Mu, Row } from './ui';
import { readPicked } from './BackupCard';
import { locale, t, tn } from '../i18n';

const ERR = {
  url: 'Ce n’est pas un lien d’agenda. Il commence par https:// ou webcal://.',
  blocked: 'Ton agenda refuse d’être lu par un site web. L’abonnement marche dans l’app installée ; ici, utilise l’import d’un fichier .ics.',
  offline: 'Pas de connexion. Nouvel essai plus tard.',
  gone: 'Ce lien ne marche plus. Recopie le lien secret de ton agenda.',
  notcal: 'Ce lien ne renvoie pas un agenda au format iCal.',
  server: 'L’agenda ne répond pas. Nouvel essai plus tard.',
};

const when = (ms) => {
  const d = new Date(ms);
  const h = d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) + ' ' + h;
};

export default function AgendaCard({ update, T, agenda }) {
  const [msg, setMsg] = useState('');
  const [link, setLink] = useState('');
  const [help, setHelp] = useState(false);
  const busy = agenda && agenda.status === 'busy';
  const err = agenda && agenda.status === 'error' && agenda.err ? t(ERR[agenda.err] || ERR.server) : '';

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
      {agenda && agenda.on ? (
        <>
          <Mu>
            {busy ? t('Mise à jour…') : t('Abonné. Mis à jour à {h} : {n}.', { h: when(agenda.at), n: tn(agenda.n || 0, '{n} événement sur 14 jours', '{n} événements sur 14 jours') })}
          </Mu>
          <Mu style={{ fontSize: 12, marginTop: 4 }}>{t('Newday relit ton agenda à l’ouverture, au plus une fois par heure.')}</Mu>
          {err ? <Mu style={{ marginTop: 8 }}>{err}</Mu> : null}
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Mettre à jour')} onPress={agenda.refresh} disabled={busy} style={{ flex: 1 }} />
            <Btn label={t('Se désabonner')} ghost onPress={agenda.unsubscribe} style={{ flex: 1 }} />
          </Row>
        </>
      ) : agenda ? (
        <>
          <Mu>{t('Abonne-toi à ton agenda avec son lien secret (iCal) : tes cours et rendez-vous des 14 prochains jours arrivent tout seuls.')}</Mu>
          {help ? (
            <View style={{ marginTop: 8, gap: 4 }}>
              <Mu style={{ fontSize: 12 }}>{t('Google Agenda (sur ordinateur) : Paramètres de l’agenda, « Adresse secrète au format iCal ».')}</Mu>
              <Mu style={{ fontSize: 12 }}>{t('Outlook : Paramètres, Calendrier, Calendriers partagés, « Publier un calendrier », lien ICS.')}</Mu>
              <Mu style={{ fontSize: 12 }}>{t('iCloud : app Calendrier, partager l’agenda, « Calendrier public », copier le lien.')}</Mu>
              <Mu style={{ fontSize: 12 }}>{t('Le lien reste sur cet appareil : il donne accès à ton agenda.')}</Mu>
            </View>
          ) : (
            <Btn label={t('Où trouver ce lien ?')} ghost onPress={() => setHelp(true)} style={{ marginTop: 8, alignSelf: 'flex-start' }} textStyle={{ fontSize: 13 }} />
          )}
          <Field value={link} onChangeText={setLink} placeholder={t('Colle le lien de ton agenda (https:// ou webcal://)')} autoCapitalize="none" autoCorrect={false} style={{ marginTop: 10 }} />
          <Btn label={busy ? t('Lecture…') : t('S’abonner')} active disabled={busy || !link.trim()} onPress={() => agenda.subscribe(link).then((ok) => { if (ok) setLink(''); })} style={{ marginTop: 10 }} />
          {err ? <Mu style={{ marginTop: 8 }}>{err}</Mu> : null}
          {Platform.OS === 'web' ? (
            <Mu style={{ fontSize: 12, marginTop: 8 }}>{t('Sur le site, Google, Outlook et iCloud refusent souvent d’être lus par une page web. Si c’est le cas, importe un fichier .ics ci-dessous.')}</Mu>
          ) : null}
        </>
      ) : null}
      <View style={{ height: 1, backgroundColor: 'transparent', marginTop: 12 }} />
      <Mu style={{ fontSize: 12 }}>{t('Ou importe une fois un fichier .ics exporté de ton agenda (14 prochains jours).')}</Mu>
      <Btn label={t('Importer un agenda (.ics)')} ghost onPress={importICS} style={{ marginTop: 8, alignSelf: 'flex-start' }} textStyle={{ fontSize: 13 }} />
      {msg ? <Mu style={{ marginTop: 8 }}>{msg}</Mu> : null}
    </Card>
  );
}
