// Synchronisation entre appareils (téléphone, ordinateur) avec un Gist GitHub secret.
// Gratuit et sans serveur : les données sont un fichier newday.json dans un Gist
// du compte GitHub de l'utilisateur. Chaque appareil garde une clé (jeton) qui ne
// peut lire et écrire que les Gists.
//
// Règle : chaque modification met l'heure dans S.u. On retient S.u de la dernière
// version échangée (base). Au moment de synchroniser :
// - seul l'autre appareil a changé : on prend ses données ;
// - seul cet appareil a changé : on envoie ;
// - les deux ont changé : on demande lesquelles garder.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { normalize } from './store';
import { syncLink, tokenFrom } from './synclink';
import { carry, settle, twoAccounts } from './amis/identite';

export const SYNC_KEY = 'newday.sync';
const FILE = 'newday.json';
const API = 'https://api.github.com';
export const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Newday';
const EVERY = 2 * 60 * 1000; // vérifie l'autre appareil toutes les 2 minutes
const AFTER_EDIT = 4000; // envoie 4 s après la dernière modification
// Adresse du site, pour le lien « Ajouter un appareil » (sur le web : l'adresse où tourne l'app).
const SITE = 'https://olfins.github.io/Newday/';
const siteBase = () => (Platform.OS === 'web' && typeof location !== 'undefined' ? location.origin + location.pathname : SITE);

// Lien de synchro ouvert (QR code scanné) : on lit la clé après #sync= et on l'efface tout de suite
// de l'adresse, pour qu'elle ne reste pas dans l'historique.
function takeLinkToken() {
  if (Platform.OS !== 'web' || typeof location === 'undefined' || !location.hash.includes('sync=')) return null;
  const tok = tokenFrom(location.hash);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return tok || null;
}

class SyncError extends Error {
  constructor(code) { super(code); this.code = code; }
}

