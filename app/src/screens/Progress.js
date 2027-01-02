// Écran "Progrès" : diapositives en anneaux, séries, régularité et humeur.
import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Line, Path, Circle, Text as SvgText } from 'react-native-svg';
import { C, accA } from '../theme';
import { addDays, mondayOf, toDate } from '../dates';
import { best, habitDay, habitRate, has, moodLinks, nh, pc, rate, streak, weekBest, weekStreak } from '../stats';
import { counts, weekWant } from '../pause';
import { gymDone, gymHabitId } from '../store';
import { RingTile, Rings, Slide } from '../components/Rings';
import { Bar, Card, Grid, H, Mu, Row } from '../components/ui';
import { History } from '../gym/GymModule';
import { dec, locale, t, tn } from '../i18n';

export default function Progress({ S, T, wide }) {
  return (
    <>
      <Overview S={S} T={T} wide={wide} />
      <Grid wide={wide}>
        <HabitSlide S={S} T={T} />
        <WeekSlide S={S} T={T} />
      </Grid>
      <Grid wide={wide}>
        <Habits S={S} T={T} />
        <GymStats S={S} T={T} />
        <Heat S={S} T={T} />
        <Mood S={S} T={T} />
        <Links S={S} />
      </Grid>
    </>
  );
}

const fr = (n) => dec(n);
const SLIDES = 3;

// Diapositive 1 : vue d'ensemble en quatre anneaux.
function Overview({ S, T, wide }) {
  const any = (k) => nh(S, k) > 0;
  const pcf = (k) => pc(S, k);
  // Les jours où toutes les habitudes sont en vacances comptent comme des jours off.
  const rest = (k) => !habitDay(S, k);
  const r7 = rate(S, T, pcf, 7, rest), r30 = rate(S, T, pcf, 30, rest);
  const st = streak(S, T, any, rest), rec = Math.max(st, best(S, T, any, rest));
  const ms = [...Array(30)].map((_, i) => S.m[addDays(T, -i)] || 0).filter(Boolean);
  const avg = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : 0;
  const w = wide ? '25%' : '50%';
  const size = wide ? 128 : 112;
  return (
    <Slide kicker={t('Progression')} title={t('Vue d’ensemble')} page={1} total={SLIDES} foot={t('Au {d}', { d: toDate(T).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) })}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <RingTile width={w} size={size} label={t('7 jours')} sub={t('habitudes faites')} pct={r7} value={r7} unit="%" />
        <RingTile width={w} size={size} label={t('30 jours')} sub={t('habitudes faites')} pct={r30} value={r30} unit="%" />
        <RingTile width={w} size={size} label={t('Série')} sub={t('record {n} j', { n: rec })} pct={rec ? (100 * st) / rec : 0} value={st} unit={' ' + t('j')} color={C.acc} />
        <RingTile width={w} size={size} label={t('Humeur')} sub={ms.length ? t('moyenne sur 30 j') : t('aucune note sur 30 j')} pct={(100 * avg) / 5} value={ms.length ? fr(avg) : '–'} unit={ms.length ? '/5' : ''} color={C.c3} />
      </View>
    </Slide>
  );
}

// Diapositive 2 : un anneau par habitude, sur 30 jours.
function HabitSlide({ S, T }) {
  return (
    <Slide kicker={t('30 derniers jours')} title={t('Tes habitudes')} page={2} total={SLIDES} foot={t('Selon la fréquence voulue de chaque habitude')}>
      {S.h.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {S.h.map((h) => {
            const w = h.w || 7, weekly = w < 7, f = (k) => has(S, k, h.id);
            const r = habitRate(S, T, h);
            return (
              <RingTile key={h.id} width="33.33%" size={84} stroke={8} label={h.n} pct={r} value={r} unit="%"
                sub={weekly ? t('série {n} sem.', { n: weekStreak(S, T, h.id, w) }) : t('série {n} j', { n: streak(S, T, f, (k) => !counts(S, h, k)) })} />
            );
          })}
        </View>
      ) : <Mu>{t('Ajoute une habitude pour voir ses statistiques.')}</Mu>}
    </Slide>
  );
}

