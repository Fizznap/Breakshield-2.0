// ── service-worker.js — BreakShield PWA Service Worker ──

const TILE_CACHE = 'breakshield-tiles-v1'
const APP_CACHE  = 'breakshield-app-v2'

// All app files to cache on install
const APP_FILES = [
  './',
  './index.html',
  './auth.html',
  './onboarding.html',
  './manifest.json',
  './js/auth.js',
  './js/network.js',
  './js/trust-score.js',
  './js/nav.js',
  './js/offline-map.js',
  './data/hospitals.json',
  './data/fuel-stations.json',
  './data/police.json',
  './data/kaman_chinchoti_graph.json',
  './js/router.js',
  './user/home.html',
  './user/map.html',
  './user/diagnosis.html',
  './user/profile.html',
  './mechanic/dashboard.html',
  './mechanic/register.html',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Syne:wght@700;800;900&display=swap'
]

// 1x1 grey PNG for offline tile placeholder
const GREY_TILE_BASE64 = 'data:image/png;base64,' +
  'iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAACXBIWXMAA' +
  'AsTAAALEwEAmpwYAAABF0lEQVR4nO3BMQEAAADCoPVP7WsIoAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAMBxAABHgA' +
  'AAABJRU5ErkJggg=='

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== TILE_CACHE && k !== APP_CACHE)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const url = event.request.url

  // OSM tile requests
  if (url.includes('tile.openstreetmap.org') ||
      url.includes('tiles.stadiamaps.com')) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async cache => {
        // Check cache first
        const cached = await cache.match(event.request)
        if (cached) {
          return cached  // serve from cache instantly
        }
        
        // Not in cache — try network
        try {
          const response = await fetch(event.request)
          if (response.ok) {
            // Store in tile cache for next time
            cache.put(event.request, response.clone())
          }
          return response
        } catch {
          // Offline and not cached — return grey tile
          return new Response(
            // 256x256 grey PNG as placeholder
            await fetch(GREY_TILE_BASE64),
            { headers: { 'Content-Type': 'image/png' } }
          )
        }
      })
    )
    return
  }

  // All other requests (HTML, JS, JSON, fonts)
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached
      return fetch(event.request).catch(() => {
        // If offline and page not cached, 
        // return home page as fallback
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html')
        }
      })
    })
  )
})

// ── BACKGROUND SYNC ──
self.addEventListener('sync', event => {
  if (event.tag === 'bs-sync') {
    event.waitUntil(syncQueue());
  }
});

async function syncQueue() {
  // Would sync to Firebase — stub for now
  // Real implementation would read from clients and POST to Firestore
}
