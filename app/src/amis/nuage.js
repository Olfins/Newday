// Les échanges avec Firebase : le compte, le profil, la maison, les codes, les demandes et les amitiés. Ce fichier est un morceau à part,
// chargé seulement par qui a un profil ou ouvre la page Amis (voir charge.js). Ce qui est permis est écrit dans
// firebase/firestore.rules ; ici, on respecte leurs envois groupés (writeBatch), sinon elles refusent.
// Essais, sur l'émulateur : npm run test:regles.
import { deleteApp, initializeApp, setLogLevel } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, indexedDBLocalPersistence, initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, query, serverTimestamp, setDoc, terminate, updateDoc, where, writeBatch } from 'firebase/firestore/lite';
import { CONFIG, FRIENDS_MAX } from './config.js';
import { newCode } from './code.js';
import { VERSION_MAISON } from './maison.js';
import { VERSION } from './profil.js';

const SLOW = 15000; // (ms) sans réponse d'ici là, c'est comme sans internet
const mailOf = (id) => id + '@amis.newday.invalid'; // une adresse qui ne peut pas exister (« .invalid » est réservé à cela)
const pairOf = (a, b) => [a, b].sort(); // (des identifiants sans accents : le même ordre que dans les règles)

// Une seule sorte d'erreur pour l'écran : offline, limit, absent (ce compte n'existe pas ou plus), denied (les règles), missing (ce qu'on
// voulait modifier n'existe plus), server.
export class CloudError extends Error { constructor(kind, from) { super(kind); this.kind = kind; this.from = from; } }
const KIND = {
  // (« unknown » : la base n'a pas pu être jointe, le navigateur n'en dit pas plus)
  unavailable: 'offline', unknown: 'offline', 'deadline-exceeded': 'offline', 'auth/network-request-failed': 'offline', 'auth/timeout': 'offline',
  'resource-exhausted': 'limit', 'auth/too-many-requests': 'limit', 'auth/quota-exceeded': 'limit',
  'auth/invalid-credential': 'absent', 'auth/user-not-found': 'absent', 'auth/wrong-password': 'absent', 'auth/invalid-login-credentials': 'absent', 'auth/user-token-expired': 'absent', 'auth/user-disabled': 'absent', 'auth/no-current-user': 'absent', unauthenticated: 'absent',
  'permission-denied': 'denied', 'not-found': 'missing',
};
export const kindOf = (e) => (e instanceof CloudError ? e.kind : (e && KIND[e.code]) || (e instanceof TypeError || (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'server'));
const wrap = (e) => (e instanceof CloudError ? e : new CloudError(kindOf(e), (e && e.code) || String(e)));
const soon = (p) => { let id; return Promise.race([p, new Promise((_, no) => { id = setTimeout(() => no(new CloudError('offline')), SLOW); })]).finally(() => clearTimeout(id)); };
const denied = (e) => kindOf(e) === 'denied';

setLogLevel('silent'); // (sinon, chaque refus s'écrit dans la console avec tout ce qui était envoyé)
let count = 0;
// emu : { auth: 'http://…', host, port, projectId }, les adresses de l'émulateur (essais seulement) ; memory : ne rien garder après.
export function openCloud({ emu, memory } = {}) {
  const app = initializeApp(emu ? { ...CONFIG, projectId: emu.projectId } : CONFIG, 'amis' + (count++ || ''));
  const auth = initializeAuth(app, { persistence: memory ? inMemoryPersistence : indexedDBLocalPersistence }), db = getFirestore(app);
  if (emu) { connectAuthEmulator(auth, emu.auth, { disableWarnings: true }); connectFirestoreEmulator(db, emu.host, emu.port); }
  const me = () => { if (!auth.currentUser) throw new CloudError('absent'); return auth.currentUser.uid; };
  const at = (coll, id) => doc(db, coll, id), rows = async (coll, ...w) => (await getDocs(query(collection(db, coll), ...w))).docs;
  const fill = (a) => crypto.getRandomValues(a);

  // Se connecter au compte ; create : le créer s'il n'existe pas encore (seulement après un appui sur « Créer mon profil »).
  async function enter({ id, secret }, create) {
    const mail = mailOf(id); await auth.authStateReady();
    if (auth.currentUser) { if (auth.currentUser.email === mail) return me(); await signOut(auth); }
    if (create) { try { await createUserWithEmailAndPassword(auth, mail, secret); return me(); } catch (e) { if (e.code !== 'auth/email-already-in-use') throw e; } }
    await signInWithEmailAndPassword(auth, mail, secret); return me();
  }
  const mine = async () => { const d = await getDoc(at('profils', me())); return d.exists() ? d.data() : null; };
  // Un code libre, puis l'envoi qui le prend. Si quelqu'un l'a pris entre les deux, on en tire un autre.
  async function withCode(send, stop) {
    for (let i = 0; ; i++) {
      const code = newCode(fill); if ((await getDoc(at('codes', code))).exists()) continue;
      try { await send(code); return code; } catch (e) { if (i > 3 || !denied(e) || (stop && (await stop()))) throw e; }
    }
  }
  // Mon profil et mon code, d'un seul coup. S'il existe déjà (création coupée au milieu, autre appareil), c'est lui qu'on garde.
  async function create({ nom, chat }) {
    const uid = me(), had = await mine(); if (had) return had;
    try {
      const code = await withCode(async (c) => {
        const b = writeBatch(db); b.set(at('codes', c), { uid }); b.set(at('profils', uid), { v: VERSION, nom, code: c, chat, maj: serverTimestamp() }); await b.commit();
      }, mine);
      return { nom, code, chat };
    } catch (e) { const now = denied(e) ? await mine() : null; if (now) return now; throw e; } // (créé au même instant par un autre appareil)
  }
  // On n'envoie que ce qui change : un appareil qui n'a pas encore vu mon nouveau prénom ne remet pas l'ancien.
  const update = (part) => updateDoc(at('profils', me()), { ...part, v: VERSION, maj: serverTimestamp() });
  async function recode() {
    const uid = me(), p = await mine(); if (!p) throw new CloudError('absent');
    return withCode(async (c) => { const b = writeBatch(db); b.set(at('codes', c), { uid }); b.delete(at('codes', p.code)); b.update(at('profils', uid), { code: c, v: VERSION, maj: serverTimestamp() }); await b.commit(); });
  }

  // ---- La maison : elle est ouverte si son document existe, fermée sinon ----
  // L'ouvrir, après un appui : elle est créée (ou remplacée).
  const openHouse = (piece) => setDoc(at('maisons', me()), { v: VERSION_MAISON, piece, maj: serverTimestamp() });
  // La tenir à jour, sans jamais la rouvrir : fermée ailleurs entre-temps, elle le reste. Rend ok, same (déjà envoyé par mon autre appareil : une
  // lecture coûte moins qu'une écriture), ou closed.
  async function saveHouse(piece) {
    const d = await getDoc(at('maisons', me())); if (!d.exists()) return 'closed'; if (d.data().piece === piece) return 'same';
    try { await updateDoc(at('maisons', me()), { v: VERSION_MAISON, piece, maj: serverTimestamp() }); return 'ok'; } catch (e) { if (kindOf(e) === 'missing' || (denied(e) && (await opened()) === false)) return 'closed'; throw e; }
  }
  const closeHouse = () => deleteDoc(at('maisons', me()));
  // Celle d'un ami : son texte, ou null si elle est fermée. (« denied » : on n'est plus amis)
  const house = async (uid) => { const d = await getDoc(at('maisons', uid)); return d.exists() ? String(d.data().piece || '') : null; };
  // La mienne est-elle ouverte ? null : on ne sait pas (des règles d'avant les visites).
  const opened = async () => { try { return (await getDoc(at('maisons', me()))).exists(); } catch (e) { if (denied(e)) return null; throw e; } };

  const asked = (d) => { const x = d.data(); return { de: x.de, vers: x.vers, code: x.code, nom: x.nom, chat: x.chat, le: x.le ? x.le.toMillis() : 0 }; };
  const received = async () => (await rows('demandes', where('vers', '==', me()), limit(50))).map(asked);
  const sent = async () => (await rows('demandes', where('de', '==', me()), limit(50))).map(asked);
  const friendIds = async () => (await rows('amities', where('membres', 'array-contains', me()))).map((d) => d.data().membres.find((x) => x !== me()));
  const drop = (d) => deleteDoc(at('demandes', d.de + '_' + d.vers)).catch(() => {});

  // Toute la page : { moi, ouverte, amis, recues, envoyees }. Une amitié dont l'autre a supprimé son profil disparaît sans bruit.
  async function all() {
    const [moi, ids, recues, envoyees, ouverte] = await Promise.all([mine(), friendIds(), received(), sent(), opened()]);
    if (!moi) throw new CloudError('absent');
    const amis = (await Promise.all(ids.map(async (uid) => {
      try { const d = await getDoc(at('profils', uid)); if (d.exists()) return { uid, nom: d.data().nom, chat: d.data().chat }; await unfriend(uid); return null; } catch (e) { if (denied(e)) return null; throw e; }
    }))).filter(Boolean);
    const known = new Set(ids), old = [...recues.filter((d) => known.has(d.de)), ...envoyees.filter((d) => known.has(d.vers))];
    old.forEach(drop); // (deux demandes croisées : l'amitié faite, elles ne servent plus)
    return { moi: { nom: moi.nom, code: moi.code, chat: moi.chat }, ouverte, amis, recues: recues.filter((d) => !known.has(d.de)), envoyees: envoyees.filter((d) => !known.has(d.vers)) };
  }

  // Demander avec un code. Rend { r } : sent, friends (il m'avait déjà demandé : on devient amis), unknown, self, already, waiting, full.
  async function ask(code, { nom, chat }) {
    const uid = me(), c = await getDoc(at('codes', code)); if (!c.exists()) return { r: 'unknown' };
    const to = c.data().uid; if (to === uid) return { r: 'self' };
    const [ids, recues, envoyees] = await Promise.all([friendIds(), received(), sent()]);
    if (ids.includes(to)) return { r: 'already' };
    if (ids.length >= FRIENDS_MAX) return { r: 'full' };
    const theirs = recues.find((d) => d.de === to); if (theirs) return { r: (await accept(to)) === 'ok' ? 'friends' : 'unknown', nom: theirs.nom };
    if (envoyees.some((d) => d.vers === to)) return { r: 'waiting' };
    await setDoc(at('demandes', uid + '_' + to), { de: uid, vers: to, code, nom, chat, le: serverTimestamp() });
    return { r: 'sent' };
  }
  // Accepter : l'amitié naît et la demande s'en va, d'un seul coup. Rend ok, full, ou gone (la demande a été annulée).
  async function accept(from) {
    const uid = me(), ids = await friendIds(); if (ids.includes(from)) return 'ok'; if (ids.length >= FRIENDS_MAX) return 'full';
    const back = await rows('demandes', where('de', '==', uid), where('vers', '==', from)), two = pairOf(uid, from), b = writeBatch(db);
    b.set(at('amities', two.join('_')), { membres: two, le: serverTimestamp() }); b.delete(at('demandes', from + '_' + uid)); back.forEach((d) => b.delete(d.ref));
    try { await b.commit(); return 'ok'; } catch (e) { if (!denied(e)) throw e; return (await friendIds()).includes(from) ? 'ok' : 'gone'; }
  }
  // Effacer une demande ou une amitié déjà effacée n'est pas une erreur : les règles refusent, et le résultat est le même.
  const quiet = (p) => p.catch((e) => { if (!denied(e)) throw e; });
  const unask = (de, vers) => quiet(deleteDoc(at('demandes', de + '_' + vers)));
  const unfriend = (uid) => quiet(deleteDoc(at('amities', pairOf(me(), uid).join('_'))));

  // Tout supprimer en ligne : amitiés, demandes, maison, code et profil d'un seul coup, puis le compte. Peut être repris après une coupure.
  async function erase(account) {
    try { await enter(account); } catch (e) { if (kindOf(e) === 'absent') return; throw e; } // (déjà fait)
    for (let i = 0; ; i++) {
      const uid = me(), [p, h, f, r, s] = await Promise.all([mine(), opened(), rows('amities', where('membres', 'array-contains', uid)), rows('demandes', where('vers', '==', uid), limit(200)), rows('demandes', where('de', '==', uid), limit(200))]);
      const b = writeBatch(db); [...f, ...r, ...s].forEach((d) => b.delete(d.ref)); if (h) b.delete(at('maisons', uid)); if (p) { b.delete(at('codes', p.code)); b.delete(at('profils', uid)); }
      try { await b.commit(); } catch (e) { if (i > 3 || !denied(e)) throw e; continue; } // (une demande est arrivée ou partie entre-temps : on relit)
      if (!p || (r.length < 200 && s.length < 200)) break;
    }
    try { await deleteUser(auth.currentUser); } catch (e) {
      if (e.code !== 'auth/requires-recent-login') throw e;
      await signInWithEmailAndPassword(auth, mailOf(account.id), account.secret); await deleteUser(auth.currentUser);
    }
  }
  const close = async () => { await terminate(db); await deleteApp(app); };

  const out = { enter, create, mine, update, recode, openHouse, saveHouse, closeHouse, house, opened, received, all, ask, accept, unask, unfriend, erase, leave: async () => { await auth.authStateReady(); if (auth.currentUser) await signOut(auth); } };
  const safe = Object.fromEntries(Object.entries(out).map(([k, f]) => [k, async (...a) => { try { return await soon(f(...a)); } catch (e) { throw wrap(e); } }]));
  return { ...safe, me, close, raw: { db, auth } };
}
// Supprimer un autre compte que le mien (celui qu'un conflit de synchro laisse de côté), sans quitter le mien.
export async function eraseOther(account, opt) { const c = openCloud({ ...opt, memory: true }); try { await c.erase(account); } finally { await c.close().catch(() => {}); } }
