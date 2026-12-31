// Le crochet de la liste d'amis : il suit le profil (identite.js), garde la dernière liste connue et parle à Firebase (nuage.js).
//
// Ce que l'appareil retient est à part (newday.amis), jamais dans les données de l'app : la synchro n'y verrait que de faux
// changements. L = { id, step, nom, code, sent (le chat envoyé en dernier d'ici), amis, recues, envoyees, at (liste lue),
// seen (demandes lues), link (un code reçu par un lien), lost (les comptes qu'un conflit a laissés de côté) }.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { growthOf } from '../bonsai/growth';
import { calm } from '../cat/lazy3d';
import { cloudHere, eraseLost, getCloud } from './charge';
import { codeFrom } from './code';
import { accountOf, dropAccount, inSync, newAccount, setAccount, stepOf } from './identite';
import { chatDe, cleanNom, sameChat } from './profil';

export const AMIS_KEY = 'newday.amis';
export const AMIS_WEB = Platform.OS === 'web'; // (sur iOS et Android natifs, pas encore essayé : la carte reste cachée)
const EVERY = 5 * 60 * 1000; // la liste se relit au plus toutes les cinq minutes
const SETTLE = 10000; // le chat part dix secondes après le dernier changement
const START = 2500; // au lancement, on laisse d'abord l'app s'ouvrir
const fill = (a) => crypto.getRandomValues(a);
const list = (x) => (Array.isArray(x) ? x.filter((o) => o && typeof o === 'object') : []);
const readL = (v) => { let o = null; try { o = JSON.parse(v); } catch (e) {} o = o && typeof o === 'object' ? o : {}; return { ...o, amis: list(o.amis), recues: list(o.recues), envoyees: list(o.envoyees), lost: list(o.lost) }; };
const EMPTY = { ...readL(null), id: undefined, step: '', nom: undefined, code: undefined, sent: undefined, at: 0, seen: 0, link: undefined };

