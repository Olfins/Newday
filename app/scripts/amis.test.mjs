// La liste d'amis, sans réseau : le code et le lien, ce qui part, ce qui arrive, et un seul profil par personne (src/amis/).
// Les règles de la base et les échanges : scripts/regles.mjs (npm run test:regles).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { codeFrom, friendLink, isCode, newCode, showCode, SIGNS, typing } from '../src/amis/code.js';
import { accountOf, carry, dropAccount, gonesOf, inSync, newAccount, restored, setAccount, settle, stepOf, twoAccounts } from '../src/amis/identite.js';
import { byDate, byName } from '../src/amis/liste.js';
import { chatDe, chatVu, cleanNom, sameChat, vu } from '../src/amis/profil.js';
import { BASE_LOOK, randomLook } from '../src/cat/catalog.js';
import { catById } from '../src/cat/home.js';
import { CLOTHES } from '../src/cat/outfit.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const fill = (a) => crypto.getRandomValues(a), A = newAccount(fill), B = newAccount(fill), with_ = (a, more) => ({ h: [], d: {}, u: 5, ...more, ...(a ? { amis: a } : null) });

// ---------- Le code et le lien ----------
test('un code : huit signes qu’on ne confond pas, tous possibles', () => {
  const seen = new Set(); for (let i = 0; i < 400; i++) { const c = newCode(fill); assert.ok(isCode(c), c); for (const x of c) seen.add(x); }
  assert.equal(seen.size, SIGNS.length); for (const x of 'ILO01') assert.ok(!SIGNS.includes(x));
  assert.equal(newCode((a) => a.fill(255).fill(0, 8)), 'AAAAAAAA', 'un octet trop grand est jeté, jamais replié'); assert.equal(showCode('ABCD2345'), 'ABCD-2345'); assert.equal(showCode('n’importe quoi'), '');
});
test('les signes du code sont ceux des règles', () => {
  const rules = fs.readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8'), re = new RegExp(rules.match(/code\.matches\('([^']+)'\)/)[1]);
  for (const x of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') assert.equal(re.test(x.repeat(8)), SIGNS.includes(x), x);
});
test('lire un code tapé ou collé, ou le lien entier', () => {
  const link = friendLink('https://olfins.github.io/Newday/', 'ABCD2345'); assert.equal(link, 'https://olfins.github.io/Newday/#ami=ABCD2345');
  for (const x of ['ABCD2345', 'abcd-2345', ' ab cd 23 45 ', 'ABCD–2345', link, 'Ajoute-moi : ' + link + ' à bientôt', '#ami=abcd-2345', '#ami=ABCD%2D2345', link + '&x=1']) assert.equal(codeFrom(x), 'ABCD2345', x);
  for (const x of ['', null, undefined, 'ABCD234', 'ABCD23456', 'ABCD-1234', 'OBCD2345', '#ami=', '#ami=%', '#sync=ghp_AbC123', 'https://olfins.github.io/Newday/']) assert.equal(codeFrom(x), '', String(x));
});
test('le tiret se met tout seul, un lien reste entier', () => { assert.equal(typing('abcd2'), 'ABCD-2'); assert.equal(typing('abcd-'), 'ABCD'); assert.equal(typing('ab'), 'AB'); assert.equal(typing('https://x/#ami=ABCD2345'), 'https://x/#ami=ABCD2345'); });

