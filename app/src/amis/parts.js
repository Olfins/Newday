// Les morceaux de la page Amis : le portrait d'un chat, mon code (copier, partager, QR), la phrase d'un résultat.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import Cat from '../cat/Cat';
import { STAGES } from '../cat/stages';
import { announce } from '../motion';
import { C } from '../theme';
import { t } from '../i18n';
import { Btn, Card, H, Mu, Row } from '../components/ui';
import { CatIcon } from '../components/icons';
import QRCode from '../components/QRCode';
import { friendLink, showCode } from './code';

export const TALL = { minHeight: 44 }; // la zone à toucher des boutons de la page
export const stageName = (chat) => (chat ? t(STAGES[chat.stage]) : '');

// Le chat d'une personne (profil.js chatVu), posé sur un fond doux. live : il bouge (dans sa fiche) ; sinon, une image fixe.
export function Portrait({ chat, size = 116, live, label, style }) {
  return (
    <View style={[{ borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.field, alignItems: 'center', justifyContent: 'flex-end', height: size + 18, paddingBottom: 6 }, style]}>
      <LinearGradient colors={[C.accSoft, 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} pointerEvents="none" />
      {/* son ombre au sol */}
      <Svg width={size * 0.72} height={size * 0.16} viewBox="0 0 72 16" style={{ position: 'absolute', bottom: 6 }} pointerEvents="none">
        <Defs><RadialGradient id="nd-ami-sol" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#000" stopOpacity="0.5" /><Stop offset="0.55" stopColor="#000" stopOpacity="0.28" /><Stop offset="1" stopColor="#000" stopOpacity="0" /></RadialGradient></Defs>
        <Ellipse cx="36" cy="8" rx="36" ry="8" fill="url(#nd-ami-sol)" />
      </Svg>
      {chat ? <Cat look={chat.look} state={{ stage: chat.stage, wear: chat.wear }} size={size} live={live} turn={live} label={label} />
        : <View accessible accessibilityRole="image" accessibilityLabel={t('Pas encore de chat')} style={{ height: size, justifyContent: 'center', opacity: 0.45 }}><CatIcon size={size * 0.4} color={C.mu} /></View>}
    </View>
  );
}

// Une phrase courte qui répond à un geste, lue aussi par le lecteur d'écran.
export function Said({ text, bad, style }) {
  useEffect(() => { if (text) announce(text); }, [text]);
  return text ? <Text style={[{ color: bad ? C.red : C.tx, fontSize: 14, lineHeight: 20, marginTop: 10 }, style]}>{text}</Text> : null;
}

const siteBase = () => (typeof location !== 'undefined' ? location.origin + location.pathname : '');
const canShare = () => Platform.OS === 'web' && typeof navigator !== 'undefined' && !!navigator.share;

export function MyCode({ code }) {
  const [qr, setQr] = useState(false), [msg, setMsg] = useState(''), link = friendLink(siteBase(), code), gone = useRef(0);
  useEffect(() => () => clearTimeout(gone.current), []);
  const say = (x) => { setMsg(x); clearTimeout(gone.current); gone.current = setTimeout(() => setMsg(''), 4000); };
  const copy = async (text, ok) => { try { await Clipboard.setStringAsync(text); say(ok); } catch (e) { say(t('Impossible de copier. Recopie le code à la main.')); } };
  const share = async () => {
    if (!canShare()) return copy(link, t('Lien copié.'));
    try { await navigator.share({ title: 'Newday', text: t('Ajoute-moi sur Newday, mon code ami est {c}', { c: showCode(code) }), url: link }); } catch (e) { if (!e || e.name !== 'AbortError') copy(link, t('Lien copié.')); }
  };
  return (
    <Card hero style={C.snow && { paddingTop: 26 }}>{/* (sous la neige du design Noël) */}
      <H>{t('Ton code ami')}</H>
      <Mu>{t('Donne-le à un ami : il le tape chez lui, et tu reçois sa demande.')}</Mu>
      {/* (lu signe par signe : « A B C D », pas un mot) */}
      <Text selectable accessibilityLabel={code.split('').join(' ')} style={{ color: C.hi, fontSize: 32, lineHeight: 40, fontWeight: '600', letterSpacing: 3, textAlign: 'center', marginVertical: 14, fontVariant: ['tabular-nums'] }}>{showCode(code)}</Text>
      <Row>
        <Btn label={t('Copier')} active onPress={() => copy(showCode(code), t('Code copié.'))} style={[TALL, { flex: 1, paddingHorizontal: 8 }]} />
        <Btn label={canShare() ? t('Partager') : t('Copier le lien')} onPress={share} style={[TALL, { flex: 1, paddingHorizontal: 8 }]} />
        <Btn label={qr ? t('Masquer') : t('QR code')} ghost onPress={() => setQr(!qr)} style={[TALL, { flex: 1, paddingHorizontal: 8 }]} />
      </Row>
      <Said text={msg} style={{ textAlign: 'center' }} />
      {qr ? (
        <View style={{ alignItems: 'center', marginTop: 16 }}>
          <View style={{ borderRadius: 14, overflow: 'hidden' }}><QRCode value={link} size={200} /></View>
          <Mu style={{ marginTop: 10, textAlign: 'center' }}>{t('Ton ami le scanne avec son appareil photo : ton code s’écrit tout seul chez lui.')}</Mu>
        </View>
      ) : null}
    </Card>
  );
}

// Un bouton rond de fermeture ou une ligne à toucher : la même façon de s'éclaircir quand on appuie.
export const Tap = ({ onPress, label, style, children, ...p }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} {...p} style={({ pressed }) => [style, pressed && { opacity: 0.7 }]}>{children}</Pressable>
);