// Le lien d'un ami (#ami=CODE) : lu, puis effacé de l'adresse, comme #sync=. Il ne fait que remplir le champ.
function takeLink() {
  if (!AMIS_WEB || typeof location === 'undefined' || !/#ami=/i.test(location.hash)) return '';
  const c = codeFrom(location.hash);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return c;
}

export function useAmis(S, update, sync, off) {
  const on = AMIS_WEB && !off && !!S;
  const [L, setLState] = useState(null), l = useRef(null); // (null : pas encore lu)
  const setL = useCallback((x) => { const n = { ...l.current, ...(typeof x === 'function' ? x(l.current) : x) }; l.current = n; setLState(n); AsyncStorage.setItem(AMIS_KEY, JSON.stringify(n)).catch(() => {}); }, []);
  const [busy, setBusy] = useState(''); // l'échange en cours, demandé par la personne
  const [err, setErr] = useState(''); // offline, limit, server : le dernier échange a raté
  const [state, setState] = useState(''); // '' (pas encore connecté), ok, absent (le compte n'existe pas, ou pas encore)
  const [tick, setTick] = useState(0); // la connexion revient, ou on revient sur l'app : ce qui avait raté repart
  const [link, setLink] = useState(() => (off ? '' : takeLink())); // un code arrivé par un lien, à montrer
  const [open, setOpen] = useState(false); // la page Amis est à l'écran
  const now = useRef({}); now.current = { S, sync, open };
  const working = useRef(false), again = useRef(false), acting = useRef(false);

  useEffect(() => { if (off || !AMIS_WEB) return; AsyncStorage.getItem(AMIS_KEY).catch(() => null).then((v) => { l.current = readL(v); setLState(l.current); }); }, []);
  useEffect(() => {
    if (off || !AMIS_WEB) return undefined;
    const back = () => { if (document.visibilityState !== 'hidden') { setState((x) => (x === 'absent' ? '' : x)); setTick((n) => n + 1); } }, hash = () => { const c = takeLink(); if (c) setLink(c); };
    window.addEventListener('online', back); document.addEventListener('visibilitychange', back); window.addEventListener('hashchange', hash);
    return () => { window.removeEventListener('online', back); document.removeEventListener('visibilitychange', back); window.removeEventListener('hashchange', hash); };
  }, []);

  const ready = on && !!L, acc = ready ? accountOf(S) : null, id = acc ? acc.id : '';
  const step = ready ? stepOf(S, L, sync, Date.now()) : 'none';
  const mine = ready && !!acc && L.id === id; // ce que l'appareil retient est bien à ce profil
  const chat = useMemo(() => (ready && (acc || open) ? chatDe(S, growthOf(S).st) : null), [ready, S, id, open]);

  const fail = (e) => { const k = (e && e.kind) || 'server'; if (k === 'absent') setState('absent'); setErr(k === 'absent' ? '' : k === 'denied' ? 'server' : k); };
  // Relire : full, toute la page ; sinon, seulement les demandes reçues.
  const read = async (full) => {
    const c = await getCloud(), who = l.current.id;
    if (!full) { const recues = await c.received(); if (l.current.id === who) { const known = new Set(l.current.amis.map((a) => a.uid)); setL({ recues: recues.filter((d) => !known.has(d.de)), seen: Date.now() }); } return; }
    const p = await c.all(); if (l.current.id !== who) return;
    setL({ nom: p.moi.nom, code: p.moi.code, amis: p.amis, recues: p.recues, envoyees: p.envoyees, at: Date.now(), seen: Date.now() });
  };

  // ---------- Le profil : créer, se connecter, supprimer (voir stepOf) ----------
  useEffect(() => {
    if (!ready || step === 'none') return undefined;
    if (working.current) { again.current = true; return undefined; } // (l'étape d'avant finit d'abord)
    if (step === 'forget') { setL({ ...EMPTY, lost: l.current.lost }); setState(''); return undefined; }
    if (step === 'account') { const a = newAccount(fill); setL({ ...EMPTY, lost: l.current.lost, link: l.current.link, nom: l.current.nom, step: 'create', id: a.id }); update((s) => setAccount(s, a)); return undefined; }
    if (step === 'wait') return undefined;
    // Un autre profil que celui qu'on retenait : la liste d'avant n'est pas la sienne.
    if (step === 'join' && !mine) { setL({ ...EMPTY, lost: l.current.lost, link: l.current.link, id }); setState(''); return undefined; }
    if (step === 'join' && state) return undefined;
    let dead = false; const quick = step !== 'join' || now.current.open;
    const go = async () => {
      if (!quick) await calm(); if (dead || working.current) return;
      working.current = true;
      try {
        const c = await getCloud();
        if (step === 'erase') { await c.erase(acc); update((s) => dropAccount(s, id)); setL({ ...EMPTY, lost: l.current.lost }); setState(''); setErr(''); return; }
        await c.enter(acc, step === 'create');
        if (step === 'create') { const mineNow = chatDe(now.current.S, growthOf(now.current.S).st), p = await c.create({ nom: l.current.nom, chat: mineNow }); setL({ step: '', nom: p.nom, code: p.code, sent: p.chat || null, at: Date.now(), seen: Date.now() }); }
        else await read(now.current.open || !l.current.code);
        if (l.current.id === id) { setState('ok'); setErr(''); }
      } catch (e) { if (l.current.id === id || step === 'erase') fail(e); } finally { working.current = false; setBusy(''); if (again.current) { again.current = false; setTick((n) => n + 1); } }
    };
    const wait = setTimeout(go, quick ? 0 : START); return () => { dead = true; clearTimeout(wait); };
  }, [ready, step, id, mine, state, tick, open]);

  // Créer attend la synchro : on la presse un peu (une fois par changement : si elle échoue, elle dit pourquoi).
  useEffect(() => { if (step === 'wait' && sync.on && sync.checked && sync.status === 'idle' && !sync.err && !sync.conflict) sync.sync(); }, [step, sync.status, sync.checked, S && S.u]);

  // ---------- Relire, et envoyer mon chat ----------
  useEffect(() => {
    if (state !== 'ok' || !mine) return;
    const t = Date.now(), full = open && t - (L.at || 0) > EVERY; if (!full && t - (L.seen || 0) <= EVERY) return;
    read(full).then(() => setErr(''), fail);
  }, [state, mine, open, tick]);
  // Un appareil en retard n'envoie rien : seulement quand la synchro vient de réussir, et que les deux côtés sont pareils.
  const fresh = ready && inSync(sync, S, Date.now()), want = mine && state === 'ok' && fresh && !L.step && !!chat && !(L.sent && sameChat(chat, L.sent));
  useEffect(() => {
    if (!want) return undefined;
    const go = setTimeout(async () => {
      try {
        const c = await getCloud();
        // La première fois, cet appareil ne sait pas ce qui est en ligne : l'autre a peut-être déjà envoyé le même.
        if (!l.current.sent) { const p = await c.mine(); if (p && sameChat(p.chat, chat)) { setL({ sent: chat }); return; } }
        await c.update({ chat }); setL({ sent: chat });
      } catch (e) { if (e.kind === 'absent') fail(e); } // (sans internet : la prochaine fois)
    }, SETTLE);
    return () => clearTimeout(go);
  }, [want, chat && JSON.stringify(chat), tick]);

  // Les profils laissés de côté par un conflit de synchro : supprimés en ligne, dès que possible.
  const lost = ready ? L.lost[0] : null;
  useEffect(() => { if (lost) eraseLost(lost).then(() => setL((x) => ({ lost: x.lost.filter((a) => a.id !== lost.id) })), () => {}); }, [lost && lost.id, tick]);
  const lose = (a) => { if (l.current) setL((x) => ({ lost: [...x.lost.filter((y) => y.id !== a.id), a] })); };

  // ---------- Les gestes de la page ----------
  const act = async (name, fn) => {
    if (acting.current) return null; acting.current = true; setBusy(name); setErr(''); // (un double appui n'envoie qu'une fois)
    try { const c = await getCloud(); await c.enter(accountOf(now.current.S)); return await fn(c); } catch (e) { fail(e); return null; } finally { acting.current = false; setBusy(''); }
  };
  const api = {
    create: (nom) => { setErr(''); setState(''); setL({ step: 'create', nom: cleanNom(nom), id: id || undefined }); },
    giveUp: () => setL({ step: '' }),
    retry: () => { setErr(''); setState(''); setTick((n) => n + 1); },
    // (« Réessayer » pendant l'attente : la synchro aussi)
    retryAll: () => { setErr(''); if (sync.on && !sync.conflict) sync.sync(); setTick((n) => n + 1); },
    refresh: () => act('refresh', () => read(true)),
    ask: (code) => act('ask', async (c) => { const r = await c.ask(code, { nom: l.current.nom, chat }); if (r.r === 'sent' || r.r === 'friends') await read(true).catch(() => {}); return r; }),
    accept: (d) => act('accept:' + d.de, async (c) => { const r = await c.accept(d.de); if (r === 'ok') setL((x) => ({ recues: x.recues.filter((y) => y.de !== d.de), amis: x.amis.some((a) => a.uid === d.de) ? x.amis : [...x.amis, { uid: d.de, nom: d.nom, chat: d.chat }] })); else if (r === 'gone') setL((x) => ({ recues: x.recues.filter((y) => y.de !== d.de) })); return r; }),
    refuse: (d) => act('refuse:' + d.de, async (c) => { await c.unask(d.de, d.vers); setL((x) => ({ recues: x.recues.filter((y) => y.de !== d.de) })); return 'ok'; }),
    cancel: (d) => act('cancel:' + d.vers, async (c) => { await c.unask(d.de, d.vers); setL((x) => ({ envoyees: x.envoyees.filter((y) => y.vers !== d.vers) })); return 'ok'; }),
    remove: (uid) => act('remove', async (c) => { await c.unfriend(uid); setL((x) => ({ amis: x.amis.filter((a) => a.uid !== uid) })); return 'ok'; }),
    rename: (nom) => act('rename', async (c) => { const n = cleanNom(nom); await c.update({ nom: n }); setL({ nom: n }); return 'ok'; }),
    recode: () => act('recode', async (c) => { const code = await c.recode(); setL({ code }); return 'ok'; }),
    erase: () => { setErr(''); setBusy('erase'); setL({ step: 'erase' }); },
    keepLink: (code) => { setLink(''); setL({ link: code }); },
    setLink,
    setOpen,
  };
  const has = ready && !!acc;
  return {
    ...api, on: ready, open, has, busy, err, link, lose,
    // new : pas de profil ; wait : la synchro d'abord ; making : il se crée ; erasing ; absent : introuvable en ligne ; join : on se connecte ; ok.
    phase: !ready ? 'new' : step === 'erase' ? 'erasing' : L.step === 'create' ? (step === 'wait' ? 'wait' : 'making') : !has ? 'new' : state === 'absent' ? 'absent' : mine && (state === 'ok' || L.code) ? 'ok' : 'join',
    syncStuck: step !== 'wait' ? '' : sync.conflict ? 'conflict' : sync.err ? 'error' : '',
    nom: (mine && L.nom) || (ready && L.step === 'create' ? L.nom : '') || '', code: (mine && L.code) || '', chat, at: (mine && L.at) || 0, kept: (ready && L.link) || '',
    amis: mine ? L.amis : [], recues: mine ? L.recues : [], envoyees: mine ? L.envoyees : [],
  };
}
