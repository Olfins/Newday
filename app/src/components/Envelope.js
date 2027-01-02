// L'enveloppe des fêtes (fetes.js) : fermée, elle attend qu'on la touche. Le cachet se détache, le rabat se lève, l'enveloppe glisse
// vers le bas et une carte en sort, avec un petit mot et des pièces. Elles sont à toi dès qu'on l'ouvre (App.js, onOpen) ; la pluie,
// elle, attend que la fenêtre soit refermée. Ses dessins : envelopeArt.js.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { fmt } from '../dates';
import { FETES } from '../fetes';
import { nb, t } from '../i18n';
import { announce, useReduceMotion } from '../motion';
import { Coin } from './Coin';
import { BACK, FLAP, FLAP_UP, POCKET, SCENE, SEAL, TWIGS } from './envelopeArt';
import { Btn, EVEN, Row, sheetBg } from './ui';

const web = Platform.OS === 'web';
const WAIT = 900; // (ms) le temps de voir l'écran d'accueil
const AGAIN = 500; // (ms) ce n'est pas le moment : on regarde de nouveau un peu plus tard
const TWICE = 600; // (ms) un double appui sur « Ouvrir » ne referme pas la carte qui n'est pas encore sortie
const HEAD = 64, TOP = 16, SHOWN = 100; // la place du titre, au-dessus de la carte, et ce qu'on voit de la poche une fois la carte sortie
const INK = '#2A2320', WINE = '#7A352D';
// Les quatre temps de l'ouverture : [ce qui bouge, sa durée, son allure].
const STEPS = [['seal', 460, Easing.in(Easing.quad)], ['flap', 480, Easing.inOut(Easing.quad)], ['slide', 520, Easing.inOut(Easing.cubic)], ['card', 820, Easing.out(Easing.cubic)]];
// Jamais par-dessus une autre fenêtre (sur le web, elles portent toutes cette marque), ni pendant qu'on écrit.
const free = () => !web || !(document.querySelector('[aria-modal="true"]') || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName));
const hidden = (x) => (x ? { 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } : null);
const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };

