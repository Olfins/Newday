// Les règles de la liste d'amis (firebase/firestore.rules) et les échanges de src/amis/nuage.js, sur l'émulateur seulement :
//   npm run test:regles   (il faut Java 21 ; « npm test » n'en a pas besoin)
// Le projet « demo-newday » n'existe pas : Firebase garantit que ce préfixe ne touche jamais un vrai projet.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore/lite';
import { newAccount } from '../src/amis/identite.js';
import { newCode, SIGNS } from '../src/amis/code.js';
import { eraseOther, openCloud } from '../src/amis/nuage.js';

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':'), emu = { auth: 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099'), host, port: +port, projectId: 'demo-newday' }, fill = (a) => crypto.getRandomValues(a), open = [];
const CHAT = { nom: 'Moka', look: '{"fur":"noir"}', tenue: '{"hat":"beret"}', etape: 3 };
const cloud = () => { const c = openCloud({ emu, memory: true }); open.push(c); return c; };
async function person(nom, profile = true) {
  const c = cloud(), account = newAccount(fill), uid = await c.enter(account, true), p = profile ? await c.create({ nom, chat: CHAT }) : null;
  return { c, account, uid, nom, code: p && p.code, db: c.raw.db, at: (...x) => doc(c.raw.db, ...x) };
}
const people = (...n) => Promise.all(n.map((x) => person(x)));
const no = (p, why) => assert.rejects(p, (e) => { assert.equal(e.code || e.kind, 'permission-denied', why); return true; }, why);
const pair = (a, b) => [a.uid, b.uid].sort();
const ask = (a, b, more, id) => setDoc(a.at('demandes', id || a.uid + '_' + b.uid), { de: a.uid, vers: b.uid, code: b.code, nom: a.nom, chat: CHAT, le: serverTimestamp(), ...more });
const befriend = async (a, b) => { await ask(a, b); assert.equal(await b.c.accept(a.uid), 'ok'); };
after(() => Promise.all(open.map((c) => c.close().catch(() => {}))));

// ---------- Les règles, sans passer par l'app ----------
test('sans compte, on ne lit rien', async () => {
  const [a] = await people('Ana'), out = cloud(), db = out.raw.db;
  for (const [k, id] of [['profils', a.uid], ['codes', a.code], ['demandes', 'x_' + a.uid], ['amities', 'x_' + a.uid]]) { await no(getDoc(doc(db, k, id)), k); await no(getDocs(collection(db, k)), k + ' (liste)'); }
  await no(setDoc(doc(db, 'profils', 'x'), { v: 1 }));
});
test('même connecté, personne ne lit une liste entière', async () => {
  const [a, b] = await people('Ana', 'Bob'); await befriend(a, b);
  for (const k of ['profils', 'codes', 'demandes', 'amities']) await no(getDocs(collection(a.db, k)), k);
  await no(getDocs(query(collection(a.db, 'demandes'), where('vers', '==', b.uid))), 'les demandes d’un autre'); await no(getDocs(query(collection(a.db, 'amities'), where('membres', 'array-contains', b.uid))), 'les amis d’un autre');
});
test('un inconnu ne lit pas un profil, même après une demande', async () => {
  const [a, e] = await people('Ana', 'Eve'); await no(getDoc(e.at('profils', a.uid))); await ask(e, a); await no(getDoc(e.at('profils', a.uid)));
  assert.equal((await getDoc(e.at('codes', a.code))).data().uid, a.uid, 'un code exact, lui, se lit');
});
test('pas d’amitié sans demande reçue ; on n’accepte pas à la place de l’autre', async () => {
  const [a, b, e] = await people('Ana', 'Bob', 'Eve'), two = pair(a, b), id = two.join('_'), F = { membres: two, le: serverTimestamp() };
  await no(setDoc(a.at('amities', id), F), 'aucune demande'); await ask(a, b);
  await no(setDoc(a.at('amities', id), F), 'celle qui demande ne peut pas accepter');
  await no(setDoc(b.at('amities', id), F), 'la demande doit partir en même temps');
  let w = writeBatch(a.db); w.set(a.at('amities', id), F); w.delete(a.at('demandes', a.uid + '_' + b.uid)); await no(w.commit(), 'même en effaçant sa demande');
  await no(setDoc(e.at('amities', id), F), 'une troisième personne');
  const ev = pair(b, e); w = writeBatch(b.db); w.set(b.at('amities', ev.join('_')), { membres: ev, le: serverTimestamp() }); w.delete(b.at('demandes', a.uid + '_' + b.uid)); await no(w.commit(), 'la demande d’Ana ne sert pas pour Eve');
  w = writeBatch(b.db); w.set(b.at('amities', id), F); w.delete(b.at('demandes', a.uid + '_' + b.uid)); await w.commit();
  assert.equal((await getDoc(a.at('profils', b.uid))).data().nom, 'Bob');
  await no(updateDoc(a.at('amities', id), { membres: pair(a, e) }), 'une amitié ne se modifie pas');
});
test('on n’écrit pas le profil d’un autre, on ne vole pas un code, on n’en garde pas deux', async () => {
  const [a, b] = await people('Ana', 'Bob'); await befriend(a, b);
  await no(updateDoc(b.at('profils', a.uid), { nom: 'Pirate', maj: serverTimestamp() })); await no(deleteDoc(b.at('profils', a.uid)));
  await no(setDoc(b.at('codes', a.code), { uid: b.uid }), 'un code pris'); await no(deleteDoc(b.at('codes', a.code)), 'le code d’un autre'); await no(updateDoc(b.at('profils', b.uid), { code: a.code, maj: serverTimestamp() }));
  const c2 = newCode(fill); await no(setDoc(b.at('codes', c2), { uid: b.uid }), 'un second code');
  let w = writeBatch(b.db); w.set(b.at('codes', c2), { uid: b.uid }); w.update(b.at('profils', b.uid), { code: c2, maj: serverTimestamp() }); await no(w.commit(), 'l’ancien doit partir avec');
  await no(deleteDoc(b.at('codes', b.code)), 'un profil ne reste pas sans code');
  for (const bad of ['abcd2345', 'ABCD234', 'ABCD23456', 'ABCD-234', 'ABCDO234', 'ABCD1234']) { w = writeBatch(b.db); w.set(b.at('codes', bad), { uid: b.uid }); w.delete(b.at('codes', b.code)); w.update(b.at('profils', b.uid), { code: bad, maj: serverTimestamp() }); await no(w.commit(), bad); }
});
test('une demande : le bon code, le code d’aujourd’hui, et en son propre nom', async () => {
  const [a, b, e] = await people('Ana', 'Bob', 'Eve');
  await no(ask(e, a, { code: b.code }), 'le code d’un autre'); await no(ask(e, a, { code: 'ABCD2345' }), 'un code inventé'); await no(ask(e, a, { de: b.uid }, b.uid + '_' + a.uid), 'au nom d’un autre'); await no(ask(e, e), 'à soi-même');
  const old = a.code; a.code = await a.c.recode(); assert.notEqual(a.code, old); await no(ask(e, a, { code: old }), 'un ancien code'); assert.ok(!(await getDoc(e.at('codes', old))).exists());
  const n = await person('Sans profil', false); await no(ask(n, a), 'sans profil'); await ask(e, a); await no(ask(e, a), 'une demande ne se modifie pas');
  await no(getDoc(b.at('demandes', e.uid + '_' + a.uid)), 'elle ne regarde que ces deux-là'); await no(deleteDoc(b.at('demandes', e.uid + '_' + a.uid)));
});
test('un champ en trop, trop long ou du mauvais genre est refusé', async () => {
  const [a, b] = await people('Ana', 'Bob'), put = (x) => updateDoc(a.at('profils', a.uid), { maj: serverTimestamp(), ...x });
  for (const x of [{ habitudes: ['Salle'] }, { nom: '' }, { nom: 'x'.repeat(41) }, { nom: 3 }, { chat: { ...CHAT, poids: 2 } }, { chat: { ...CHAT, look: 'x'.repeat(601) } }, { chat: { ...CHAT, tenue: 'x'.repeat(601) } }, { chat: { ...CHAT, etape: 21 } }, { chat: { ...CHAT, etape: 1.5 } }, { chat: { nom: 'Moka' } }, { maj: new Date(0) }]) await no(put(x), JSON.stringify(x).slice(0, 60));
  await no(ask(a, b, { habitudes: 1 })); await no(ask(a, b, { nom: 'x'.repeat(41) })); await no(ask(a, b, { le: new Date(0) }));
  await put({ chat: null }); await put({ nom: '子'.repeat(20) }); await put({ nom: '🐈'.repeat(10) });
});
test('après un retrait, les deux profils se referment aussitôt', async () => {
  const [a, b] = await people('Ana', 'Bob'); await befriend(a, b); await getDoc(a.at('profils', b.uid)); await getDoc(b.at('profils', a.uid));
  await a.c.unfriend(b.uid); await no(getDoc(a.at('profils', b.uid))); await no(getDoc(b.at('profils', a.uid)));
});
test('la suppression du profil passe d’un seul coup, jamais à moitié', async () => {
  const [a, b, e, f] = await people('Ana', 'Bob', 'Eve', 'Zoé'); await befriend(a, b); await ask(e, a); await ask(a, f);
  await no(deleteDoc(a.at('profils', a.uid)), 'le code doit partir avec');
  await a.c.erase(a.account);
  assert.ok(!(await getDoc(e.at('codes', a.code))).exists(), 'le code'); assert.deepEqual((await b.c.all()).amis, [], 'l’amitié'); assert.deepEqual(await f.c.received(), [], 'la demande envoyée'); assert.deepEqual((await e.c.all()).envoyees, [], 'la demande reçue');
  await assert.rejects(cloud().enter(a.account), (x) => x.kind === 'absent', 'le compte'); await a.c.erase(a.account); // (une deuxième fois : rien à faire, pas d'erreur)
});

// ---------- Les échanges de l'app ----------
test('demander, accepter, lire la page', async () => {
  const [a, b] = await people('Ana', 'Bob');
  assert.deepEqual(await a.c.ask(b.code, { nom: 'Ana', chat: CHAT }), { r: 'sent' }); assert.deepEqual(await a.c.ask(b.code, { nom: 'Ana', chat: CHAT }), { r: 'waiting' });
  assert.deepEqual(await a.c.ask(a.code, { nom: 'Ana', chat: CHAT }), { r: 'self' }); const free = [...a.code].reverse().map((x) => SIGNS[(SIGNS.indexOf(x) + 7) % SIGNS.length]).join(''); assert.deepEqual(await a.c.ask(free, { nom: 'Ana', chat: CHAT }), { r: 'unknown' });
  const p = await b.c.all(); assert.equal(p.recues[0].nom, 'Ana'); assert.deepEqual(p.recues[0].chat, CHAT); assert.equal((await a.c.all()).envoyees[0].code, b.code); assert.equal((await a.c.all()).envoyees[0].nom, 'Ana', 'jamais le prénom de Bob');
  assert.equal(await b.c.accept(a.uid), 'ok'); assert.equal(await b.c.accept(a.uid), 'ok');
  const q = await a.c.all(); assert.deepEqual(q.amis, [{ uid: b.uid, nom: 'Bob', chat: CHAT }]); assert.deepEqual([q.recues, q.envoyees], [[], []]); assert.deepEqual(await a.c.ask(b.code, { nom: 'Ana', chat: CHAT }), { r: 'already' });
});
test('chacun entre le code de l’autre : ils deviennent amis, et il ne reste aucune demande', async () => {
  const [a, b, c, d] = await people('Ana', 'Bob', 'Cléo', 'Dan'), me = (x) => ({ nom: x.nom, chat: CHAT });
  await a.c.ask(b.code, me(a)); assert.deepEqual(await b.c.ask(a.code, me(b)), { r: 'friends', nom: 'Ana' });
  await ask(c, d); await ask(d, c); assert.equal(await d.c.accept(c.uid), 'ok'); // (au même instant : deux demandes croisées)
  for (const x of [a, b, c, d]) { const p = await x.c.all(); assert.equal(p.amis.length, 1, x.nom); assert.deepEqual([p.recues, p.envoyees], [[], []], x.nom); }
});
test('refuser, annuler, et accepter une demande déjà annulée', async () => {
  const [a, b] = await people('Ana', 'Bob'), me = { nom: 'Ana', chat: CHAT };
  await a.c.ask(b.code, me); await b.c.unask(a.uid, b.uid); assert.deepEqual((await a.c.all()).envoyees, []); await b.c.unask(a.uid, b.uid);
  await a.c.ask(b.code, me); await a.c.unask(a.uid, b.uid); assert.equal(await b.c.accept(a.uid), 'gone');
});
test('changer de code garde les amis ; l’ancien ne marche plus', async () => {
  const [a, b, e] = await people('Ana', 'Bob', 'Eve'); await befriend(a, b); const old = a.code, neuf = await a.c.recode();
  assert.equal((await a.c.all()).moi.code, neuf); assert.equal((await b.c.all()).amis.length, 1); assert.deepEqual(await e.c.ask(old, { nom: 'Eve', chat: null }), { r: 'unknown' }); assert.deepEqual(await e.c.ask(neuf, { nom: 'Eve', chat: null }), { r: 'sent' });
});
test('trente amis au plus', { timeout: 60000 }, async () => {
  const [a, z] = await people('Ana', 'Zoé'), rest = await people(...Array.from({ length: 30 }, (_, i) => 'Ami ' + i));
  for (const x of rest) await befriend(x, a);
  await ask(z, a); assert.equal(await a.c.accept(z.uid), 'full'); assert.deepEqual(await a.c.ask(z.code, { nom: 'Ana', chat: CHAT }), { r: 'full' }); assert.equal((await a.c.all()).amis.length, 30);
  await a.c.erase(a.account); assert.deepEqual((await rest[7].c.all()).amis, [], 'et tout se supprime encore d’un coup');
});

// ---------- La maison ----------
const PIECE = '{"v":1,"at":{"bed:bois":[0,3,0,0]}}', house = (x, uid = x.uid) => x.at('maisons', uid), put = (x, more, uid) => setDoc(house(x, uid), { v: 1, piece: PIECE, maj: serverTimestamp(), ...more });
test('la maison : lue par mes amis acceptés, et par personne d’autre', async () => {
  const [a, b, e] = await people('Ana', 'Bob', 'Eve'), out = cloud(); await put(a); await befriend(a, b); await ask(e, a);
  assert.equal(await b.c.house(a.uid), PIECE); assert.equal(await a.c.house(a.uid), PIECE); await no(getDoc(house(e, a.uid)), 'une demande pas encore acceptée'); await no(getDoc(doc(out.raw.db, 'maisons', a.uid)), 'sans compte');
  for (const x of [a, b]) await no(getDocs(collection(x.db, 'maisons')), 'la liste entière'); assert.equal(await a.c.house(b.uid), null, 'fermée : ce n’est pas une erreur');
  await a.c.unfriend(b.uid); await assert.rejects(b.c.house(a.uid), (x) => x.kind === 'denied', 'après un retrait, la porte se ferme');
});
test('la maison : écrite et effacée par moi seul, avec un profil, sans rien de trop', async () => {
  const [a, b] = await people('Ana', 'Bob'), n = await person('Sans profil', false); await befriend(a, b); await put(a);
  await no(put(b, {}, a.uid)); await no(updateDoc(house(b, a.uid), { piece: 'x', maj: serverTimestamp() })); await no(deleteDoc(house(b, a.uid))); await no(put(n), 'sans profil');
  for (const x of [{ habitudes: 1 }, { piece: 'x'.repeat(12001) }, { piece: 3 }, { v: 'x' }, { maj: new Date(0) }]) await no(put(a, x), JSON.stringify(x).slice(0, 50)); await put(a, { piece: 'x'.repeat(12000) });
});
test('un appareil en retard ne rouvre jamais une maison fermée ailleurs', async () => {
  const [a] = await people('Ana'), two = cloud(); await two.enter(a.account); assert.equal(await two.saveHouse(PIECE), 'closed'); await a.c.openHouse(PIECE); assert.equal(await two.saveHouse(PIECE), 'same'); assert.equal(await two.saveHouse('{}'), 'ok'); assert.equal((await a.c.all()).ouverte, true);
  await a.c.closeHouse(); assert.equal(await two.saveHouse(PIECE), 'closed'); assert.equal(await two.opened(), false); await assert.rejects(updateDoc(house(a), { piece: PIECE, maj: serverTimestamp() }), (e) => e.code === 'not-found' || e.code === 'permission-denied'); await a.c.closeHouse();
});
test('supprimer le profil emporte la maison, jamais à moitié', async () => {
  const [a, b] = await people('Ana', 'Bob'); await befriend(a, b); await put(a); const w = writeBatch(a.db); w.delete(a.at('codes', a.code)); w.delete(a.at('profils', a.uid)); await no(w.commit(), 'la maison doit partir avec');
  await a.c.erase(a.account); await no(getDoc(house(b, a.uid))); const c = await person('Cléo'); await c.c.openHouse(PIECE); await eraseOther(c.account, { emu });
});

// ---------- Un seul profil par personne (partie 3 de la demande) ----------
test('création coupée au milieu : elle reprend, jamais deux profils', async () => {
  const account = newAccount(fill), a = cloud(); const uid = await a.enter(account, true); // le compte est créé, puis tout s'arrête
  await assert.rejects(a.all(), (e) => e.kind === 'absent');
  const again = cloud(); assert.equal(await again.enter(account, true), uid); const p = await again.create({ nom: 'Ana', chat: CHAT });
  const third = cloud(); assert.equal(await third.enter(account, true), uid); assert.equal((await third.create({ nom: 'Autre', chat: null })).code, p.code, 'le profil déjà là reste'); assert.equal((await third.mine()).nom, 'Ana');
});
test('deux appareils créent le même profil au même instant : un compte, un code', async () => {
  const account = newAccount(fill), two = [cloud(), cloud()], ids = await Promise.all(two.map((c) => c.enter(account, true))); assert.equal(ids[0], ids[1]);
  const p = await Promise.all(two.map((c) => c.create({ nom: 'Ana', chat: CHAT }))); assert.equal(p[0].code, p[1].code); assert.equal((await two[0].mine()).code, p[0].code);
});
test('un compte introuvable n’est jamais recréé sans un appui', async () => { await assert.rejects(cloud().enter(newAccount(fill)), (e) => e.kind === 'absent'); });
test('un mauvais secret n’ouvre rien', async () => { const [a] = await people('Ana'); await assert.rejects(cloud().enter({ ...a.account, secret: newAccount(fill).secret }), (e) => e.kind === 'absent'); });
test('le deuxième appareil change le chat sans remettre un ancien prénom', async () => {
  const [a] = await people('Ana'), two = cloud(); await two.enter(a.account); await a.c.update({ nom: 'Anaïs' }); await two.update({ chat: { ...CHAT, etape: 4 } });
  const m = await a.c.mine(); assert.equal(m.nom, 'Anaïs'); assert.equal(m.chat.etape, 4);
});
test('le profil laissé de côté par un conflit s’efface sans quitter le mien', async () => {
  const [a, old, b] = await people('Ana', 'Ana bis', 'Bob'); await befriend(old, b); await eraseOther(old.account, { emu });
  assert.deepEqual((await b.c.all()).amis, []); assert.equal((await a.c.mine()).nom, 'Ana'); await eraseOther(old.account, { emu });
});
