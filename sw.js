// Service Worker — Meu Espaço
// Cache-first para arquivos estáticos do app, sempre rede para chamadas do Worker.
// Bump a versão sempre que mudar arquivos do app pra invalidar o cache.

const VERSION = 'espaco-v1';
const ASSETS = [
  './',
  './app.html',
  './manifest.json',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Nunca cachear chamadas ao Worker (Anthropic) — sempre rede.
  if (url.hostname.endsWith('.workers.dev') || url.pathname.includes('/claude')) {
    return; // deixa o browser tratar normalmente
  }

  // Cache-first pro resto (assets do app + Google Fonts + Tailwind CDN)
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((resp) => {
          // Só cacheia respostas válidas same-origin ou opaque ok
          if (!resp || resp.status !== 200) return resp;
          const copy = resp.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
          return resp;
        })
        .catch(() => cached); // offline fallback
    })
  );
});
