// La coque du design « Univers » : l'écran choisi sur le bois de noyer, les onglets en bas, et le bouton + de velours sur l'écran Jour.
// Tout ce que l'app sait faire reste dans App.js (les données, les fenêtres, les pièces) ; ici, seulement comment c'est montré.
import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { openScreen, Pop } from '../components/fx';
import { Conflict } from '../components/SyncCard';
import { Ic } from './Icones';
import { usePomodoro } from '../bonsai/Pomodoro';
import { noyer, ombre, velours, web } from './kit';
import Jour from './Jour';
import Semaine from './Semaine';
import Calendrier from './Calendrier';
import { Point } from './Point';
import Chat from './Chat';

const TABS = [['day', 'Jour', Jour], ['week', 'Semaine', Semaine], ['cal', 'Calendrier', Calendrier], ['tree', 'Chat', Chat]];
export const BAR = 60; // la hauteur des onglets, sans la marge du téléphone
// Le Pomodoro avance tant que l'app est ouverte, quel que soit l'onglet (sa fenêtre et la barre du Chat ne font que le montrer).
const Minuteur = React.memo(function Minuteur({ S, update, T }) { usePomodoro(S, update, T); return null; }, (a, b) => a.S.pomo === b.S.pomo && a.T === b.T);

// p : ce que reçoit chaque écran (App.js common) ; tab, setTab ; openSettings(quoi) ; covered : une fenêtre est ouverte par-dessus.
export default function Monde({ tab, setTab, page, openSettings, covered, ...p }) {
  const insets = useSafeAreaInsets(), { width } = useWindowDimensions(), low = Math.max(insets.bottom, 8), asks = p.amis.recues.length;
  const [id, , Screen] = TABS.find((x) => x[0] === tab) || TABS[0], room = id === 'tree', small = width < 385, side = small ? 20 : 24;
  // Les images et les polices de ce design se rangent pour le hors connexion, une fois l'écran tranquille (public/sw.js).
  useEffect(() => { if (!web || typeof navigator === 'undefined' || !navigator.serviceWorker) return undefined; const wait = setTimeout(() => navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage('univers')).catch(() => {}), 4000); return () => clearTimeout(wait); }, []);
  const go = (k) => { if (k === tab) { if (page.current && page.current.scrollTo) page.current.scrollTo({ y: 0, animated: true }); return; } openScreen(k); setTab(k); };
  const screen = <Screen {...p} setTab={go} small={small} side={side} covered={covered} openSettings={openSettings} banner={<Conflict sync={p.sync} />} foot={BAR + low} />;
  return (
    <View style={[{ flex: 1 }, noyer()]}>
      <Minuteur S={p.S} update={p.update} T={p.T} />
      {room ? <View style={{ flex: 1, marginBottom: BAR + low }}>{screen}</View> : (
        <ScrollView ref={page} key={id} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: BAR + low + (id === 'day' ? 104 : 32) }}>{screen}</ScrollView>
      )}
      {id === 'day' ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: BAR + low + 20, alignItems: 'center' }}>
          <View pointerEvents="box-none" style={{ width: '100%', maxWidth: p.wide ? 1100 : 560, alignItems: 'flex-end', paddingHorizontal: side }}>
            <Pressable onPress={() => p.openAdd('todo')} accessibilityRole="button" accessibilityLabel={t('Ajouter')}
              style={({ pressed }) => [{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.95 : 1 }] }, velours('radial-gradient(circle at 40% 25%,rgba(255,255,255,0.15),transparent 60%)'), ombre('0 8px 20px rgba(0,0,0,0.6),inset 0 0 0 1.5px rgba(216,117,122,0.36)')]}>
              <Ic n="plus" size={26} w={1.8} color="#FBE8C8" />
            </Pressable>
          </View>
        </View>
      ) : null}
      <View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50, height: BAR + low, paddingBottom: low, backgroundColor: C.bar }, web && { backgroundImage: 'linear-gradient(#241815,#1a110f)' }, ombre('0 -1px 0 rgba(245,217,174,0.11)')]}>
        <View accessibilityRole="tablist" style={{ flex: 1, flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 8 }}>
          {TABS.map(([k, label]) => {
            const on = k === id, n = k === 'tree' ? asks : 0, color = on ? C.hi : C.tabOff; // (une demande d'ami attend : un point sur l'onglet Chat)
            return (
              <Pressable key={k} onPress={() => go(k)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={n ? t(label) + ', ' + tn(n, '{n} demande d’ami', '{n} demandes d’amis') : t(label)}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 5 }}>
                <Pop on={on}><Ic n={k} size={24} color={color} />{n ? <Point style={{ position: 'absolute', top: -1, right: -4 }} /> : null}</Pop>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ marginTop: 2, fontSize: 13, lineHeight: 17, color }}>{t(label)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
