// La météo, partagée par l'écran Jour, la fenêtre du chat et les Réglages : ce qui est gardé sur l'appareil, et quand on redemande.
// L'app ne l'attend jamais : le dernier résultat sert tout de suite, et une panne ne se voit pas. Les règles : meteo.js.
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLang } from '../i18n';
import { askUrl, cityUrl, dueAt, KEY, placeOf, readCities, readKept, readNow, skyOf } from './meteo';

let st = { place: null, last: null, tried: 0, ready: false }, asking = null, timer = null; const ears = new Set();
const put = (o) => { st = { ...st, ...o }; ears.forEach((f) => f(st)); };
const save = () => (st.place ? AsyncStorage.setItem(KEY, JSON.stringify({ place: st.place, last: st.last })) : AsyncStorage.removeItem(KEY)).catch(() => {});
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
// Une demande, abandonnée au bout de 8 secondes. Rien de la personne n'y figure : deux nombres arrondis, et c'est tout.
async function get(url) {
  const c = typeof AbortController === 'undefined' ? null : new AbortController(), id = setTimeout(() => c && c.abort(), 8000);
  try { const r = await fetch(url, { signal: c ? c.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(id); }
}
async function ask() {
  const p = st.place; if (asking === p || !dueAt(st, Date.now())) return;
  asking = p; const last = readNow(await get(askUrl(p)), Date.now());
  if (asking === p) asking = null; if (st.place !== p) return; // (on a changé d'endroit entre-temps)
  put(last ? { last, tried: 0 } : { tried: Date.now() }); if (last) save();
}
const awake = () => (Platform.OS !== 'web' ? AppState.currentState === 'active' : typeof document === 'undefined' || !document.hidden);
const tick = () => { if (awake()) { ask(); ears.forEach((f) => f(st)); } }; // (la nuit tombe aussi quand l'écran reste ouvert)
let loaded = null;
const load = () => loaded || (loaded = AsyncStorage.getItem(KEY).then((v) => readKept(v), () => readKept(null)).then((k) => { put({ ...k, ready: true }); ask(); }));

// Les gestes : choisir un endroit, prendre sa position (c'est là que le téléphone demande l'autorisation), chercher une ville, couper.
export function setPlace(p) { const q = p && placeOf(p.lat, p.lon, p.n); put({ place: q, last: null, tried: 0 }); save(); if (q) ask(); }
export const canLocate = () => Platform.OS === 'web' && typeof navigator !== 'undefined' && !!navigator.geolocation;
// 'ok', 'no' (refusé) ou 'fail' (introuvable, trop long)
export const locate = () => new Promise((ok) => {
  if (!canLocate()) { ok('fail'); return; }
  navigator.geolocation.getCurrentPosition(({ coords }) => { const p = placeOf(coords.latitude, coords.longitude); if (p) setPlace(p); ok(p ? 'ok' : 'fail'); }, (e) => ok(e && e.code === 1 ? 'no' : 'fail'), { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 });
});
export async function cities(q) { const r = await get(cityUrl(q, getLang())); return r ? readCities(r) : null; } // null : pas de réponse

export function useMeteo() {
  const [, redraw] = useState(0);
  useEffect(() => {
    const f = () => redraw((n) => n + 1); ears.add(f); load(); tick();
    if (!timer) timer = setInterval(tick, 60000);
    const sub = AppState.addEventListener('change', tick); if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', online);
    return () => { ears.delete(f); sub.remove(); if (!ears.size) { clearInterval(timer); timer = null; if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('online', online); } };
  }, []);
  const now = Date.now();
  return { ready: st.ready, place: st.place, last: st.last, code: st.last ? st.last.c : null, zone: zone(), now, ...skyOf(st, now, zone()) };
}
const online = () => { st = { ...st, tried: 0 }; tick(); };
