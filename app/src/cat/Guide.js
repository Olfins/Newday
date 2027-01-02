// L'explication du suivi, diapositive par diapositive, juste après l'adoption du chat (et sur demande ensuite).
// Ton de campagne de prévention : clair, calme, jamais culpabilisant. Sans rien gâcher : les étapes
// suivantes, les états les plus marqués et la boutique restent des surprises.
import React, { useRef, useState } from 'react';
import { Animated, Easing, Modal, PanResponder, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useReduceMotion } from '../motion';
import { C } from '../theme';
import { t } from '../i18n';
import { Btn, Row, sheetBg } from '../components/ui';
import { CategoryIcon } from '../components/CategoryPicker';
import { CONFIG } from './config';
import Cat from './Cat';
import { homeOf, wearOf } from './home';
import Room from './Room';
import { layoutOf } from './free';
import { stageOf } from './now';
import { STAGES } from './stages';

const back = () => C.cadre || '#24483B';
const Frame = ({ children, h = 210 }) => <View style={{ height: h, borderRadius: 18, backgroundColor: back(), alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{children}</View>;
const Label = ({ children }) => <Text style={{ color: '#F3E6C8', fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 2 }}>{children}</Text>;

const NEEDS = [['sport', 'Sport', 'sa silhouette'], ['soin', 'Soin', 'son pelage'], ['tete', 'Intellectuel', 'ses mots'], ['repas', 'Nutrition', 'son énergie']];

const SLIDES = [
  { id: 'hello', title: '{x} vit désormais avec toi', body: 'Son humeur et son allure suivent tes habitudes. Voici, en quelques images, comment prendre soin de lui.', tip: 'Rien n’est jamais définitif : tout ce qui change peut revenir.' },
  { id: 'needs', title: 'Quatre catégories, quatre besoins', body: 'Chaque habitude appartient à une catégorie. Chacune compte pour une partie de lui.', tip: 'Une catégorie sans habitude ne change rien : il ne réagit qu’à ce que tu as choisi de suivre.' },
  { id: 'notice', title: 'Il remarque quand tu décroches', body: 'Si une catégorie est délaissée plusieurs jours, il le montre, petit à petit, jamais d’un coup.', tip: 'Pendant ses {n} premiers jours, il s’installe : rien ne peut se dégrader.' },
  { id: 'back', title: 'Tout se rattrape', body: 'Quelques jours réguliers et il retrouve sa forme. Il ne t’en veut jamais.', tip: 'Seuls tes {n} derniers jours comptent. Les jours off ne comptent pas.' },
  { id: 'grow', title: 'Il grandit pour toujours', body: 'Chaque habitude cochée compte pour toujours : ses étapes ne reculent jamais.', tip: 'La suite est une surprise. À toi de la découvrir.' },
  { id: 'home', title: 'Son chez-lui', body: 'Tes habitudes rapportent des pièces : de quoi meubler sa pièce et l’habiller. Touche-le, il te répond.', tip: 'Sa journée suit la tienne : il ne fait pas la même chose le matin et le soir.' },
  { id: 'go', title: 'À toi de jouer', body: 'Coche ta première habitude aujourd’hui : {x} le remarquera.', tip: 'Tu retrouveras cette explication dans l’onglet de {x}, en bas.' },
];

// visible ; cat : { name, look } ; onDone : fermée (finie ou passée).
export default function Guide({ visible, S, cat, onDone }) {
  const [i, setI] = useState(0);
  const calm = useReduceMotion();
  // Glisser vers la gauche : la suivante ; vers la droite : la précédente. La diapositive suit le doigt.
  const dx = useRef(new Animated.Value(0)).current, at = useRef(0);
  at.current = i;
  const go = (n, from) => {
    const k = Math.max(0, Math.min(SLIDES.length - 1, n));
    if (k === at.current) { Animated.spring(dx, { toValue: 0, useNativeDriver: Platform.OS !== 'web' }).start(); return; }
    setI(k);
    if (calm) { dx.setValue(0); return; }
    dx.setValue(from != null ? from : (k > at.current ? 1 : -1) * 260);
    Animated.timing(dx, { toValue: 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
    onMoveShouldSetPanResponderCapture: (e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
    onPanResponderMove: (e, g) => dx.setValue(g.dx * ((at.current === 0 && g.dx > 0) || (at.current === SLIDES.length - 1 && g.dx < 0) ? 0.3 : 1)),
    onPanResponderRelease: (e, g) => {
      const n = g.dx < -50 || g.vx < -0.5 ? at.current + 1 : g.dx > 50 || g.vx > 0.5 ? at.current - 1 : at.current;
      go(n, n !== at.current && n >= 0 && n < SLIDES.length ? g.dx + (n > at.current ? 260 : -260) : null);
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => go(at.current),
  })).current;
  if (!visible || !cat) return null;
  const sl = C.univers && SLIDES[i].id === 'go' ? { ...SLIDES[i], tip: 'Tu retrouveras cette explication dans l’onglet Chat, derrière le « ? ».' } : SLIDES[i], last = i === SLIDES.length - 1, name = cat.name || t('Ton chat');
  const vars = { x: name, n: sl.id === 'notice' ? CONFIG.grace : CONFIG.window };
  const wear = wearOf(homeOf(S)), stage = stageOf(S);
  const close = () => { setI(0); dx.setValue(0); onDone(); };
  const art = {
    hello: <Frame><Cat look={cat.look} state={{ stage, wear, wave: true }} size={196} live /></Frame>,
    needs: (
      <Frame h={226}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, padding: 10 }}>
          {NEEDS.map(([c, label, what]) => (
            <View key={c} style={{ width: '47%', padding: 10, borderRadius: 14, backgroundColor: 'rgba(255,248,230,0.08)', alignItems: 'center' }}>
              <CategoryIcon h={{ c }} size={26} color="#F0D69A" />
              <Text style={{ color: '#F6EEDC', fontWeight: '600', fontSize: 14, marginTop: 4 }}>{t(label)}</Text>
              <Text style={{ color: '#CFC3A8', fontSize: 12, textAlign: 'center' }}>{t('→ {x}', { x: t(what) })}</Text>
            </View>
          ))}
        </View>
      </Frame>
    ),
    notice: (
      <Frame>
        <Row style={{ gap: 6, alignItems: 'flex-end' }}>
          <View style={{ alignItems: 'center' }}><Cat look={cat.look} state={{ stage, wear, mood: 'happy' }} size={150} live /><Label>{t('En forme')}</Label></View>
          <Text style={{ color: '#F0D69A', fontSize: 22, marginBottom: 70 }}>→</Text>
          <View style={{ alignItems: 'center' }}><Cat look={cat.look} state={{ stage, wear, mood: 'calm', care: 0.35, weight: 1 }} size={150} live /><Label>{t('Un peu délaissé')}</Label></View>
        </Row>
      </Frame>
    ),
    back: (
      <Frame>
        <Cat look={cat.look} state={{ stage, wear, mood: 'happy', wave: true }} size={150} live />
        <Row style={{ gap: 6, marginTop: 4 }}>
          {Array.from({ length: 7 }, (_, k) => <View key={k} style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: '#F0D69A', backgroundColor: k >= 3 ? '#F0D69A' : 'transparent' }} />)}
        </Row>
      </Frame>
    ),
    grow: (
      <Frame h={180}>
        <View style={{ width: '88%' }}>
          <View style={{ position: 'absolute', left: 14, right: 14, top: 15, height: 2, backgroundColor: 'rgba(240,214,154,0.35)' }} />
          <Row style={{ justifyContent: 'space-between' }}>
            {STAGES.map((st, k) => (
              <View key={st} accessible accessibilityLabel={k ? t('Étape cachée') : t(st)} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: k ? back() : '#F0D69A', borderWidth: 2, borderColor: '#F0D69A' }}>
                <Text style={{ color: k ? '#F0D69A' : back(), fontWeight: '700' }}>{k ? '?' : '1'}</Text>
              </View>
            ))}
          </Row>
          <Text style={{ color: '#F6EEDC', fontWeight: '600', marginTop: 12 }}>{t(STAGES[0])}</Text>
          <Text style={{ color: '#CFC3A8', fontSize: 12 }}>{t('{n} étapes à découvrir', { n: STAGES.length })}</Text>
        </View>
      </Frame>
    ),
    home: <Room home={homeOf(S)} L={layoutOf(S)} phase="day" cat={{ look: cat.look, state: { stage, wear } }} still />,
    go: <Frame><Cat look={cat.look} state={{ stage, wear, wave: true }} size={196} live /></Frame>,
  }[sl.id];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'center', padding: 16 }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, maxHeight: '100%', alignSelf: 'center', borderRadius: 26, ...sheetBg(), borderWidth: 1, borderColor: C.accLine, overflow: 'hidden' }}>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ color: C.acc, fontSize: 12, fontWeight: '700' }} accessibilityRole="header">{t('Prendre soin de {x}', { x: name }) + ' · ' + (i + 1) + '/' + SLIDES.length}</Text>
              {last ? null : <Pressable onPress={close} accessibilityRole="button" hitSlop={8}><Text style={{ color: C.mu, fontSize: 13, fontWeight: '600' }}>{t('Passer')}</Text></Pressable>}
            </Row>
            <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: dx }], opacity: dx.interpolate({ inputRange: [-300, 0, 300], outputRange: [0.2, 1, 0.2] }) }}>
            <View pointerEvents="none">{art}</View>
            <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 22, marginTop: 16 }}>{t(sl.title, vars)}</Text>
            <Text style={{ color: C.tx, fontSize: 15, lineHeight: 22, marginTop: 6, opacity: 0.9 }}>{t(sl.body, vars)}</Text>
            {/* Le « bon à savoir », comme sur une affiche de prévention. */}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: C.accSoft, borderLeftWidth: 3, borderLeftColor: C.acc }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.sheet, fontWeight: '800', fontSize: 13 }}>i</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.tx, fontSize: 12, fontWeight: '700' }}>{t('Bon à savoir')}</Text>
                <Text style={{ color: C.tx, fontSize: 13, lineHeight: 19 }}>{t(sl.tip, vars)}</Text>
              </View>
            </View>
            </Animated.View>
            {/* Les points : où on en est, et un raccourci vers chaque diapositive. */}
            <Row style={{ justifyContent: 'center', gap: 2, marginTop: 10 }}>
              {SLIDES.map((x, k) => (
                <Pressable key={x.id} onPress={() => go(k)} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: k === i }} accessibilityLabel={t('Diapositive {a} sur {b}', { a: k + 1, b: SLIDES.length })}
                  style={{ padding: 6 }}>
                  <View style={{ width: k === i ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: k === i ? C.acc : C.line }} />
                </Pressable>
              ))}
            </Row>
            <Text style={{ color: C.mu, fontSize: 11, textAlign: 'center' }}>{t('Glisse pour passer d’une image à l’autre')}</Text>
            <Row style={{ marginTop: 16, gap: 10 }}>
              <Btn label={t('Précédent')} ghost disabled={!i} onPress={() => go(i - 1)} style={{ flex: 1 }} />
              <Btn label={last ? t('C’est parti') : t('Suivant')} active onPress={() => (last ? close() : go(i + 1))} style={{ flex: 1 }} />
            </Row>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
