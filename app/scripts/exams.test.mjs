// Les examens : un nom, une date, et une heure facultative. On peut les corriger. Un examen passé garde sa date : il a déjà
// rapporté ses pièces, et ne doit jamais les rapporter deux fois. On retrouve un examen par ce qu'il contient, pas par sa place.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { addExam, dayItems, editExam, examError, findExam, isPast, removeExam, upcoming } from '../src/exams.js';
import { topicsOf } from '../src/cat/speech.js';

// Les pièces, les rappels et l'enregistrement sont ceux de l'app : seuls le téléphone et le navigateur sont remplacés.
const AWAY = {
  'react-native': 'export const Platform = { OS: "test" }, AppState = {};',
  '@react-native-async-storage/async-storage': 'export default {};',
  './notify': 'export const setup = () => {};',
};
registerHooks({
  resolve(name, ctx, next) {
    if (AWAY[name]) return { url: 'data:text/javascript,' + encodeURIComponent(AWAY[name]), shortCircuit: true };
    return next(/^\.\.?\//.test(name) && !/\.m?js$/.test(name) ? name + '.js' : name, ctx);
  },
});
const { bank, earnedCoins, GAIN } = await import('../src/bonsai/coins.js');
const { DEFAULTS, plan } = await import('../src/reminders.js');
const { normalize } = await import('../src/store.js');
const { setLang } = await import('../src/i18n.js');
setLang('fr');

const copy = (o) => JSON.parse(JSON.stringify(o));
const T = '2027-01-10', CIVIL = { n: 'Droit civil', d: '2027-01-11' };
const day = (n) => new Date(Date.UTC(2027, 0, n)).toISOString().slice(0, 10); // day(11) = '2027-01-11', day(40) = '2027-02-09'
const make = (x = [], more = {}) => ({ h: [], d: {}, m: {}, t: [], ev: {}, off: {}, x, gym: {}, ws: [], tree: { since: '2026-12-01' }, ...more });
const names = (l) => l.map((x) => x.n || x.t);

// ---- Les données ----
test('ajouter : sans heure, aucun champ en plus ; avec une heure, elle est gardée', () => {
  const s = make();
  addExam(s, 'Droit civil', '2027-01-11');
  addExam(s, 'Droit pénal', '2027-01-12', '');
  addExam(s, 'Histoire', '2027-01-13', '14:30');
  assert.deepEqual(s.x, [CIVIL, { n: 'Droit pénal', d: '2027-01-12' }, { n: 'Histoire', d: '2027-01-13', s: '14:30' }]);
});

test('un examen noté avant l’heure reste tel quel au chargement, et se corrige comme les autres', () => {
  const old = [{ n: 'Droit civil', d: '2027-01-11' }, { n: 'Statistiques', d: '2026-12-20' }], s = normalize(copy(make(old)));
  assert.deepEqual(s.x, old);
  assert.equal(editExam(s, CIVIL, { ...CIVIL, n: 'Droit civil II' }, T), true);
  assert.deepEqual(s.x.find((x) => x.d === '2027-01-11'), { n: 'Droit civil II', d: '2027-01-11' }); // toujours pas de champ vide
});

test('le tri : par date, puis par heure ; sans heure, à la fin de son jour', () => {
  const s = make();
  for (const [n, d, h] of [['e', '2027-01-12', ''], ['d', '2027-01-11', ''], ['c', '2027-01-11', '14:00'], ['a', '2027-01-09', ''], ['b', '2027-01-11', '09:00'], ['f', '2027-01-13', '08:00']]) addExam(s, n, d, h);
  assert.equal(names(s.x).join(''), 'abcdef');
  // Rangés autrement par un appareil resté sur l'ancienne version (il ne connaît que la date) : l'app les remet dans l'ordre à l'affichage.
  const mixed = make([s.x[0], s.x[3], s.x[2], s.x[1], s.x[4], s.x[5]]), was = copy(mixed);
  assert.equal(names(upcoming(mixed, T)).join(''), 'bcdef');
  assert.deepEqual(mixed, was, 'lire ne range rien');
});

test('corriger le nom ; ajouter l’heure, la changer, la retirer', () => {
  const s = make([copy(CIVIL)]);
  let was = s.x[0];
  const to = (next) => { const o = copy(was), done = editExam(s, o, { ...o, ...next }, T); was = s.x[0]; return done; };
  assert.equal(to({ n: '  Droit des obligations ' }), true);
  assert.deepEqual(s.x, [{ n: 'Droit des obligations', d: '2027-01-11' }]);
  assert.equal(to({ s: '09:00' }), true);
  assert.deepEqual(s.x, [{ n: 'Droit des obligations', d: '2027-01-11', s: '09:00' }]);
  assert.equal(to({ s: '10:30' }), true);
  assert.equal(s.x[0].s, '10:30');
  assert.equal(to({ s: '' }), true);
  assert.deepEqual(s.x, [{ n: 'Droit des obligations', d: '2027-01-11' }], 'plus de champ du tout, pas une heure vide');
});

test('changer la date d’un examen à venir le range à sa nouvelle place', () => {
  const s = make([copy(CIVIL), { n: 'Droit pénal', d: '2027-01-15', s: '09:00' }, { n: 'Histoire', d: '2027-01-20' }]);
  assert.equal(editExam(s, CIVIL, { ...CIVIL, d: '2027-01-18', s: '13:00' }, T), true);
  assert.deepEqual(s.x.map((x) => [x.n, x.d]), [['Droit pénal', '2027-01-15'], ['Droit civil', '2027-01-18'], ['Histoire', '2027-01-20']]);
  assert.equal(editExam(s, s.x[1], { ...s.x[1], d: T }, T), true, 'aujourd’hui est permis');
  assert.equal(s.x[0].d, T);
});

test('la nouvelle date d’un examen à venir ne peut pas être dans le passé', () => {
  const s = make([copy(CIVIL)]), was = copy(s), next = { n: 'Autre nom', d: '2027-01-09', s: '09:00' };
  assert.equal(examError(s, CIVIL, next, T), 'date');
  assert.equal(editExam(s, CIVIL, next, T), false);
  assert.deepEqual(s, was, 'rien n’est corrigé à moitié');
});

test('un examen passé garde sa date ; son nom et son heure se corrigent', () => {
  const old = { n: 'Statistiques', d: '2027-01-08' }, s = make([copy(old), copy(CIVIL)]);
  assert.deepEqual([isPast(s, old, T), isPast(s, { n: 'x', d: T }, T), isPast(s, CIVIL, T)], [true, false, false]);
  const next = { n: 'Statistiques II', d: '2027-01-20', s: '10:00' };
  assert.equal(examError(s, old, next, T), null);
  assert.equal(editExam(s, old, next, T), true);
  assert.deepEqual(s.x, [{ n: 'Statistiques II', d: '2027-01-08', s: '10:00' }, CIVIL]);
});

test('un nom vide est refusé', () => {
  const s = make([copy(CIVIL)]), was = copy(s);
  for (const n of ['', '   ']) {
    assert.equal(examError(s, CIVIL, { ...CIVIL, n, s: '09:00' }, T), 'name');
    assert.equal(editExam(s, CIVIL, { ...CIVIL, n, s: '09:00' }, T), false);
  }
  assert.deepEqual(s, was);
});

// ---- Le bon examen ----
test('deux examens le même jour : seul le bon change, où qu’il soit rangé', () => {
  const a = { n: 'Droit civil', d: '2027-01-11', s: '09:00' }, b = { n: 'Droit pénal', d: '2027-01-11', s: '14:00' }, c = { n: 'Droit civil', d: '2027-01-11' };
  for (const x of [[a, b, c], [c, b, a], [b, c, a]]) {
    const s = make(copy(x));
    assert.equal(editExam(s, a, { ...a, s: '16:00' }, T), true);
    assert.deepEqual(s.x, [b, { ...a, s: '16:00' }, c]);
    assert.equal(removeExam(s, c), true);
    assert.deepEqual(s.x, [b, { ...a, s: '16:00' }]);
  }
});

test('deux examens identiques : un seul change, un seul part', () => {
  const s = make([copy(CIVIL), copy(CIVIL)]);
  assert.equal(editExam(s, CIVIL, { ...CIVIL, s: '09:00' }, T), true);
  assert.deepEqual(s.x, [{ ...CIVIL, s: '09:00' }, CIVIL]);
  const two = make([copy(CIVIL), copy(CIVIL)]);
  removeExam(two, CIVIL);
  assert.deepEqual(two.x, [CIVIL]);
});

test('supprimé ou corrigé ailleurs pendant la modification : rien ne change', () => {
  const other = { n: 'Histoire', d: '2027-01-11' };
  for (const x of [[], [other], [{ ...CIVIL, s: '09:00' }, other], [{ ...CIVIL, n: 'Droit civil II' }]]) {
    const s = make(copy(x)), was = copy(s);
    assert.equal(findExam(s, CIVIL), -1);
    assert.equal(editExam(s, CIVIL, { ...CIVIL, n: 'Corrigé', s: '10:00' }, T), false);
    assert.equal(removeExam(s, CIVIL), false);
    assert.deepEqual(s, was);
  }
});

test('ce qu’un examen contient d’autre reste (un champ ajouté un jour par une version plus récente)', () => {
  const s = make([{ ...CIVIL, salle: 'B12' }]);
  editExam(s, CIVIL, { ...CIVIL, n: 'Droit civil II', s: '09:00' }, T);
  assert.deepEqual(s.x, [{ n: 'Droit civil II', d: '2027-01-11', salle: 'B12', s: '09:00' }]);
});

// ---- Le programme d'un jour ----
test('le programme : un examen avec une heure est à sa place parmi les cours, sans heure à la fin du jour', () => {
  const S = make([{ n: 'Oral', d: T }, { n: 'Droit pénal', d: T, s: '14:00' }, { n: 'Droit civil', d: T, s: '09:00' }, CIVIL], {
    ev: { [T]: [{ t: 'Cours du soir', s: '18:00', e: '20:00', ty: 'cours' }, { t: 'Anniversaire', s: '', e: '', ty: 'au' }, { t: 'Cours de 9 h', s: '09:00', e: '11:00', ty: 'cours' }] },
  }), was = copy(S), { ev, ex } = dayItems(S, T);
  assert.deepEqual(names(ev), ['Anniversaire', 'Droit civil', 'Cours de 9 h', 'Droit pénal', 'Cours du soir']);
  assert.deepEqual(names(ex), ['Oral']);
  assert.deepEqual(ev.map((e) => e.i), [1, undefined, 2, undefined, 0], 'chaque événement garde sa place d’origine, pour être supprimé');
  assert.deepEqual({ ...ev[1] }, { t: 'Droit civil', s: '09:00', ty: 'ex', x: { n: 'Droit civil', d: T, s: '09:00' } }, 'un examen se lit comme un événement');
  assert.deepEqual(S, was);
  assert.deepEqual(dayItems(S, '2027-01-09'), { ev: [], ex: [] });
});

test('le chat parle du premier examen qui vient, à l’heure près', () => {
  const st = { energy: 2, weight: 0, speech: 0 }, S = make([{ n: 'Sans heure', d: day(12) }, { n: 'Après-midi', d: day(12), s: '14:00' }, { n: 'Matin', d: day(12), s: '09:00' }]);
  assert.equal(topicsOf(S, T, st, 15).vars.exam.x, 'Matin');
  assert.equal(topicsOf(make([{ n: 'Loin', d: day(25) }]), T, st, 15).vars.exam, undefined);
});

// ---- Les pièces ----
const purse = (s) => s.coins.past;

test('les pièces : déplacer un examen à venir ne le paie qu’une fois, le bon jour', () => {
  const s = make([{ n: 'Droit civil', d: T }], { coins: { past: 100, spent: 0, thru: day(9) } });
  assert.equal(earnedCoins(s, T).total, 100, 'pas encore payé le jour même');
  editExam(s, s.x[0], { n: 'Droit civil', d: day(13), s: '09:00' }, T);
  bank(s, day(11)); assert.equal(purse(s), 100);
  bank(s, day(14)); assert.equal(purse(s), 100 + GAIN.x);
  bank(s, day(20)); assert.equal(purse(s), 100 + GAIN.x);
});

test('les pièces : un examen déjà payé ne bouge plus, donc ne paie jamais deux fois', () => {
  const s = make([{ n: 'Droit civil', d: T }], { coins: { past: 100, spent: 0, thru: day(9) } });
  bank(s, day(11)); assert.equal(purse(s), 100 + GAIN.x);
  // La fenêtre était ouverte à minuit : l'examen est passé pendant ce temps. Le nom est corrigé, pas la date.
  assert.equal(editExam(s, { n: 'Droit civil', d: T }, { n: 'Droit civil II', d: day(20), s: '' }, day(11)), true);
  assert.deepEqual(s.x, [{ n: 'Droit civil II', d: T }]);
  bank(s, day(30)); assert.equal(purse(s), 100 + GAIN.x);
  // Un voyage vers l'ouest : le téléphone revient à la veille, mais ce jour-là est déjà payé.
  const w = make([{ n: 'Droit civil', d: T }], { coins: { past: 115, spent: 0, thru: T } });
  assert.equal(isPast(w, w.x[0], T), true);
  editExam(w, w.x[0], { n: 'Droit civil', d: day(20), s: '' }, T);
  bank(w, day(30)); assert.equal(purse(w), 115);
});

test('les pièces : des semaines de corrections au hasard, et chaque examen a payé exactement une fois', () => {
  for (let seed = 1; seed <= 60; seed++) {
    let q = seed * 7919; const rnd = (n) => { q = (q * 16807) % 2147483647; return q % n; };
    const s = make([], { coins: { past: 0, spent: 0, thru: day(9) } });
    for (let i = 0; i < 6; i++) addExam(s, 'Examen ' + i, day(10 + rnd(25)), rnd(2) ? '09:00' : '');
    for (let n = 10; n <= 60; n++) {
      bank(s, day(n));
      for (let j = 0; j < 3; j++) { const was = copy(s.x[rnd(6)]); editExam(s, was, { n: was.n + rnd(9), d: day(5 + rnd(50)), s: rnd(2) ? '14:00' : '' }, day(n)); }
      assert.equal(purse(s), s.x.filter((x) => x.d < day(n)).length * GAIN.x, 'essai ' + seed + ', jour ' + n);
    }
  }
});

// ---- Les rappels ----
const said = (x, cfg = {}, at = T + 'T06:00:00') => {
  mock.timers.enable({ apis: ['Date'], now: new Date(at).getTime() });
  try {
    return plan(make(copy(x)), { ...DEFAULTS, on: true, ...cfg }).map((r) => {
      const d = new Date(r.at), two = (n) => String(n).padStart(2, '0');
      return [d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()), r.title, r.body];
    });
  } finally { mock.timers.reset(); }
};