// Diapositive 3 : la semaine en cours, en anneaux concentriques.
function WeekSlide({ S, T }) {
  const mon = mondayOf(T);
  const days = [];
  for (let k = mon; k <= T; k = addDays(k, 1)) if (!S.off[k]) days.push(k);
  const d = days.length;
  let want = 0, done = 0;
  S.h.forEach((h) => {
    // Objectif réduit par les vacances ; « 3 fois par semaine » reste plafonné à 3.
    const w = h.w || 7;
    const goal = w >= 7 ? weekWant(S, h, days) : Math.min(weekWant(S, h, days), Math.ceil((w * d) / 7));
    want += goal;
    done += Math.min(goal, days.filter((k) => has(S, k, h.id)).length);
  });
  const gid = gymHabitId(S);
  const gh = gid ? S.h.find((h) => h.id === gid) : null;
  const gw = gh ? Math.min(7, gh.w || 7) : 3;
  const gdone = days.filter((k) => gymDone(S, k)).length;
  const mdone = days.filter((k) => S.m[k]).length;
  const items = [
    { label: t('Habitudes'), pct: want ? (100 * done) / want : 0, value: done + ' / ' + want, color: C.pri },
    { label: t('Salle'), pct: (100 * gdone) / gw, value: gdone + ' / ' + gw, color: C.acc },
    { label: t('Humeur notée'), pct: d ? (100 * mdone) / d : 0, value: mdone + ' / ' + d + ' ' + t('j'), color: C.c3 },
  ];
  return (
    <Slide kicker={t('Semaine du {d}', { d: toDate(mon).toLocaleDateString(locale(), { day: 'numeric', month: 'long' }) })} title={t('Cette semaine')} page={3} total={SLIDES} foot={t('Les jours off ne comptent pas')}>
      <Row style={{ gap: 18, alignItems: 'center' }}>
        <Rings items={items} size={140} stroke={12} gap={4} />
        <View style={{ flex: 1, gap: 12 }}>
          {items.map((it) => (
            <View key={it.label}>
              <Row style={{ gap: 8 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: it.color }} />
                <Text style={{ color: C.mu, fontSize: 12, fontWeight: '600' }}>{it.label}</Text>
              </Row>
              <Text style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 20, fontWeight: '500', marginLeft: 18, fontVariant: ['tabular-nums'] }}>
                {it.value} <Text style={{ fontSize: 13, color: C.mu, fontWeight: '600' }}>{Math.round(Math.min(100, it.pct))} %</Text>
              </Text>
            </View>
          ))}
        </View>
      </Row>
    </Slide>
  );
}