// visible : c'est son tour ; hold : une pluie de pièces tombe encore, on la laisse finir ; open : elle est ouverte, et la carte sort.
// onOpen() : le cachet, ou « Ouvrir » ; onLater() : « Plus tard » ; onDone() : « Merci ! ».
export default function Envelope({ visible, hold, open, onOpen, onLater, onDone }) {
  const [on, setOn] = useState(false), [H, setH] = useState(0), calm = useReduceMotion(), { width } = useWindowDimensions();
  const v = useRef(null), run = useRef(null), at = useRef(0), out = useRef(open), go = useRef(null);
  if (!v.current) v.current = Object.fromEntries(STEPS.map(([k]) => [k, new Animated.Value(open ? 1 : 0)]));
  const { seal, flap, slide, card } = v.current, set = (x) => STEPS.forEach(([k]) => v.current[k].setValue(x));
  const day = fmt(FETES.to, { day: 'numeric', month: 'long' });
  const title = nb(t('Bonnes fêtes de fin d’année !')), body = nb(t('Merci de faire partie de l’aventure Newday. Voici {n} pièces pour te faire plaisir, à toi et à ton chat.', { n: FETES.gift })), sale = nb(t('Et jusqu’au {d}, toute la boutique est à -{p} %.', { d: day, p: FETES.cut }));
  const words = [title, body, sale].join(' ');

  useEffect(() => {
    if (!visible) { setOn(false); return undefined; }
    if (on || hold) return undefined;
    let id = null;
    const look = () => { if (!free()) { id = setTimeout(look, AGAIN); return; } set(open ? 1 : 0); out.current = open; setOn(true); announce(t('Une enveloppe pour toi')); };
    id = setTimeout(look, WAIT);
    return () => clearTimeout(id);
  }, [visible, hold]);

  // Au clavier, l'enveloppe ouverte ne se touche plus : on continue sur « Merci ! ».
  const focus = () => { const btn = web && go.current && go.current.querySelector('button'); if (btn) btn.focus({ preventScroll: true }); };
  // Ouverte : les quatre temps s'enchaînent (la carte part pendant que l'enveloppe descend) ; sans animation, la carte est déjà là.
  const finish = () => { if (run.current) run.current.stop(); run.current = null; set(1); out.current = true; };
  useEffect(() => {
    if (!on || !open || out.current) return undefined;
    at.current = Date.now(); announce(words); focus();
    if (calm) { finish(); return undefined; }
    const [a, b, c, d] = STEPS.map(([k, duration, easing]) => Animated.timing(v.current[k], { toValue: 1, duration, easing, useNativeDriver: !web }));
    run.current = Animated.sequence([a, b, Animated.parallel([c, Animated.sequence([Animated.delay(260), d])])]);
    run.current.start(({ finished }) => { if (finished) out.current = true; });
    return () => { if (run.current) run.current.stop(); };
  }, [on, open]);
  // « Merci ! » : la fenêtre se ferme. Touché avant que la carte soit sortie, il la montre d'abord en entier.
  const thank = () => { if (Date.now() - at.current < TWICE) return; if (out.current) onDone(); else finish(); };

  if (!on) return null;
  const W = Math.min(440, width - 32) - 42, E = Math.min(330, W - 20), u = E / 300, box = { position: 'absolute', left: (W - E) / 2, bottom: (SHOWN - 200) * u, width: E, height: 200 * u, opacity: H ? 1 : 0 };
  // (fermée, l'enveloppe est au milieu de ce qui reste sous le titre ; ouverte, elle est descendue au bas de la scène)
  const up = HEAD + (H - HEAD - 200 * u) / 2 - 4 - (H - SHOWN * u), down = { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [Math.round(up), 0] }) }] };
  const mix = (x, inputRange, outputRange) => x.interpolate({ inputRange, outputRange });
  const art = (xml, h, w = E) => <SvgXml xml={xml} width={w} height={h} />;
  return (
    <Modal visible transparent aria-label={open ? title : t('Une enveloppe pour toi')} animationType={calm ? 'none' : 'fade'} onRequestClose={() => (open ? onDone() : onLater())}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'center', padding: 16 }}>
        {/* (sur le web, c'est la fenêtre qu'on désigne à l'ouverture : pas de cadre de clavier autour d'un bouton que personne n'a touché) */}
        <View {...(web ? { tabIndex: -1 } : null)} accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, maxHeight: '100%', alignSelf: 'center', borderRadius: 26, ...sheetBg(), borderWidth: 1, borderColor: C.accLine, overflow: 'hidden', ...(web ? { outlineStyle: 'none' } : null) }}>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 14 }}>
            <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ width: W, borderRadius: 18, backgroundColor: C.cadre || '#24483B', overflow: 'hidden' }}>
              <View pointerEvents="none" style={FILL}><SvgXml xml={SCENE} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /></View>
              <Animated.View {...hidden(open)} pointerEvents="none" style={{ position: 'absolute', left: 12, right: 12, top: 0, height: HEAD + 16, justifyContent: 'center', opacity: mix(seal, [0, 1], [1, 0]) }}>
                <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: '#F6EEDC', fontSize: 24, lineHeight: 30, textAlign: 'center', ...EVEN }}>{t('Une enveloppe pour toi')}</Text>
              </Animated.View>

              {/* Au fond : l'intérieur de l'enveloppe, et le rabat une fois levé. */}
              <Animated.View pointerEvents="none" style={[box, down]}>
                <View style={{ position: 'absolute', left: 0, top: 0 }}>{art(BACK, 210 * u)}</View>
                <Animated.View style={{ position: 'absolute', left: 0, bottom: 194 * u, transformOrigin: '50% 98%', transform: [{ scaleY: mix(flap, [0, 0.5, 1], [0.001, 0.001, 1]) }] }}>{art(FLAP_UP, 142 * u)}</Animated.View>
              </Animated.View>

              {/* La carte : c'est elle qui donne sa hauteur à la scène ; le bas reste dans la poche. */}
              <Animated.View {...hidden(!open)} pointerEvents="none" style={{ width: Math.round(274 * u), alignSelf: 'center', marginTop: TOP, paddingHorizontal: 18, paddingTop: 16, paddingBottom: SHOWN * u + 8, borderRadius: 11, backgroundColor: '#FFFBF1', borderWidth: 1.6, borderColor: '#2A1F1A', opacity: H ? 1 : 0, transform: [{ translateY: mix(card, [0, 1], [H || 900, 0]) }] }}>
                <View style={{ position: 'absolute', left: 6, right: 6, top: 6, bottom: -20, borderRadius: 7, borderWidth: 1.4, borderColor: '#C79B45' }} />
                <View style={{ alignItems: 'center' }}>{art(TWIGS, 34, 120)}</View>
                <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: WINE, fontSize: 25, lineHeight: 30, fontWeight: '500', textAlign: 'center', marginTop: 8, ...EVEN }}>{title}</Text>
                <Text style={{ color: INK, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 8, ...EVEN }}>{body}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 }}>
                  <Coin size={34} /><Text style={{ color: INK, fontSize: 32, lineHeight: 38, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{'+' + FETES.gift}</Text>
                </View>
                <Text style={{ color: INK, fontSize: 14, lineHeight: 19, fontWeight: '600', textAlign: 'center', marginTop: 8, ...EVEN }}>{sale}</Text>
              </Animated.View>

              {/* Devant la carte : la poche, le rabat fermé et son cachet. Toucher l'enveloppe l'ouvre. */}
              <Animated.View pointerEvents={open ? 'none' : 'auto'} {...hidden(open)} style={[box, down]}>
                <Pressable onPress={onOpen} disabled={open} accessibilityRole="button" accessibilityLabel={t('Ouvrir l’enveloppe')} style={{ width: E, height: 200 * u, borderRadius: 10 }}>
                  {({ pressed }) => (
                    <>
                      {art(POCKET, 200 * u)}
                      <Animated.View style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '50% 2%', transform: [{ scaleY: mix(flap, [0, 0.5, 1], [1, 0.001, 0.001]) }], opacity: mix(flap, [0, 0.5, 0.51, 1], [1, 1, 0, 0]) }}>{art(FLAP, 142 * u)}</Animated.View>
                      <Animated.View style={{ position: 'absolute', left: 103 * u, top: 69 * u, opacity: mix(seal, [0, 0.7, 1], [1, 1, 0]), transform: [{ translateY: mix(seal, [0, 0.25, 1], [0, -8 * u, 150 * u]) }, { rotate: mix(seal, [0, 0.25, 1], ['0deg', '-9deg', '38deg']) }, { scale: mix(seal, [0, 0.25, 1], [pressed ? 0.94 : 1, 1.1, 0.96]) }] }}>{art(SEAL, 94 * u, 94 * u)}</Animated.View>
                    </>
                  )}
                </Pressable>
              </Animated.View>
            </View>
          </ScrollView>
          <Row style={{ gap: 10, paddingHorizontal: 20, paddingBottom: 20 }}>
            {open ? null : <Btn label={t('Plus tard')} ghost onPress={onLater} style={{ flex: 1 }} />}
            <Animated.View key="go" ref={go} style={{ flex: 1.4, opacity: open ? mix(card, [0, 0.55, 1], [0, 0, 1]) : 1 }}><Btn label={open ? nb(t('Merci !')) : t('Ouvrir')} active onPress={open ? thank : onOpen} /></Animated.View>
          </Row>
          {/* (sur le web, le lecteur d'écran lit la carte quand elle sort ; ailleurs, c'est announce) */}
          {web ? <Text accessibilityLiveRegion="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 }}>{open ? words : ''}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}
