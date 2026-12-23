const CACHE_NAME = 'temple-fair-v11';
const LOCAL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './assets/toey-khong.mp3',
  './src/main.js',
  './src/App.js',
  './src/utils/audio.js',
  './src/utils/storage.js',
  './src/utils/textures3d.js',
  './src/data/prizes.js',
  './src/components/TempleFairBackground.js',
  './src/components/TempleFairWorld.js',
  './src/components/PrizeModal.js',
  './src/components/TopBar.js',
  './src/components/MainMenu.js',
  './src/components/ResultModal.js',
  './src/games/RingTossGame.js',
  './src/games/BalloonDartsGame.js',
  './src/games/DunkTankGame.js',
  './src/games/EggLotteryGame.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(LOCAL_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