const Kpi = ({ n, l }) => (
  <View style={{ width: '25%', minWidth: 70, alignItems: 'center', paddingVertical: 6 }}>
    <Text style={{ color: C.tx, fontSize: 26, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{n}</Text>
    <Text style={{ color: C.mu, fontSize: 11, textAlign: 'center' }}>{l}</Text>
  </View>
);

function Habits({ S, T }) {
  return (
    <Card>
      <H>{t('Habitudes · série en cours')}</H>
      <Mu>{t('Un jour raté est toléré, deux d’affilée cassent la série. Les jours off ne comptent pas.')}</Mu>
      {S.h.map((h) => {
        const w = h.w || 7, weekly = w < 7, f = (k) => has(S, k, h.id);
        const r = habitRate(S, T, h);
        return (
          <View key={h.id} style={{ marginTop: 14 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: C.tx, flex: 1 }}>{h.n}{weekly ? ' · ' + t('{n}×/sem.', { n: w }) : ''}</Text>
              <Text style={{ color: C.pri, fontWeight: '600' }}>
                {weekly ? weekStreak(S, T, h.id, w) + ' ' + t('sem.') : streak(S, T, f, (k) => !counts(S, h, k)) + ' ' + t('j')}
              </Text>
            </Row>
            <Mu style={{ fontSize: 12 }}>{t('record {a} · {b} % sur 30 jours', { a: weekly ? weekBest(S, T, h.id, w) : best(S, T, f, (k) => !counts(S, h, k)), b: r })}</Mu>
            <Bar pct={r} style={{ marginTop: 6 }} />
          </View>
        );
      })}
    </Card>
  );
}

function Heat({ S, T }) {
  const start = addDays(mondayOf(T), -77);
  const weeks = [...Array(12)].map((_, w) => [...Array(7)].map((_, d) => addDays(start, w * 7 + d)));
  return (
    <Card>
      <H>{t('Régularité · 12 semaines')}</H>
      <Row style={{ gap: 3, marginTop: 8, alignItems: 'flex-start' }}>
        {weeks.map((col, i) => (
          <View key={i} style={{ flex: 1, gap: 3 }}>
            {col.map((k) => {
              // Jour off, ou toutes les habitudes en vacances : case vide en pointillés.
              const rest = S.off[k] || (S.h.length > 0 && !habitDay(S, k));
              return (
              <View
                key={k}
                style={{
                  aspectRatio: 1,
                  borderRadius: 4,
                  backgroundColor: k > T ? C.track : rest ? 'transparent' : accA(0.08 + 0.85 * pc(S, k)),
                  borderWidth: rest && k <= T ? 1 : 0,
                  borderStyle: 'dashed',
                  borderColor: C.ring,
                }}
              />
              );
            })}
          </View>
        ))}
      </Row>
      <Mu style={{ marginTop: 8 }}>{t('Plus la case est colorée, plus tu as validé d’habitudes ce jour-là.')}</Mu>
    </Card>
  );
}

function Mood({ S, T }) {
  const ms = [...Array(30)].map((_, i) => S.m[addDays(T, -(29 - i))] || 0);
  const X = (i) => 28 + i * (268 / 29), Y = (m) => 12 + (5 - m) * 19;
  let d = '', prev = false;
  ms.forEach((m, i) => { if (m) d += (prev ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(m) + ' '; prev = !!m; });
  const vals = ms.filter(Boolean);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  return (
    <Card>
      <H>{t('Humeur · 30 jours')}</H>
      <View style={{ width: '100%', aspectRatio: 3, marginTop: 8 }}>
        <Svg width="100%" height="100%" viewBox="0 0 300 100">
          {[1, 2, 3, 4, 5].map((m) => (
            <React.Fragment key={m}>
              <Line x1="24" x2="300" y1={Y(m)} y2={Y(m)} stroke={C.line} />
              <SvgText x="4" y={Y(m) + 4} fontSize="11" fill={C.mu}>{m}</SvgText>
            </React.Fragment>
          ))}
          {d ? <Path d={d} fill="none" stroke={C.pri} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /> : null}
          {ms.map((m, i) => (m ? <Circle key={i} cx={X(i)} cy={Y(m)} r="3" fill={C.pri} /> : null))}
        </Svg>
      </View>
      <Mu style={{ marginTop: 8 }}>
        {vals.length ? t('Moyenne {m}/5', { m: dec(avg) }) : t('Aucune humeur enregistrée sur 30 jours.')}
      </Mu>
    </Card>
  );
}

function Links({ S }) {
  const r = moodLinks(S);
  return (
    <Card>
      <H>{t('Humeur et habitudes')}</H>
      {r.length ? (
        <>
          {r.map((o) => {
            const diff = o.a - o.b;
            return (
              <View key={o.h.id} style={{ marginTop: 10 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: C.tx }}>{o.h.n}</Text>
                  <Text style={{ color: C.pri, fontWeight: '600' }}>{(diff >= 0 ? '+' : '') + dec(diff)}</Text>
                </Row>
                <Mu style={{ fontSize: 12 }}>{t('{a} quand c’est fait · {b} quand ça ne l’est pas', { a: dec(o.a), b: dec(o.b) })}</Mu>
              </View>
            );
          })}
          <Mu style={{ marginTop: 10 }}>{t('Humeur moyenne (sur 5) selon que l’habitude est faite ou non. Ce lien n’est pas une preuve de cause.')}</Mu>
        </>
      ) : (
        <Mu>{t('Il faut au moins 3 jours avec et 3 jours sans chaque habitude, avec une humeur enregistrée.')}</Mu>
      )}
    </Card>
  );
}

function GymStats({ S, T }) {
  const from = addDays(T, -29);
  const last30 = S.ws.filter((w) => w.d >= from && w.d <= T);
  const mins = last30.reduce((a, w) => a + (w.mins || 0), 0);
  return (
    <View style={{ gap: 14 }}>
      <Card>
        <H>{t('Salle · 30 jours')}</H>
        <View style={{ flexDirection: 'row', marginTop: 6, justifyContent: 'space-around' }}>
          <Kpi n={last30.length} l={tn(last30.length, 'séance', 'séances')} />
          <Kpi n={mins >= 60 ? Math.floor(mins / 60) + ' ' + t('h') + ' ' + String(mins % 60).padStart(2, '0') : mins + ' ' + t('min')} l={t('d’entraînement')} />
          <Kpi n={last30.length ? Math.round(mins / last30.length) : '—'} l={t('min par séance')} />
        </View>
      </Card>
      <History S={S} max={8} title={t('Historique des séances')} />
    </View>
  );
}
