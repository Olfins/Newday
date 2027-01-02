// Le changement de prénom : une petite fenêtre façon passeport. Sa photo, son prénom, la date de son arrivée, et le champ pour
// le nouveau. On ne paie qu'en confirmant, et seulement si le prénom change vraiment (services.js) ; fermer ne coûte rien.
// onClose(mot) : après un paiement, ce que la boutique affiche ; rien si on quitte.
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { fmt } from '../dates';
import { Field, Row, sheetBg } from '../components/ui';
import { CloseIcon } from '../components/icons';
import { announce, useReduceMotion } from '../motion';
import { wallet } from '../bonsai/coins';
import CatArt from './CatArt';
import { cleanName, NAME_MAX } from './catalog';
import { useTill } from './Fitting';
import { ServiceBar } from './ServiceUi';
import { changeName, nameDue } from './services';

const PAPER = '#F6EEDC', INK = '#2A2320', SOFT = '#6B5F52', COVER = '#7A352D', GOLD = '#E6C36A';
const MONO = Platform.select({ web: 'ui-monospace, Menlo, Consolas, monospace', ios: 'Menlo', default: 'monospace' });
// Le tampon : une patte dans un rond, à l'encre bordeaux.
const STAMP = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><g transform="rotate(-14 30 30)" fill="#8E3F36"><circle cx="30" cy="30" r="27" fill="none" stroke="#8E3F36" stroke-width="2.4"/><circle cx="30" cy="30" r="22.5" fill="none" stroke="#8E3F36" stroke-width="1.1"/><path d="M30 28.4C36.4 28.4 41.4 34.4 40.4 39.4C39.4 44 34.2 42.4 30 42.4C25.8 42.4 20.6 44 19.6 39.4C18.6 34.4 23.6 28.4 30 28.4Z"/><ellipse cx="18.6" cy="26.2" rx="3.5" ry="4.8" transform="rotate(-24 18.6 26.2)"/><ellipse cx="25.8" cy="20.4" rx="3.7" ry="5.2" transform="rotate(-7 25.8 20.4)"/><ellipse cx="34.2" cy="20.4" rx="3.7" ry="5.2" transform="rotate(7 34.2 20.4)"/><ellipse cx="41.4" cy="26.2" rx="3.5" ry="4.8" transform="rotate(24 41.4 26.2)"/></g></svg>';
// Les deux lignes du bas, comme sur un vrai passeport (décoratives : le lecteur d'écran les passe).
const row = (x) => (x.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '<') + '<'.repeat(36)).slice(0, 36);
const Tag = ({ children, style }) => <Text style={[{ color: SOFT, fontSize: 11 }, style]}>{children}</Text>;

export default function Passport({ S, update, T, cat, onClose }) {
  const [name, setName] = useState(''), [err, setErr] = useState(null);
  const till = useTill(S, update), calm = useReduceMotion(), insets = useSafeAreaInsets();
  const day = useRef(T).current; // le jour des prix : celui où la fenêtre s'ouvre (si minuit passe, on paie bien ce qu'on a vu)
  const purse = (s) => wallet(s, T), coins = purse(S), due = nameDue(S, name, day), next = cleanName(name);
  const leave = () => { if (!till.busy()) onClose(); };
  const save = () => {
    if (till.busy() || !due || coins < due) return;
    setErr(null);
    till.pay((s) => { changeName(s, next, purse, day); }, (now) => !nameDue(now, next), () => { const said = t('C’est noté : ton chat s’appelle {x}.', { x: next }); announce(said); onClose(said); }, () => setErr(t('Le paiement n’a pas pu se faire : rien n’a changé.')));
  };
  return (
    <Modal visible transparent animationType={calm ? 'none' : 'fade'} onRequestClose={leave}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable onPress={leave} accessibilityLabel={t('Fermer')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.65)' }} />
        <ScrollView pointerEvents="box-none" keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
          <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, ...sheetBg(C.card), borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14 }}>
            <Row style={{ marginBottom: 10, gap: 8 }}>
              <Text accessibilityRole="header" style={{ flex: 1, color: C.ti || C.tx, fontFamily: C.serif, fontSize: 20, fontWeight: C.titleW }}>{t('Changement de prénom')}</Text>
              <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={6}
                style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.chip, opacity: pressed ? 0.7 : 1 })}>
                <CloseIcon size={18} color={C.tx} />
              </Pressable>
            </Row>

            <View style={{ backgroundColor: COVER, borderRadius: 14, padding: 7 }}>
              <Text style={{ color: GOLD, fontFamily: C.serif, fontSize: 15, fontWeight: '600', textAlign: 'center', marginTop: 1, marginBottom: 6 }}>{t('Passeport de chat')}</Text>
              <View style={{ backgroundColor: PAPER, borderRadius: 9, padding: 12, overflow: 'hidden' }}>
                <Row style={{ gap: 14, alignItems: 'flex-start' }}>
                  <View style={{ width: 96, height: 112, borderRadius: 6, backgroundColor: '#C6D6CC', borderWidth: 1, borderColor: '#B9AD95', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
                    <CatArt S={S} T={T} size={94} head label={t('La photo de {x}', { x: cat.name })} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Tag>{t('Prénom actuel')}</Tag>
                    <Text numberOfLines={2} style={{ color: INK, fontSize: 20, lineHeight: 25, fontWeight: '700' }}>{cat.name}</Text>
                    {cat.since ? <><Tag style={{ marginTop: 8 }}>{t('Chez toi depuis le')}</Tag><Text style={{ color: INK, fontSize: 14 }}>{fmt(cat.since, { day: 'numeric', month: 'long', year: 'numeric' })}</Text></> : null}
                  </View>
                  <View pointerEvents="none" style={{ position: 'absolute', right: -8, bottom: -26, opacity: 0.32 }}><SvgXml xml={STAMP} width={62} height={62} /></View>
                </Row>
                <Tag style={{ marginTop: 14 }}>{t('Nouveau prénom')}</Tag>
                <Field value={name} onChangeText={setName} placeholder={t('Son nouveau prénom')} placeholderTextColor="#8C7F6C" selectionColor={COVER} accessibilityLabel={t('Nouveau prénom')} maxLength={NAME_MAX} returnKeyType="done"
                  style={{ marginTop: 4, color: INK, backgroundColor: '#FFFBF1', borderColor: '#B9AD95', outlineColor: COVER, fontSize: 17 }} />
                <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginTop: 12, overflow: 'hidden' }}>
                  {['P<CHA<' + (next || cat.name), (cat.since || '').replace(/-/g, '') + '<CHAT'].map((x, i) => <Text key={i} numberOfLines={1} ellipsizeMode="clip" style={{ color: INK, opacity: 0.62, fontFamily: MONO, fontSize: 12, lineHeight: 17 }}>{row(x)}</Text>)}
                </View>
              </View>
            </View>

            <View style={{ marginTop: 12 }}><ServiceBar id="name" T={day} coins={coins} due={due} hint={t('Tu ne paies qu’en confirmant.')} err={err} onCancel={leave} onPay={save} /></View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
