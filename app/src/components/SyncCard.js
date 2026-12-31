// Carte « Synchronisation » (page Réglages) et bandeau de choix en cas de conflit.
import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { C } from '../theme';
import { locale, t, tn } from '../i18n';
import { TOKEN_URL } from '../sync';
import { Btn, Card, Field, H, Mu, Row } from './ui';
import * as Clipboard from 'expo-clipboard';
import QRCode from './QRCode';

const ERR = {
  offline: 'Pas de connexion. Nouvel essai plus tard.',
  token: 'GitHub refuse cette clé. Vérifie qu’elle a bien la case « gist » et qu’elle n’a pas expiré.',
  limit: 'GitHub demande de patienter un peu. Nouvel essai plus tard.',
  server: 'GitHub ne répond pas. Nouvel essai plus tard.',
};

const hm = (ms) => new Date(ms).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const when = (ms) => {
  const d = new Date(ms);
  const same = d.toDateString() === new Date().toDateString();
  return same ? hm(ms) : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) + ' ' + hm(ms);
};

export default function SyncCard({ sync }) {
  const [key, setKey] = useState('');
  const [help, setHelp] = useState(false);
  if (!sync || !sync.ready) return null;
  const busy = sync.status === 'busy';
  const err = sync.status === 'error' && sync.err ? t(ERR[sync.err] || ERR.server) : '';

  if (!sync.on) {
    return (
      <Card>
        <H>{t('Synchronisation')}</H>
        <Mu>{t('Retrouve les mêmes données sur ton téléphone et ton ordinateur. Gratuit, avec ton compte GitHub : les données vont dans un Gist secret que toi seul connais.')}</Mu>
        {help ? (
          <View style={{ marginTop: 10, gap: 4 }}>
            <Mu>{t('1. Ouvre la page GitHub ci-dessous (connecte-toi si besoin).')}</Mu>
            <Mu>{t('2. Choisis « No expiration », laisse seulement la case « gist » cochée, puis « Generate token ».')}</Mu>
            <Mu>{t('3. Copie la clé (elle commence par ghp_) et colle-la ici.')}</Mu>
            <Mu>{t('4. Sur ton autre appareil, ouvre Newday et colle la même clé.')}</Mu>
            <Btn label={t('Créer une clé sur GitHub')} ghost onPress={() => Linking.openURL(TOKEN_URL)} style={{ marginTop: 6 }} />
          </View>
        ) : (
          <Btn label={t('Comment faire ?')} ghost onPress={() => setHelp(true)} style={{ marginTop: 8 }} textStyle={{ fontSize: 13 }} />
        )}
        <Mu style={{ marginTop: 10, fontSize: 12 }}>{t('Déjà activée sur un autre appareil ? Dans ses Réglages, touche « Ajouter un appareil » et scanne le QR code, ou colle ici le lien copié.')}</Mu>
        <Field value={key} onChangeText={setKey} placeholder={t('Colle ta clé GitHub (ghp_…) ou un lien de synchro')} secureTextEntry autoCapitalize="none" autoCorrect={false}
          style={{ marginTop: 10 }} />
        <Btn label={busy ? t('Connexion…') : t('Activer la synchro')} active disabled={busy || !key.trim()} onPress={() => sync.connect(key).then(() => setKey(''))} style={{ marginTop: 10 }} />
        {err ? <Mu style={{ marginTop: 8 }}>{err}</Mu> : null}
      </Card>
    );
  }

  return (
    <Card>
      <H>{t('Synchronisation')}</H>
      <Mu>
        {busy ? t('Synchronisation…') : sync.at ? t('Synchronisé à {h}.', { h: when(sync.at) }) : t('Synchro activée.')}
        {' '}{t('Tes changements partent tout seuls vers tes autres appareils.')}
      </Mu>
      {err ? <Mu style={{ marginTop: 8 }}>{err}</Mu> : null}
      {sync.conflict ? <Conflict sync={sync} inCard /> : null}
      <Row style={{ marginTop: 10 }}>
        <Btn label={t('Synchroniser')} onPress={sync.sync} disabled={busy || !!sync.conflict} style={{ flex: 1 }} />
        <Btn label={t('Arrêter la synchro')} ghost onPress={sync.disconnect} style={{ flex: 1 }} />
      </Row>
      {sync.link ? <AddDevice link={sync.link} /> : null}
    </Card>
  );
}

