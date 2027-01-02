// « Ton année » : le récap de l'année, façon stories, dans le monde du bonsaï.
// - YearInvite : la carte de l'écran Jour, du 26 décembre au 15 janvier (tant qu'elle n'est pas fermée).
// - YearRecap : des pages plein écran qui se suivent. On touche à droite pour avancer, à gauche pour revenir
//   (flèches du clavier sur ordinateur). Les pages sans données sont sautées.
// Les chiffres viennent de src/year.js.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { fmt } from '../dates';
import { dec, t, tn } from '../i18n';
import { gymDone } from '../store';
import { closeYear, yearInvite, yearRecap } from '../year';
import { insights } from '../insights';
import { STAGES } from '../bonsai/growth';
import { palette, setupOf } from '../bonsai/items';
import { leafColors } from './recapColors';
import CatArt from '../cat/CatArt';
import { STAGES as NAMES } from '../cat/stages';
import { useReduceMotion } from '../motion';
import { Btn, Card, Mu, Row, pageBg } from './ui';
import { CloseIcon, DumbbellIcon } from './icons';
import { Leaf, sentence } from './WeekRecap';

const opts = { gym: gymDone, stages: STAGES };
export const yearOfS = (S, y, T) => yearRecap(S, y, T, opts);
export const invitedYear = (S, T) => yearInvite(S, T, opts);

// Croissance continue (0 à 1) pour un total de briques, comme growthOf (src/bonsai/growth.js).
function gOf(n) {
  let st = 0;
  while (st < STAGES.length - 1 && n >= STAGES[st + 1].at) st++;
  const max = st === STAGES.length - 1;
  const frac = max ? 1 : (n - STAGES[st].at) / (STAGES[st + 1].at - STAGES[st].at);
  return Math.min(1, (st + (max ? 0 : frac)) / (STAGES.length - 1));
}

