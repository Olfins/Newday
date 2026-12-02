// Les cartes « lock in » : citation stoïque du jour, sommeil, score de la semaine,
// bilan du dimanche et défis de discipline.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { addDays, mondayOf, weekNumber } from '../dates';
import { t, tn, dec } from '../i18n';
import { quoteOf } from '../quotes';
import { closeReview, gradeOf, scoreHistory, setSleep, SLEEP_OPTIONS, weekScore } from '../score';
import { activeOf, CHALLENGES, challengeOf, isWeekly, MAX_ACTIVE, quitChallenge, startChallenge, statusOf, toggleChallenge, wins } from '../challenges';
import { LEAVES, POTS } from '../bonsai/items';
import { Ring } from './Rings';
import { Btn, Card, H, Mu, Row } from './ui';
import { CheckIcon } from './icons';
import { Coin } from './Coin';

const Caps = ({ children, style }) => (
  <Text style={[{ color: C.acc, fontSize: 11, fontWeight: '700', letterSpacing: 1.2 }, style]}>{children}</Text>
);

// ---------- Citation stoïque du jour ----------
export function QuoteCard({ T }) {
  const [shift, setShift] = useState(0);
  const q = quoteOf(T, shift);
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Caps>{t('PENSÉE DU JOUR')}</Caps>
        <Pressable onPress={() => setShift(shift + 1)} accessibilityRole="button" accessibilityLabel={t('Une autre citation')} hitSlop={8}>
          <Text style={{ color: C.mu, fontSize: 12, fontWeight: '600' }}>{t('Une autre')} ↻</Text>
        </Pressable>
      </Row>
      <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 17, lineHeight: 24, fontStyle: 'italic', marginTop: 10 }}>« {q.text} »</Text>
      <Text style={{ color: C.mu, fontSize: 13, marginTop: 8, textAlign: 'right' }}>— {q.author}</Text>
    </Card>
  );
}

// ---------- Sommeil (la nuit dernière) ----------
export function SleepCard({ S, update, T, style }) {
  const h = (S.sl && S.sl[T]) || 0;
  return (
    <Card style={[{ flex: 1 }, style]}>
      <H style={{ marginBottom: 0 }}>{t('Sommeil')}</H>
      <Mu style={{ fontSize: 12 }}>{t('Nuit dernière')}</Mu>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 3, marginTop: 12 }}>
          {SLEEP_OPTIONS.map((o) => {
            const on = h === o;
            const lab = o === 5 ? '≤5' : o === 9 ? '9+' : String(o);
            return (
              <Pressable key={o} onPress={() => update((s) => setSleep(s, T, o))} accessibilityRole="radio" accessibilityState={{ checked: on }}
                accessibilityLabel={t('{n} heures de sommeil', { n: lab })} hitSlop={2}
                style={{ flex: 1, minWidth: 0, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? C.pri : 'transparent', borderWidth: 1.2, borderColor: on ? C.pri : C.ring }}>
                <Text style={{ color: on ? C.onPri : C.tx, fontSize: 12, fontWeight: '700' }}>{lab}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Text style={{ color: h ? C.pri : C.mu, fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 10 }}>
        {h ? (h >= 7 ? t('Bien reposé') : t('Un peu court')) : t('Combien d’heures ?')}
      </Text>
    </Card>
  );
}

// ---------- Score de la semaine (petit, sur l'écran Jour) ----------
export function ScoreMini({ S, T, style }) {
  const r = weekScore(S, mondayOf(T), T);
  return (
    <Card style={[{ flex: 1, alignItems: 'center' }, style]}>
      <H style={{ marginBottom: 0, alignSelf: 'flex-start' }}>{t('Score')}</H>
      <Mu style={{ fontSize: 12, alignSelf: 'flex-start' }}>{t('Semaine en cours')}</Mu>
      <View style={{ marginTop: 10 }}>
        <Ring pct={r ? r.score : 0} size={84} stroke={8} value={r ? r.score : '—'} unit={r ? '/100' : ''}
          color={`rgb(${C.accRgb})`} a11y={t('Score de la semaine : {n} sur 100', { n: r ? r.score : 0 })} />
      </View>
      <Text style={{ color: C.mu, fontSize: 12, textAlign: 'center', marginTop: 8 }} numberOfLines={2}>
        {r ? r.parts.map((p) => t(p.label) + ' ' + p.pts).join(' · ') : t('Pas encore de données')}
      </Text>
    </Card>
  );
}

// Détail du score : une barre par partie.
function Breakdown({ r }) {
  return (
    <View style={{ gap: 10, marginTop: 14 }}>
      {r.parts.map((p) => {
        const info = p.id === 'h' ? '' : p.id === 'f'
          ? tn(r.pomos, '{n} pomodoro', '{n} pomodoros') + ' / ' + r.goal
          : t('{h} h en moyenne', { h: dec(r.sleepAvg) });
        return (
          <View key={p.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: C.tx, fontSize: 13, fontWeight: '600' }}>{t(p.label)}{info ? <Text style={{ color: C.mu, fontWeight: '400' }}>{'  ' + info}</Text> : null}</Text>
              <Text style={{ color: C.mu, fontSize: 13, fontVariant: ['tabular-nums'] }}>{p.pts} / {p.max}</Text>
            </Row>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: C.track, marginTop: 5, overflow: 'hidden' }}>
              <View style={{ width: Math.round(100 * p.v) + '%', height: '100%', backgroundColor: C.pri }} />
            </View>
          </View>
        );
      })}
      {!r.nights ? <Mu style={{ fontSize: 12 }}>{t('Note ton sommeil sur l’écran Jour pour qu’il compte dans le score.')}</Mu> : null}
    </View>
  );
}