// ---------- Ce qui part ----------
const SECRET = 'NE-DOIT-PAS-SORTIR', full = () => ({
  h: [{ id: 'gym', n: SECRET, c: 'sport' }], d: { '2026-12-30': ['gym', SECRET] }, m: { '2026-12-30': 1 }, t: [{ id: 't1', x: SECRET }], ev: { '2026-12-30': [{ t: SECRET }] }, off: {}, x: [{ n: SECRET }], gym: { '2026-12-30': { i: '08:00' } }, ws: [{ name: SECRET }],
  coins: { past: 4321, spent: 12, secret: SECRET }, tree: { since: '2025-01-01' }, amis: A, u: 1234567890123, note: SECRET,
  cat: { name: 'Moka', since: '2025-01-01', guided: 1, weight: 3, care: 0.2, mood: 'low', phrase: SECRET, look: { ...BASE_LOOK, fur: 'noir', spots: ['nez'], secret: SECRET } },
  lib: { set: { hat: 'beret', top: 'aucun-tel-article' }, own: { 'hat:beret': 1, 'sofa:velours': 1 }, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} }, secret: SECRET },
});
test('le profil envoyé : quatre champs, et rien d’autre ne sort', () => {
  const S = full(), c = chatDe(S, 4), all = JSON.stringify(c); assert.deepEqual(Object.keys(c).sort(), ['etape', 'look', 'nom', 'tenue']); assert.equal(c.nom, 'Moka'); assert.equal(c.etape, 4);
  for (const x of [SECRET, A.id, A.secret, '4321', 'sofa', '2025-01-01', 'weight', 'care', 'mood', 'low']) assert.ok(!all.includes(x), x);
  assert.deepEqual(Object.keys(JSON.parse(c.look)).sort(), Object.keys(BASE_LOOK).sort()); assert.deepEqual(JSON.parse(c.tenue), { hat: 'beret' });
});
test('son état n’y change rien : un chat rond ou fatigué part comme un chat en forme', () => { const a = full(), b = full(); b.cat.weight = 0; b.cat.care = 1; b.cat.mood = 'happy'; b.d = {}; b.h = []; assert.deepEqual(chatDe(a, 2), chatDe(b, 2)); const v = chatVu(chatDe(a, 2)); for (const k of ['weight', 'care', 'mood']) assert.ok(!(k in v), k); });
test('tout tient dans les limites des règles, même habillé des articles aux noms les plus longs', () => {
  const S = full(), longest = (o) => Object.keys(o).sort((a, b) => b.length - a.length)[0]; S.lib.own = {}; for (const c of CLOTHES) { const k = longest(catById(c).items); S.lib.set[c] = k; S.lib.own[c + ':' + k] = 1; }
  for (let i = 0; i < 300; i++) { S.cat.look = randomLook(); const c = chatDe(S, 6); assert.ok(c.look.length <= 600 && c.tenue.length <= 600 && c.look !== '{}'); }
});
test('sans chat, il n’y a rien à envoyer', () => { assert.equal(chatDe({ h: [], d: {} }, 0), null); assert.ok(sameChat(null, null)); assert.ok(!sameChat(null, chatDe(full(), 1))); assert.ok(sameChat(chatDe(full(), 1), chatDe(full(), 1))); });

// ---------- Ce qui arrive ----------
test('ce qu’on envoie revient pareil chez l’ami', () => { const v = chatVu(chatDe(full(), 5)); assert.equal(v.nom, 'Moka'); assert.equal(v.stage, 5); assert.equal(v.look.fur, 'noir'); assert.deepEqual(v.look.spots, ['nez']); assert.ok(Object.keys(v.wear).length, 'son béret'); });
test('un profil bizarre ne fait rien planter', () => {
  for (const c of [undefined, null, 3, 'x', [], {}, { nom: 3, look: '{cassé', tenue: '[1]', etape: 'x' }, { look: 'null', tenue: '"x"', etape: NaN }, { look: '[]', tenue: '{"hat":["beret"],"top":{"a":1},"suit":"toString","neck":"__proto__"}', etape: -4 }, { look: '{"fur":"licorne","spots":"nez","eyeL":"constructor"}', etape: 1e9 }]) {
    const v = vu({ nom: c, chat: c }); assert.equal(typeof v.nom, 'string');
    if (v.chat) { assert.ok(v.chat.stage >= 0 && v.chat.stage <= 6); assert.deepEqual(Object.keys(v.chat.look).sort(), Object.keys(BASE_LOOK).sort()); assert.equal(v.chat.look.fur, 'roux'); assert.deepEqual(v.chat.wear, {}); }
  }
  assert.deepEqual(vu(null), { nom: '', chat: null });
});
test('un vêtement venu d’une version plus récente est laissé de côté, les autres restent', () => { const v = chatVu({ nom: 'M', look: '{}', tenue: '{"hat":"beret","top":"combi-2031","jet":"x"}', etape: 20 }); assert.deepEqual(v.wear, chatVu({ nom: 'M', look: '{}', tenue: '{"hat":"beret"}', etape: 1 }).wear); assert.equal(v.stage, 6); });
test('un prénom : du texte simple, sur une ligne, vingt signes', () => {
  assert.equal(cleanNom('  Ana\n\tMaria '), 'Ana Maria'); assert.equal(cleanNom('Bob\u202e\u200bx'), 'Bob x'); assert.equal(cleanNom('<b>Zoé</b>'), '<b>Zoé</b>'); assert.equal(cleanNom('x'.repeat(50)).length, 20); assert.equal(cleanNom('Настя'), 'Настя');
  assert.ok(cleanNom('x'.repeat(19) + '🐈').isWellFormed()); assert.equal(cleanNom('a' + '\u0301'.repeat(60)).length < 4, true); assert.equal(cleanNom(null), '');
});
test('la liste est par prénom, jamais par étape', () => { const L = [{ uid: '1', nom: 'zoé', chat: { etape: 6 } }, { uid: '2', nom: 'Élise' }, { uid: '3', nom: 'Bob', chat: { etape: 0 } }, { uid: '4' }]; assert.deepEqual(byName(L).map((a) => a.uid), ['4', '3', '2', '1']); assert.deepEqual(byDate([{ le: 3 }, { le: 1 }]).map((a) => a.le), [1, 3]); });

