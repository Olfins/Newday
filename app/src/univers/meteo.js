// La météo de l'écran Jour : des codes d'Open-Meteo aux sept scènes de la forêt, ce qu'on demande et quand, et l'heure du jour quand on ne
// sait rien. Module pur (l'heure et la réponse du service viennent de l'extérieur), testé dans scripts/univers.test.mjs.
// Rien n'est inventé : sans réponse récente, il n'y a ni température ni temps qu'il fait, seulement le jour ou la nuit.
export const SCENES = ['soleil', 'nuages', 'pluie', 'orage', 'neige', 'brouillard', 'nuit'];
export const KEY = 'newday.meteo'; // sur l'appareil seulement : ni dans S, ni dans la synchro, ni dans la sauvegarde, ni chez les amis
export const SOURCE = 'https://open-meteo.com/';
export const FRESH = 30 * 60000; // le dernier résultat suffit pendant une demi-heure
export const STALE = 3 * 3600000; // après trois heures, il ne compte plus
export const RETRY = 5 * 60000; // le service n'a pas répondu : on attend un peu avant d'insister

// Les codes du temps (WMO), comme Open-Meteo les documente : la scène, et le mot sous la date.
const W = {
  0: ['clair', 'ciel clair'], 1: ['clair', 'ciel presque clair'], 2: ['nuages', 'quelques nuages'], 3: ['nuages', 'ciel couvert'],
  45: ['brouillard', 'brouillard'], 48: ['brouillard', 'brouillard givrant'],
  51: ['pluie', 'bruine'], 53: ['pluie', 'bruine'], 55: ['pluie', 'bruine'], 56: ['pluie', 'bruine verglaçante'], 57: ['pluie', 'bruine verglaçante'],
  61: ['pluie', 'petite pluie'], 63: ['pluie', 'pluie'], 65: ['pluie', 'forte pluie'], 66: ['pluie', 'pluie verglaçante'], 67: ['pluie', 'pluie verglaçante'],
  71: ['neige', 'petite neige'], 73: ['neige', 'neige'], 75: ['neige', 'forte neige'], 77: ['neige', 'neige en grains'],
  80: ['pluie', 'averses'], 81: ['pluie', 'averses'], 82: ['pluie', 'fortes averses'], 85: ['neige', 'averses de neige'], 86: ['neige', 'averses de neige'],
  95: ['orage', 'orage'], 96: ['orage', 'orage et grêle'], 97: ['orage', 'fort orage'], 99: ['orage', 'orage et grêle'],
};
export const WORDS = [...new Set(Object.values(W).map((w) => w[1]))];
export const known = (code) => !!W[code];
export const sceneOf = (code, day) => { const s = W[code] ? W[code][0] : 'clair'; return s === 'clair' ? (day ? 'soleil' : 'nuit') : s; };
export const wordOf = (code) => (W[code] ? W[code][1] : null);

