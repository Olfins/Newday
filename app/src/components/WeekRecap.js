// Le bilan de la semaine, dans le monde du bonsaï (voir docs/superpowers/specs/2026-12-15-bilan-semaine-design.md).
// - RecapInvite : la carte de l'écran Jour, le dimanche et le lundi (tant qu'elle n'est pas fermée).
// - WeekRecap : la page pleine. En haut, le bonsaï, dont le feuillage suit la santé de la semaine ;
//   puis la croissance, les habitudes en étagères de livres, l'humeur, le sommeil, la salle,
//   et « Ce que ton bonsaï a remarqué » (src/insights.js).
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { addDays, fmt, letters, weekNumber } from '../dates';
import { dec, t, tn } from '../i18n';
import { closeReview, gradeOf, weekScore } from '../score';
import { gymDone } from '../store';
import { weekRecap } from '../recap';
import { insights } from '../insights';
import { growthOf, STAGES } from '../bonsai/growth';
import { palette, setupOf } from '../bonsai/items';
import { leafColors, TreeArt } from '../bonsai/Bonsai';
import { Btn, Card, Mu, Row } from './ui';
import { DumbbellIcon, Face } from './icons';

export const recapOf = (S, mon, T) => weekRecap(S, mon, T, { gym: gymDone, stages: STAGES });

// Petit titre de section, en capitales, comme les étiquettes de l'onglet Bonsaï.
const Caps = ({ children, style }) => (
  <Text accessibilityRole="header" style={[{ color: C.acc, fontSize: 11, fontWeight: '700', letterSpacing: 1.4 }, style]}>{children}</Text>
);
// Légende en italique, comme sous le bonsaï.
const Legend = ({ children, style }) => (
  <Text style={[{ fontFamily: C.serif, fontStyle: 'italic', color: C.tx, fontSize: 15, lineHeight: 22, opacity: 0.92 }, style]}>{children}</Text>
);

