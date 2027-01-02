// Il a changé d'âge (parties.js) : lui avant, lui maintenant, une phrase et un bouton. Le Mini-boss a droit à plus solennel :
// seul dans la lumière, dans la tenue qu'on lui offre (boss.js), avec, au mur, le portrait du tout petit chaton qu'il était.
// Cette tenue, il ne la porte que sur cette image : dans sa pièce, c'est toujours le joueur qui l'habille.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { announce, useReduceMotion } from '../motion';
import { CrownIcon } from '../components/icons';
import { Btn, sheetBg } from '../components/ui';
import { growthOf } from '../bonsai/growth';
import { finestOf } from './boss';
import { wearing } from './collections';
import CatArt from './CatArt';
import { catOf } from './catalog';
import { beforeOf } from './parties';
import { frameOf, SHOTS } from './shots';
import { STAGES } from './stages';

const WAIT = 900; // (ms) le temps de voir l'habitude se cocher
const LATE = 4000; // (ms) la scène commence dès qu'il est dessiné, au plus tard après ce temps
const GOLD = '#D9B05A';
const HALF = { flex: 1, maxWidth: 136, minWidth: 0, alignItems: 'center' }, ARROW = 26; // avant, la flèche, maintenant
// La lumière sur le boss : un halo chaud derrière lui, un rond de lumière à ses pieds.
const LIGHT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><radialGradient id="ndp1" cx=".57" cy=".46" r=".62"><stop offset="0" stop-color="#F0CF86" stop-opacity=".62"/><stop offset=".45" stop-color="#B9853A" stop-opacity=".3"/><stop offset="1" stop-color="#17110C" stop-opacity="0"/></radialGradient><radialGradient id="ndp2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE3A6" stop-opacity=".5"/><stop offset="1" stop-color="#FFE3A6" stop-opacity="0"/></radialGradient></defs><rect width="100" height="100" fill="#1B140E"/><rect width="100" height="100" fill="url(#ndp1)"/><ellipse cx="57" cy="93" rx="40" ry="7" fill="url(#ndp2)"/></svg>`;
const STAR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 20 20"><path d="M0 -9 Q1.4 -1.4 9 0 Q1.4 1.4 0 9 Q-1.4 1.4 -9 0 Q-1.4 -1.4 0 -9Z" fill="#F0D69A"/></svg>`;
const STARS = [[8, 20, 15], [88, 12, 19], [94, 46, 12], [46, 7, 12], [4, 54, 11], [78, 30, 10]]; // à gauche (%), en haut (%), taille

// Ce qu'on dit à chaque âge. n : ses habitudes faites depuis le début.
const wordsOf = (a, x, n) => (a === 3
  ? { title: t('{x} est devenu Mini-boss', { x }), lines: [t('{x} est devenu', { x }), t('Mini-boss')], body: tn(n, 'Il a commencé tout petit. {n} habitude plus tard, c’est lui le patron. Et c’est toi qui l’as mené jusque-là.', 'Il a commencé tout petit. {n} habitudes plus tard, c’est lui le patron. Et c’est toi qui l’as mené jusque-là.'), gift: t('Un cadeau l’attend dans ton inventaire : son habit de Mini-boss, et sa robe.'), ok: t('À vos ordres, patron') }
  : a === 2 ? { title: t('{x} est devenu grand !', { x }), body: t('Le dos droit, le pas tranquille : le voilà sûr de lui. C’est ta régularité qui l’a mené là.'), ok: t('Bravo, {x} !', { x }) }
    : { title: t('{x} a grandi !', { x }), body: t('Fini, le tout petit chaton : il est plus grand, plus curieux, et toujours aussi câlin. Ce sont tes habitudes qui l’ont fait grandir.'), ok: t('Bravo, {x} !', { x }) });

