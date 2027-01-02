// Permet d'ouvrir Newday sans internet.
// La page est toujours redemandée en ligne d'abord (pour avoir la dernière version),
// et on garde une copie pour les moments sans réseau.
const CACHE = 'newday-v1';
// Les morceaux qu'un fichier de code ne charge que plus tard (la pièce en volume) : il les nomme.
const partsOf = async (c, u) => [...new Set((await (await c.match(u)).text()).match(/\/Newday\/_expo\/static\/js\/web\/[\w-]+\.js/g) || [])];
// Un dossier d'images et sa liste : ce qui manque entre dans la réserve ; une fois toute la liste à l'abri, ce qui n'y est plus s'en va.
const garde = async (c, at, drop = () => true) => {
  const list = await (await fetch(at + 'liste.json', { cache: 'no-cache' })).json(), keep = new Set(list.map((f) => at + f));
  for (const u of keep) if (!(await c.match(u))) await c.add(u);
  for (const r of await c.keys()) { const { pathname, search } = new URL(r.url); if (pathname.startsWith(at) && !keep.has(pathname + search) && drop(pathname)) await c.delete(r); }
};
// Les forêts, les matières et les polices du design « Univers » (les lettres rares, gardées quand elles ont servi, restent).
const univers = (c) => garde(c, '/Newday/univers/', (p) => !/-ext-/.test(p)).catch(() => {});
self.addEventListener('install', (e) => {
  // On garde tout de suite la page et le code de l'app (lu dans la page).
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(['/Newday/', '/Newday/manifest.webmanifest', '/Newday/icon-192.png']);
    const html = await (await c.match('/Newday/')).text();
    const now = new Set([...html.matchAll(/src="(\/Newday\/_expo\/[^"]+)"/g)].map((m) => m[1]));
    // (un morceau peut en nommer d'autres ; la pièce en images, pour les rares appareils sans carte graphique, et les échanges de la
    // liste d'amis, pour qui a créé son profil, ne sont gardés que s'ils servent)
    for (const u of now) if (!u.includes('/RoomFlat-') && !u.includes('/nuage-')) { if (!(await c.match(u))) await c.add(u); for (const p of await partsOf(c, u)) now.add(p); }
    // Le code des anciennes versions s'en va, sauf celui de la précédente : une page encore ouverte peut s'en servir.
    const code = (await c.keys()).map((r) => new URL(r.url).pathname).filter((p) => p.includes('/_expo/') && !now.has(p));
    const prev = code.filter((p) => p.includes('/index-')).pop(), keep = new Set(prev ? [prev] : []);
    for (const u of keep) if (await c.match(u)) for (const p of await partsOf(c, u)) keep.add(p);
    for (const p of code) if (!keep.has(p)) await c.delete(p);
    await univers(c); // (sans elles, l'app s'ouvre quand même : un échec n'empêche rien)
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// L'app est ouverte et au calme : on garde aussi les vignettes des meubles et les paysages, un par un. Un paysage repeint a une
// autre adresse (?v=…, src/cat/lands.web.js) : une fois toute la nouvelle liste à l'abri, les images qui n'y sont plus s'en vont.
self.addEventListener('message', (e) => {
  if (e.data === 'univers') e.waitUntil(caches.open(CACHE).then(univers));
  if (e.data === 'pieces') e.waitUntil(caches.open(CACHE).then((c) => garde(c, '/Newday/pieces/')).catch(() => {}));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin + '/Newday/')) return;
  // Les fichiers de l'app ont un nom unique à chaque version : la copie suffit.
  if (req.url.includes('/_expo/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Les vignettes : la copie tout de suite, remise à jour derrière. Les paysages (et le design « Univers ») : la copie suffit, leur adresse change avec eux
  // (une page restée ouverte garde ainsi l'image qui va avec son découpage).
  if (/\/Newday\/(pieces|univers)\//.test(req.url)) {
    const load = () => fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    });
    const fresh = /\/(land|plan)-|\/univers\//.test(req.url) ? null : load();
    e.respondWith(caches.match(req).then((hit) => hit || fresh || load()));
    if (fresh) e.waitUntil(fresh.catch(() => {}));
    return;
  }
  // Le reste : d'abord en ligne, sinon la copie.
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit || caches.match('/Newday/'))));
});
// Rappel envoyé par le relais Newday (Web Push), même quand la page est fermée.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Newday', {
    body: d.body || '',
    tag: 'newday-' + (d.id || 'push'),
    icon: '/Newday/icon-192.png',
    badge: '/Newday/icon-192.png',
    data: { url: '/Newday/' },
  }));
});
// Toucher un rappel ouvre Newday (ou revient sur la fenêtre déjà ouverte).
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.startsWith(self.location.origin + '/Newday/'));
    if (open) return open.focus();
    return self.clients.openWindow('/Newday/');
  }));
});
