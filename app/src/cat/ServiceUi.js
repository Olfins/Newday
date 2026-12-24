// Les deux services payants du chat, à l'écran : leurs boutons, au rayon Chat de la boutique (Shop.js), et le bas de leurs deux
// fenêtres (Creator.js, Passport.js). Ce qu'ils coûtent et ce qu'ils changent : services.js.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Btn, Mu, Row } from '../components/ui';
import { Coin } from '../components/Coin';
import { balance, missing } from './Fitting';
import { SERVICE_LOGO } from './logos';
import { SERVICES } from './services';

// open(id) : ouvre la fenêtre de ce service.
export default function Services({ open, style }) {
  return (
    <View style={[{ gap: 8 }, style]}>
      {SERVICES.map((x) => (
        <Pressable key={x.id} onPress={() => open(x.id)} accessibilityRole="button" accessibilityLabel={t('{x}, {n} pièces', { x: t(x.label), n: x.price })}
          style={({ pressed }) => ({ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.75 : 1 })}>
          <View style={{ width: 42, height: 42 }}><SvgXml xml={SERVICE_LOGO[x.id]} width={42} height={42} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: C.tx, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{t(x.label)}</Text>
            <Mu style={{ fontSize: 12, lineHeight: 16 }}>{t(x.desc)}</Mu>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Coin size={14} />
            <Text style={{ color: C.tx, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{x.price}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

// Le bas d'une fenêtre de service : le solde et ce qui restera ; Annuler, et un bouton qui dit ce qui va se passer.
// due : ce qu'il faudra payer (0 : rien n'a changé) ; hint : ce qu'on dit tant que rien n'a changé.
export function ServiceBar({ price, coins, due, hint, err, onCancel, onPay }) {
  const left = coins - price, short = left < 0;
  return (
    <View>
      <Text style={{ color: C.mu, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] }}>{short || due ? (short ? t('Solde {a}', { a: coins }) : balance({ coins, left })) : hint}</Text>
      {err ? <Text accessibilityLiveRegion="polite" style={{ color: C.red, fontSize: 13, marginTop: 4 }}>{err}</Text> : null}
      <Row style={{ marginTop: 10, gap: 10 }}>
        <Btn label={t('Annuler')} ghost onPress={onCancel} style={{ flex: 1, paddingHorizontal: 8 }} />
        <Btn label={short ? missing(-left) : tn(price, 'Changer pour {n} pièce', 'Changer pour {n} pièces')} active disabled={short || !due} onPress={onPay} style={{ flex: 2, paddingHorizontal: 8 }} />
      </Row>
    </View>
  );
}