// Une feuille de bonsaï, pour marquer chaque remarque.
export function Leaf({ size = 20, color, vein }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill={color} />
      <Path d="M5 19C9 14 12 11 17 7" stroke={vein} strokeWidth={1.4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// Une habitude = une étagère : un livre par fois faite, une place vide pour ce qui était visé.
function Shelf({ s, i, pal }) {
  const slots = Math.max(s.want, s.done);
  return (
    <View style={{ marginTop: 12 }} accessible accessibilityLabel={t('{x} : {a} sur {b}', { x: s.n, a: s.done, b: s.want })}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: C.tx, fontSize: 14, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{s.n}</Text>
        <Text style={{ color: s.done >= s.want ? C.pri : C.mu, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{s.done}/{s.want}</Text>
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 30, marginTop: 4, paddingHorizontal: 6, backgroundColor: pal.back, borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
        {Array.from({ length: slots }, (_, j) => {
          const h = 18 + ((i * 7 + j * 5) % 4) * 3;
          return j < s.done ? (
            <View key={j} style={{ width: 10, height: h, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: pal.books[(i * 3 + j) % pal.books.length], borderTopWidth: 2, borderColor: pal.gold }} />
          ) : (
            <View key={j} style={{ width: 10, height: 18, borderRadius: 2, borderWidth: 1, borderStyle: 'dashed', borderColor: pal.edge, opacity: 0.7 }} />
          );
        })}
      </View>
      <View style={{ height: 5, borderRadius: 2, backgroundColor: pal.wood, borderBottomWidth: 2, borderColor: pal.edge }} />
    </View>
  );
}

// Phrase d'une remarque.
export function sentence(o) {
  const v = Math.round(o.gap * 10) / 10;
  const x = o.unit === 'pct' ? Math.round(o.gap * 100) : Number.isInteger(v) ? String(v) : dec(v);
  const up = o.dir > 0;
  switch (o.id) {
    case 'gymSleep': return up ? t('Les nuits après la salle, tu dors {x} h de plus.', { x }) : t('Les nuits après la salle, tu dors {x} h de moins.', { x });
    case 'habitsMood': return up ? t('Les jours où tu tiens tes habitudes, ton humeur monte de {x} sur 5.', { x }) : t('Les jours où tu tiens tes habitudes, ton humeur baisse de {x} sur 5.', { x });
    case 'sleepMood': return up ? t('Après une nuit de 7 h ou plus, ton humeur monte de {x} sur 5.', { x }) : t('Après une nuit de 7 h ou plus, ton humeur baisse de {x} sur 5.', { x });
    case 'gymMood': return up ? t('Les jours de salle, ton humeur monte de {x} sur 5.', { x }) : t('Les jours de salle, ton humeur baisse de {x} sur 5.', { x });
    default: return up ? t('Après une nuit de 7 h ou plus, tu coches {x} % d’habitudes en plus.', { x }) : t('Après une nuit de 7 h ou plus, tu coches {x} % d’habitudes en moins.', { x });
  }
}

export default function WeekRecap({ visible, onClose, S, T, mon }) {
  const insets = useSafeAreaInsets();
  if (!visible || !mon) return null;
  const r = recapOf(S, mon, T);
  const sc = weekScore(S, mon, T);
  const prev = weekScore(S, addDays(mon, -7), T);
  const diff = sc && prev ? sc.score - prev.score : null;
  const end = addDays(mon, 6) < T ? addDays(mon, 6) : T;
  const links = r ? insights(S, end, { gym: gymDone }) : [];
  const setup = setupOf(S);
  const pal = palette(setup);
  const lc = leafColors(setup.leaf, r ? Math.max(0.35, r.health) : 0.7);
  const gr = growthOf(S);
  const next = r && r.after < STAGES.length - 1 ? STAGES[r.after + 1] : null;
  const range = fmt(mon, { day: 'numeric', month: 'short' }) + ' – ' + fmt(addDays(mon, 6), { day: 'numeric', month: 'short' });
  const L = letters();

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
        <Row style={{ paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: C.tx, fontSize: 28, fontWeight: C.titleW }}>{t('Bilan')}</Text>
            <Mu style={{ fontSize: 12 }}>{t('Semaine {n}', { n: weekNumber(mon) }) + ' · ' + range}</Mu>
          </View>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={8}
            style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.pri, opacity: pressed ? 0.8 : 1 })}>
            <Text style={{ color: C.onPri, fontWeight: '700' }}>{t('OK')}</Text>
          </Pressable>
        </Row>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40 + insets.bottom, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          {/* Le bonsaï de la semaine : feuillage dense si la semaine a été régulière. */}
          <Card hero style={{ alignItems: 'center', paddingTop: 20 }}>
            <TreeArt g={gr.g} health={r ? Math.max(0.35, r.health) : 0.7} pot={setup.pot} stand={setup.stand} leaf={setup.leaf} deco={setup.deco} size={170} dark={C.dark} enso />
            {sc ? (
              <>
                <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 44, fontWeight: '700', marginTop: 10, fontVariant: ['tabular-nums'] }}>
                  {sc.score}<Text style={{ color: C.mu, fontSize: 16, fontWeight: '600' }}> / 100</Text>
                </Text>
                <Legend style={{ textAlign: 'center' }}>{t(gradeOf(sc.score))}</Legend>
                {diff != null ? (
                  <Text style={{ color: diff >= 0 ? C.pri : C.mu, fontSize: 13, marginTop: 6 }}>
                    {diff > 0 ? t('+{n} points par rapport à la semaine d’avant', { n: diff }) : diff < 0 ? t('{n} points par rapport à la semaine d’avant', { n: diff }) : t('Autant que la semaine d’avant')}
                  </Text>
                ) : null}
              </>
            ) : (
              <Legend style={{ textAlign: 'center', marginTop: 12 }}>{t('Ton bonsaï attend ta première semaine.')}</Legend>
            )}
          </Card>

          {r ? (
            <>
              <Card>
                <Caps>{t('CROISSANCE')}</Caps>
                <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 22, fontWeight: '700', marginTop: 6 }}>
                  {tn(r.bricks, '+{n} brique cette semaine', '+{n} briques cette semaine')}
                </Text>
                <Legend style={{ marginTop: 4, fontSize: 14 }}>
                  {r.after > r.before
                    ? t('Ton bonsaï est devenu « {x} » cette semaine.', { x: t(STAGES[r.after].n) })
                    : next ? tn(next.at - r.total, 'Encore {n} brique avant « {x} ».', 'Encore {n} briques avant « {x} ».', { x: t(next.n) })
                    : t('Ton bonsaï a atteint sa dernière étape.')}
                </Legend>
              </Card>

              {r.shelves.length ? (
                <Card>
                  <Caps>{t('TES HABITUDES, LIVRE APRÈS LIVRE')}</Caps>
                  {r.shelves.map((s, i) => <Shelf key={s.id} s={s} i={i} pal={pal} />)}
                </Card>
              ) : null}

              <Card>
                <Caps>{t('HUMEUR')}</Caps>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                  {r.moods.map((m, i) => (
                    <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                      {m ? <Face level={m} size={30} /> : <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderStyle: 'dashed', borderColor: C.ring }} />}
                      <Text style={{ color: C.mu, fontSize: 11, fontWeight: '600' }}>{L[i]}</Text>
                    </View>
                  ))}
                </View>
              </Card>

              <View style={{ flexDirection: 'row', gap: 14 }}>
                <Card style={{ flex: 1 }}>
                  <Caps>{t('SOMMEIL')}</Caps>
                  <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 26, fontWeight: '700', marginTop: 6 }}>{r.nights ? dec(Math.round(r.sleepAvg * 10) / 10) + ' h' : '—'}</Text>
                  <Mu style={{ fontSize: 12 }}>{r.nights ? tn(r.nights, '{n} nuit notée', '{n} nuits notées') : t('Pas de nuit notée')}</Mu>
                </Card>
                <Card style={{ flex: 1 }}>
                  <Caps>{t('SALLE')}</Caps>
                  <Row style={{ gap: 8, marginTop: 6 }}>
                    <DumbbellIcon size={22} />
                    <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 26, fontWeight: '700' }}>{r.gym}</Text>
                  </Row>
                  <Mu style={{ fontSize: 12 }}>{tn(r.gym, 'séance', 'séances')}</Mu>
                </Card>
              </View>

              <Card glow="b">
                <Caps>{t('CE QUE TON BONSAÏ A REMARQUÉ')}</Caps>
                {links.length ? links.map((o) => (
                  <Row key={o.id} style={{ gap: 10, marginTop: 12, alignItems: 'flex-start' }}>
                    <View style={{ marginTop: 1 }}><Leaf color={lc.main} vein={lc.light} /></View>
                    <Legend style={{ flex: 1 }}>{sentence(o)}</Legend>
                  </Row>
                )) : (
                  <Legend style={{ marginTop: 10, fontSize: 14 }}>{t('Continue à noter ton humeur et ton sommeil : ton bonsaï trouvera des liens.')}</Legend>
                )}
                {links.length ? <Mu style={{ fontSize: 11, marginTop: 12 }}>{t('Sur les 4 dernières semaines.')}</Mu> : null}
              </Card>
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