test('rappels : sans heure, exactement comme avant', () => {
  assert.deepEqual(said([{ n: 'Droit civil', d: day(20) }]), [
    [day(13) + ' 08:00', 'Examen dans 7 jours', 'Droit civil'],
    [day(19) + ' 08:00', 'Examen demain', 'Droit civil'],
    [day(20) + ' 08:00', 'Examen aujourd’hui', 'Droit civil · bonne chance'],
  ]);
});

test('rappels : le texte donne l’heure', () => {
  assert.deepEqual(said([{ n: 'Droit civil', d: day(20), s: '14:00' }]), [
    [day(13) + ' 08:00', 'Examen dans 7 jours', 'Droit civil · 14:00'],
    [day(19) + ' 08:00', 'Examen demain', 'Droit civil · 14:00'],
    [day(20) + ' 08:00', 'Examen aujourd’hui', 'Droit civil · 14:00 · bonne chance'],
  ]);
});

test('rappels : le jour J, une heure avant si l’examen commence à l’heure du rappel ou plus tôt', () => {
  const on = (s, cfg) => said([{ n: 'Droit civil', d: day(20), s }], { examDays: [0], ...cfg }).map((r) => r[0].slice(-5)).join();
  assert.equal(on('08:00'), '07:00', 'à la même heure');
  assert.equal(on('07:30'), '06:30');
  assert.equal(on('08:05'), '08:00');
  assert.equal(on('09:00'), '08:00');
  assert.equal(on('14:00', { examTime: '18:00' }), '13:00');
  assert.equal(on('14:00', { examTime: '13:55' }), '13:55');
  // Les autres jours, l'heure choisie ne change pas.
  assert.deepEqual(said([{ n: 'Droit civil', d: day(20), s: '07:30' }]).map((r) => r[0]), [day(13) + ' 08:00', day(19) + ' 08:00', day(20) + ' 06:30']);
});