// Couleur « #RRGGBB » avec une transparence.
const tint = (hex, a) => (/^#[0-9a-f]{6}$/i.test(hex || '') ? hex + Math.round(a * 255).toString(16).padStart(2, '0') : 'transparent');
const monthName = (y, i) => fmt(y + '-' + String(i + 1).padStart(2, '0') + '-01', { month: 'long' });
const monthLetter = (y, i) => monthName(y, i).slice(0, 1).toUpperCase();
const nb = (n) => Math.round(n).toLocaleString(undefined).replace(/,/g, ' ');

const Caps = ({ children, style }) => (
  <Text accessibilityRole="header" style={[{ color: C.acc, fontSize: 12, fontWeight: '600', textAlign: 'center' }, style]}>{children}</Text>
);
const Legend = ({ children, style }) => (
  <Text style={[{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 18, lineHeight: 26, opacity: 0.92, textAlign: 'center' }, style]}>{children}</Text>
);
// Le très gros chiffre de chaque page.
const Big = ({ children, size = 84, style }) => (
  <Text adjustsFontSizeToFit numberOfLines={1} style={[{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: size, fontWeight: '500', textAlign: 'center', fontVariant: ['tabular-nums'] }, style]}>{children}</Text>
);

const PROFILES = {
  patient: ['Le compagnon patient', 'Jour après jour, tu es revenu. C’est comme ça qu’on gagne la confiance d’un chat.'],
  athlete: ['Le compagnon sportif', 'La salle a rythmé ton année. Ton chat a suivi le mouvement.'],
  focus: ['Le compagnon concentré', 'Des heures de pomodoro, sans te disperser. Ton chat a appris à ronronner en silence.'],
  sleeper: ['Le compagnon reposé', 'Tu as pris soin de tes nuits. Ton chat, expert en siestes, approuve.'],
  sunny: ['Le compagnon lumineux', 'Ta bonne humeur a éclairé l’année. Ton chat s’est installé au soleil.'],
  steady: ['Le compagnon qui revient toujours', 'Des hauts, des bas, mais tu n’as pas lâché. Ton chat non plus.'],
  seed: ['Le nouveau venu', 'Ton chat vient d’arriver. Le meilleur reste à venir.'],
};

// Le chat du récap (S : les données, pour son apparence et ses vêtements), à l'étape où il était (stage).
function Art({ S, stage, size, wave }) {
  return <CatArt S={S} stage={stage} size={size * 1.1} mood="happy" wave={wave} />;
}

// Une étagère : un livre par tranche de fois où l'habitude a été faite.
function BookRow({ h, max, i, pal }) {
  const books = Math.max(1, Math.round((14 * h.count) / max));
  return (
    <View style={{ marginTop: 14, width: '100%' }} accessible accessibilityLabel={tn(h.count, '{x} : {n} fois', '{x} : {n} fois', { x: h.n })}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{h.n}</Text>
        <Text style={{ color: C.mu, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{h.count}</Text>
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 32, marginTop: 4, paddingHorizontal: 6, backgroundColor: pal.back, borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
        {Array.from({ length: books }, (_, j) => (
          <View key={j} style={{ width: 11, height: 18 + ((i * 7 + j * 5) % 4) * 3, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: pal.books[(i * 3 + j) % pal.books.length], borderTopWidth: 2, borderColor: pal.gold }} />
        ))}
      </View>
      <View style={{ height: 5, borderRadius: 2, backgroundColor: pal.wood, borderBottomWidth: 2, borderColor: pal.edge }} />
    </View>
  );
}

const Tile = ({ label, value, sub, icon }) => (
  <View style={{ flex: 1, minWidth: 130, padding: 16, borderRadius: 18, backgroundColor: tint(C.dark ? '#FFFFFF' : '#000000', 0.06), borderWidth: 1, borderColor: tint(C.dark ? '#FFFFFF' : '#000000', 0.1) }}>
    <Text style={{ color: C.acc, fontSize: 11, fontWeight: '600' }}>{label}</Text>
    <Row style={{ gap: 8, marginTop: 6 }}>
      {icon}
      <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 34, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{value}</Text>
    </Row>
    <Mu style={{ fontSize: 13 }}>{sub}</Mu>
  </View>
);

// Les pages du récap, dans l'ordre. Chaque page : { id, color, body }.
// tree : la taille du chat, selon la hauteur de l'écran.
function pagesOf(r, S, setup, still, onClose, tree) {
  const y = r.year;
  const lc = leafColors(setup.leaf, 0.9);
  const pal = palette(setup);
  const out = [];

  out.push({
    id: 'intro', color: lc.main,
    body: (
      <>
        <Caps>{t('Ton année')}</Caps>
        <Big size={120} style={{ marginTop: 8 }}>{String(y)}</Big>
        <View style={{ marginVertical: 18 }}>
          <Art S={S} stage={r.from} size={tree * 0.85} />
        </View>
        <Legend>{t('Une année avec ton chat.')}</Legend>
        <Mu style={{ marginTop: 28, fontSize: 13 }}>{t('Touche à droite pour continuer')}</Mu>
      </>
    ),
  });

  out.push({
    id: 'growth', color: lc.main,
    body: (
      <>
        <Caps>{t('Croissance')}</Caps>
        <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 32, fontWeight: '500', textAlign: 'center', marginTop: 10 }}>
          {r.to > r.from ? t('Ton chat a grandi.') : t('Ton chat a gagné en sagesse.')}
        </Text>
        <View style={{ marginVertical: 10 }}>
          <Art S={S} stage={r.to} size={tree} wave />
        </View>
        <Legend>
          {r.to > r.from
            ? t('De « {a} » à « {b} ».', { a: t(NAMES[r.from]), b: t(NAMES[r.to]) })
            : t('Toujours « {a} », et encore plus attaché à toi.', { a: t(NAMES[r.to]) })}
        </Legend>
        {r.steps.length ? (
          <View style={{ marginTop: 12, gap: 4, alignSelf: 'stretch' }}>
            {r.steps.map((s) => (
              <Row key={s.st} style={{ justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderColor: tint(lc.light, 0.25) }}>
                <Text style={{ color: C.mu, fontSize: 14 }}>{fmt(s.k, { day: 'numeric', month: 'long' })}</Text>
                <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{t(NAMES[s.st])}</Text>
              </Row>
            ))}
          </View>
        ) : null}
      </>
    ),
  });

  if (r.bricks) out.push({
    id: 'bricks', color: C.acc,
    body: (
      <>
        <Caps>{t('Cette année, tu as coché')}</Caps>
        <Big size={110} style={{ marginTop: 14 }}>{nb(r.bricks)}</Big>
        <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 26, fontWeight: '500', textAlign: 'center' }}>{tn(r.bricks, 'habitude', 'habitudes')}</Text>
        <Legend style={{ marginTop: 20 }}>{t('Chacune a compté pour ton chat.')}</Legend>
        <Mu style={{ marginTop: 14, fontSize: 14, textAlign: 'center' }}>
          {tn(r.days, 'Sur {n} jour suivi', 'Sur {n} jours suivis') + ' · ' + t('{x} par jour en moyenne', { x: dec(r.bricks / Math.max(1, r.days)) })}
        </Mu>
      </>
    ),
  });

  if (r.top.length) out.push({
    id: 'top', color: pal.books[0],
    body: (
      <>
        <Caps>{t('Ton classique de l’année')}</Caps>
        <Big size={56} style={{ marginTop: 14 }}>{r.top[0].n}</Big>
        <Legend>{tn(r.top[0].count, 'Une fois. Un début.', '{n} fois. Un vrai rituel.')}</Legend>
        <View style={{ alignSelf: 'stretch', marginTop: 18 }}>
          {r.top.slice(0, 5).map((h, i) => <BookRow key={h.id} h={h} max={r.top[0].count} i={i} pal={pal} />)}
        </View>
      </>
    ),
  });

  if (r.streak && r.streak.len >= 2) out.push({
    id: 'streak', color: C.hi,
    body: (
      <>
        <Caps>{t('Ta plus longue série')}</Caps>
        <Big size={120} style={{ marginTop: 14 }}>{String(r.streak.len)}</Big>
        <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 26, fontWeight: '500', textAlign: 'center' }}>{t('jours d’affilée')}</Text>
        <Legend style={{ marginTop: 14 }}>{t('« {x} », sans lâcher.', { x: r.streak.n })}</Legend>
        {r.bestMonth ? (
          <View style={{ marginTop: 34, alignItems: 'center' }}>
            <Caps style={{ fontSize: 11 }}>{t('Ton plus beau mois')}</Caps>
            <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 34, fontWeight: '500', marginTop: 6 }}>{monthName(y, r.bestMonth.m)}</Text>
            <Mu style={{ fontSize: 14 }}>{t('{x} % de tes habitudes faites', { x: Math.round(r.bestMonth.pct * 100) })}</Mu>
          </View>
        ) : null}
      </>
    ),
  });

  if (r.moodDays) out.push({
    id: 'mood', color: C.c3 || C.acc,
    body: (
      <>
        <Caps>{t('Ton humeur, mois par mois')}</Caps>
        <Legend style={{ marginTop: 10 }}>{t('Chaque feuille est un mois. Plus elle est verte, plus le mois était lumineux.')}</Legend>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 22, maxWidth: 360 }}>
          {r.moods.map((v, i) => {
            const c = leafColors(setup.leaf, v ? (v - 1) / 4 : 0);
            return (
              <View key={i} style={{ width: 50, alignItems: 'center', gap: 4 }} accessible
                accessibilityLabel={monthName(y, i) + ' : ' + (v ? dec(v) + ' / 5' : t('pas d’humeur notée'))}>
                {v ? <Leaf size={40} color={c.main} vein={c.light} /> : <View style={{ width: 34, height: 34, margin: 3, borderRadius: 17, borderWidth: 1, borderStyle: 'dashed', borderColor: C.ring, opacity: 0.6 }} />}
                <Text style={{ color: C.mu, fontSize: 12, fontWeight: '600' }}>{monthLetter(y, i)}</Text>
              </View>
            );
          })}
        </View>
        {r.brightMonth != null ? (
          <View style={{ marginTop: 26, alignItems: 'center' }}>
            <Caps style={{ fontSize: 11 }}>{t('Ton mois le plus lumineux')}</Caps>
            <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 34, fontWeight: '500', marginTop: 6 }}>{monthName(y, r.brightMonth)}</Text>
            <Mu style={{ fontSize: 14 }}>{t('Humeur moyenne de l’année : {x} / 5', { x: dec(r.moodAvg) })}</Mu>
          </View>
        ) : null}
      </>
    ),
  });

  if (r.nights || r.gym || r.pomos || r.wins) out.push({
    id: 'body', color: C.pri,
    body: (
      <>
        <Caps>{t('Le corps et l’esprit')}</Caps>
        <Legend style={{ marginTop: 10, marginBottom: 20 }}>{t('Ce qui a rendu ton chat heureux cette année.')}</Legend>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignSelf: 'stretch' }}>
          {r.gym ? <Tile label={t('Salle')} value={String(r.gym)} sub={tn(r.gym, 'séance', 'séances')} icon={<DumbbellIcon size={24} />} /> : null}
          {r.nights ? <Tile label={t('Sommeil')} value={dec(r.sleepAvg) + ' h'} sub={tn(r.nights, 'par nuit, sur {n} nuit notée', 'par nuit, sur {n} nuits notées')} /> : null}
          {r.pomos ? <Tile label={t('Pomodoros')} value={String(r.pomos)} sub={t('soit {x} h de concentration', { x: dec((r.pomos * 25) / 60) })} /> : null}
          {r.wins ? <Tile label={t('Défis')} value={String(r.wins)} sub={tn(r.wins, 'défi réussi', 'défis réussis')} /> : null}
        </View>
      </>
    ),
  });

  const links = insights(S, r.end, { gym: gymDone, window: r.days + r.offDays });
  if (links.length) out.push({
    id: 'links', color: lc.main,
    body: (
      <>
        <Caps>{t('Ce que ton chat a remarqué')}</Caps>
        <View style={{ gap: 18, marginTop: 24, alignSelf: 'stretch' }}>
          {links.map((o) => (
            <Row key={o.id} style={{ gap: 12, alignItems: 'flex-start' }}>
              <View style={{ marginTop: 3 }}><Leaf size={26} color={lc.main} vein={lc.light} /></View>
              <Legend style={{ flex: 1, textAlign: 'left' }}>{sentence(o)}</Legend>
            </Row>
          ))}
        </View>
        <Mu style={{ fontSize: 12, marginTop: 22 }}>{t('Sur toute l’année.')}</Mu>
      </>
    ),
  });

  const [name, line] = PROFILES[r.profile] || PROFILES.steady;
  out.push({
    id: 'profile', color: C.acc,
    body: (
      <>
        <Caps>{t('Ton profil de l’année')}</Caps>
        <View style={{ marginVertical: 16 }}>
          <Art S={S} stage={r.to} size={tree * 0.85} wave />
        </View>
        <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 36, fontWeight: '500', textAlign: 'center' }}>{t(name)}</Text>
        <Legend style={{ marginTop: 12 }}>{t(line)}</Legend>
        <Mu style={{ marginTop: 26, fontSize: 14, textAlign: 'center' }}>{t('Ton chat t’attend en {y}.', { y: y + 1 })}</Mu>
        <Btn label={t('Fermer')} active onPress={onClose} style={{ marginTop: 18, minWidth: 160 }} />
      </>
    ),
  });
  return out;
}

