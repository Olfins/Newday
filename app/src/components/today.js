// Les cartes de l'écran "Aujourd'hui", inspirées des widgets de ton image :
// grille des habitudes, salle, humeur, tâches, et le programme de la journée.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, TYPES } from '../theme';
import { addDays, cap, daysBetween, duration, fmt, hm, letter, letters, minutes, mondayOf, toDate, weekOf } from '../dates';
import { t, tn } from '../i18n';
import { has, visibleTodos } from '../stats';
import { gymCheckIn, gymCheckOut, gymDone, gymReset, removeEvent, setMood, toggleHabit } from '../store';
import { AddRow, Btn, Card, DeleteBtn, H, Icon, Mu, Row, TypeMark } from './ui';
import { MoodPicker } from './bits';
import { BellIcon, CheckIcon, DumbbellIcon, MoodIcon, MOOD_LABELS, UmbrellaIcon } from './icons';
import { isPaused, liveHabits } from '../pause';
import HabitName from './HabitName';
import { findTask, newTask } from '../tasks';

// ---------- Sélecteur de jour (grands chiffres) ----------
export function DayPicker({ S, T, cd, setCd }) {
  const [off, setOff] = useState(0);
  const days = weekOf(addDays(mondayOf(cd), 7 * off));
  return (
    <Row style={{ gap: 2, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <Icon label="‹" onPress={() => setOff(off - 1)} a11y={t('Semaine précédente')} style={{ width: 22 }} />
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
        {days.map((k) => {
          const sel = k === cd, isT = k === T;
          const n = Math.min(3, (S.ev[k] || []).length + S.x.filter((x) => x.d === k).length);
          return (
            <Pressable
              key={k}
              onPress={() => { setCd(k); setOff(0); }}
              accessibilityRole="button"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}
              style={{
                width: 44, alignItems: 'center', paddingVertical: 8, borderRadius: 22,
                backgroundColor: sel ? C.pri : 'transparent',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: sel ? C.onPri : C.mu }}>{letter(k)}</Text>
              <Text style={{ fontSize: 24, fontWeight: '700', color: sel ? C.onPri : isT ? C.acc : C.tx, marginTop: 2 }}>
                {toDate(k).getDate()}
              </Text>
              <Row style={{ gap: 3, height: 6, marginTop: 4 }}>
                {[0, 1, 2].map((i) => (
                  <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: sel ? C.onPri : C.mu, opacity: i < n ? 0.9 : 0.15 }} />
                ))}
              </Row>
            </Pressable>
          );
        })}
      </View>
      <Icon label="›" onPress={() => setOff(off + 1)} a11y={t('Semaine suivante')} style={{ width: 22 }} />
    </Row>
  );
}

