// Newday sans internet (public/sw.js) : ce que la réserve garde, et ce qu'elle jette. Une réserve et un réseau pour de faux.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), SITE = 'https://olfins.github.io', AT = '/Newday/pieces/';
// files : ce que le serveur envoie, par nom de fichier (null : pas d'internet) ; kept : ce qui est déjà dans la réserve.
function world({ files, kept, stores = ['newday-v1'] }) {
  const urlOf = (r) => new URL(typeof r === 'string' ? r : r.url, SITE).href, store = new Map(Object.entries(kept).map(([k, v]) => [urlOf(k), v])), on = {}, asked = [];
  const fetch = async (r, o = {}) => { const { pathname, search } = new URL(urlOf(r)); asked.push({ url: pathname + search, cache: o.cache }); if (!files) throw new TypeError('hors ligne'); const body = files[pathname.replace(AT, '')]; return new Response(body ?? 'absent', { status: body == null ? 404 : 200 }); };
  const cache = {
    match: async (r) => (store.has(urlOf(r)) ? new Response(store.get(urlOf(r))) : undefined), put: async (r, res) => { store.set(urlOf(r), await res.text()); },
    add: async (r) => { const res = await fetch(r); if (!res.ok) throw new TypeError('absent'); await cache.put(r, res); }, keys: async () => [...store.keys()].map((url) => ({ url })), delete: async (r) => store.delete(urlOf(r)),
  };
  const self = { addEventListener: (k, f) => { on[k] = f; }, location: { origin: SITE }, clients: { claim: async () => {} }, registration: {} }, names = new Set(stores);
  vm.runInNewContext(code, { self, caches: { open: async () => cache, match: cache.match, keys: async () => [...names], delete: async (k) => names.delete(k) }, fetch, URL, Response });
  const send = async (kind, e) => { const waits = []; let answer; on[kind]({ ...e, waitUntil: (p) => waits.push(p), respondWith: (p) => { answer = p; } }); const r = answer && await (await answer).text(); await Promise.all(waits); return r; };
  return { asked, send, names, list: () => [...store.keys()].map((u) => u.replace(SITE, '')).sort(), read: (u) => store.get(urlOf(u)) };
}
const OLD = { '/Newday/': 'la page', '/Newday/_expo/static/js/web/index-1.js': 'le code', [AT + 'sofa-velours.webp']: 'un canapé', [AT + 'plan-jardin.webp']: 'le vieux jardin', [AT + 'plan-jardin.webp?v=vieux']: 'un autre vieux jardin' };
const FILES = { 'liste.json': JSON.stringify(['sofa-velours.webp', 'plan-jardin.webp?v=neuf']), 'sofa-velours.webp': 'un canapé', 'plan-jardin.webp': 'le nouveau jardin' };

test('un paysage repeint : la nouvelle image entre dans la réserve, les anciennes en sortent, le reste ne bouge pas', async () => {
  const w = world({ files: FILES, kept: OLD }); await w.send('message', { data: 'pieces' });
  assert.deepEqual(w.list(), ['/Newday/', '/Newday/_expo/static/js/web/index-1.js', AT + 'plan-jardin.webp?v=neuf', AT + 'sofa-velours.webp']);
  assert.equal(w.read(AT + 'plan-jardin.webp?v=neuf'), 'le nouveau jardin'); assert.ok(!w.asked.some((a) => a.url.includes('sofa')), 'ce qui est déjà là n’est pas repris');
});

test('la liste est redemandée au serveur, jamais prise dans la mémoire du navigateur : une vieille liste jetterait les nouvelles images', async () => {
  const w = world({ files: FILES, kept: OLD }); await w.send('message', { data: 'pieces' });
  assert.deepEqual(w.asked[0], { url: AT + 'liste.json', cache: 'no-cache' });
});

test('sans internet, ou s’il manque une image, rien n’est jeté', async () => {
  const cut = world({ files: null, kept: OLD }); await cut.send('message', { data: 'pieces' }); assert.deepEqual(cut.list(), Object.keys(OLD).sort());
  const { 'plan-jardin.webp': gone, ...rest } = FILES, w = world({ files: rest, kept: OLD }); await w.send('message', { data: 'pieces' }); assert.ok(gone && w.list().includes(AT + 'plan-jardin.webp'));
});

test('la nouvelle page ne reçoit jamais l’ancienne image ; ensuite, la nouvelle se voit sans internet', async () => {
  const get = (f) => ({ request: { method: 'GET', url: SITE + AT + f } }), files = { ...FILES }, w = world({ files, kept: OLD });
  assert.equal(await w.send('fetch', get('plan-jardin.webp?v=neuf')), 'le nouveau jardin'); delete files['plan-jardin.webp'];
  assert.equal(await w.send('fetch', get('plan-jardin.webp?v=neuf')), 'le nouveau jardin');
});

test('un paysage gardé n’est jamais remplacé sous la même adresse (une page restée ouverte garde le sien) ; un meuble, lui, est remis à jour', async () => {
  const get = (f) => ({ request: { method: 'GET', url: SITE + AT + f } }), w = world({ files: { ...FILES, 'sofa-velours.webp': 'un canapé refait' }, kept: OLD });
  assert.equal(await w.send('fetch', get('plan-jardin.webp?v=vieux')), 'un autre vieux jardin'); assert.equal(w.read(AT + 'plan-jardin.webp?v=vieux'), 'un autre vieux jardin'); assert.deepEqual(w.asked, [], 'rien n’est redemandé');
  assert.equal(await w.send('fetch', get('sofa-velours.webp')), 'un canapé'); await new Promise((ok) => setTimeout(ok, 5)); assert.equal(w.read(AT + 'sofa-velours.webp'), 'un canapé refait'); assert.equal(w.asked.length, 1);
});

test('à la mise à jour, l’ancienne photo de la pièce s’en va avec les vieilles réserves ; celle de l’app reste', async () => {
  const w = world({ files: FILES, kept: OLD, stores: ['newday-v0', 'newday-v1', 'newday-piece'] }); await w.send('activate', {});
  assert.deepEqual([...w.names], ['newday-v1']); assert.deepEqual(w.list(), Object.keys(OLD).sort(), 'ce qui sert sans internet n’a pas bougé');
});
