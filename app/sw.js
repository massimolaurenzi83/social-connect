// Uso senza connessione. La versione la scrive la pubblicazione: a ogni nuova versione si riscarica tutto insieme.
const VERSIONE = '__VERSIONE__', DI_PROVA = VERSIONE.startsWith('__'), GUSCIO = 'sc-app-' + VERSIONE;
const FILE = ['./', 'css/app.css', 'font/archivo.woff2', 'icone/icona.svg', 'icone/icona-192.png', 'manifest.webmanifest', 'privacy.html',
  ...['main', 'argomenti', 'avvisi', 'blocco', 'commenti', 'contatti', 'dati', 'nativo', 'ordine', 'stato', 'testi', 'testo', 'video', 'viste'].map(n => `js/${n}.js`),
  ...['youtube', 'telegram', 'bluesky', 'mastodon', 'facebook', 'instagram', 'whatsapp', 'x', 'tiktok'].map(n => `loghi/${n}.svg`)];

self.addEventListener('install', e => e.waitUntil(caches.open(GUSCIO).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Toglie anche le copie del sito di prima.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== GUSCIO && /^(?:sc-app-|socialconnect-)/.test(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin !== location.origin) {
    // Foto delle notizie salvate: dalla rete, e senza rete dalla copia.
    if (r.destination === 'image') e.respondWith(fetch(r).catch(async () => (await (await caches.open('sc-foto')).match(r.url, { ignoreVary: true })) ?? Response.error()));
    return;
  }
  if (u.pathname.includes('/dati/')) return; // ai dati pensa l'app
  const copia = () => caches.open(GUSCIO).then(c => c.match(r.mode === 'navigate' && !u.pathname.endsWith('privacy.html') ? './' : r, { ignoreSearch: true }));
  e.respondWith(DI_PROVA ? fetch(r).catch(async () => (await copia()) ?? Response.error()) : copia().then(x => x ?? fetch(r)));
});
