// Relais Newday (Cloudflare Worker, sur le compte du propriétaire de l'app).
//
// GET  /ics?u=<lien>   lit un agenda iCal pour le site (Google, Outlook et iCloud refusent
//                      d'être lus directement par une page web). Rien n'est enregistré.
// GET  /push/key       clé publique des notifications.
// PUT  /push           { sub, list } : remplace les rappels à venir de cet appareil.
// POST /push/off       { endpoint } : oublie cet appareil.
// Toutes les minutes : envoie les rappels arrivés à l'heure, puis les efface.
import { send, okEndpoint } from './webpush.js';

const ORIGINS = ['https://olfins.github.io', 'http://localhost:8081'];
const MAX_ICS = 5 * 1024 * 1024; // un agenda fait rarement plus de quelques centaines de Ko
const MAX_LIST = 80; // l'app envoie au plus 60 rappels
const HORIZON = 62 * 24 * 3600000; // rappels d'examens : deux mois
const LATE = 3600000; // un rappel en retard de plus d'une heure n'est plus envoyé
const FORGET = 45 * 24 * 3600000; // un appareil muet depuis 45 jours est oublié
const SUBJECT = 'https://olfins.github.io/Newday/';

function cors(req) {
  const o = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const reply = (req, body, status = 200, type = 'application/json') =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': type, 'Cache-Control': 'no-store' } });

async function hash(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
const str = (v, n) => String(v == null ? '' : v).slice(0, n);

// --- Agenda ---
async function ics(req) {
  const u = new URL(req.url).searchParams.get('u') || '';
  let url;
  try { url = new URL(u.replace(/^webcal:\/\//i, 'https://')); } catch (e) { return reply(req, { err: 'url' }, 400); }
  if (url.protocol !== 'https:') return reply(req, { err: 'url' }, 400);
  let r;
  try { r = await fetch(url.toString(), { headers: { Accept: 'text/calendar, */*' }, redirect: 'follow', cf: { cacheTtl: 0 } }); }
  catch (e) { return reply(req, { err: 'server' }, 502); }
  if (r.status === 404 || r.status === 401 || r.status === 403 || r.status === 410) return reply(req, { err: 'gone' }, 404);
  if (!r.ok) return reply(req, { err: 'server' }, 502);
  if (Number(r.headers.get('Content-Length') || 0) > MAX_ICS) return reply(req, { err: 'notcal' }, 422);
  const txt = await r.text();
  if (txt.length > MAX_ICS || !txt.includes('BEGIN:VCALENDAR')) return reply(req, { err: 'notcal' }, 422);
  return reply(req, txt, 200, 'text/calendar; charset=utf-8');
}

// --- Rappels ---
async function save(req, env) {
  let o;
  try { o = await req.json(); } catch (e) { return reply(req, { err: 'json' }, 400); }
  const sub = o && o.sub;
  if (!sub || !okEndpoint(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return reply(req, { err: 'sub' }, 400);
  const id = await hash(sub.endpoint);
  const now = Date.now();
  const list = (Array.isArray(o.list) ? o.list : [])
    .filter((n) => n && Number.isFinite(n.at) && n.at > now - 60000 && n.at < now + HORIZON)
    .slice(0, MAX_LIST);
  const clean = { endpoint: sub.endpoint, keys: { p256dh: str(sub.keys.p256dh, 200), auth: str(sub.keys.auth, 100) } };
  await env.DB.batch([
    env.DB.prepare('INSERT INTO subs (id, sub, seen) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET sub = ?2, seen = ?3').bind(id, JSON.stringify(clean), now),
    env.DB.prepare('DELETE FROM rem WHERE sub = ?1').bind(id),
    // Tous les rappels en une requête (le plan gratuit limite le nombre de requêtes par appel).
    env.DB.prepare("INSERT OR REPLACE INTO rem (sub, id, at, title, body, urgent) SELECT ?1, json_extract(value, '$.id'), json_extract(value, '$.at'), json_extract(value, '$.title'), json_extract(value, '$.body'), json_extract(value, '$.urgent') FROM json_each(?2)")
      .bind(id, JSON.stringify(list.map((n) => ({ id: str(n.id, 120), at: Math.round(n.at), title: str(n.title, 120), body: str(n.body, 300), urgent: n.urgent ? 1 : 0 })))),
  ]);
  return reply(req, { ok: true, n: list.length });
}

async function forget(req, env) {
  let o;
  try { o = await req.json(); } catch (e) { return reply(req, { err: 'json' }, 400); }
  if (!o || !o.endpoint) return reply(req, { err: 'sub' }, 400);
  const id = await hash(o.endpoint);
  await env.DB.batch([env.DB.prepare('DELETE FROM rem WHERE sub = ?1').bind(id), env.DB.prepare('DELETE FROM subs WHERE id = ?1').bind(id)]);
  return reply(req, { ok: true });
}

async function tick(env) {
  const now = Date.now();
  const keys = { jwk: JSON.parse(env.VAPID_JWK), pub: env.VAPID_PUBLIC, subject: SUBJECT };
  const { results } = await env.DB.prepare(
    'SELECT rem.sub, rem.id, rem.at, rem.title, rem.body, rem.urgent, subs.sub AS s FROM rem JOIN subs ON subs.id = rem.sub WHERE rem.at <= ?1 ORDER BY rem.at LIMIT 40',
  ).bind(now + 20000).all();
  const dead = new Set();
  for (const r of results || []) {
    if (dead.has(r.sub) || r.at < now - LATE) continue;
    try {
      const st = await send(JSON.parse(r.s), { id: r.id, title: r.title, body: r.body, urgent: !!r.urgent }, keys);
      console.log('push', new URL(JSON.parse(r.s).endpoint).hostname, st); // code seulement, jamais le texte
      if (st === 404 || st === 410) dead.add(r.sub);
    } catch (e) { /* on efface quand même : pas de rappel en double plus tard */ }
  }
  // On efface ceux qu'on vient de traiter (le reste attend la minute suivante) et les trop vieux.
  const done = (results || []).map((r) => r.sub + '|' + r.id);
  const stmts = [
    env.DB.prepare("DELETE FROM rem WHERE sub || '|' || id IN (SELECT value FROM json_each(?1))").bind(JSON.stringify(done)),
    env.DB.prepare('DELETE FROM rem WHERE at < ?1').bind(now - LATE),
  ];
  dead.forEach((id) => {
    stmts.push(env.DB.prepare('DELETE FROM rem WHERE sub = ?1').bind(id), env.DB.prepare('DELETE FROM subs WHERE id = ?1').bind(id));
  });
  stmts.push(env.DB.prepare('DELETE FROM subs WHERE seen < ?1').bind(now - FORGET));
  await env.DB.batch(stmts);
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    if (req.method === 'GET' && pathname === '/ics') return ics(req);
    if (req.method === 'GET' && pathname === '/push/key') return reply(req, { key: env.VAPID_PUBLIC });
    if (req.method === 'PUT' && pathname === '/push') return save(req, env);
    if (req.method === 'POST' && pathname === '/push/off') return forget(req, env);
    if (pathname === '/') return reply(req, 'Relais Newday.', 200, 'text/plain; charset=utf-8');
    return reply(req, { err: 'not found' }, 404);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(tick(env));
  },
};