// ---------- Grille des habitudes de la semaine ----------
// Habitudes d'un seul jour (l'écran Jour) : une ligne par habitude, un rond à cocher.
export function DayHabits({ S, update, k, dot = 30 }) {
  const [ren, setRen] = useState(null); // habitude en cours de renommage
  // Les habitudes en vacances (et pas cochées) passent en bas, grisées, sans rond à cocher.
  const resting = (h) => isPaused(h, k) && !has(S, k, h.id);
  const list = [...S.h.filter((h) => !resting(h)), ...S.h.filter(resting)];
  const live = liveHabits(S, k);
  const done = live.filter((h) => has(S, k, h.id)).length;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <H style={{ marginBottom: 0 }}>{t('Habitudes du jour')}</H>
          <Text style={{ color: C.mu, fontSize: 12, marginTop: 1 }}>{cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }))}</Text>
        </View>
        <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
          <Text style={{ color: C.tx, fontSize: 12, fontWeight: '600' }}>{done} / {live.length}</Text>
        </View>
      </Row>
      {!S.h.length ? <Mu style={{ marginTop: 8 }}>{t('Ajoute une habitude avec le bouton +.')}</Mu> : null}
      {list.map((h) => {
        const on = has(S, k, h.id);
        const toggle = () => update((s) => toggleHabit(s, k, h.id));
        const editing = ren === h.id;
        const rest = resting(h);
        // En vacances, elle reste grisée en bas ; si tu l'as faite quand même, un appui la coche.
        const Wrap = editing ? View : Pressable;
        return (
          <Wrap key={h.id} {...(editing ? {} : { onPress: toggle, accessibilityRole: 'checkbox', accessibilityState: { checked: on }, accessibilityLabel: h.n })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line }}>
            <HabitName h={h} update={update} editing={editing} setEditing={(b) => setRen(b ? h.id : null)} T={k}
              textStyle={{ color: on || rest ? C.mu : C.tx, fontSize: 15, textDecorationLine: on ? 'line-through' : 'none', opacity: rest ? 0.6 : 1 }} />
            {editing ? null : rest ? (
              <Row style={{ gap: 6, opacity: 0.8 }} accessible accessibilityLabel={t('{x}, en vacances', { x: h.n })}>
                <UmbrellaIcon size={18} color={C.acc} />
                <Text style={{ color: C.mu, fontSize: 12, fontWeight: '600' }}>{t('En vacances')}</Text>
              </Row>
            ) : <View style={{
              width: dot, height: dot, borderRadius: dot / 2, alignItems: 'center', justifyContent: 'center',
              backgroundColor: on ? C.pri : 'transparent', borderWidth: 1.4, borderColor: on ? C.pri : C.ring,
            }}>
              {on ? <CheckIcon size={dot * 0.6} color={C.onPri} width={3} /> : null}
            </View>}
          </Wrap>
        );
      })}
    </Card>
  );
}

export function HabitGrid({ S, update, T, k, dot = 24 }) {
  const days = weekOf(mondayOf(k));
  const range = toDate(days[0]).getDate() + '–' + fmt(days[6], { day: 'numeric', month: 'short' });
  return (
    <Card>
      <Row style={{ gap: 0 }}>
        <Text style={{ flex: 1, color: C.tx, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>{range}</Text>
        {days.map((d, i) => (
          <View key={d} style={{
            width: dot + 4, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 7,
            borderWidth: 1, borderColor: d === k ? C.pri : 'transparent',
          }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: d === k ? C.pri : C.mu }}>{letters()[i]}</Text>
          </View>
        ))}
      </Row>
      {S.h.map((h) => (
        <Row key={h.id} style={{ marginTop: 9, gap: 0 }}>
          <Text style={{ flex: 1, color: C.tx, fontSize: 14 }} numberOfLines={1}>{h.n}</Text>
          {days.map((d) => {
            const on = has(S, d, h.id), fut = d > T;
            return (
              <View key={d} style={{ width: dot + 4, alignItems: 'center' }}>
                {isPaused(h, d) && !on ? (
                  <Pressable disabled={fut} onPress={() => update((s) => toggleHabit(s, d, h.id))} hitSlop={3}
                    accessibilityRole="checkbox" accessibilityState={{ checked: false, disabled: fut }}
                    accessibilityLabel={t('{x}, en vacances', { x: h.n + ', ' + fmt(d, { weekday: 'long' }) })}
                    style={{ width: dot, height: dot, alignItems: 'center', justifyContent: 'center', opacity: fut ? 0.4 : 0.8 }}>
                    <UmbrellaIcon size={14} color={C.mu} />
                  </Pressable>
                ) : <Pressable
                  disabled={fut}
                  onPress={() => update((s) => toggleHabit(s, d, h.id))}
                  hitSlop={3}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled: fut }}
                  accessibilityLabel={h.n + ', ' + fmt(d, { weekday: 'long' })}
                  style={{
                    width: dot, height: dot, borderRadius: dot / 2, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? C.pri : 'transparent',
                    borderWidth: 1.4, borderColor: on ? C.pri : d === T ? C.accLine : C.ring,
                    opacity: fut ? 0.4 : 1,
                  }}
                >
                  {on ? <CheckIcon size={dot * 0.62} color={C.onPri} width={3} /> : null}
                </Pressable>}
              </View>
            );
          })}
        </Row>
      ))}
      {!S.h.length ? <Mu style={{ marginTop: 8 }}>{t('Ajoute une habitude avec le bouton +.')}</Mu> : null}
    </Card>
  );
}

