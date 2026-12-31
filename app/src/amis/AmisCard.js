// La carte « Amis » de l'onglet Chat, sous celle du chat : trois têtes, une phrase, et une pastille quand une demande attend.
import React from 'react';
import { Text, View } from 'react-native';
import Cat from '../cat/Cat';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Card, H, Mu } from '../components/ui';
import { CatIcon, ChevronIcon } from '../components/icons';
import { byName } from './liste';
import { vu } from './profil';
import { Tap } from './parts';

export function Badge({ n, style }) {
  return n ? <View style={[{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: C.pri, alignItems: 'center', justifyContent: 'center' }, style]}><Text style={{ color: C.onPri, fontSize: 12, fontWeight: '700' }}>{n}</Text></View> : null;
}

export default function AmisCard({ amis, onOpen }) {
  if (!amis || !amis.on) return null;
  const n = amis.recues.length, few = byName(amis.amis).slice(0, 3).map((a) => vu(a).chat);
  const line = n ? tn(n, '{n} demande t’attend.', '{n} demandes t’attendent.')
    : !amis.has ? (amis.kept ? t('Un ami t’a donné son code. Crée ton profil pour lui répondre.') : t('Ajoute tes amis et retrouve leurs chats ici.'))
      : amis.amis.length ? tn(amis.amis.length, '{n} ami et son chat.', '{n} amis et leurs chats.') : t('Donne ton code à un ami pour commencer.');
  return (
    <Tap onPress={onOpen} label={t('Amis') + '. ' + line}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
          <View style={{ flexDirection: 'row', paddingLeft: few.length > 1 ? 0 : 0 }}>
            {(few.length ? few : [null]).map((c, i) => (
              <View key={i} style={{ width: 44, height: 44, borderRadius: 22, marginLeft: i ? -14 : 0, zIndex: 3 - i, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: C.sheet, borderWidth: 1, borderColor: C.accLine }}>
                {c ? <Cat look={c.look} state={{ stage: c.stage, wear: c.wear }} size={40} head /> : <CatIcon size={22} color={C.hi} />}
              </View>
            ))}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <H style={{ marginBottom: 0 }}>{t('Amis')}</H>
            <Mu>{line}</Mu>
          </View>
          <Badge n={n} />
          <ChevronIcon size={18} color={C.mu} />
        </View>
      </Card>
    </Tap>
  );
}
