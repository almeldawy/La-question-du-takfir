/* Service worker — La question du takfîr : lecture hors ligne.
   Tout le livre est téléchargé à la première visite. Ensuite, chaque page s'affiche depuis
   l'appareil et se met à jour en arrière-plan quand il y a du réseau.
   Nouveau fichier dans le site : l'ajouter à FILES et changer VERSION. */
const VERSION = '30f908a66d21';
const PREFIX = 'takfir-livre-';
const CACHE = PREFIX + VERSION;
const FILES = [
 "./",
 "01-biographie-de-l-auteur.html",
 "02-introduction-de-la-deuxieme-edition.html",
 "03-premiere-partie-fondements-regles-et-empechements.html",
 "04-chapitre-premier-l-interdiction-de-se.html",
 "05-chapitre-deuxieme-fondements-en-matiere-de.html",
 "06-chapitre-troisieme-regles-du-takfir.html",
 "07-chapitre-quatrieme-empechements-du-takfir.html",
 "08-chapitre-cinquieme-la-gravite-du-takfir.html",
 "09-chapitre-sixieme-definitions-et-notions.html",
 "10-deuxieme-partie-la-doctrine-des-gens.html",
 "11-chapitre-premier-la-doctrine-des-gens.html",
 "12-chapitre-deuxieme-les-types-de-mecreance.html",
 "13-troisieme-partie-les-doctrines-des-gens.html",
 "14-chapitre-premier-les-doctrines-des-gens.html",
 "15-chapitre-deuxieme-discussion-des-opinions-precedentes.html",
 "16-conclusion-resultats-et-fruits-de-l.html",
 "17-ouvrages-de-l-auteur.html",
 "assets/css/style.css",
 "assets/fonts/amiri-arabic.woff2",
 "assets/fonts/amiri-quran-arabic.woff2",
 "assets/js/app.js",
 "assets/js/sommaire.js",
 "fonts/fonts.css",
 "fonts/literata-latin-400-italic.woff2",
 "fonts/literata-latin-400-normal.woff2",
 "fonts/literata-latin-600-normal.woff2",
 "fonts/literata-latin-ext-400-italic.woff2",
 "fonts/literata-latin-ext-400-normal.woff2",
 "fonts/literata-latin-ext-600-normal.woff2",
 "fonts/spectral-sc-latin-500-normal.woff2",
 "fonts/spectral-sc-latin-600-normal.woff2",
 "fonts/spectral-sc-latin-ext-500-normal.woff2",
 "fonts/spectral-sc-latin-ext-600-normal.woff2",
 "icons/apple-touch-icon.png",
 "icons/favicon-32.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-192.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "pwa.css",
 "pwa.js"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    const queue = FILES.slice();
    const worker = async () => {
      while (queue.length) {
        const url = queue.shift();
        // un téléchargement interrompu reprend où il en était à la visite suivante
        if (!(await cache.match(url))) {
          const res = await fetch(new Request(url, { cache: 'reload' }));
          if (!res.ok) throw new Error(url + ' : ' + res.status);
          await cache.put(url, res);
        }
        done++;
        const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
        clients.forEach(c => c.postMessage({ type: 'pwa-progress', done, total: FILES.length }));
      }
    };
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // almeldawy.github.io est partagé entre plusieurs sites : ne supprimer que les anciens caches de ce livre
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req.url, { cache: 'no-cache' }).then(async res => {
      if (res.ok && !res.redirected) await cache.put(req.url.split(/[?#]/)[0], res.clone());
      return res;
    }).catch(() => null);
    if (hit) { event.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