// ---------- Bilan du dimanche (écran Jour, le dimanche et le lundi) ----------
export function WeekReview({ S, update, T, mon }) {
  const r = weekScore(S, mon, T);
  if (!r) return null;
  const prev = weekScore(S, addDays(mon, -7), T);
  const diff = prev ? r.score - prev.score : null;
  return (
    <Card hero glow="b">
      <Row style={{ justifyContent: 'space-between' }}>
        <Caps>{t('BILAN DE LA SEMAINE')}</Caps>
        <Mu style={{ fontSize: 12 }}>{t('Semaine {n}', { n: weekNumber(mon) })}</Mu>
      </Row>
      <Row style={{ gap: 16, marginTop: 12 }}>
        <Ring pct={r.score} size={96} stroke={9} value={r.score} unit="/100" color={`rgb(${C.accRgb})`}
          a11y={t('Score de la semaine : {n} sur 100', { n: r.score })} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>{t(gradeOf(r.score))}</Text>
          {diff != null ? (
            <Text style={{ color: diff >= 0 ? C.pri : C.mu, fontSize: 13, marginTop: 4 }}>
              {diff > 0 ? t('+{n} points par rapport à la semaine d’avant', { n: diff }) : diff < 0 ? t('{n} points par rapport à la semaine d’avant', { n: diff }) : t('Autant que la semaine d’avant')}
            </Text>
          ) : null}
        </View>
      </Row>
      <Breakdown r={r} />
      {r.best || r.worst ? (
        <View style={{ marginTop: 12, gap: 4 }}>
          {r.best ? <Text style={{ color: C.tx, fontSize: 13 }}>{t('Point fort')} : <Text style={{ fontWeight: '700' }}>{r.best.h.n}</Text> ({r.best.done}/{r.best.want})</Text> : null}
          {r.worst ? <Text style={{ color: C.tx, fontSize: 13 }}>{t('À travailler')} : <Text style={{ fontWeight: '700' }}>{r.worst.h.n}</Text> ({r.worst.done}/{r.worst.want})</Text> : null}
        </View>
      ) : null}
      <Btn label={t('Fermer le bilan')} ghost onPress={() => update((s) => closeReview(s, mon))} style={{ alignSelf: 'flex-start', marginTop: 14, paddingVertical: 6 }} textStyle={{ fontSize: 13 }} />
    </Card>
  );
}

// ---------- Score de la semaine (onglet Semaine) avec l'historique ----------
export function WeekScoreCard({ S, T, mon }) {
  const r = weekScore(S, mon, T);
  const hist = scoreHistory(S, mon < mondayOf(T) ? addDays(mon, 6) : T, 8);
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <H style={{ marginBottom: 0 }}>{t('Score de la semaine')}</H>
        <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
          {r ? r.score : '—'}<Text style={{ color: C.mu, fontSize: 13, fontWeight: '600' }}> / 100</Text>
        </Text>
      </Row>
      {r ? <Mu style={{ marginTop: 2 }}>{t(gradeOf(r.score))}</Mu> : <Mu style={{ marginTop: 2 }}>{t('Pas encore de données')}</Mu>}
      {r ? <Breakdown r={r} /> : null}
      <Text style={{ color: C.mu, fontSize: 12, fontWeight: '600', marginTop: 16 }}>{t('{n} dernières semaines', { n: hist.length })}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 74, marginTop: 8 }}>
        {hist.map((w) => {
          const cur = w.mon === mon;
          return (
            <View key={w.mon} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: cur ? C.tx : C.mu, fontSize: 10, fontVariant: ['tabular-nums'] }}>{w.score == null ? '' : w.score}</Text>
              <View style={{ width: '100%', height: Math.max(3, Math.round(0.5 * (w.score || 0))), borderRadius: 4, marginTop: 2,
                backgroundColor: cur ? `rgb(${C.accRgb})` : C.track }} />
            </View>
          );
        })}
      </View>
      <Mu style={{ fontSize: 11, marginTop: 10, lineHeight: 16 }}>{t('Habitudes 50 · Focus 25 (objectif {n} pomodoros) · Sommeil 25. Une partie sans données ne compte pas.', { n: 10 })}</Mu>
    </Card>
  );
}