// « Ajouter un appareil » : un QR code à scanner avec l'appareil photo de l'autre appareil,
// ou le lien à copier. Le lien contient la clé : on ne le montre qu'à la demande.
function AddDevice({ link }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  if (!open) return <Btn label={t('Ajouter un appareil')} ghost onPress={() => setOpen(true)} style={{ marginTop: 8 }} textStyle={{ fontSize: 13 }} />;
  const copy = async () => {
    try { await Clipboard.setStringAsync(link); setMsg(t('Lien copié. Colle-le dans la carte Synchronisation de l’autre appareil.')); }
    catch (e) { setMsg(t('Impossible de copier le lien.')); }
  };
  return (
    <View style={{ marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: C.field, alignItems: 'center' }}>
      <Text style={{ color: C.tx, fontWeight: '600', alignSelf: 'flex-start' }}>{t('Ajouter un appareil')}</Text>
      <Mu style={{ marginTop: 4, marginBottom: 12, alignSelf: 'flex-start' }}>
        {t('Scanne ce code avec l’appareil photo de l’autre appareil : Newday s’ouvre et se synchronise tout seul.')}
      </Mu>
      <View style={{ borderRadius: 12, overflow: 'hidden' }}><QRCode value={link} size={200} /></View>
      <Mu style={{ marginTop: 12, fontSize: 12, alignSelf: 'flex-start' }}>
        {t('Sur iPhone, si Newday est sur l’écran d’accueil, copie plutôt le lien et colle-le dans ses Réglages : l’appareil photo ouvre Safari, pas l’app.')}
      </Mu>
      <Mu style={{ marginTop: 6, fontSize: 12, alignSelf: 'flex-start' }}>{t('Ce code donne accès à tes données : ne le montre qu’à toi.')}</Mu>
      <Row style={{ marginTop: 10, alignSelf: 'stretch' }}>
        <Btn label={t('Copier le lien')} onPress={copy} style={{ flex: 1 }} />
        <Btn label={t('Masquer')} ghost onPress={() => { setOpen(false); setMsg(''); }} style={{ flex: 1 }} />
      </Row>
      {msg ? <Mu style={{ marginTop: 8, alignSelf: 'flex-start' }}>{msg}</Mu> : null}
    </View>
  );
}

// Les deux appareils ont changé depuis la dernière synchro : on demande lequel garder.
export function Conflict({ sync, inCard }) {
  const r = sync.conflict;
  if (!r) return null;
  const days = (o) => Object.keys(o.d || {}).length;
  const box = (
    <View style={{ marginTop: inCard ? 12 : 0, padding: inCard ? 12 : 0, borderRadius: 14, backgroundColor: inCard ? C.field : 'transparent' }}>
      <Text style={{ color: C.tx, fontWeight: '600' }}>{t('Quelles données garder ?')}</Text>
      <Mu style={{ marginTop: 4 }}>
        {t('Cet appareil et ton autre appareil ont changé tous les deux depuis la dernière synchro. Celles que tu ne gardes pas seront remplacées.')}
      </Mu>
      <Mu style={{ marginTop: 4 }}>
        {t('En ligne : {a}, modifiées le {d}.', { a: tn(days(r), '{n} jour suivi', '{n} jours suivis'), d: r.u ? when(r.u) : '—' })}
      </Mu>
      {sync.two ? <Mu style={{ marginTop: 8, color: C.tx }}>{t('Chaque appareil a aussi son profil d’ami. Celui que tu ne gardes pas sera supprimé en ligne, avec ses amis.')}</Mu> : null}
      <Row style={{ marginTop: 10 }}>
        <Btn label={t('Garder cet appareil')} ghost onPress={() => sync.resolve('here')} style={{ flex: 1 }} />
        <Btn label={t('Prendre les données en ligne')} active onPress={() => sync.resolve('there')} style={{ flex: 1 }} />
      </Row>
    </View>
  );
  return inCard ? box : <Card>{box}</Card>;
}
