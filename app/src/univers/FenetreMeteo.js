// La fenêtre de la météo : prendre sa position (c'est ici, et seulement ici, que le téléphone demande l'autorisation), choisir une ville, ou
// tout couper. Elle s'ouvre depuis l'écran Jour et depuis les Réglages (MeteoCard).
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { GenieSheet } from '../components/fx';
import { Btn, Card, Field, H, Mu } from '../components/ui';
import { announce } from '../motion';
import { Ic } from './Icones';
import { Pastille } from './kit';
import { SOURCE } from './meteo';
import { canLocate, cities, locate, setPlace, useMeteo } from './useMeteo';

export const skyText = (m) => (m.word == null ? null : m.temp + '°, ' + t(m.word));
const Source = ({ style }) => (
  <Text accessibilityRole="link" onPress={() => Linking.openURL(SOURCE)} style={[{ color: C.mu, fontSize: 13, lineHeight: 19, textDecorationLine: 'underline' }, style]}>{t('Météo : Open-Meteo.com (CC BY 4.0). Villes : GeoNames.')}</Text>
);
const Ligne = ({ n, label, sub, onPress, busy }) => (
  <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={sub ? label + ', ' + sub : label}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line, opacity: busy ? 0.6 : pressed ? 0.65 : 1 })}>
    <Ic n={n} size={24} color={C.hi} />
    <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: C.ti, fontSize: 16, lineHeight: 21 }}>{label}</Text>{sub ? <Mu>{sub}</Mu> : null}</View>
    <Ic n="right" size={18} color={C.mu} />
  </Pressable>
);

export default function Meteo({ visible, onClose }) {
  const m = useMeteo(), insets = useSafeAreaInsets(), [town, setTown] = useState(false), [q, setQ] = useState(''), [list, setList] = useState(null), [said, setSaid] = useState(''), [busy, setBusy] = useState(false), last = useRef('');
  useEffect(() => { if (visible) { setTown(!canLocate()); setQ(''); setList(null); setSaid(''); setBusy(false); } }, [visible]);
  const say = (x) => { setSaid(x); announce(x); };
  useEffect(() => { // une demande par mot, une fois qu'on s'arrête d'écrire
    const w = q.trim(); last.current = w; if (w.length < 2) { setList(null); return undefined; }
    const id = setTimeout(async () => { const r = await cities(w); if (last.current !== w) return; setList(r || []); setSaid(r == null ? t('La recherche ne répond pas pour le moment.') : r.length ? '' : t('Aucune ville trouvée.')); }, 350);
    return () => clearTimeout(id);
  }, [q]);
  const here = async () => { setBusy(true); setSaid(''); const r = await locate(); setBusy(false); if (r === 'ok') { onClose(); return; } setTown(true); say(r === 'no' ? t('Sans ta position, tu peux choisir une ville.') : t('Ta position est introuvable pour le moment. Tu peux choisir une ville.')); };
  const take = (c) => { setPlace(c); onClose(); };
  return (
    <GenieSheet visible={visible} onClose={onClose} label={t('La météo d’ici')} bottom={20 + insets.bottom}>
      <H style={{ fontSize: 22, lineHeight: 28 }}>{t('La météo d’ici')}</H>
      <Mu>{t('Ta position est arrondie à environ 10 km et reste sur cet appareil.')}</Mu>
      <View style={{ marginTop: 12 }}>
        {canLocate() ? <Ligne n="place" label={busy ? t('Un instant…') : t('Utiliser ma position')} sub={m.place && !m.place.n ? t('Choisi') : null} busy={busy} onPress={here} /> : null}
        {town ? (
          <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 4 }}>
            <Field value={q} onChangeText={setQ} autoFocus placeholder={t('Le nom de ta ville')} accessibilityLabel={t('Choisir une ville')} returnKeyType="search" autoCorrect={false} style={{ fontSize: 16 }} />
            {(list || []).map((c) => (
              <Pressable key={c.id} onPress={() => take(c)} accessibilityRole="button" accessibilityLabel={[c.n, c.where].filter(Boolean).join(', ')} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: C.line, opacity: pressed ? 0.6 : 1 })}>
                <Text numberOfLines={1} style={{ color: C.ti, fontSize: 16 }}>{c.n}<Text style={{ color: C.mu, fontSize: 14 }}>{c.where ? '  ' + c.where : ''}</Text></Text>
              </Pressable>
            ))}
          </View>
        ) : <Ligne n="search" label={t('Choisir une ville')} sub={m.place && m.place.n ? m.place.n : null} onPress={() => setTown(true)} />}
      </View>
      {said ? <Text accessibilityLiveRegion="polite" style={{ color: C.tx, fontSize: 14, lineHeight: 20, marginTop: 10 }}>{said}</Text> : null}
      {m.place ? <Pastille label={t('Couper la météo')} onPress={() => { setPlace(null); onClose(); }} style={{ alignSelf: 'flex-start', marginTop: 14 }} /> : null}
      <Source style={{ marginTop: 16 }} />
    </GenieSheet>
  );
}

// Dans les Réglages : où l'on regarde le temps qu'il fait, le changer ou le couper, et d'où il vient.
export function MeteoCard() {
  const m = useMeteo(), [open, setOpen] = useState(false), now = skyText(m);
  return (
    <Card>
      <H>{t('Météo')}</H>
      <Mu>{!m.place ? t('Coupée : la forêt suit seulement l’heure, jour ou nuit.') : (m.place.n || t('Ta position, arrondie à environ 10 km')) + (now ? ' : ' + now : '')}</Mu>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <Btn label={m.place ? t('Changer d’endroit') : t('Afficher la météo d’ici')} onPress={() => setOpen(true)} />
        {m.place ? <Btn label={t('Couper la météo')} ghost onPress={() => setPlace(null)} /> : null}
      </View>
      <Source style={{ marginTop: 12 }} />
      <Meteo visible={open} onClose={() => setOpen(false)} />
    </Card>
  );
}
