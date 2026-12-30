// =====================================================================
// sw.js (service worker)
// Guarda os arquivos do app no aparelho para ele abrir sem internet.
// IMPORTANTE: sempre que mudar algum arquivo do app, aumente o número
// em VERSAO. Assim o celular baixa a versão nova.
// =====================================================================

const VERSAO = 'cidadela-v3';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/estilo.css',
  './js/app.js',
  './js/armazenamento.js',
  './js/datas.js',
  './js/afirmacoes.js',
  './js/gerador-ia.js',
  './js/roteiros.js',
  './js/voz.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

// Instalação: baixa e guarda todos os arquivos.
self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(VERSAO).then(cache => cache.addAll(ARQUIVOS)));
  self.skipWaiting();
});

// Ativação: apaga caches de versões antigas.
self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys().then(chaves => Promise.all(chaves.filter(c => c !== VERSAO).map(c => caches.delete(c))))
  );
  self.clients.claim();
});

// Busca: usa o que está guardado; se não tiver, vai à rede.
self.addEventListener('fetch', evento => {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(
    caches.match(evento.request, { ignoreSearch: true }).then(guardado => guardado || fetch(evento.request))
  );
});

// Toque na notificação: abre o app direto na sessão pendente.
self.addEventListener('notificationclick', evento => {
  evento.notification.close();
  const destino = new URL(`./index.html${evento.notification.data?.url || ''}`, self.registration.scope).href;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(janelas => {
      const aberta = janelas.find(j => j.url.startsWith(self.registration.scope));
      if (aberta) { aberta.navigate(destino); return aberta.focus(); }
      return self.clients.openWindow(destino);
    })
  );
});