// La carte de l'écran Jour : un petit bonsaï, le score, et l'invitation à ouvrir le bilan.
export function RecapInvite({ S, update, T, mon, onOpen }) {
  const r = recapOf(S, mon, T);
  if (!r) return null;
  const sc = weekScore(S, mon, T);
  const setup = setupOf(S);
  const gr = growthOf(S);
  return (
    <Card hero glow="b">
      <Row style={{ gap: 14 }}>
        <TreeArt g={gr.g} health={Math.max(0.35, r.health)} pot={setup.pot} stand={setup.stand} leaf={setup.leaf} deco={setup.deco} size={84} dark={C.dark} enso />
        <View style={{ flex: 1 }}>
          <Caps>{t('BILAN DE LA SEMAINE')}</Caps>
          <Legend style={{ marginTop: 4 }}>{t('Ton bilan de la semaine est prêt.')}</Legend>
          {sc ? <Mu style={{ marginTop: 2 }}>{t('Score : {n} / 100', { n: sc.score })}</Mu> : null}
        </View>
      </Row>
      <Row style={{ marginTop: 12, gap: 8 }}>
        <Btn label={t('Voir le bilan')} active onPress={onOpen} style={{ flex: 1 }} />
        <Btn label={t('Fermer')} ghost onPress={() => update((s) => closeReview(s, mon))} />
      </Row>
    </Card>
  );
}
