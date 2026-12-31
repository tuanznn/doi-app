const PREFIX = 'doi-offline-' + new URL(self.registration.scope).pathname + '-';

const CACHE = PREFIX + 'v5.2-habits';

const FILES = ['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./apple-touch-icon.png','./ui.css','./cloud-config.js','./cloud.js','./app.js','./register-sw.js','./personal.css','./personal.js','./sheets.js','./studio.js','./studio.css'];

self.addEventListener('install', event => {

  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));

});

self.addEventListener('activate', event => {

  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));

});

self.addEventListener('fetch', event => {

  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === 'navigate' || /\.(js|css)$/.test(new URL(event.request.url).pathname)) {

    event.respondWith(fetch(event.request).then(response => {

      if (response.ok) {

        const copy = response.clone();

        const key = event.request.mode === 'navigate' ? './index.html' : event.request;

        event.waitUntil(caches.open(CACHE).then(cache => cache.put(key,copy)));

      }

      return response;

    }).catch(() => caches.match(event.request.mode === 'navigate' ? './index.html' : event.request)));

  } else {

    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));

  }

});


