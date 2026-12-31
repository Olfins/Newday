// La carte « Sauvegarde » (dans Réglages) : enregistrer ses données dans un fichier,
// les restaurer, ou passer par le copier-coller.
import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { C } from '../theme';
import { parseBackup } from '../store';
import { getLast, markSaved, saveFile } from '../backup';
import { Btn, Card, Field, H, Mu, Row } from './ui';
import { t, tn } from '../i18n';
// Lit un fichier choisi avec le sélecteur (web ou téléphone).
export async function readPicked(asset) {
  if (asset.file && asset.file.text) return asset.file.text();
  const r = await fetch(asset.uri);
  return r.text();
}

// « Dernière sauvegarde : il y a 3 jours », pour penser à en refaire une.
function lastLine(ms) {
  if (!ms) return t('Pas encore de sauvegarde depuis cet appareil.');
  const days = Math.floor((Date.now() - ms) / 86400000);
  if (days < 1) return t('Dernière sauvegarde : aujourd’hui.');
  return tn(days, 'Dernière sauvegarde : il y a {n} jour.', 'Dernière sauvegarde : il y a {n} jours.') + (days >= 30 ? ' ' + t('Pense à en refaire une.') : '');
}

export default function BackupCard({ S, replace }) {
  const [txt, setTxt] = useState('');
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState(false);
  const [pending, setPending] = useState(null); // sauvegarde lue, en attente de confirmation
  const [last, setLast] = useState(null); // date de la dernière sauvegarde faite sur cet appareil
  const web = Platform.OS === 'web';
  useEffect(() => { getLast().then(setLast); }, []);
  const saved = () => { markSaved().then(setLast); };

  const ask = (raw) => {
    try { setPending(parseBackup(raw)); setMsg(''); }
    catch (e) { setPending(null); setMsg(t('Ce n’est pas une sauvegarde Newday valide.')); }
  };
  const saveIt = async () => {
    const j = JSON.stringify(S);
    if (!web) { setPaste(true); copyIt(); return; }
    try {
      const r = await saveFile(j);
      if (r === 'shared') { setMsg(t('Sauvegarde prête. Garde-la dans Fichiers, Notes ou un mail.')); saved(); }
      else if (r === 'downloaded') { setMsg(t('Fichier de sauvegarde téléchargé.')); saved(); }
    } catch (e) { setMsg(t('Impossible de créer le fichier. Utilise le copier-coller en dessous.')); setPaste(true); }
  };
  const openIt = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: web ? '.json,application/json,text/plain' : '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets || !res.assets[0]) return;
      ask(await readPicked(res.assets[0]));
    } catch (e) { setMsg(t('Fichier illisible.')); }
  };
  const copyIt = async () => {
    // Le texte ne s'affiche pas : il contient l'accès au profil d'ami. S'il faut le copier à la main, on le montre sans cet accès.
    try { await Clipboard.setStringAsync(JSON.stringify(S)); setTxt(''); setMsg(t('Sauvegarde copiée. Colle-la dans une note ou un mail pour la garder.')); saved(); }
    catch (e) { const { amis, ...rest } = S; setTxt(JSON.stringify(rest)); setMsg(t('Sélectionne et copie le texte ci-dessus.') + (amis && amis.id ? ' ' + t('Il ne contient pas ton profil d’ami.') : '')); }
  };
  const days = pending ? Object.keys(pending.d || {}).length : 0;

  return (
    <Card>
      <H>{t('Sauvegarde')}</H>
      <Mu>{t('Tes données restent sur cet appareil. Garde une copie pour ne rien perdre, ou pour passer de Safari à l’app sur l’écran d’accueil.')}</Mu>
      <Mu style={{ marginTop: 6 }}>{t('Garde ce fichier pour toi : il donne accès à tout, même à ton profil d’ami.')}</Mu>
      {last !== null ? <Mu style={{ marginTop: 6 }}>{lastLine(last)}</Mu> : null}
      <Row style={{ marginTop: 10 }}>
        <Btn label={t('Sauvegarder')} active onPress={saveIt} style={{ flex: 1 }} />
        <Btn label={t('Restaurer')} ghost onPress={openIt} style={{ flex: 1 }} />
      </Row>
      {pending ? (
        <View style={{ marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: C.field }}>
          <Text style={{ color: C.tx, fontWeight: '600' }}>{t('Remplacer tes données actuelles ?')}</Text>
          <Mu style={{ marginTop: 4 }}>
            {t('Cette sauvegarde contient {a} et {b}. Ce qui est sur cet appareil sera remplacé.', { a: tn(pending.h.length, '{n} habitude', '{n} habitudes'), b: tn(days, '{n} jour suivi', '{n} jours suivis') })}
          </Mu>
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Annuler')} ghost onPress={() => setPending(null)} style={{ flex: 1 }} />
            <Btn label={t('Remplacer')} active onPress={() => { replace(pending); setPending(null); setTxt(''); setMsg(t('Sauvegarde restaurée.')); }} style={{ flex: 1 }} />
          </Row>
        </View>
      ) : null}
      {msg ? <Mu style={{ marginTop: 8 }}>{msg}</Mu> : null}
      {paste ? (
        <>
          <Mu style={{ marginTop: 10 }}>{t('Copier-coller : colle ici une sauvegarde (même de l’ancienne version) pour la restaurer.')}</Mu>
          <Field value={txt} onChangeText={setTxt} multiline placeholder={t('Colle ici une sauvegarde')}
            style={{ minHeight: 90, maxHeight: 160, textAlignVertical: 'top', fontSize: 12 }} />
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Copier mes données')} onPress={copyIt} style={{ flex: 1 }} />
            <Btn label={t('Restaurer le texte')} ghost onPress={() => ask(txt)} style={{ flex: 1 }} />
          </Row>
        </>
      ) : (
        <Btn label={t('Copier-coller à la place')} ghost onPress={() => setPaste(true)} style={{ marginTop: 8 }} textStyle={{ fontSize: 13 }} />
      )}
    </Card>
  );
}