// ---------- Salle : check-in / check-out ----------
export function GymCard({ S, update, T, k, style, onOpen }) {
  const g = S.gym[k];
  const fut = k > T;
  const running = S.run && S.run.k === k;
  const w = [...S.ws].reverse().find((x) => x.d === k);
  // La salle est validée seulement quand elle est cochée (carte ou habitude de la semaine).
  const state = running ? 'run' : gymDone(S, k) ? 'done' : 'out';
  const on = state !== 'out';
  // Aujourd'hui : le rond ouvre le module Salle. Autres jours : simple correction manuelle.
  const press = () => {
    if (k === T) return onOpen();
    if (state === 'out') update((s) => { gymCheckIn(s, k, ''); gymCheckOut(s, k, ''); });
    else update((s) => gymReset(s, k));
  };
  const undo = () => update((s) => gymReset(s, k));
  const info = state === 'run' ? t('Commencée à {h}, pas encore validée', { h: S.run.start })
    : state === 'out' ? (fut ? t('Pas encore') : k === T ? t('Choisis ta séance') : t('Pas de séance'))
    : w ? t(w.name) + ' · ' + w.mins + ' ' + t('min')
    : (g && g.i && g.o && duration(g.i, g.o) ? g.i + '–' + g.o + ' · ' + duration(g.i, g.o) : t('Séance validée'));
  const label = t(k !== T ? (state === 'out' ? 'Valider' : 'Décocher') : state === 'run' ? 'Reprendre' : state === 'out' ? 'Commencer' : 'Ouvrir');
  return (
    <Card glow="a" glowOn={on} style={[{ flex: 1, overflow: 'hidden' }, style]}>
      {!C.glass ? <LinearGradient colors={[`rgba(${C.accRgb},0)`, on ? `rgba(${C.accRgb},0.22)` : `rgba(${C.accRgb},0.08)`]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' }} pointerEvents="none" /> : null}
      <Row style={{ gap: 6 }}><DumbbellIcon color={C.glass ? C.hi : C.acc} /><H style={{ marginBottom: 0 }}>{t('Salle')}</H></Row>
      <Pressable
        onPress={press}
        disabled={fut}
        accessibilityRole="button"
        accessibilityLabel={t(k === T ? 'Ouvrir la salle' : state === 'out' ? 'Valider la salle' : 'Décocher la salle')}
        style={{
          width: 64, height: 64, borderRadius: 32, alignSelf: 'center', marginTop: 12,
          alignItems: 'center', justifyContent: 'center', borderWidth: 2,
          borderColor: C.glass ? `rgba(${C.hiRgb},0.85)` : on ? C.pri : C.accLine,
          backgroundColor: C.glass ? `rgba(${C.hiRgb},0.08)` : state === 'done' ? C.pri : C.accSoft,
          opacity: fut ? 0.4 : 1,
        }}
      >
        {state === 'done' ? <CheckIcon size={30} color={C.glass ? C.hi : C.onPri} width={2.6} />
          : state === 'run' ? <Text style={{ color: C.pri, fontWeight: '700', fontSize: 12 }}>{t('EN COURS')}</Text>
          : <DumbbellIcon size={26} color={C.glass ? C.hi : C.acc} />}
      </Pressable>
      <Text style={{ color: C.mu, fontSize: 12, textAlign: 'center', marginTop: 8 }} numberOfLines={1}>{info}</Text>
      <Btn
        label={label}
        onPress={press}
        disabled={fut}
        active={state === 'run'}
        style={{ alignSelf: 'center', marginTop: 8, paddingVertical: 6 }}
        textStyle={{ fontSize: 12 }}
      />
      {k === T && state !== 'out' ? (
        <Pressable onPress={undo} accessibilityRole="button" accessibilityLabel={t(state === 'run' ? 'Annuler la séance' : 'Décocher la salle')}
          hitSlop={8} style={{ alignSelf: 'center', marginTop: 6 }}>
          <Text style={{ color: C.mu, fontSize: 12, textDecorationLine: 'underline' }}>{t(state === 'run' ? 'Annuler la séance' : 'Décocher')}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

// ---------- Humeur ----------
export function MoodCard({ S, update, T, k, style }) {
  const m = S.m[k] || 0;
  const fut = k > T;
  return (
    <Card glow="b" glowOn={!!m} style={[{ flex: 1, overflow: 'hidden' }, style]}>
      {!C.glass ? <LinearGradient colors={[`rgba(${C.priRgb},0)`, m ? `rgba(${C.priRgb},0.16)` : `rgba(${C.priRgb},0.06)`]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' }} pointerEvents="none" /> : null}
      <Row style={{ gap: 6 }}><MoodIcon color={C.glass ? C.hi : C.acc} /><H style={{ marginBottom: 0 }}>{t('Humeur')}</H></Row>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <MoodPicker value={m} disabled={fut} size={26} onPick={(n) => update((s) => setMood(s, k, n))} />
      </View>
      <View style={{
        alignSelf: 'center', marginTop: 8, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999,
        borderWidth: 1, borderColor: m ? C.pri : C.line,
      }}>
        <Text style={{ color: m ? C.pri : C.mu, fontSize: 12, fontWeight: '600' }}>{m ? t(MOOD_LABELS[m]) : t('Comment ça va ?')}</Text>
      </View>
    </Card>
  );
}

// ---------- Tâches ----------
// Chaque action vise la tâche par son identifiant (src/tasks.js), pas par sa place dans la liste.
const withTask = (s, id, fn) => { const j = findTask(s.t, id); if (j >= 0) fn(s.t[j]); };
// Clochette : premier rappel, puis répétition tant que la tâche n'est pas cochée.
const R_START = [
  { label: 'Dans 30 min', at: () => Date.now() + 30 * 60000 },
  { label: 'Dans 1 h', at: () => Date.now() + 60 * 60000 },
  { label: 'Dans 3 h', at: () => Date.now() + 180 * 60000 },
  { label: 'Demain 9 h', at: () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); } },
];
const R_EVERY = [
  { label: 'Une fois', ev: 0 },
  { label: 'Toutes les heures', ev: 60 },
  { label: 'Toutes les 2 h', ev: 120 },
  { label: 'Toutes les 4 h', ev: 240 },
];
const pad2 = (n) => String(n).padStart(2, '0');
function nextLabel(r) {
  const now = Date.now();
  let w = r.at;
  if (w <= now && r.ev) w += Math.ceil((now - w) / (r.ev * 60000)) * r.ev * 60000;
  if (w <= now) return t('Rappel passé');
  const d = new Date(w);
  const day = new Date(now).toDateString() === d.toDateString() ? '' : t('demain') + ' ';
  return t('Prochain rappel : {d}{h}', { d: day, h: pad2(d.getHours()) + ':' + pad2(d.getMinutes()) });
}

function Chip({ label, sel, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!sel }}
      style={{ paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, backgroundColor: sel ? C.lav2 : C.field, borderWidth: 1, borderColor: sel ? C.accLine : 'transparent' }}>
      <Text style={{ color: sel ? C.acc : C.tx, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

function ReminderPanel({ tk, update, rem, onClose }) {
  const [msg, setMsg] = useState('');
  const r = tk.r;
  const ensure = async () => {
    if (!rem || (rem.cfg && rem.cfg.on && rem.perm === 'granted')) return;
    const p = await rem.enable(true);
    if (p === 'denied') setMsg(t('Les notifications sont bloquées. Autorise-les pour Newday dans les réglages du téléphone (ou du navigateur).'));
    else if (p === 'unsupported') setMsg(t('Cet appareil ne propose pas les notifications.'));
  };
  const setR = (o) => { update((s) => withTask(s, tk.id, (x) => { x.r = { ev: 120, ...(x.r || {}), ...o }; })); ensure(); };
  return (
    <View style={{ marginLeft: 13, marginBottom: 8, padding: 10, borderRadius: 12, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
      <Mu style={{ fontSize: 12, marginBottom: 6 }}>{t('Premier rappel')}</Mu>
      <Row style={{ gap: 6, flexWrap: 'wrap' }}>
        {R_START.map((o) => <Chip key={o.label} label={t(o.label)} onPress={() => setR({ at: o.at() })} />)}
      </Row>
      <Mu style={{ fontSize: 12, marginTop: 10, marginBottom: 6 }}>{t('Répéter jusqu’à ce que ce soit fait')}</Mu>
      <Row style={{ gap: 6, flexWrap: 'wrap' }}>
        {R_EVERY.map((o) => (
          <Chip key={o.ev} label={t(o.label)} sel={r ? (r.ev || 0) === o.ev : o.ev === 120}
            onPress={() => setR({ ev: o.ev, at: r && r.at ? r.at : Date.now() + 60 * 60000 })} />
        ))}
      </Row>
      {r ? (
        <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
          <Text style={{ color: C.acc, fontSize: 12, fontWeight: '600' }}>{nextLabel(r)}</Text>
          <Pressable onPress={() => { update((s) => withTask(s, tk.id, (x) => { delete x.r; })); onClose(); }} accessibilityRole="button">
            <Text style={{ color: C.red, fontSize: 12, fontWeight: '600' }}>{t('Retirer le rappel')}</Text>
          </Pressable>
        </Row>
      ) : null}
      {r && (r.ev || 0) > 0 ? <Mu style={{ fontSize: 11, marginTop: 4 }}>{t('Les répétitions se taisent entre 22 h et 8 h.')}</Mu> : null}
      {msg ? <Text style={{ color: C.red, fontSize: 12, marginTop: 8 }}>{msg}</Text> : null}
    </View>
  );
}

export function TodoCard({ S, update, T, rem }) {
  const [v, setV] = useState('');
  const [bell, setBell] = useState(null);
  const tl = visibleTodos(S, T);
  const open = tl.filter((o) => !o.t.x).length;
  const add = () => {
    const t = v.trim();
    if (!t) return;
    update((s) => s.t.push(newTask(t, T)));
    setV('');
  };
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <H style={{ marginBottom: 0 }}>{t('À faire')}</H>
        <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
          <Text style={{ color: C.tx, fontSize: 12, fontWeight: '600' }}>{tn(open, '{n} restante', '{n} restantes')}</Text>
        </View>
      </Row>
      {tl.map(({ t: tk, i }) => (
        <React.Fragment key={tk.id || i}>
        <Row style={{ paddingVertical: 8, gap: 10 }}>
          <View style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: tk.x ? C.line : C.todo ? C.todo[i % C.todo.length] : C.pri }} />
          <Text style={{ flex: 1, color: tk.x ? C.mu : C.tx, textDecorationLine: tk.x ? 'line-through' : 'none' }}>{tk.t}</Text>
          {!tk.x ? (
            <Pressable onPress={() => setBell((b) => (b === tk.id ? null : tk.id))} hitSlop={6} accessibilityRole="button"
              accessibilityLabel={t('Rappel pour {x}', { x: tk.t })}
              style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <BellIcon size={17} color={tk.r ? C.acc : C.mu} filled={!!tk.r} />
            </Pressable>
          ) : null}
          <Icon label="✕" a11y={t('Supprimer {x}', { x: tk.t })} onPress={() => update((s) => { const j = findTask(s.t, tk.id); if (j >= 0) s.t.splice(j, 1); })} style={{ width: 24, height: 24 }} />
          <Pressable
            onPress={() => update((s) => withTask(s, tk.id, (x) => { x.x = !x.x; x.d = T; }))}
            hitSlop={6}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!tk.x }}
            accessibilityLabel={tk.t}
            style={{
              width: 22, height: 22, borderRadius: 11, borderWidth: 1.4, alignItems: 'center', justifyContent: 'center',
              borderColor: tk.x ? C.pri : C.ring, backgroundColor: tk.x ? C.pri : 'transparent',
            }}
          >
            {tk.x ? <CheckIcon size={14} color={C.onPri} width={3} /> : null}
          </Pressable>
        </Row>
        {bell === tk.id && !tk.x ? <ReminderPanel tk={tk} update={update} rem={rem} onClose={() => setBell(null)} /> : null}
        </React.Fragment>
      ))}
      {!tl.length ? <Mu style={{ marginTop: 8 }}>{t('Rien à faire pour l’instant.')}</Mu> : null}
      <AddRow value={v} onChangeText={setV} onAdd={add} placeholder={t('Ajouter une tâche')} />
    </Card>
  );
}

// ---------- Événements du jour, triés, avec la ligne "maintenant" ----------
function dayItems(S, k) {
  const ev = (S.ev[k] || []).map((e, i) => ({ ...e, i })).sort((a, b) => (a.s || '').localeCompare(b.s || ''));
  const ex = S.x.map((x, i) => ({ x, i })).filter((o) => o.x.d === k);
  return { ev, ex };
}

// Carte mise en avant : ce qui se passe maintenant, sinon le prochain événement.
export function NowCard({ S, T, k, onAdd }) {
  const { ev, ex } = dayItems(S, k);
  const now = hm(new Date());
  const timed = ev.filter((e) => e.s);
  let cur = null, label = '';
  let finished = false;
  if (k === T) {
    cur = timed.find((e) => e.e && e.s <= now && now < e.e);
    if (cur) label = t('MAINTENANT · jusqu’à {h}', { h: cur.e });
    else {
      cur = timed.find((e) => e.s > now);
      if (cur) label = t('ENSUITE · à {h}', { h: cur.s });
      else finished = ev.length > 0;
    }
  } else if (k > T) {
    cur = timed[0] || ev[0];
    if (cur) label = cur.s ? t('PREMIER · à {h}', { h: cur.s }) : t('TOUTE LA JOURNÉE');
  }
  if (!cur && ex.length) return (
    <Hero label={t('EXAMEN')} title={ex[0].x.n} sub={t('Examen ce jour-là · bonne chance')} />
  );
  if (!cur && finished) return (
    <Hero label={t('JOURNÉE TERMINÉE')} title={t('Plus rien de prévu')} sub={tn(ev.length, '{n} événement aujourd’hui. Bonne soirée.', '{n} événements aujourd’hui. Bonne soirée.')} />
  );
  if (!cur) return (
    <Hero label={t(k < T ? 'JOURNÉE PASSÉE' : 'JOURNÉE LIBRE')} title={t(k < T ? 'Plus rien de prévu' : 'Rien de prévu pour l’instant')}
      sub={t(k < T ? 'Tu peux encore corriger ce jour ci-dessous.' : 'Ajoute un cours ou un rendez-vous.')} action={k >= T ? onAdd : null} />
  );
  const ty = TYPES.find((x) => x.id === (cur.ty || 'au'));
  let pct = null;
  if (k === T && cur.e && cur.s <= now && now < cur.e) pct = (minutes(now) - minutes(cur.s)) / (minutes(cur.e) - minutes(cur.s));
  return (
    <Hero
      label={label}
      title={cur.t}
      sub={(cur.s ? cur.s + (cur.e ? '–' + cur.e : '') : t('Journée')) + (duration(cur.s, cur.e) ? ' · ' + duration(cur.s, cur.e) : '') + ' · ' + t(ty.label)}
      pct={pct}
    />
  );
}

function Hero({ label, title, sub, pct, action }) {
  return (
    <View style={{ borderRadius: 26, overflow: 'hidden', shadowColor: C.shadow, shadowOpacity: 0.15, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }}>
      <LinearGradient colors={[C.lav1, C.lav2, C.lav3]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ padding: 18 }}>
        <Row style={{ gap: 6 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.acc }} />
          <Text style={{ color: C.acc, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>{label}</Text>
        </Row>
        <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 26, fontWeight: '700', marginTop: 8, letterSpacing: -0.4 }}>{title}</Text>
        <Text style={{ color: C.mu, fontSize: 13, marginTop: 4 }}>{sub}</Text>
        {pct != null ? (
          <View style={{ height: 4, borderRadius: 2, backgroundColor: C.track, marginTop: 14, overflow: 'hidden' }}>
            <View style={{ width: Math.round(pct * 100) + '%', height: '100%', backgroundColor: C.pri }} />
          </View>
        ) : null}
        {action ? <Btn label={t('Ajouter un événement')} onPress={action} style={{ alignSelf: 'flex-start', marginTop: 14 }} /> : null}
      </LinearGradient>
    </View>
  );
}

// Compte à rebours des examens : le prochain en grand (nombre de jours restants),
// puis les suivants avec leurs jours restants. N'apparaît que s'il reste des examens à venir.
export function ExamCountdown({ S, T }) {
  const next = S.x.filter((x) => x.d >= T).sort((a, b) => a.d.localeCompare(b.d));
  if (!next.length) return null;
  const [first, ...rest] = next;
  const n = daysBetween(T, first.d);
  const when = (k) => cap(fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }));
  const left = (d) => (d === 0 ? t('aujourd’hui') : d === 1 ? t('demain') : tn(d, 'dans {n} jour', 'dans {n} jours'));
  const shown = rest.slice(0, 3);
  return (
    <Card style={{ padding: 18 }}>
      <Row style={{ gap: 6 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.red }} />
        <Text style={{ color: C.red, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>
          {tn(next.length, 'EXAMEN À VENIR', 'EXAMENS À VENIR')}
        </Text>
      </Row>
      <Row style={{ gap: 16, marginTop: 10, alignItems: 'center' }}>
        <View style={{ alignItems: 'center', minWidth: 64 }}>
          {n === 0 ? (
            <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 30, fontWeight: '700' }}>{t('Jour J')}</Text>
          ) : (
            <>
              <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 44, fontWeight: '700', letterSpacing: -1, lineHeight: 48 }}>{n}</Text>
              <Text style={{ color: C.mu, fontSize: 12, fontWeight: '600' }}>{tn(n, 'jour', 'jours')}</Text>
            </>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 20, fontWeight: '700' }} numberOfLines={2}>{first.n}</Text>
          <Text style={{ color: C.mu, fontSize: 13, marginTop: 3 }}>
            {n === 0 ? t('Aujourd’hui · bonne chance') : when(first.d)}
          </Text>
        </View>
      </Row>
      {shown.length ? (
        <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
          {shown.map((x, i) => (
            <Row key={x.d + x.n + i} style={{ justifyContent: 'space-between', gap: 10, paddingTop: 9 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.tx, fontSize: 14, fontWeight: '500' }} numberOfLines={1}>{x.n}</Text>
                <Text style={{ color: C.mu, fontSize: 12 }}>{when(x.d)}</Text>
              </View>
              <Text style={{ color: C.tx, fontSize: 13, fontWeight: '700' }}>{left(daysBetween(T, x.d))}</Text>
            </Row>
          ))}
          {rest.length > shown.length ? (
            <Mu style={{ marginTop: 8 }}>{tn(rest.length - shown.length, '+ {n} autre examen', '+ {n} autres examens')}</Mu>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

// Programme de la journée, façon agenda : heures à gauche, ligne colorée "maintenant".
export function Schedule({ S, update, T, k, onAdd }) {
  const { ev, ex } = dayItems(S, k);
  const now = hm(new Date());
  const booked = ev.reduce((a, e) => a + (e.s && e.e ? Math.max(0, minutes(e.e) - minutes(e.s)) : 0), 0);
  const bh = Math.floor(booked / 60), bm = booked % 60;
  const bookedTx = booked ? ' · ' + t('{d} réservées', { d: [bh ? bh + ' ' + t('h') : '', bm ? bm + ' ' + t('min') : ''].filter(Boolean).join(' ') }) : '';
  const rows = [];
  let lineDone = k !== T;
  ev.forEach((e) => {
    if (!lineDone && e.s && e.s > now) { rows.push({ line: true }); lineDone = true; }
    rows.push({ e });
  });
  if (!lineDone && ev.length) rows.push({ line: true });
  return (
    <View>
      <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 20, fontWeight: '700' }}>{t('Programme')}</Text>
        <Btn label={'+ ' + t('Ajouter')} ghost onPress={onAdd} textStyle={{ fontSize: 13 }} style={{ paddingVertical: 6 }} />
      </Row>
      <Mu>{tn(ev.length + ex.length, '{n} prévu', '{n} prévus')}{bookedTx}</Mu>
      <View style={{ marginTop: 8 }}>
        {ex.map((o) => (
          <ScheduleRow key={'x' + o.i} start={t('Examen')} title={o.x.n} ty="ex" meta={t('Examen')}
            onDelete={() => update((s) => s.x.splice(o.i, 1))} />
        ))}
        {rows.map((r, n) =>
          r.line ? (
            <Row key={'now' + n} style={{ gap: 8, marginVertical: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: C.acc }} />
              <Text style={{ color: C.acc, fontSize: 12, fontWeight: '700' }}>{t('maintenant {h}', { h: now })}</Text>
              <View style={{ flex: 1, height: 1.5, backgroundColor: C.accLine }} />
            </Row>
          ) : (
            <ScheduleRow
              key={r.e.i}
              start={r.e.s || t('Journée')}
              end={r.e.e}
              title={r.e.t}
              ty={r.e.ty || 'au'}
              meta={[duration(r.e.s, r.e.e), t((TYPES.find((x) => x.id === (r.e.ty || 'au')) || {}).label)].filter(Boolean).join(' · ')}
              past={k < T || (k === T && (r.e.e || r.e.s) && (r.e.e || r.e.s) <= now)}
              onDelete={() => update((s) => removeEvent(s, k, r.e.i))}
            />
          )
        )}
        {!ev.length && !ex.length ? <Mu style={{ marginTop: 8 }}>{t('Rien de prévu ce jour-là.')}</Mu> : null}
      </View>
    </View>
  );
}

function ScheduleRow({ start, end, title, ty, meta, past, onDelete }) {
  return (
    // Passé : le texte passe en gris (au lieu d'une ligne à moitié transparente, dont le texte gris tombait à 2,6:1 de contraste).
    <Row style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line, gap: 14, alignItems: 'flex-start' }}>
      <View style={{ width: 54 }}>
        <Text style={{ color: past ? C.mu : C.tx, fontWeight: '700', fontSize: 15 }}>{start}</Text>
        {end ? <Text style={{ color: C.mu, fontSize: 12 }}>{end}</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: past ? C.mu : C.tx, fontSize: 15, fontWeight: '500' }}>{title}</Text>
        <Row style={{ gap: 6, marginTop: 3 }}>
          <TypeMark ty={ty} size={8} />
          <Text style={{ color: C.mu, fontSize: 12 }}>{meta}</Text>
        </Row>
      </View>
      <DeleteBtn title={title} onDelete={onDelete} />
    </Row>
  );
}
