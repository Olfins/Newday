// L'écran « Crée ton chat », prénom compris et gratuit ; ensuite, le service « Changement esthétique » (services.js) : le même
// écran, avec le chat actuel et sans son prénom. On y essaie tout librement, et on ne paie qu'en validant, si son
// apparence a vraiment changé.
// Le chat reste visible en haut ; les rubriques et leurs options viennent du catalogue (catalog.js).
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { Btn, Field, Row, pageBg } from '../components/ui';
import { CheckIcon, CloseIcon } from '../components/icons';
import { announce, useReduceMotion } from '../motion';
import { wallet } from '../bonsai/coins';
import Cat from './Cat';
import { cleanName, FURS, GROUPS, lookOf, NAME_MAX, NOSES, randomLook, saveCat } from './catalog';
import { useTill } from './Fitting';
import { stageOf } from './now';
import { ServiceBar } from './ServiceUi';
import { changeLook, lookDue } from './services';

// cat : le chat à transformer ; rien : la première création (« Plus tard » au lieu de fermer).
// onClose(mot) : après un paiement, ce que la boutique affiche ; rien si on quitte.
export default function Creator({ S, cat, update, T, onClose }) {
  const first = useRef(!cat).current; // (il ne change pas de rôle en route)
  const [look, setLook] = useState(() => (cat ? cat.look : lookOf(null)));
  const [name, setName] = useState('');
  const [tab, setTab] = useState(GROUPS[0].id);
  const [err, setErr] = useState(null);
  const { height } = useWindowDimensions(), insets = useSafeAreaInsets(), calm = useReduceMotion();
  const till = useTill(S, update), stage = first ? 0 : stageOf(S); // (on adopte toujours un chaton)
  const day = useRef(T).current; // le jour des prix : celui où la fenêtre s'ouvre (si minuit passe, on paie bien ce qu'on a vu)

  const group = GROUPS.find((g) => g.id === tab);
  const ok = !!cleanName(name);
  const save = () => {
    if (!ok) return;
    update((s) => saveCat(s, name, look, T));
    announce(t('{x} est prêt.', { x: cleanName(name) }));
    onClose();
  };
  // Le service : ce qu'il faudra payer pour cette apparence (0 : la même qu'avant).
  const purse = (s) => wallet(s, T), coins = purse(S), due = first ? 0 : lookDue(S, look, day);
  const change = () => {
    if (till.busy() || !due || coins < due) return;
    setErr(null);
    till.pay((s) => { changeLook(s, look, purse, day); }, (now) => !lookDue(now, look), () => { const said = t('C’est fait ! {x} a une nouvelle tête.', { x: cat.name }); announce(said); onClose(said); }, () => setErr(t('Le paiement n’a pas pu se faire : rien n’a changé.')));
  };
  const leave = () => { if (!till.busy()) onClose(); };
  const size = Math.max(120, Math.min(200, height * 0.24)); // sur un petit écran, le chat laisse la place aux options

  return (
    <Modal visible animationType={calm ? 'none' : 'slide'} onRequestClose={leave}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, ...pageBg() }}>
        <View accessibilityViewIsModal style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingTop: insets.top + 12 }}>
          <Row style={{ paddingHorizontal: 16 }}>
            <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, fontFamily: C.serif, color: C.ti || C.tx, fontSize: first ? 26 : 24, fontWeight: C.titleW }}>
              {first ? t('Crée ton chat') : t('Changement esthétique')}
            </Text>
            {first ? null : (
              <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={6}
                style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
                <CloseIcon size={18} color={C.tx} />
              </Pressable>
            )}
          </Row>

          <View style={{ marginHorizontal: 16, marginTop: 12, borderRadius: C.radius, backgroundColor: C.cadre || '#24483B', borderWidth: 1, borderColor: C.line, alignItems: 'center', paddingVertical: 4, overflow: 'hidden' }}>
            <Cat look={look} state={{ stage, wave: true }} size={size} label={t('Aperçu de ton chat')} live turn />
            <Btn label={t('Au hasard')} onPress={() => setLook(randomLook())} style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(4,7,6,0.55)' }} textStyle={{ color: '#F6EEDC' }} />
            {due ? <Btn label={t('Comme avant')} onPress={() => setLook(cat.look)} style={{ position: 'absolute', left: 10, bottom: 10, backgroundColor: 'rgba(4,7,6,0.55)' }} textStyle={{ color: '#F6EEDC' }} /> : null}
          </View>

          {first ? <Field value={name} onChangeText={setName} placeholder={t('Son nom')} accessibilityLabel={t('Son nom')} maxLength={NAME_MAX} returnKeyType="done" style={{ marginHorizontal: 16 }} /> : null}

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: C.card, marginTop: 12, marginHorizontal: 16 }}>
            {GROUPS.map((g) => {
              const on = g.id === tab;
              return (
                <Pressable key={g.id} onPress={() => setTab(g.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                  style={{ flex: 1, minHeight: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.pri : 'transparent' }}>
                  <Text numberOfLines={1} style={{ color: on ? C.onPri : C.mu, fontWeight: '600', fontSize: 13 }}>{t(g.label)}</Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView key={tab} style={{ flex: 1, marginTop: 4 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }} keyboardShouldPersistTaps="handled">
            {group.fields.map((f) => <Options key={f.key} f={f} look={look} stage={stage} setLook={setLook} />)}
          </ScrollView>

          <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: C.line }}>
            {first ? <>
              {ok ? null : <Text style={{ color: C.mu, fontSize: 13, marginBottom: 8 }}>{t('Donne-lui un nom pour continuer.')}</Text>}
              <Row>
                <Btn label={t('Plus tard')} ghost onPress={onClose} style={{ flex: 1 }} />
                <Btn label={t('L’adopter')} active disabled={!ok} onPress={save} style={{ flex: 1 }} />
              </Row>
            </> : <ServiceBar id="look" T={day} coins={coins} due={due} hint={t('Essaie tout ce que tu veux : tu ne paies qu’en validant.')} err={err} onCancel={leave} onPay={change} />}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Ce qu'on choisit se voit de près (shots.js) ; le reste, sur le chat entier.
const CLOSE = { eye: 'eyes', ears: 'ears', tail: 'tail' };
function Options({ f, look, stage, setLook }) {
  const cur = look[f.key];
  const entries = Object.entries(f.items);
  const set = (v) => setLook((l) => lookOf({ ...l, [f.key]: v }));
  const toggle = (k) => set(cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]);
  return (
    <View accessibilityRole={f.many ? undefined : 'radiogroup'} accessibilityLabel={t(f.label)} style={{ marginTop: 14 }}>
      <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600', marginBottom: 8 }}>{t(f.label)}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {f.same ? <Swatch label={t(f.same)} on={cur == null} color={f.items[look.eyeL][f.color]} onPress={() => set(null)} /> : null}
        {entries.map(([k, it]) => {
          const on = f.many ? cur.includes(k) : cur === k;
          const press = () => (f.many ? toggle(k) : set(k));
          if (f.kind === 'color') return <Swatch key={k} label={t(it.label)} on={on} color={it[f.color] || autoColor(f.key, look)} onPress={press} />;
          const shown = lookOf({ ...look, [f.key]: f.many ? [k] : k });
          return (
            <Pressable key={k} onPress={press} accessibilityRole={f.many ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }} accessibilityLabel={t(it.label)}
              style={({ pressed }) => ({ width: '31.5%', paddingVertical: 8, borderRadius: 14, alignItems: 'center', backgroundColor: C.card, borderWidth: 2, borderColor: on ? C.pri : C.line, opacity: pressed ? 0.7 : 1 })}>
              <Cat look={shown} state={{ stage }} size={92} head={f.view === 'head'} view={CLOSE[f.key]} />
              <Text numberOfLines={2} style={{ color: on ? C.tx : C.mu, fontSize: 12, textAlign: 'center', marginTop: 2, paddingHorizontal: 4 }}>{t(it.label)}</Text>
              {on ? <Check /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// La couleur montrée pour « Assorties » : celle du pelage choisi.
const autoColor = (key, look) => (key === 'nose' ? NOSES[FURS[look.fur].nose].c : FURS[look.fur].mark);

const Check = () => (
  <View style={{ position: 'absolute', right: 4, top: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: C.pri, alignItems: 'center', justifyContent: 'center' }}>
    <CheckIcon size={12} color={C.onPri} width={3} />
  </View>
);

function Swatch({ label, color, on, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}
      style={({ pressed }) => ({ width: '23%', alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: on ? C.pri : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color, borderWidth: 1, borderColor: C.ring }} />
        {on ? <Check /> : null}
      </View>
      <Text numberOfLines={2} style={{ color: on ? C.tx : C.mu, fontSize: 12, textAlign: 'center', marginTop: 3 }}>{label}</Text>
    </Pressable>
  );
}
