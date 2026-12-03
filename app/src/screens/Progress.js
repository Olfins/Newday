// Écran "Progrès" : diapositives en anneaux, séries, régularité, humeur et sauvegarde.
import React, { useEffect, useState } from 'react';
import { View, Text, Platform } from 'react-native';
import Svg, { Line, Path, Circle, Text as SvgText } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { C, accA } from '../theme';
import { addDays, mondayOf, toDate } from '../dates';
import { best, habitRate, has, moodLinks, nh, pc, rate, streak, weekBest, weekStreak } from '../stats';
import { gymDone, gymHabitId, parseBackup } from '../store';
import { RingTile, Rings, Slide } from '../components/Rings';
import { Bar, Btn, Card, Field, Grid, H, Mu, Row } from '../components/ui';
import { History } from '../gym/GymModule';
import SyncCard from '../components/SyncCard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dec, locale, t, tn } from '../i18n';

export default function Progress({ S, T, replace, sync, wide }) {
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
        <Backup S={S} replace={replace} />
        <SyncCard sync={sync} />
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
  const r7 = rate(S, T, pcf, 7), r30 = rate(S, T, pcf, 30);
  const st = streak(S, T, any), rec = Math.max(st, best(S, T, any));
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
                sub={weekly ? t('série {n} sem.', { n: weekStreak(S, T, h.id, w) }) : t('série {n} j', { n: streak(S, T, f) })} />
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
    const w = h.w || 7;
    want += w >= 7 ? d : Math.min(w, Math.ceil((w * d) / 7));
    done += Math.min(w, days.filter((k) => has(S, k, h.id)).length);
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
              <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 20, fontWeight: '700', marginLeft: 18, fontVariant: ['tabular-nums'] }}>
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
    <Text style={{ color: C.pri, fontSize: 26, fontWeight: '700' }}>{n}</Text>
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
              <Text style={{ color: C.pri, fontWeight: '700' }}>
                {weekly ? weekStreak(S, T, h.id, w) + ' ' + t('sem.') : streak(S, T, f) + ' ' + t('j')}
              </Text>
            </Row>
            <Mu style={{ fontSize: 12 }}>{t('record {a} · {b}% sur 30 jours', { a: weekly ? weekBest(S, T, h.id, w) : best(S, T, f), b: r })}</Mu>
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
            {col.map((k) => (
              <View
                key={k}
                style={{
                  aspectRatio: 1,
                  borderRadius: 4,
                  backgroundColor: k > T ? C.track : S.off[k] ? 'transparent' : accA(0.08 + 0.85 * pc(S, k)),
                  borderWidth: S.off[k] && k <= T ? 1 : 0,
                  borderStyle: 'dashed',
                  borderColor: C.ring,
                }}
              />
            ))}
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
                  <Text style={{ color: C.pri, fontWeight: '700' }}>{(diff >= 0 ? '+' : '') + dec(diff)}</Text>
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

// Lit un fichier choisi avec le sélecteur (web ou téléphone).
async function readPicked(asset) {
  if (asset.file && asset.file.text) return asset.file.text();
  const r = await fetch(asset.uri);
  return r.text();
}

// Enregistre la sauvegarde dans un fichier. Sur iPhone, ouvre le menu Partager
// (« Enregistrer dans Fichiers », Notes, mail…). Sinon, le fichier est téléchargé.
async function saveFile(j) {
  const d = new Date();
  const name = t('newday-sauvegarde-') + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
  const blob = new Blob([j], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: t('Sauvegarde Newday') });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancel';
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

const LAST_KEY = 'newday.lastBackup';

// « Dernière sauvegarde : il y a 3 jours », pour penser à en refaire une.
function lastLine(ms) {
  if (!ms) return t('Pas encore de sauvegarde depuis cet appareil.');
  const days = Math.floor((Date.now() - ms) / 86400000);
  if (days < 1) return t('Dernière sauvegarde : aujourd’hui.');
  return tn(days, 'Dernière sauvegarde : il y a {n} jour.', 'Dernière sauvegarde : il y a {n} jours.') + (days >= 30 ? ' ' + t('Pense à en refaire une.') : '');
}