// La position, arrondie à 0,1 degré (environ 10 km) : c'est tout ce qui est envoyé, et tout ce qui est gardé.
export const near = (v) => Math.round(v * 10) / 10 + 0;
export const placeOf = (lat, lon, n) => (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat: near(lat), lon: near(lon), ...(n ? { n } : null) } : null);
export const askUrl = (p) => `https://api.open-meteo.com/v1/forecast?latitude=${near(p.lat)}&longitude=${near(p.lon)}&current=temperature_2m,weather_code,is_day`;
export const cityUrl = (q, lang) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=${lang}&format=json`;
// La réponse du service, vérifiée : { t : la température, c : le code, d : 1 le jour, 0 la nuit, at }. Autre chose : null.
export function readNow(json, at) {
  const c = json && json.current; if (!c || !Number.isFinite(c.temperature_2m) || !known(c.weather_code) || (c.is_day !== 0 && c.is_day !== 1)) return null;
  return { t: c.temperature_2m, c: c.weather_code, d: c.is_day, at };
}
export const readCities = (json) => ((json && Array.isArray(json.results) && json.results) || []).filter((x) => x && typeof x.name === 'string' && placeOf(x.latitude, x.longitude))
  .map((x) => ({ id: x.id, n: x.name, where: [x.admin1, x.country].filter((y) => y && y !== x.name).join(', '), lat: near(x.latitude), lon: near(x.longitude) }));

// Ce qui est gardé : { place, last }. Une réserve abîmée ne casse rien.
export function readKept(txt) {
  try { const o = JSON.parse(txt), p = o && o.place && placeOf(o.place.lat, o.place.lon, typeof o.place.n === 'string' ? o.place.n : ''), l = o && o.last;
    return { place: p || null, last: p && l && Number.isFinite(l.t) && known(l.c) && Number.isFinite(l.at) ? { t: l.t, c: l.c, d: l.d ? 1 : 0, at: l.at } : null };
  } catch (e) { return { place: null, last: null }; }
}
// (une horloge remise en arrière ne garde pas un vieux résultat pour toujours : un résultat « du futur » ne compte pas)
export const usable = (last, now) => !!last && now - last.at < STALE && last.at - now < RETRY;
export const dueAt = ({ place, last, tried = 0 }, now) => !!place && !(last && now - last.at < FRESH && last.at - now < RETRY) && !(tried && now >= tried && now - tried < RETRY);

// Fait-il jour ? La hauteur du soleil à cette date, à cet endroit ; sans position, à une latitude d'Europe (du bon côté de l'équateur),
// à l'heure du fuseau (offset : minutes de retard sur UTC, comme Date.getTimezoneOffset, sans l'heure d'été).
export function isDay(at, { lat = 47, lon = 0 } = {}) {
  const d = new Date(at), y0 = Date.UTC(d.getUTCFullYear(), 0, 1), n = (+d - y0) / 864e5, a = (2 * Math.PI * (n + 10)) / 365.25, dec = -0.4091 * Math.cos(a);
  const b = (2 * Math.PI * (n - 81)) / 365, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // (le soleil n'est pas toujours à l'heure : jusqu'à 16 minutes d'écart)
  const h = (d.getUTCHours() + d.getUTCMinutes() / 60 + (lon * 4 + eq) / 60 - 12) * 15 * (Math.PI / 180), L = lat * (Math.PI / 180);
  return Math.sin(L) * Math.sin(dec) + Math.cos(L) * Math.cos(dec) * Math.cos(h) > -0.0145;
}
// L'endroit qu'on suppose sans rien demander : d'après le fuseau de l'appareil (jamais envoyé, seulement pour savoir s'il fait nuit).
const SOUTH = /^(Australia|Antarctica|Pacific\/(Auckland|Fiji|Apia|Tongatapu|Noumea)|America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Buenos_Aires|Punta_Arenas|Campo_Grande|Cuiaba|Bahia)|Africa\/(Johannesburg|Harare|Maputo|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Blantyre|Luanda)|Indian\/(Mauritius|Reunion|Antananarivo))/;
export const isSouth = (place, zone = '') => (place ? place.lat < 0 : SOUTH.test(zone));
export const supposed = (at, zone = '') => { const y = new Date(at).getFullYear(), off = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset()); return { lat: isSouth(null, zone) ? -33 : 47, lon: -off / 4 }; };

// Ce que l'écran montre : { scene, night, temp, word } ; temp et word seulement s'ils sont vrais (sinon null).
export function skyOf({ place, last }, now, zone) {
  const ok = !!place && usable(last, now), day = ok && now - last.at < FRESH ? !!last.d : isDay(now, place || supposed(now, zone));
  if (!ok) return { scene: day ? 'soleil' : 'nuit', night: !day, temp: null, word: null };
  return { scene: sceneOf(last.c, day), night: !day, temp: Math.round(last.t) + 0, word: wordOf(last.c) };
}
// Le mouvement de la scène, et sa force (0 à 1) d'après le code : une bruine n'est pas un déluge.
export function fallOf(code) {
  const s = W[code] ? W[code][0] : null; if (s === 'orage') return { kind: 'pluie', force: code >= 97 ? 1 : 0.85 };
  if (s === 'pluie') return { kind: 'pluie', force: [65, 67, 82].includes(code) ? 1 : code < 60 || code === 61 || code === 80 ? 0.45 : 0.7 };
  if (s === 'neige') return { kind: 'neige', force: [75, 86].includes(code) ? 1 : code === 71 || code === 77 ? 0.5 : 0.75 };
  return null;
}
