// App e piste restano disponibili senza rete; dello sfondo della mappa si tiene ciò che si è già visto.
const CACHE = 'ski-v1', SFONDO = 'ski-sfondo', MAX = 1500;
const PISTE = ['aprica', 'bobbio', 'bormio', 'borno', 'campiglio', 'cervinia', 'chamois', 'colere', 'courmayeur', 'domobianca', 'foppolo', 'lathuile', 'livigno', 'lizzola', 'madesimo', 'maniva', 'mera', 'montepora', 'monterosa', 'paganella', 'piazzatorre', 'pila', 'presolana', 'santacaterina', 'spiazzi', 'tonale', 'valmalenco', 'vialattea'];
const FILES = ['./', 'index.html', 'style.css', 'logica.js', 'dati.js', 'zone.js', 'gite.js', 'app.js', ...['barlow-latin-400', 'barlow-latin-600', 'barlow-condensed-latin-600', 'barlow-condensed-latin-700'].map(f => `font/${f}-normal.woff2`), 'lib/leaflet.js', 'lib/leaflet.css', 'manifest.webmanifest', 'icon.svg', 'icona-192.png', 'icona-512.png', ...PISTE.flatMap(p => [`piste/${p}.json`, `vedute/${p}.webp`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ski-') && x !== CACHE && x !== SFONDO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
let messi = 0;
const sfondo = async req => {
  const c = await caches.open(SFONDO), gia = await c.match(req);
  const nuovo = fetch(req).then(async r => {
    if (r.ok) { await c.put(req, r.clone()); if (++messi % 100 === 0) { const k = await c.keys(); await Promise.all(k.slice(0, Math.max(0, k.length - MAX)).map(x => c.delete(x))); } }
    return r;
  });
  if (!gia) return nuovo;
  nuovo.catch(() => {});
  return gia;
};
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.hostname === 'tile.openstreetmap.org') return e.respondWith(sfondo(e.request));
  if (u.origin !== location.origin) return;
  // Prima la rete, ma in montagna può essere lentissima: dopo 3 secondi va bene la copia salvata.
  const rete = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); } return r; });
  const salvata = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(Promise.race([rete, new Promise(ok => setTimeout(ok, 3000)).then(salvata).then(r => r || rete)]).catch(() => salvata().then(r => r || Response.error())));
});
