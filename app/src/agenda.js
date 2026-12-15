// Abonnement à un agenda (Google, Outlook, iCloud) par son lien iCal secret.
// Le lien reste sur cet appareil (il donne accès à l'agenda) ; les événements lus vont dans
// les données comme un import .ics (14 jours, remplacés à chaque lecture), donc ils se
// synchronisent avec les autres appareils.
// Relu au démarrage et au retour sur l'app, au plus une fois par heure (src/calurl.js).
// Sur le site, Google, Outlook et iCloud refusent d'être lus par une page web : on passe par le\r
// relais Newday (src/relay.js), qui lit l'agenda et le renvoie sans rien garder.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseICS, mergeICS } from './ics';
import { calUrl, due } from './calurl';
import { today } from './dates';
import { viaRelay, relayErr } from './relay';

export const AGENDA_KEY = 'newday.agenda'; // { url, at, n }

async function readCal(url) {
  const via = Platform.OS === 'web' ? viaRelay(url) : url;
  let r;
  try { r = await fetch(via, { cache: 'no-store' }); }
  catch (e) { throw new Error('offline'); }
  if (!r.ok) {
    if (via !== url) throw new Error(relayErr(r.status));
    throw new Error(r.status === 404 || r.status === 401 || r.status === 403 ? 'gone' : 'server');
  }
  const txt = await r.text();
  if (!txt.includes('BEGIN:VCALENDAR')) throw new Error('notcal');
  return txt;
}

export function useAgenda(S, update) {
  const [cfg, setCfg] = useState(null); // { url, at, n } ou null
  const [status, setStatus] = useState('idle'); // idle | busy | error
  const [err, setErr] = useState('');
  const cfgRef = useRef(null);
  const busy = useRef(false);
  cfgRef.current = cfg;

  const save = (c) => {
    cfgRef.current = c;
    setCfg(c);
    if (c) AsyncStorage.setItem(AGENDA_KEY, JSON.stringify(c)).catch(() => {});
    else AsyncStorage.removeItem(AGENDA_KEY).catch(() => {});
  };

  const refresh = useCallback(async (url) => {
    const c = cfgRef.current;
    url = url || (c && c.url);
    if (!url || busy.current) return false;
    busy.current = true;
    setStatus('busy');
    setErr('');
    try {
      const found = parseICS(await readCal(url));
      const n = Object.values(found).reduce((a, v) => a + v.length, 0);
      update((s) => mergeICS(s, today(), found));
      save({ url, at: Date.now(), n });
      setStatus('idle');
      return true;
    } catch (e) {
      setStatus('error');
      setErr(e.message || 'server');
      return false;
    } finally {
      busy.current = false;
    }
  }, [update]);

  useEffect(() => {
    AsyncStorage.getItem(AGENDA_KEY)
      .then((v) => { try { const c = JSON.parse(v); if (c && c.url) setCfg(c); } catch (e) {} })
      .catch(() => {});
  }, []);

  // Au démarrage (une fois les données prêtes) et au retour sur l'app.
  const ready = !!S && !!cfg;
  useEffect(() => {
    if (!ready) return;
    const go = () => { const c = cfgRef.current; if (c && due(c.at, Date.now())) refresh(); };
    go();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') go(); });
    return () => sub && sub.remove && sub.remove();
  }, [ready, refresh]);

  // S'abonner : on lit tout de suite ; on ne garde le lien que si la lecture a marché.
  const subscribe = async (text) => {
    const url = calUrl(text);
    if (!url) { setStatus('error'); setErr('url'); return false; }
    return refresh(url);
  };

  // Se désabonner : on retire aussi les événements importés à venir.
  const unsubscribe = () => {
    save(null);
    setStatus('idle');
    setErr('');
    update((s) => mergeICS(s, today(), {}));
  };

  return { on: !!cfg, at: cfg && cfg.at, n: cfg && cfg.n, status, err, subscribe, unsubscribe, refresh: () => refresh() };
}