// a : la fête à montrer (parties.js partyOf ; 0 : aucune) ; onDone(a) : le bouton, elle est finie.
export default function Party({ S, T, a, onDone }) {
  const [on, setOn] = useState(0), calm = useReduceMotion(), k = useRef(new Animated.Value(0)).current, here = useRef(false), go = useRef(null);
  const ready = useCallback(() => { here.current = true; if (go.current) go.current(); }, []);
  const cat = catOf(S), gr = growthOf(S), said = a && cat ? wordsOf(a, cat.name || t('Ton chat'), gr.n) : null;
  useEffect(() => {
    if (!a) { setOn(0); return undefined; }
    const id = setTimeout(() => { here.current = false; k.setValue(calm ? 1 : 0); setOn(a); announce(said.title); }, WAIT);
    return () => clearTimeout(id);
  }, [a, calm]);
  useEffect(() => {
    if (!on || calm) return undefined;
    const run = () => { go.current = null; clearTimeout(id); Animated.timing(k, { toValue: 1, duration: on === 3 ? 2600 : 1700, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }).start(); }, id = setTimeout(run, LATE);
    if (here.current) run(); else go.current = run;
    return () => { clearTimeout(id); go.current = null; };
  }, [on, calm]);
  if (!said || on !== a) return null;
  const boss = a === 3, from = beforeOf(a), H = boss ? 262 : 226;
  // (à leur vraie taille l'un à côté de l'autre : un petit remplit un peu mieux son cadre, shots.js)
  const big = (st, size) => Math.round((size * frameOf('full', st).box[1]) / SHOTS.full.box[1]), ease = (x0, x1) => k.interpolate({ inputRange: [0, x0, x1, 1], outputRange: [0, 0, 1, 1] });
  const pop = k.interpolate({ inputRange: [0, 0.3, 0.52, 0.66, 1], outputRange: [0.6, 0.6, 1.07, 1, 1] }), name = (st, more) => <Text numberOfLines={2} style={{ color: '#F3E6C8', fontSize: 12, lineHeight: 15, fontWeight: '600', textAlign: 'center', ...more }}>{t(STAGES[st])}</Text>;
  const stars = STARS.map((q, i) => (boss && !i ? [q[0], 78, q[2]] : !boss && i === 5 ? [54, 24, q[2]] : q)).map(([x, y, s], i) => ( // (derrière eux ; le boss : la première, sous le portrait ; les deux chats : la dernière, entre eux)
    <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: x + '%', top: y + '%', width: s, height: s, opacity: k.interpolate({ inputRange: [0, 0.42 + i * 0.05, 0.56 + i * 0.05, 1], outputRange: [0, 0, 1, 0.75] }), transform: [{ scale: ease(0.42 + i * 0.05, 0.6 + i * 0.05) }] }}><SvgXml xml={STAR} width={s} height={s} /></Animated.View>
  ));
  return (
    <Modal visible transparent animationType={calm ? 'none' : 'fade'} onRequestClose={() => onDone(a)}>
      <View style={{ flex: 1, backgroundColor: boss ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.62)', justifyContent: 'center', padding: 16 }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, maxHeight: '100%', alignSelf: 'center', borderRadius: 26, ...sheetBg(), borderWidth: boss ? 1.5 : 1, borderColor: boss ? C.acc : C.accLine, overflow: 'hidden' }}>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <View accessible accessibilityRole="image" accessibilityLabel={t('Avant : {a}. Maintenant : {b}.', { a: t(STAGES[from]), b: t(STAGES[gr.st]) })}
              style={{ height: H, borderRadius: 18, backgroundColor: boss ? '#1B140E' : C.cadre || '#24483B', borderWidth: boss ? 1 : 0, borderColor: 'rgba(217,176,90,0.55)', overflow: 'hidden' }}>
              {boss ? (
                <>
                  <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: ease(0, 0.22) }}><SvgXml xml={LIGHT} width="100%" height="100%" preserveAspectRatio="none" /></Animated.View>
                  {stars}
                  <Animated.View style={{ position: 'absolute', left: 14, top: 16, opacity: ease(0.62, 0.8), alignItems: 'center' }}>
                    <View style={{ padding: 4, borderRadius: 4, backgroundColor: GOLD, borderWidth: 1, borderColor: '#7C5A1E' }}>
                      <View style={{ width: 62, height: 66, borderRadius: 2, backgroundColor: C.cadre || '#24483B', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}><CatArt S={S} stage={from} head size={60} /></View>
                    </View>
                    {name(from, { marginTop: 5 })}
                  </Animated.View>
                  <Animated.View style={{ position: 'absolute', left: 44, right: 0, bottom: 8, alignItems: 'center', opacity: ease(0.28, 0.5), transform: [{ scale: pop }] }}><CatArt S={S} T={T} wear={wearing([finestOf(S)])} size={big(gr.st, 232)} onReady={ready} /></Animated.View>
                </>
              ) : (
                // (deux colonnes : les pieds sur la même ligne, chaque nom sous son chat, sur deux lignes s'il est long)
                <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: 10, paddingHorizontal: 4 }}>
                  {stars}
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <Animated.View style={{ ...HALF, opacity: ease(0, 0.22) }}><CatArt S={S} stage={from} size={big(from, 172)} /></Animated.View>
                    <Animated.Text style={{ width: ARROW, textAlign: 'center', color: '#F0D69A', fontSize: 24, marginBottom: 64, opacity: ease(0.2, 0.36) }}>→</Animated.Text>
                    <Animated.View style={{ ...HALF, opacity: ease(0.28, 0.5), transform: [{ scale: pop }] }}><CatArt S={S} T={T} size={big(gr.st, 172)} wave onReady={ready} /></Animated.View>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                    <Animated.View style={{ ...HALF, opacity: ease(0, 0.22) }}>{name(from)}</Animated.View>
                    <View style={{ width: ARROW }} />
                    <Animated.View style={{ ...HALF, opacity: ease(0.28, 0.5) }}>{name(gr.st)}</Animated.View>
                  </View>
                </View>
              )}
            </View>
            {boss ? (
              <View accessible accessibilityRole="header" accessibilityLabel={said.title} style={{ marginTop: 16 }}>
                <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 18, lineHeight: 24, textAlign: 'center' }}>{said.lines[0]}</Text>
                <Text style={{ fontFamily: C.serif, color: C.acc, fontSize: 38, lineHeight: 46, textAlign: 'center' }}>{said.lines[1]}</Text>
              </View>
            ) : <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 24, lineHeight: 30, marginTop: 18, textAlign: 'center' }}>{said.title}</Text>}
            <Text style={{ color: C.tx, fontSize: 15, lineHeight: 22, marginTop: 8, opacity: 0.9, textAlign: 'center' }}>{said.body}</Text>
            {said.gift ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <View style={{ width: 20 }}><CrownIcon size={20} /></View><Text style={{ flexShrink: 1, color: C.tx, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{said.gift}</Text>
              </View>
            ) : null}
            <Btn label={said.ok} active onPress={() => onDone(a)} style={{ marginTop: 18 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
