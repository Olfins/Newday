// Le tableau de tâches, en grand : ses post-it se lisent, se cochent et se collent ici. Ce sont les tâches de la carte « À faire »
// (tasks.js) : les mêmes données, les mêmes pièces gagnées. Le dessin du tableau : boardArt.js.
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t, tn } from '../i18n';
import { announce, useReduceMotion } from '../motion';
import { visibleTodos } from '../stats';
import { findTask, newTask, skipped, skipToday, toggleTask } from '../tasks';
import { C } from '../theme';
import { CheckIcon, CloseIcon } from '../components/icons';
import { AddRow, Btn, Row, pageBg } from '../components/ui';
import { MAX, MODELS, PAPERS, paperOf } from './board';
import { boardSvg, LOOKS, pawSvg, PINS, pinSvg } from './boardArt';
import { itemOf } from './home';

const web = Platform.OS === 'web', INK = '#3B332E', SOFT = '#5A4E46';
const Art = React.memo(function Art({ xml, style }) {
  if (web) return <div aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none', ...style }} dangerouslySetInnerHTML={{ __html: xml }} />;
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute' }, style]}><SvgXml xml={xml} width="100%" height="100%" /></View>;
});
const FULL = { left: 0, top: 0, width: '100%', height: '100%' };
// Ce qui tient un post-it large de w, en haut au milieu ; q : agrandi.
const Pin = ({ k, pen, w, q = 1 }) => { const [a, b, up] = PINS[MODELS[k].hold]; return <Art xml={pinSvg(k, pen)} style={{ left: (w - a * q) / 2, top: -up * q, width: a * q, height: b * q }} />; };

// Une case à cocher, dessinée sur le papier.
const Box = ({ on, size = 22 }) => <View style={{ width: size, height: size, borderRadius: 6, borderWidth: 1.8, borderColor: INK, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? INK : 'rgba(255,255,255,.35)' }}>{on ? <CheckIcon size={size - 6} color="#FFF" width={3} /> : null}</View>;