export default function YearRecap({ visible, onClose, S, T, year }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const still = useReduceMotion();
  // Le bonsaï prend environ un quart de la hauteur, entre 120 et 220 de large.
  const tree = Math.round(Math.max(120, Math.min(220, (height - insets.top - insets.bottom) * 0.27)));
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const r = visible && year ? yearOfS(S, year, T) : null;
  const pages = r ? pagesOf(r, S, setupOf(S), still, onClose, tree) : [];
  const n = pages.length;

  useEffect(() => { if (visible) setI(0); }, [visible]);
  // Chaque page apparaît en fondu, en montant un peu.
  useEffect(() => {
    if (still) { fade.setValue(1); return; }
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [i, visible]);
  const go = (d) => setI((x) => Math.max(0, Math.min(n - 1, x + d)));
  // Sur ordinateur : flèches gauche / droite, et Échap pour fermer.
  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible, n]);

  if (!r) return null;
  const p = pages[Math.min(i, n - 1)];
  const last = i >= n - 1;

  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={{ flex: 1, ...pageBg() }}>
        <LinearGradient colors={[tint(p.color, 0.42), tint(p.color, 0.1), C.bg]} locations={[0, 0.45, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <View style={{ flex: 1, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          {/* Barres de progression, comme des stories, et le bouton pour fermer. */}
          <Row style={{ gap: 4, paddingHorizontal: 14 }}>
            {pages.map((x, j) => (
              <View key={x.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: j <= i ? C.tx : tint(C.dark ? '#FFFFFF' : '#000000', 0.22) }} />
            ))}
          </Row>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 14, marginTop: 10 }}>
            <Text style={{ color: C.mu, fontSize: 13, fontWeight: '600' }}>{t('Newday · {y}', { y: r.year })}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={10}
              style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(C.dark ? '#FFFFFF' : '#000000', 0.12), opacity: pressed ? 0.7 : 1 })}>
              <CloseIcon size={18} color={C.tx} />
            </Pressable>
          </Row>

          <View style={{ flex: 1 }}>
            {/* Zones à toucher : un tiers à gauche pour revenir, le reste pour avancer. */}
            <Row style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
              <Pressable onPress={() => go(-1)} accessibilityRole="button" accessibilityLabel={t('Page précédente')} disabled={i === 0} style={{ flex: 1, height: '100%' }} />
              <Pressable onPress={() => go(1)} accessibilityRole="button" accessibilityLabel={t('Page suivante')} disabled={last} style={{ flex: 2, height: '100%' }} />
            </Row>
            <Animated.View pointerEvents="box-none"
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
              <View pointerEvents={last ? 'box-none' : 'none'} style={{ alignItems: 'center', alignSelf: 'stretch' }}>{p.body}</View>
            </Animated.View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// La carte de l'écran Jour, autour du Nouvel An.
export function YearInvite({ S, update, T, year, onOpen }) {
  const r = yearOfS(S, year, T);
  if (!r) return null;
  const setup = setupOf(S);
  return (
    <Card hero glow="b">
      <Row style={{ gap: 14 }}>
        <CatArt S={S} T={T} head size={84} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.acc, fontSize: 11, fontWeight: '600' }}>{t('Ton année {y}', { y: year })}</Text>
          <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 16, lineHeight: 22, marginTop: 4 }}>{t('Ton année avec ton chat est prête.')}</Text>
          <Mu style={{ marginTop: 2 }}>{tn(r.bricks, '{n} habitude cochée', '{n} habitudes cochées')}</Mu>
        </View>
      </Row>
      <Row style={{ marginTop: 12, gap: 8 }}>
        <Btn label={t('Voir mon année')} active onPress={onOpen} style={{ flex: 1 }} />
        <Btn label={t('Fermer')} ghost onPress={() => update((s) => closeYear(s, year))} />
      </Row>
    </Card>
  );
}
