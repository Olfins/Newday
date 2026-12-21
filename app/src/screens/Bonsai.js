// Onglet « Bonsaï » : un bonsaï qui grandit, brique après brique, dans une bibliothèque
// dont chaque étagère est une habitude.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { Card, Grid, H, Mu, Row } from '../components/ui';
import { CoinPill } from '../components/Coin';
import Library, { bookColor } from '../bonsai/Library';
import Shop from '../bonsai/Shop';
import { PomodoroCard, remaining, usePomodoro, clock } from '../bonsai/Pomodoro';
import { growthOf, healthOf, libraryFill, MAX_SHELVES, shelvesOf, STAGES, stateText, WINDOW } from '../bonsai/growth';
import { setupOf } from '../bonsai/items';
import { GAIN, wallet } from '../bonsai/coins';
import { PomoScene } from '../bonsai/PomoAnim';
import { t, tn } from '../i18n';
import { Btn } from '../components/ui';
import Cat from '../cat/Cat';
import { catOf, lookOf } from '../cat/catalog';

export default function Bonsai({ S, update, T, wide, openAdd, openCreator }) {
  const gr = growthOf(S);
  const health = healthOf(S, T);
  const shelves = shelvesOf(S, T);
  const fill = libraryFill(shelves);
  const setup = setupOf(S);
  const coins = wallet(S, T);
  const timer = usePomodoro(S, update, T);
  // Pendant un pomodoro : une jeune pousse grandit au sommet du bonsaï et des feuilles tombent doucement.
  const pp = timer.p;
  const pomo = pp.ph === 'idle' ? null : pp.ph;
  const bud = pp.ph === 'work' ? Math.max(0, Math.min(1, 1 - remaining(pp, timer.now) / (pp.w * 60000))) : pp.ph === 'break' ? 1 : 0;
  const refund = S.tree && S.tree.refund && !S.tree.refundSeen ? S.tree.refund : 0;
  const cat = catOf(S);
  const pct = (x) => Math.round(100 * x) + ' %';

  return (
    <Grid wide={wide}>
      <Card>
        <Row style={{ gap: 14 }}>
          <Cat look={cat ? cat.look : lookOf(null)} state={{ wave: !!cat }} size={110} />
          <View style={{ flex: 1 }}>
            <H>{cat ? cat.name : t('Ton chat t’attend')}</H>
            <Mu>{cat ? t('Il s’installera bientôt ici, dans sa pièce.') : t('Crée-le à ton image, ou à celle de ton animal.')}</Mu>
            <Btn label={cat ? t('Modifier mon chat') : t('Crée ton chat')} active={!cat} onPress={openCreator} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
          </View>
        </Row>
      </Card>

      <Card hero style={{ padding: 14 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
          <Text style={{ color: C.acc, fontSize: 11, fontWeight: '600' }}>
            {t(STAGES[gr.st].n)}<Text style={{ color: C.mu, fontWeight: '600' }}>{'  ·  ' + t('Étape {a} sur {b}', { a: gr.st + 1, b: STAGES.length })}</Text>
          </Text>
          <CoinPill n={coins} bg={C.chip} textColor={C.tx} />
        </Row>
        <Library shelves={shelves} g={gr.g} health={health} setup={setup} pomo={pp.paused ? null : pomo} bud={bud} />
        {pomo ? (
          <Text style={{ color: C.acc, fontWeight: '600', fontSize: 13, marginTop: 12, paddingHorizontal: 2 }}>
            {pp.ph === 'work'
              ? t('Pomodoro en cours ({x}) : une jeune pousse grandit au sommet.', { x: clock(remaining(pp, timer.now)) })
              : t('Pause ({x}) : le bonsaï se repose avec toi.', { x: clock(remaining(pp, timer.now)) })}
          </Text>
        ) : null}
        {/* L'état du moment, comme la légende d'une estampe. */}
        <Text style={{ marginTop: pomo ? 6 : 14, paddingHorizontal: 2, fontFamily: C.serif, color: C.tx, fontSize: 15, lineHeight: 22, opacity: 0.92 }}>
          {stateText(health, fill, S.h.length > 0, gr.n)}
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Stat label={t('Santé')} value={pct(health)} sub={t('sur {n} jours', { n: 7 })} />
          <Stat label={t('Bibliothèque')} value={pct(fill)} sub={t('sur {n} jours', { n: WINDOW })} />
          <Stat label={t('Briques')} value={String(gr.n)} sub={t('habitudes faites')} />
        </View>

        <View style={{ marginTop: 14 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.tx, fontWeight: '600', fontSize: 13 }}>{gr.max ? t('Dernière étape atteinte') : t('Vers « {x} »', { x: t(STAGES[gr.st + 1].n) })}</Text>
            <Text style={{ color: C.mu, fontSize: 13, fontVariant: ['tabular-nums'] }}>{gr.max ? tn(gr.n, '{n} brique', '{n} briques') : t('encore {n}', { n: gr.left })}</Text>
          </Row>
          {/* Le chemin des étapes : un jalon par étape, rempli jusqu'à l'endroit où tu en es. */}
          <View accessible accessibilityRole="progressbar" accessibilityLabel={t('Étape {a} sur {b}', { a: gr.st + 1, b: STAGES.length }) + ', ' + t(STAGES[gr.st].n)}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(100 * gr.g) }}
            style={{ marginTop: 10, height: 16, justifyContent: 'center', marginHorizontal: 5 }}>
            <View style={{ height: 2, borderRadius: 1, backgroundColor: C.track }} />
            <View style={{ position: 'absolute', left: 0, height: 2, borderRadius: 1, width: Math.round(100 * gr.g) + '%', backgroundColor: C.pri }} />
            {STAGES.map((s, i) => {
              const done = i <= gr.st, cur = i === gr.st, d = cur ? 14 : 8;
              return (
                <View key={i} style={{
                  position: 'absolute', left: `${(100 * i) / (STAGES.length - 1)}%`, marginLeft: -d / 2,
                  width: d, height: d, borderRadius: d / 2, backgroundColor: done ? C.pri : C.card,
                  borderWidth: cur ? 3 : 1.5, borderColor: cur ? C.card : done ? C.pri : C.ring,
                  ...(cur ? { shadowColor: C.pri, shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } } : null),
                }} />
              );
            })}
          </View>
        </View>
      </Card>

      {refund ? (
        <Card>
          <H>{t('Le compagnon laisse sa place')}</H>
          <Mu style={{ lineHeight: 19 }}>{t('Les {n} pièces dépensées pour l’ancien compagnon te sont rendues. Elles t’attendent dans la boutique.', { n: refund })}</Mu>
          <Pressable onPress={() => update((s) => { s.tree.refundSeen = 1; })} accessibilityRole="button" style={{ marginTop: 10, alignSelf: 'flex-start' }}>
            <Text style={{ color: C.pri, fontWeight: '600' }}>{t('Compris')}</Text>
          </Pressable>
        </Card>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H style={{ marginBottom: 0 }}>{t('Les étagères')}</H>
          <Mu style={{ fontSize: 12 }}>{t('{n} derniers jours', { n: WINDOW })}</Mu>
        </Row>
        <Mu style={{ marginTop: 4 }}>{t('Une étagère par habitude. Chaque fois que tu la fais, un livre s’y range ; quand tu la délaisses, il repart.')}</Mu>
        {shelves.length ? shelves.map((s) => (
          <View key={s.id} style={{ marginTop: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row style={{ flex: 1, gap: 10 }}>
                <View style={{ width: 6, height: 18, borderRadius: 1.5, backgroundColor: bookColor(setup, s.i) }} />
                <Text style={{ color: C.tx, flex: 1 }} numberOfLines={1}>{s.name}</Text>
              </Row>
              <Text style={{ color: C.mu, fontSize: 13, fontVariant: ['tabular-nums'] }}>{s.rest ? t('En vacances') : Math.min(s.done, s.want) + ' / ' + s.want}</Text>
            </Row>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: C.track, marginTop: 6, marginLeft: 16, overflow: 'hidden' }}>
              <View style={{ width: Math.round(100 * s.fill) + '%', height: '100%', backgroundColor: C.pri }} />
            </View>
          </View>
        )) : (
          <Pressable onPress={() => openAdd && openAdd('habit')} style={{ marginTop: 10 }}>
            <Text style={{ color: C.pri, fontWeight: '600' }}>{t('Ajouter une habitude')}</Text>
          </Pressable>
        )}
        {S.h.length > MAX_SHELVES ? <Mu style={{ fontSize: 12, marginTop: 10 }}>{t('La bibliothèque montre tes {n} premières habitudes.', { n: MAX_SHELVES })}</Mu> : null}
      </Card>

      <Shop S={S} update={update} T={T} g={gr.g} health={health} shelves={shelves} />

      <PomodoroCard S={S} update={update} T={T} timer={timer}
        art={<PomoScene g={gr.g} health={health} setup={setup} pomo={pp.paused ? null : pomo} bud={bud} />} />

      <Card>
        <H>{t('Comment ça marche')}</H>
        <Mu style={{ lineHeight: 20 }}>
          {t('Chaque habitude cochée est une petite brique : le bonsaï grandit avec leur total et ne rapetisse jamais.')}{'\n'}
          {t('Étapes : {x}.', { x: STAGES.map((s) => t(s.n).toLowerCase()).join(', ') })}{'\n'}
          {t('Sa santé suit tes 7 derniers jours : régulier, le feuillage est dense et vert ; délaissé, il s’éclaircit et perd quelques feuilles.')}{'\n'}
          {t('Les étagères se remplissent selon la fréquence voulue de chaque habitude, sur {n} jours. Les jours off ne comptent pas.', { n: WINDOW })}
        </Mu>
        <H style={{ marginTop: 14 }}>{t('Les pièces')}</H>
        <Mu style={{ lineHeight: 20 }}>
          {t('Chaque habitude cochée rapporte {h} pièces, et {all} de plus si tu fais toutes tes habitudes du jour. Une tâche faite : {t}. Un rendez-vous ou un cours passé : {ev}. Une séance de salle : {w} Un pomodoro terminé : {p}.', GAIN)}{'\n'}
          {t('Tu peux aussi cocher un jour oublié dans l’onglet Semaine : les pièces tombent pareil. Décocher les retire.')}
        </Mu>
      </Card>
    </Grid>
  );
}

function Stat({ label, value, sub }) {
  return (
    <View style={{ flex: 1, padding: 10, borderRadius: 14, backgroundColor: C.chip, borderWidth: 1, borderColor: C.line }}>
      <Text style={{ color: C.mu, fontSize: 11, fontWeight: '600' }}>{label}</Text>
      <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 22, fontWeight: '500', marginTop: 2, fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text style={{ color: C.mu, fontSize: 11 }} numberOfLines={1}>{sub}</Text>
    </View>
  );
}
