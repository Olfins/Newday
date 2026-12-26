// Rappels et notifications : habitudes du jour, examens qui approchent, fin du pomodoro.
// Les réglages restent sur l'appareil (comme la palette et la langue), en dehors des données
// de l'app : chaque téléphone choisit ses rappels.
//
// plan() calcule la liste des rappels à venir à partir des données. Le module ./notify
// (notify.native.js sur iPhone et Android, notify.web.js sur le site) les programme.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, daysBetween, iso, mondayOf, today, weekOf } from './dates';
import { upcoming } from './exams';
import { t, tn } from './i18n';
import { has } from './stats';
import { liveHabits, weekDue } from './pause';
import * as notify from './notify';

export const NOTIF_KEY = 'newday.notif';
export const EXAM_DAYS = [7, 3, 1, 0]; // jours avant l'examen proposés

export const DEFAULTS = {
  on: false, // rappels activés (demande l'autorisation du téléphone)
  habits: true, // habitudes pas encore cochées
  habitTime: '20:00',
  exams: true, // examens qui approchent
  examDays: [7, 1, 0],
  examTime: '08:00',
  pomo: true, // fin du temps de travail ou de la pause
};

const HABIT_DAYS = 7; // on programme les rappels d'habitudes pour la semaine qui vient
const EXAM_HORIZON = 60; // et ceux des examens pour les deux mois qui viennent
const MAX = 60; // un iPhone garde au plus 64 rappels programmés
const TASK_HORIZON = 2 * 24 * 3600000; // rappels de tâches : les 48 heures qui viennent
const TASK_MAX = 12; // au plus 12 rappels programmés par tâche
const QUIET = [8, 22]; // les répétitions se taisent la nuit

const at = (k, hm) => new Date(k + 'T' + (hm || '09:00') + ':00').getTime();
const names = (hs) => {
  const n = hs.slice(0, 4).map((h) => h.n).join(', ');
  return hs.length > 4 ? n + '…' : n;
};

// Habitudes encore à faire ce jour-là (une habitude « 3 fois par semaine » ne compte plus
// une fois ses 3 fois faites). Une habitude en vacances n'est jamais rappelée.
function dueHabits(S, k) {
  return liveHabits(S, k).filter((h) => !has(S, k, h.id) && (!h.w || h.w >= 7 || weekDue(S, h, weekOf(mondayOf(k)))));
}