function Backup({ S, replace }) {
  const [txt, setTxt] = useState('');
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState(false);
  const [pending, setPending] = useState(null); // sauvegarde lue, en attente de confirmation
  const [last, setLast] = useState(null); // date de la dernière sauvegarde faite sur cet appareil
  const web = Platform.OS === 'web';
  useEffect(() => { AsyncStorage.getItem(LAST_KEY).then((v) => setLast(v ? Number(v) : 0)).catch(() => setLast(0)); }, []);
  const saved = () => { const n = Date.now(); setLast(n); AsyncStorage.setItem(LAST_KEY, String(n)).catch(() => {}); };

  const ask = (raw) => {
    try { setPending(parseBackup(raw)); setMsg(''); }
    catch (e) { setPending(null); setMsg(t('Ce n’est pas une sauvegarde Newday valide.')); }
  };
  const saveIt = async () => {
    const j = JSON.stringify(S);
    if (!web) { setPaste(true); setTxt(j); try { await Clipboard.setStringAsync(j); setMsg(t('Sauvegarde copiée.')); saved(); } catch (e) {} return; }
    try {
      const r = await saveFile(j);
      if (r === 'shared') { setMsg(t('Sauvegarde prête. Garde-la dans Fichiers, Notes ou un mail.')); saved(); }
      else if (r === 'downloaded') { setMsg(t('Fichier de sauvegarde téléchargé.')); saved(); }
    } catch (e) { setMsg(t('Impossible de créer le fichier. Utilise le copier-coller en dessous.')); setPaste(true); }
  };
  const openIt = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: web ? '.json,application/json,text/plain' : '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets || !res.assets[0]) return;
      ask(await readPicked(res.assets[0]));
    } catch (e) { setMsg(t('Fichier illisible.')); }
  };
  const copyIt = async () => {
    const j = JSON.stringify(S);
    setTxt(j);
    try { await Clipboard.setStringAsync(j); setMsg(t('Sauvegarde copiée. Colle-la dans une note ou un mail pour la garder.')); saved(); }
    catch (e) { setMsg(t('Sélectionne et copie le texte ci-dessus.')); }
  };
  const days = pending ? Object.keys(pending.d || {}).length : 0;

  return (
    <Card>
      <H>{t('Sauvegarde')}</H>
      <Mu>{t('Tes données restent sur cet appareil. Garde une copie pour ne rien perdre, ou pour passer de Safari à l’app sur l’écran d’accueil.')}</Mu>
      {last !== null ? <Mu style={{ marginTop: 6 }}>{lastLine(last)}</Mu> : null}
      <Row style={{ marginTop: 10 }}>
        <Btn label={t('Sauvegarder')} active onPress={saveIt} style={{ flex: 1 }} />
        <Btn label={t('Restaurer')} ghost onPress={openIt} style={{ flex: 1 }} />
      </Row>
      {pending ? (
        <View style={{ marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: C.field }}>
          <Text style={{ color: C.tx, fontWeight: '700' }}>{t('Remplacer tes données actuelles ?')}</Text>
          <Mu style={{ marginTop: 4 }}>
            {t('Cette sauvegarde contient {a} et {b}. Ce qui est sur cet appareil sera remplacé.', { a: tn(pending.h.length, '{n} habitude', '{n} habitudes'), b: tn(days, '{n} jour suivi', '{n} jours suivis') })}
          </Mu>
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Annuler')} ghost onPress={() => setPending(null)} style={{ flex: 1 }} />
            <Btn label={t('Remplacer')} active onPress={() => { replace(pending); setPending(null); setTxt(''); setMsg(t('Sauvegarde restaurée.')); }} style={{ flex: 1 }} />
          </Row>
        </View>
      ) : null}
      {msg ? <Mu style={{ marginTop: 8 }}>{msg}</Mu> : null}
      {paste ? (
        <>
          <Mu style={{ marginTop: 10 }}>{t('Copier-coller : colle ici une sauvegarde (même de l’ancienne version) pour la restaurer.')}</Mu>
          <Field value={txt} onChangeText={setTxt} multiline placeholder={t('Colle ici une sauvegarde')}
            style={{ minHeight: 90, maxHeight: 160, textAlignVertical: 'top', fontSize: 12 }} />
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Copier mes données')} onPress={copyIt} style={{ flex: 1 }} />
            <Btn label={t('Restaurer le texte')} ghost onPress={() => ask(txt)} style={{ flex: 1 }} />
          </Row>
        </>
      ) : (
        <Btn label={t('Copier-coller à la place')} ghost onPress={() => setPaste(true)} style={{ marginTop: 8 }} textStyle={{ fontSize: 13 }} />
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