function Note({ tk, k, size, off, onOpen, onTick, onWork }) {
  const n = paperOf(tk.id);
  return (
    <View style={{ width: size, minHeight: size, backgroundColor: PAPERS[n.paper], borderRadius: 2, transform: [{ rotate: n.tilt * 0.32 + 'deg' }], shadowColor: '#1E1008', shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 1, height: 4 }, elevation: 4 }}>
      <Pin k={k} pen={n.pen} w={size} />
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={[tk.t, off ? t('Pas aujourd’hui') : null].filter(Boolean).join(', ')} accessibilityHint={t('Ouvre ce post-it')} style={({ pressed }) => ({ flexGrow: 1, paddingTop: 24, paddingHorizontal: 11, opacity: pressed ? 0.7 : 1 })}>
        <Text numberOfLines={4} style={{ color: INK, fontSize: 15, lineHeight: 20, fontWeight: '500' }}>{tk.t}</Text>
      </Pressable>
      <Row style={{ justifyContent: 'space-between', minHeight: 44 }}>
        {off || !onWork ? <Text numberOfLines={2} style={{ flex: 1, color: SOFT, fontSize: 12, lineHeight: 15, paddingLeft: 11 }}>{off ? t('Pas aujourd’hui') : ''}</Text> : (
          <Pressable onPress={onWork} accessibilityRole="button" accessibilityLabel={t('On s’y met : {x}', { x: tk.t })} accessibilityHint={t('Montre le Pomodoro, sans le lancer')} style={({ pressed }) => ({ flex: 1, minHeight: 46, justifyContent: 'center', paddingLeft: 11, opacity: pressed ? 0.5 : 1 })}>
            <Text numberOfLines={2} style={{ color: INK, fontSize: 13, lineHeight: 16, fontWeight: '600', textDecorationLine: 'underline' }}>{t('On s’y met')}</Text>
          </Pressable>
        )}
        <Pressable onPress={onTick} accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={t('C’est fait : {x}', { x: tk.t })} style={({ pressed }) => ({ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}><Box /></Pressable>
      </Row>
    </View>
  );
}

// Un post-it, tout près : le texte entier, et ce qu'on peut en faire.
function Close({ tk, k, off, width, height, calm, onTick, onWork, onSkip, onBack }) {
  const n = paperOf(tk.id), w = Math.min(width - 40, 380);
  const button = (label, fn, strong) => <Pressable onPress={fn} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1.5, borderColor: INK, backgroundColor: strong ? INK : 'transparent', opacity: pressed ? 0.7 : 1 })}><Text style={{ color: strong ? '#FFF' : INK, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>{label}</Text></Pressable>;
  return (
    <Modal visible transparent animationType={calm ? 'none' : 'fade'} onRequestClose={onBack} aria-label={tk.t}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t('Fermer')} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(10,8,6,.62)' }} />
        <View style={{ width: w, backgroundColor: PAPERS[n.paper], borderRadius: 3, padding: 20, paddingTop: 34 }}>
          <Pin k={k} pen={n.pen} w={w} q={1.5} />
          <ScrollView style={{ maxHeight: Math.max(110, height - 416), flexGrow: 0 }}><Text style={{ color: INK, fontSize: 20, lineHeight: 28, fontWeight: '500' }}>{tk.t}</Text></ScrollView>
          {off ? <Text style={{ color: SOFT, fontSize: 14, lineHeight: 20, marginTop: 12 }}>{t('Le chat n’en parle plus avant demain.')}</Text> : null}
          <View style={{ gap: 10, marginTop: 22 }}>
            {button(t('C’est fait'), onTick, true)}
            {onWork ? button(t('On s’y met'), onWork) : null}
            {button(off ? t('Finalement, si') : t('Pas aujourd’hui'), onSkip)}
            {button(t('Fermer'), onBack)}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// k : le modèle ; order : les post-it de la pièce (useNotes.js), pour les ranger pareil ; onChange() : changer de tableau ; onStore() : le ranger ;
// onWork() : aller au Pomodoro (il ne se lance pas tout seul).
export default function BoardView({ S, update, T, k, order, onClose, onChange, onStore, onWork }) {
  const insets = useSafeAreaInsets(), { width, height } = useWindowDimensions(), calm = useReduceMotion();
  const [v, setV] = useState(''), [at, setAt] = useState(null), [size, setSize] = useState(null);
  const all = visibleTodos(S, T).map((o) => o.t), rank = new Map((order || []).map((n) => [n.id, n.slot])), open = all.filter((x) => !x.x).sort((a, b) => (rank.get(a.id) ?? MAX) - (rank.get(b.id) ?? MAX)), done = all.filter((x) => x.x);
  const look = LOOKS[k], W = Math.min(width - 24, 980), inner = W - 2 * look.pad[1] - 12, cols = inner < 430 ? 2 : inner < 680 ? 3 : inner < 860 ? 4 : 5, GAP = 16, side = Math.floor((inner - GAP * (cols - 1)) / cols);
  const art = useMemo(() => (size ? boardSvg(k, size[0], size[1]) : null), [k, size && size.join()]), now = at && open.find((x) => x.id === at);
  const tick = (tk) => { update((s) => toggleTask(s, tk.id, T)); setAt(null); announce(t(tk.x ? '{x} : de retour au tableau.' : '{x} : fait.', { x: tk.t })); };
  const add = () => { const x = v.trim(); if (!x) return; update((s) => s.t.push(newTask(x, T))); setV(''); announce(t('{x} : ajouté au tableau.', { x })); };
  const empty = !open.length;
  return (
    <Modal visible animationType={calm ? 'none' : 'slide'} onRequestClose={onClose} aria-label={t('Tableau de tâches')}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, ...pageBg() }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 1004, alignSelf: 'center', paddingTop: insets.top + 8 }}>
          <Row style={{ paddingHorizontal: 14, gap: 10, minHeight: 48 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 22, fontWeight: C.titleW }}>{t(itemOf('board:' + k).label)}</Text>
              <Text style={{ color: C.mu, fontSize: 13 }}>{empty ? t('Rien à faire pour l’instant.') : tn(open.length, '{n} tâche à faire', '{n} tâches à faire')}</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Fermer')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}><CloseIcon size={18} color={C.tx} /></Pressable>
          </Row>
          <ScrollView style={{ flex: 1, marginTop: 8 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingBottom: 14 }} keyboardShouldPersistTaps="handled">
            <View onLayout={(e) => { const l = e.nativeEvent.layout; setSize([Math.round(l.width), Math.round(l.height)]); }} style={{ width: W, flexGrow: 1, minHeight: Math.min(W * 0.72, 460), paddingTop: look.pad[0] + 8, paddingHorizontal: look.pad[1] + 6, paddingBottom: look.pad[2] + 8 }}>
              {art ? <Art xml={art} style={FULL} /> : null}
              {empty ? (
                <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 30 }}>
                  <View style={{ width: 96, height: 84 }}><Art xml={pawSvg(k)} style={FULL} /></View>
                  <Text style={{ color: look.ink || C.tx, fontSize: 17, lineHeight: 24, fontWeight: '600', textAlign: 'center', maxWidth: 240, ...(look.ink ? null : { backgroundColor: C.bg, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 }) }}>{t('Le tableau est vide. Profites-en.')}</Text>
                </View>
              ) : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP, rowGap: 22, flexGrow: 1, alignContent: 'flex-start' }}>{open.map((tk) => <Note key={tk.id} tk={tk} k={k} size={side} off={skipped(tk, T)} onOpen={() => setAt(tk.id)} onTick={() => tick(tk)} onWork={onWork} />)}</View>}
              {done.length ? (
                <View style={{ marginTop: 26, alignSelf: 'flex-end', maxWidth: '100%', padding: 12, paddingTop: 10, borderRadius: 4, backgroundColor: '#F6EEDC', shadowColor: '#1E1008', shadowOpacity: 0.28, shadowRadius: 5, shadowOffset: { width: 1, height: 3 }, elevation: 3 }}>
                  <Text accessibilityRole="header" style={{ color: INK, fontSize: 14, fontWeight: '700' }}>{t('Fait aujourd’hui')}</Text>
                  {done.map((tk) => (
                    <Pressable key={tk.id} onPress={() => tick(tk)} accessibilityRole="checkbox" accessibilityState={{ checked: true }} accessibilityLabel={tk.t} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42, opacity: pressed ? 0.6 : 1 })}>
                      <Box on size={20} /><Text numberOfLines={2} style={{ flexShrink: 1, color: SOFT, fontSize: 14, lineHeight: 18, textDecorationLine: 'line-through' }}>{tk.t}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          </ScrollView>
          <View style={{ paddingHorizontal: 14, paddingTop: 2, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <AddRow value={v} onChangeText={setV} onAdd={add} placeholder={t('Ajouter une tâche')} />
            <Row style={{ gap: 10, marginTop: 10 }}>
              <Btn label={t('Changer de tableau')} onPress={onChange} style={{ flex: 1, minHeight: 44 }} />
              <Btn label={t('Ranger le tableau')} ghost onPress={onStore} style={{ flex: 1, minHeight: 44 }} />
            </Row>
          </View>
        </View>
        {now ? <Close tk={now} k={k} off={skipped(now, T)} width={width} height={height} calm={calm} onTick={() => tick(now)} onWork={onWork} onBack={() => setAt(null)}
          onSkip={() => { const off = skipped(now, T); update((s) => { const j = findTask(s.t, now.id); if (j >= 0) skipToday(s.t[j], off ? null : T); }); setAt(null); announce(off ? t('Le chat peut de nouveau en parler.') : t('Le chat n’en parle plus avant demain.')); }} /> : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}