export function plan(S, cfg, now = Date.now()) {
  if (!S || !cfg || !cfg.on) return [];
  const T = today();
  const out = [];

  if (cfg.habits && S.h.length) {
    for (let i = 0; i < HABIT_DAYS; i++) {
      const k = addDays(T, i);
      if (S.off[k]) continue;
      const when = at(k, cfg.habitTime);
      if (when <= now) continue;
      const left = dueHabits(S, k);
      if (!left.length) continue;
      out.push({
        id: 'h-' + k,
        at: when,
        title: tn(left.length, 'Encore {n} habitude à cocher', 'Encore {n} habitudes à cocher'),
        body: names(left),
      });
    }
  }

  if (cfg.exams) {
    const end = addDays(T, EXAM_HORIZON);
    upcoming(S, T).forEach((x, xi) => {
      const n = x.s ? x.n + ' · ' + x.s : x.n;
      (cfg.examDays || []).forEach((d) => {
        const k = addDays(x.d, -d);
        if (k < T || k > end) return;
        // Le jour J, l'examen commence à l'heure du rappel ou plus tôt : le rappel part une heure avant lui.
        const early = d === 0 && x.s && x.s <= cfg.examTime;
        const when = early ? at(k, x.s) - 3600000 : at(k, cfg.examTime);
        if (when <= now) return;
        const left = daysBetween(iso(new Date(when)), x.d); // (juste après minuit, le rappel part la veille : « demain »)
        out.push({
          id: 'x-' + xi + '-' + d + '-' + x.d,
          at: when,
          title: left === 0 ? t('Examen aujourd’hui') : left === 1 ? t('Examen demain') : tn(left, 'Examen dans {n} jour', 'Examen dans {n} jours'),
          body: left === 0 ? t('{n} · bonne chance', { n }) : n,
        });
      });
    });
  }

  // Tâches avec une clochette : premier rappel à r.at, puis toutes les r.ev minutes
  // tant que la tâche n'est pas cochée (les répétitions seulement entre 8 h et 22 h).
  (S.t || []).forEach((tk, i) => {
    const r = tk.r;
    if (!r || !r.at || tk.x) return;
    const step = (r.ev || 0) * 60000;
    let when = r.at;
    if (when <= now && step) when += Math.ceil((now - when) / step) * step;
    for (let n = 0; n < TASK_MAX && when < now + TASK_HORIZON; when += step) {
      const h = new Date(when).getHours();
      if (when > now && (when === r.at || (h >= QUIET[0] && h < QUIET[1]))) {
        out.push({ id: 'tk-' + (tk.id || i) + '-' + when, at: when, title: t('Tâche à faire'), body: tk.t });
        n++;
      }
      if (!step) break;
    }
  });

  const p = S.pomo;
  if (cfg.pomo && p && (p.ph === 'work' || p.ph === 'break') && !p.paused && p.end > now) {
    out.push({
      id: 'pomo',
      at: p.end,
      title: p.ph === 'work' ? t('Temps de travail terminé') : t('Pause terminée'),
      body: p.ph === 'work' ? t('Bravo ! Ouvre Newday pour lancer ta pause.') : t('On s’y remet ? Lance un nouveau pomodoro.'),
      urgent: true,
    });
  }

  return out.sort((a, b) => a.at - b.at).slice(0, MAX);
}

// Charge les réglages, reprogramme les rappels quand les données changent,
// et donne au réglage de l'écran Calendrier de quoi les modifier.
export function useReminders(S, lang) {
  const [cfg, setCfgState] = useState(null);
  const [perm, setPerm] = useState('unknown');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(NOTIF_KEY)
      .then((v) => { let o = null; try { o = JSON.parse(v); } catch (e) {} setCfgState({ ...DEFAULTS, ...(o || {}) }); })
      .catch(() => setCfgState({ ...DEFAULTS }));
    notify.permission().then(setPerm);
    notify.setup();
  }, []);

  // Au retour dans l'app (et toutes les 30 minutes), on recalcule : le jour a pu changer.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') { setTick((n) => n + 1); notify.permission().then(setPerm); } });
    const i = setInterval(() => setTick((n) => n + 1), 30 * 60000);
    return () => { sub && sub.remove && sub.remove(); clearInterval(i); };
  }, []);

  // Programme les rappels, une seconde après le dernier changement.
  const timer = useRef(null);
  useEffect(() => {
    if (!S || !cfg) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const list = cfg.on && perm === 'granted' ? plan(S, cfg) : [];
      notify.schedule(list).catch(() => {});
    }, 1000);
    return () => clearTimeout(timer.current);
  }, [S, cfg, perm, lang, tick]);

  const setCfg = useCallback((fn) => {
    setCfgState((prev) => {
      const n = typeof fn === 'function' ? fn({ ...prev }) : { ...prev, ...fn };
      AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(n)).catch(() => {});
      return n;
    });
  }, []);

  // Activer : on demande l'autorisation au téléphone si besoin.
  const enable = useCallback(async (on) => {
    if (!on) { setCfg({ on: false }); return 'off'; }
    const p = await notify.ask();
    setPerm(p);
    if (p === 'granted') setCfg({ on: true });
    return p;
  }, [setCfg]);

  const test = useCallback(() => notify.show({ id: 'test', title: t('Newday'), body: t('Les rappels fonctionnent sur cet appareil.') }), []);

  return { cfg, setCfg, perm, enable, test, info: notify.info() };
}
