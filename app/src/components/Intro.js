// Petite visite au premier lancement : trois écrans (habitudes, chat, réglages).
// Seulement pour un nouvel utilisateur (aucun jour suivi) ; vue une fois par appareil.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C } from '../theme';
import { t } from '../i18n';
import { Btn, Row, sheetBg } from './ui';
import { CatIcon, GearIcon, HomeIcon } from './icons';

export const INTRO_KEY = 'newday.intro';

const STEPS = [
  { Icon: HomeIcon, title: 'Bienvenue dans Newday', body: 'Chaque jour, coche tes habitudes, note tes tâches, ton humeur et ton sommeil. L’écran Jour réunit tout ce qui compte aujourd’hui.' },
  { Icon: CatIcon, title: 'Un chat qui vit avec toi', body: 'Tu vas créer ton chat. Il suit tes habitudes, grandit avec ta régularité, et les pièces gagnées meublent sa pièce.' },
  { Icon: GearIcon, title: 'Tout se règle ici', body: 'La roue dentée en haut à droite : design, langue, rappels, agenda, synchronisation entre appareils et sauvegarde.' },
];

// onReady : la visite est finie, ou n’a pas lieu d’être (la création du chat peut commencer).
export default function Intro({ S, onReady }) {
  const [show, setShow] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!S) return;
    AsyncStorage.getItem(INTRO_KEY).then((v) => {
      if (v) return onReady();
      const fresh = !Object.values(S.d || {}).some((a) => a && a.length) && !(S.t || []).length;
      if (fresh) setShow(true);
      else { AsyncStorage.setItem(INTRO_KEY, '1').catch(() => {}); onReady(); } // déjà utilisateur : pas de visite
    }).catch(onReady);
  }, [!!S]);
  if (!show) return null;
  const done = () => { AsyncStorage.setItem(INTRO_KEY, '1').catch(() => {}); setShow(false); onReady(); };
  const st = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={done}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 420, padding: 24, borderRadius: 28, ...sheetBg(), borderWidth: 1, borderColor: C.accLine }}>
          <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: C.lav2, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', borderWidth: 1, borderColor: C.accLine }}>
            <st.Icon size={32} color={C.acc} />
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 26, fontWeight: C.titleW, textAlign: 'center', marginTop: 18 }}>{t(st.title)}</Text>
          <Text style={{ color: C.mu, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10 }}>{t(st.body)}</Text>
          <View accessible accessibilityLabel={t('Étape {a} sur {b}', { a: i + 1, b: STEPS.length })}
            style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 20 }}>
            {STEPS.map((_, j) => <View key={j} style={{ width: j === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: j === i ? C.pri : C.line }} />)}
          </View>
          <Row style={{ marginTop: 20 }}>
            {!last ? <Btn label={t('Passer')} ghost onPress={done} style={{ flex: 1 }} /> : null}
            <Btn label={last ? t('C’est parti') : t('Suivant')} active onPress={() => (last ? done() : setI(i + 1))} style={{ flex: 1 }} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}