// ---------- Défis de discipline ----------
const rewardOf = (c) => {
  const [cat, key] = c.reward.split(':');
  const it = (cat === 'pot' ? POTS : LEAVES)[key];
  return { label: it ? it.label : key, kind: cat === 'pot' ? 'Pot' : 'Feuillage' };
};

export function ChallengesCard({ S, update, T }) {
  const [open, setOpen] = useState(false);
  const [quit, setQuit] = useState(null);
  const [won, setWon] = useState(null);
  const active = activeOf(S);
  const yday = addDays(T, -1);
  const check = (id, k) => {
    // Le défi peut se terminer avec cette coche : on prépare le message de réussite.
    const a = active.find((x) => x.id === id);
    if (!a) return;
    const days = { ...a.days };
    if (days[k]) delete days[k]; else days[k] = 1;
    const st = statusOf({ ...a, days }, T);
    if (st.done) setWon(id);
    update((s) => toggleChallenge(s, id, k, T));
  };
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <H style={{ marginBottom: 0 }}>{t('Défis de discipline')}</H>
        <Btn label={open ? t('Fermer') : t('Nouveau défi')} ghost onPress={() => setOpen(!open)} style={{ paddingVertical: 5 }} textStyle={{ fontSize: 12 }} />
      </Row>

      {won ? (
        <View style={{ marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: C.accSoft, borderWidth: 1, borderColor: C.accLine }}>
          <Text style={{ color: C.tx, fontWeight: '700', fontSize: 15 }}>{t('Défi réussi !')} {t(challengeOf(won).name)}</Text>
          <Mu style={{ marginTop: 4, lineHeight: 18 }}>
            {t('« {x} » est débloqué dans la boutique du bonsaï, et {n} pièces bonus t’attendent.', { x: t(rewardOf(challengeOf(won)).label), n: challengeOf(won).bonus })}
          </Mu>
          <Pressable onPress={() => setWon(null)} accessibilityRole="button" style={{ marginTop: 8, alignSelf: 'flex-start' }} hitSlop={6}>
            <Text style={{ color: C.pri, fontWeight: '700' }}>{t('Super')}</Text>
          </Pressable>
        </View>
      ) : null}

      {!active.length && !open && !won ? (
        <Mu style={{ marginTop: 8, lineHeight: 18 }}>{t('Des défis pour grandir : lire, apprendre, créer, prendre soin de ton esprit et de ton corps. Tiens jusqu’au bout pour débloquer un pot ou un feuillage spécial pour ton bonsaï.')}</Mu>
      ) : null}

      {active.map((a) => {
        const st = statusOf(a, T);
        const c = st.c;
        return (
          <View key={a.id} style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <Row style={{ gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{t(c.name)}</Text>
                <Mu style={{ fontSize: 12, marginTop: 1 }}>
                  {isWeekly(c)
                    ? (st.failed ? t('Interrompu en semaine {n}', { n: st.failed }) : t('Semaine {w} sur {n}', { w: st.week, n: c.weeks }) + ' · ' + t('{a}/{b} cette semaine', { a: Math.min(st.thisWeek, c.per), b: c.per }))
                    : (st.failed ? t('Interrompu au jour {n}', { n: st.failed }) : t('Jour {d} sur {n}', { d: st.day, n: c.len }) + ' · ' + tn(st.n, '{n} jour tenu', '{n} jours tenus'))}
                </Mu>
              </View>
              {!st.failed ? (
                <Pressable onPress={() => check(a.id, T)} accessibilityRole="checkbox" accessibilityState={{ checked: st.today }}
                  accessibilityLabel={t(isWeekly(c) ? '{x} : fait aujourd’hui' : '{x} : tenu aujourd’hui', { x: t(c.name) })} hitSlop={4}
                  style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: st.today ? C.pri : 'transparent', borderWidth: 1.4, borderColor: st.today ? C.pri : C.ring }}>
                  {st.today ? <CheckIcon size={20} color={C.onPri} width={3} /> : null}
                </Pressable>
              ) : null}
            </Row>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: C.track, marginTop: 8, overflow: 'hidden' }}>
              <View style={{ width: Math.round(100 * st.pct) + '%', height: '100%', backgroundColor: st.failed ? C.mu : `rgb(${C.accRgb})` }} />
            </View>
            {!st.failed ? <Mu style={{ fontSize: 12, marginTop: 6 }}>{t(c.rule)}</Mu> : null}
            {st.failed ? (
              <Row style={{ marginTop: 10, gap: 8 }}>
                <Btn label={t('Recommencer')} active onPress={() => update((s) => startChallenge(s, a.id, T))} style={{ paddingVertical: 6 }} textStyle={{ fontSize: 12 }} />
                <Btn label={t('Abandonner')} ghost onPress={() => update((s) => quitChallenge(s, a.id))} style={{ paddingVertical: 6 }} textStyle={{ fontSize: 12 }} />
              </Row>
            ) : (
              <Row style={{ marginTop: 6, gap: 14, flexWrap: 'wrap' }}>
                {st.yesterday === false ? (
                  <Pressable onPress={() => check(a.id, yday)} accessibilityRole="button" hitSlop={6}>
                    <Text style={{ color: C.pri, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' }}>{t(isWeekly(c) ? 'Fait hier ? Cocher hier' : 'Oublié hier ? Cocher hier')}</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => { if (quit === a.id) { update((s) => quitChallenge(s, a.id)); setQuit(null); } else setQuit(a.id); }} accessibilityRole="button" hitSlop={6}>
                  <Text style={{ color: C.mu, fontSize: 12, textDecorationLine: 'underline' }}>{quit === a.id ? t('Vraiment abandonner ?') : t('Abandonner')}</Text>
                </Pressable>
              </Row>
            )}
          </View>
        );
      })}

      {open ? (
        <View style={{ marginTop: 12, gap: 10 }}>
          {active.length >= MAX_ACTIVE ? <Mu style={{ fontSize: 12 }}>{t('{n} défis à la fois au maximum.', { n: MAX_ACTIVE })}</Mu> : null}
          {CHALLENGES.map((c) => {
            const on = active.some((a) => a.id === c.id);
            const w = wins(S, c.id).length;
            const rw = rewardOf(c);
            return (
              <View key={c.id} style={{ padding: 12, borderRadius: 18, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: C.tx, fontSize: 15, fontWeight: '700', flex: 1 }} numberOfLines={1}>{t(c.name)}</Text>
                  <Text style={{ color: C.acc, fontSize: 12, fontWeight: '700' }}>{isWeekly(c) ? t('{p}× par semaine · {w} sem.', { p: c.per, w: c.weeks }) : tn(c.len, '{n} jour', '{n} jours')}</Text>
                </Row>
                <Mu style={{ marginTop: 4, lineHeight: 18 }}>{t(c.rule)}</Mu>
                <Row style={{ marginTop: 8, gap: 6, flexWrap: 'wrap' }}>
                  <Text style={{ color: C.tx, fontSize: 12 }}>{t('Récompense')} : {t(rw.kind)} « {t(rw.label)} » + {c.bonus}</Text>
                  <Coin size={13} />
                </Row>
                <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                  <Mu style={{ fontSize: 12 }}>{w ? tn(w, 'Réussi {n} fois', 'Réussi {n} fois') : ''}</Mu>
                  <Btn label={on ? t('En cours') : t('Commencer')} active={!on} disabled={on || active.length >= MAX_ACTIVE}
                    onPress={() => { update((s) => startChallenge(s, c.id, T)); setOpen(false); }} style={{ paddingVertical: 6 }} textStyle={{ fontSize: 12 }} />
                </Row>
              </View>
            );
          })}
          <Mu style={{ fontSize: 11, lineHeight: 16 }}>{t('Coche chaque jour où tu l’as fait ; un oubli se rattrape le lendemain. Un défi « par semaine » demande le nombre de fois voulu avant la fin de chaque semaine, les jours que tu veux. Un jour ou une semaine manqués interrompent le défi : il faut recommencer.')}</Mu>
        </View>
      ) : null}
    </Card>
  );
}