// ---------- Un seul profil sur tous les appareils (les sept points) ----------
const OFF = { ready: true, checked: true, on: false }, okSync = (u, at) => ({ ready: true, checked: true, on: true, status: 'idle', err: '', conflict: null, base: u, at });
test('le compte : tiré au hasard, assez long, jamais deux fois le même', () => { assert.ok(/^[0-9a-f]{32}$/.test(A.id) && /^[0-9a-f]{48}$/.test(A.secret)); assert.notEqual(A.id, B.id); assert.deepEqual(accountOf(with_(A)), A); for (const x of [null, 1, {}, { id: 'x', secret: 'y' }, { id: A.id }]) assert.equal(accountOf({ amis: x }), null); });
test('1. création interrompue : à chaque étape on reprend au même endroit, avec le même compte', () => {
  const L = { step: 'create' }, S = with_(null); assert.equal(stepOf(S, L, OFF, 0), 'account'); L.id = A.id; assert.equal(stepOf(S, L, OFF, 0), 'account', 'coupé avant l’enregistrement du compte : rien n’existe encore'); setAccount(S, A);
  assert.equal(stepOf(S, L, OFF, 0), 'create'); assert.equal(stepOf(JSON.parse(JSON.stringify(S)), { ...L }, OFF, 0), 'create', 'coupé après'); L.step = ''; assert.equal(stepOf(S, L, OFF, 0), 'join');
  assert.equal(stepOf(S, {}, OFF, 0), 'join', 'un compte déjà là, sans appui sur « Créer » : on s’y connecte, sans jamais le créer'); assert.equal(stepOf(with_(null), {}, OFF, 0), 'none');
});
test('2. avec la synchro, on attend qu’elle ait vraiment réussi ; un profil arrivé de l’autre appareil est repris', () => {
  const S = with_(null), L = { step: 'create' }, now = 1e6, good = okSync(5, now - 1000); assert.equal(stepOf(S, L, good, now), 'account');
  for (const bad of [{ checked: false }, { ready: false }, { conflict: {} }, { err: 'offline', status: 'error' }, { status: 'busy' }, { base: 4 }, { at: now - 4 * 60000 }]) assert.equal(stepOf(S, L, { ...good, ...bad }, now), 'wait', JSON.stringify(bad));
  assert.equal(stepOf(with_(A), L, good, now), 'join', 'il existait déjà'); assert.equal(stepOf(with_(A, { u: 6 }), { ...L, id: A.id }, good, now), 'wait', 'l’autre appareil doit d’abord apprendre que ce compte arrive'); assert.equal(stepOf(with_(A, { u: 6 }), { ...L, id: A.id }, okSync(6, now), now), 'create');
});
test('3. un conflit de synchro ne fait pas perdre les amis', () => {
  const has = with_(A, { u: 9 }), not = with_(null, { u: 8, h: [{ id: 'x' }] });
  for (const [k, d] of [[not, has], [has, not]]) { const r = settle(k, d); assert.deepEqual(accountOf(r.data), A); assert.equal(r.lost, null); assert.deepEqual(r.data.h, k.h, 'le reste vient des données choisies'); }
  const r = settle(with_(B), has); assert.deepEqual(accountOf(r.data), B); assert.deepEqual(r.lost, A, 'l’autre est à supprimer en ligne'); assert.deepEqual(gonesOf(r.data), [A.id]); assert.ok(twoAccounts(with_(B), has)); assert.ok(!twoAccounts(has, has)); assert.ok(!twoAccounts(has, not));
  assert.deepEqual(accountOf(carry(r.data, has)), B, 'et il ne revient pas'); assert.deepEqual(accountOf(carry(has, r.data)), B, 'même si un appareil en retard l’envoie encore');
});
test('4. une vieille sauvegarde garde le profil actuel ; sur un appareil vide, elle rend le sien', () => {
  const old = with_(null, { u: 1, h: [{ id: 'vieux' }] }); assert.deepEqual(accountOf(restored(old, with_(A))), A); assert.deepEqual(restored(old, with_(A)).h, old.h); assert.deepEqual(accountOf(restored(with_(A), with_(null))), A); assert.deepEqual(accountOf(restored(with_(A), null)), A);
  assert.deepEqual(accountOf(restored(with_(B), with_(A))), A, 'deux profils : celui de l’appareil'); assert.ok(!('amis' in restored(old, with_(null))));
  const gone = with_(A); dropAccount(gone, A.id); assert.equal(accountOf(restored(with_(A), gone)), null, 'un profil supprimé ne revient pas d’une sauvegarde');
});
test('5. l’ancienne version garde ce qu’elle ne connaît pas', () => {
  // (la même fonction qu'avant cette étape : elle complète l'objet reçu, sans jamais le recopier champ par champ)
  const src = fs.readFileSync(new URL('../src/store.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), body = src.match(/export function normalize\(o\) \{([\s\S]*?)\n\}\n/)[1];
  const normalize = new Function('starter', 'withIds', 'migrateCategories', 'today', 'moveHome', 'gymHabitId', 'o', body), run = (o) => normalize(() => ({}), (x) => x, () => {}, () => '2026-12-31', () => {}, () => null, o);
  assert.deepEqual(run(JSON.parse(JSON.stringify(with_({ ...A, partis: [B.id] })))).amis, { ...A, partis: [B.id] }); assert.ok(!/amis/.test(body));
});
test('5 bis. des données revenues d’un ancien appareil sans le profil : on le remet, une fois, et tout le monde s’arrête là', () => {
  const mine = with_(A), theirs = with_(null, { u: 9 }), k = carry(theirs, mine); assert.notEqual(k, theirs); assert.deepEqual(accountOf(k), A); assert.equal(carry(k, mine), k, 'plus rien à reprendre : rien n’est renvoyé'); assert.equal(carry(mine, k), mine); assert.equal(carry(theirs, with_(null)), theirs);
});
test('6. pas de faux conflits : la liste d’amis est à part, dans sa propre clé', () => {
  const hook = fs.readFileSync(new URL('../src/amis/useAmis.js', import.meta.url), 'utf8'), writes = [...hook.matchAll(/update\(\(s\) => (\w+)/g)].map((m) => m[1]).sort(); assert.deepEqual(writes, ['dropAccount', 'setAccount'], 'seuls le compte et sa suppression touchent aux données'); assert.ok(hook.includes("AMIS_KEY = 'newday.amis'"));
  const s = with_(null); setAccount(s, A); assert.deepEqual(Object.keys(s.amis).sort(), ['id', 'secret']);
});
test('7. un appareil en retard n’envoie rien', () => {
  const now = 1e7, S = with_(A, { u: 50 }); assert.ok(inSync(okSync(50, now - 1000), S, now)); assert.ok(inSync(OFF, S, now), 'sans synchro, il n’y a rien à attendre'); assert.ok(!inSync(null, S, now));
  for (const bad of [{ checked: false }, { err: 'offline', status: 'error' }, { conflict: { u: 60 } }, { status: 'busy' }, { base: 40 }, { at: now - 10 * 60000 }]) assert.ok(!inSync({ ...okSync(50, now - 1000), ...bad }, S, now), JSON.stringify(bad));
});
test('un profil supprimé ne revient pas de l’autre appareil ; un nouveau peut naître après', () => {
  const here = with_(A), there = with_(A, { u: 9 }); dropAccount(here, A.id); assert.equal(accountOf(here), null); assert.equal(accountOf(carry(here, there)), null); assert.equal(accountOf(carry(there, here)), null);
  assert.equal(stepOf(here, { id: A.id, step: 'erase' }, OFF, 0), 'forget'); assert.equal(stepOf(there, { id: A.id, step: 'erase' }, OFF, 0), 'erase'); setAccount(here, B); assert.deepEqual(accountOf(here), B); assert.deepEqual(accountOf(carry(there, here)), B);
});
test('le secret ne s’affiche nulle part, et ne sort que vers la connexion', () => {
  const dir = new URL('../src/amis/', import.meta.url); for (const f of fs.readdirSync(dir)) { const s = fs.readFileSync(new URL(f, dir), 'utf8'); assert.ok(!/console\./.test(s), f); if (!['identite.js', 'nuage.js', 'useAmis.js'].includes(f)) assert.ok(!/\bsecret\b/.test(s), f); }
  const card = fs.readFileSync(new URL('../src/components/BackupCard.js', import.meta.url), 'utf8'); assert.ok(!/setTxt\(JSON\.stringify\(S\)\)|setTxt\(j\)/.test(card), 'la carte Sauvegarde ne montre pas toutes les données');
});
test('chaque texte de la page passe aussi en anglais et en russe, même ceux des listes', () => {
  const s = fs.readFileSync(new URL('../src/amis/Amis.js', import.meta.url), 'utf8'), L = [...s.matchAll(/^const (?:ERR|SHARED) .*$/gm)].flatMap((m) => [...m[0].matchAll(/'([^']+)'/g)].map((x) => x[1])); assert.ok(L.length >= 10); for (const k of L) assert.ok(Object.hasOwn(en, k) && Object.hasOwn(ru, k), k);
});