test('rappels : un examen juste après minuit est annoncé la veille, et le titre dit « demain »', () => {
  assert.deepEqual(said([{ n: 'Garde', d: day(20), s: '00:30' }], { examDays: [0] }), [[day(19) + ' 23:30', 'Examen demain', 'Garde · 00:30']]);
});

test('rappels : une heure avant déjà passée, il n’y en a plus', () => {
  const x = [{ n: 'Droit civil', d: T, s: '07:30' }];
  assert.equal(said(x, { examDays: [0] }, T + 'T06:29:00').length, 1);
  assert.equal(said(x, { examDays: [0] }, T + 'T06:31:00').length, 0);
});

test('rappels : après une correction, il ne reste rien de l’ancien examen', () => {
  const s = make([{ n: 'Droit civil', d: day(20) }]);
  editExam(s, s.x[0], { n: 'Droit pénal', d: day(25), s: '07:00' }, T);
  assert.deepEqual(said(s.x), [
    [day(18) + ' 08:00', 'Examen dans 7 jours', 'Droit pénal · 07:00'],
    [day(24) + ' 08:00', 'Examen demain', 'Droit pénal · 07:00'],
    [day(25) + ' 06:00', 'Examen aujourd’hui', 'Droit pénal · 07:00 · bonne chance'],
  ]);
  removeExam(s, s.x[0]);
  assert.deepEqual(said(s.x), []);
});

test('le module ne lit jamais l’horloge', () => {
  assert.doesNotMatch(fs.readFileSync(new URL('../src/exams.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''), /Date|today|now\(/);
});