async function api(token, path, opts = {}) {
  let r;
  try {
    r = await fetch(API + path, {
      ...opts,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch (e) {
    throw new SyncError('offline');
  }
  if (r.status === 401) throw new SyncError('token');
  if (r.status === 403 || r.status === 429) throw new SyncError('limit');
  if (r.status === 404) throw new SyncError('missing');
  if (!r.ok) throw new SyncError('server');
  return r.json();
}

// Cherche le Gist Newday déjà créé depuis un autre appareil.
async function findGist(token) {
  for (let page = 1; page <= 5; page++) {
    const list = await api(token, '/gists?per_page=100&page=' + page);
    const g = list.find((x) => x.files && x.files[FILE]);
    if (g) return g.id;
    if (list.length < 100) break;
  }
  return null;
}

async function readGist(token, id) {
  const g = await api(token, '/gists/' + id);
  const f = g.files && g.files[FILE];
  if (!f) throw new SyncError('missing');
  let txt = f.content;
  // Gros fichier : GitHub ne renvoie qu'un morceau, on lit le fichier complet.
  if (f.truncated) {
    try { txt = await (await fetch(f.raw_url, { cache: 'no-store' })).text(); }
    catch (e) { throw new SyncError('offline'); }
  }
  try { return JSON.parse(txt); } catch (e) { throw new SyncError('broken'); }
}

// Cet appareil a-t-il déjà des données à lui (pas seulement les habitudes de départ) ?
const hasData = (S) =>
  Object.values(S.d || {}).some((a) => a && a.length) || Object.values(S.m || {}).some(Boolean) ||
  (S.t || []).length > 0 || Object.keys(S.ev || {}).length > 0 || (S.x || []).length > 0 || (S.ws || []).length > 0;

const body = (S) => JSON.stringify({ files: { [FILE]: { content: JSON.stringify(S) } } });

async function createGist(token, S) {
  const g = await api(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({ description: 'Newday : données synchronisées (ne pas supprimer)', public: false, files: { [FILE]: { content: JSON.stringify(S) } } }),
  });
  return g.id;
}

const writeGist = (token, id, S) => api(token, '/gists/' + id, { method: 'PATCH', body: body(S) });

// Le crochet utilisé par l'app. replace(n, true) remplace les données sans changer S.u.
// onLost(compte) : un conflit a laissé un profil d'ami de côté (amis/identite.js).
export function useSync(S, replace, onLost) {
  const [cfg, setCfg] = useState(null); // { token, gist, base, at } ou null si la synchro est éteinte
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | busy | error
  const [err, setErr] = useState('');
  const [conflict, setConflict] = useState(null); // données de l'autre appareil, en attente d'un choix
  const [checked, setChecked] = useState(false); // la première vérification du lancement est finie, réussie ou non (sans synchro : rien à vérifier)
  const sRef = useRef(S);
  const cfgRef = useRef(cfg);
  const busy = useRef(false);
  const linkTok = useRef(undefined);
  if (linkTok.current === undefined) linkTok.current = takeLinkToken();
  sRef.current = S;
  cfgRef.current = cfg;

  useEffect(() => {
    AsyncStorage.getItem(SYNC_KEY)
      .then((v) => { try { const c = JSON.parse(v); if (c && c.token && c.gist) setCfg(c); } catch (e) {} })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const save = (c) => {
    cfgRef.current = c;
    setCfg(c);
    if (c) AsyncStorage.setItem(SYNC_KEY, JSON.stringify(c)).catch(() => {});
    else AsyncStorage.removeItem(SYNC_KEY).catch(() => {});
  };

  const fail = (e) => {
    setStatus('error');
    setErr((e && e.code) || 'server');
  };

  // Envoie les données de cet appareil.
  const push = async (c, local) => {
    await writeGist(c.token, c.gist, local);
    save({ ...c, base: local.u || 0, at: Date.now() });
  };
  // Prend les données de l'autre appareil. Le profil d'ami n'y est pas toujours (un appareil resté sur l'ancienne version l'ignore) :
  // on garde alors le nôtre, et on renvoie le tout, daté juste après.
  const pull = async (c, remote, chosen) => {
    const n = normalize(remote), k = chosen ? chosen(n, sRef.current) : carry(n, sRef.current);
    const m = k === n ? n : { ...k, u: Math.max(Date.now(), (remote.u || 0) + 1) };
    replace(m, true);
    save({ ...c, base: remote.u || 0, at: Date.now() });
    if (m !== n) await push(cfgRef.current, m);
  };

  const sync = useCallback(async () => {
    const c = cfgRef.current;
    const local = sRef.current;
    if (!c || !c.gist || !local || busy.current || conflict) return;
    busy.current = true;
    setStatus('busy');
    try {
      const remote = await readGist(c.token, c.gist);
      const lu = local.u || 0, ru = remote.u || 0, base = c.base || 0;
      if (lu === ru) save({ ...c, base: lu, at: Date.now() });
      else if (lu > base && ru > base) setConflict(remote);
      else if (ru > base) await pull(c, remote);
      else await push(c, local);
      setStatus('idle');
      setErr('');
    } catch (e) {
      // Le Gist a été supprimé : on en recrée un avec les données de cet appareil.
      if (e && e.code === 'missing') {
        try {
          const first = { ...local, u: local.u || Date.now() };
          const gist = await createGist(c.token, first);
          save({ ...c, gist, base: first.u, at: Date.now() });
          setStatus('idle');
          setErr('');
        } catch (e2) { fail(e2); }
      } else if (e && e.code === 'broken') {
        // Le fichier en ligne est illisible : on le répare avec les données de cet appareil.
        try { await push(c, local); setStatus('idle'); setErr(''); } catch (e2) { fail(e2); }
      } else fail(e);
    } finally {
      busy.current = false;
      setChecked(true);
    }
  }, [conflict]);

  // Première connexion de cet appareil avec une clé.
  const connect = async (token) => {
    token = tokenFrom(token);
    if (!token) return;
    busy.current = true;
    setStatus('busy');
    setErr('');
    try {
      const local = sRef.current;
      const id = await findGist(token);
      if (id) {
        // Un autre appareil synchronise déjà : base 0, donc on demande quoi garder
        // si cet appareil a déjà des données à lui.
        const c = { token, gist: id, base: 0, at: 0 };
        save(c);
        const remote = await readGist(token, id);
        if (hasData(local) || twoAccounts(local, remote)) setConflict(remote);
        else await pull(c, remote);
      } else {
        const first = { ...local, u: local.u || Date.now() };
        const gist = await createGist(token, first);
        save({ token, gist, base: first.u, at: Date.now() });
      }
      setStatus('idle');
    } catch (e) {
      fail(e);
      if (e && e.code === 'token') save(null);
    } finally {
      busy.current = false;
    }
  };

  // Choix après un conflit : 'here' garde cet appareil, 'there' prend l'autre.
  const resolve = async (which) => {
    const remote = conflict;
    const c = cfgRef.current;
    setConflict(null);
    if (!remote || !c) return;
    busy.current = true;
    setStatus('busy');
    try {
      // Si chaque côté a son profil d'ami, celui des données choisies reste ; l'autre sera supprimé en ligne.
      let lost = null;
      const pick = (keep, drop) => { const r = settle(keep, drop); lost = r.lost; return r.data; };
      if (which === 'there') await pull(c, remote, pick).finally(() => { if (lost && onLost) onLost(lost); });
      else {
        // On date la version gardée après celle de l'autre appareil, pour qu'elle passe devant.
        const local = { ...pick(sRef.current, remote), u: Math.max(Date.now(), (remote.u || 0) + 1) };
        replace(local, true);
        if (lost && onLost) onLost(lost);
        await push(c, local);
      }
      setStatus('idle');
      setErr('');
    } catch (e) {
      fail(e);
    } finally {
      busy.current = false;
    }
  };

  // Ouvert avec un lien de synchro : on connecte cet appareil (s'il ne l'est pas déjà).
  useEffect(() => {
    if (!ready || !S) return;
    const tok = linkTok.current;
    linkTok.current = null;
    if (cfgRef.current) return; // (la vérification part toute seule, plus bas)
    if (tok) connect(tok).finally(() => setChecked(true)); else setChecked(true);
  }, [ready, !!S]);

  const disconnect = () => { setConflict(null); setStatus('idle'); setErr(''); save(null); };

  // Au démarrage, au retour sur l'app et régulièrement : on regarde l'autre appareil.
  const on = !!(cfg && cfg.gist);
  useEffect(() => {
    if (!on || !S) return;
    sync();
    const id = setInterval(sync, EVERY);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') sync(); });
    const vis = () => { if (document.visibilityState === 'visible') sync(); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      sub && sub.remove && sub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', vis);
    };
  }, [on, !!S, sync]);

  // Après une modification sur cet appareil : on envoie quelques secondes plus tard.
  const u = S && S.u;
  useEffect(() => {
    if (!on || !u || u <= ((cfgRef.current && cfgRef.current.base) || 0)) return;
    const id = setTimeout(sync, AFTER_EDIT);
    return () => clearTimeout(id);
  }, [on, u, sync]);

  return {
    ready,
    on,
    status,
    err,
    at: cfg && cfg.at,
    base: (cfg && cfg.base) || 0, // S.u de la dernière version échangée : la même que S.u, les deux côtés sont pareils
    link: cfg && cfg.token ? syncLink(siteBase(), cfg.token) : null, // pour « Ajouter un appareil »
    conflict,
    two: !!conflict && twoAccounts(S, conflict), // chaque côté a son profil d'ami : celui qu'on ne garde pas sera supprimé
    checked,
    connect,
    sync,
    resolve,
    disconnect,
  };
}
