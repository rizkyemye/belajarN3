/* sw.js — service worker BelajarN3.
   Aturan: jaringan DULU (selalu ambil yang terbaru), simpanan hanya cadangan kalau offline.
   Jadi setelah situs diperbarui, tidak ada risiko tampil versi lama.
   Hanya GET satu situs; panggilan ke Supabase / CDN tidak disentuh. */
const VERSI = 'belajarn3-v100';
const INTI = ['./', './index.html', './app/index.html', './fitur/login.html', './aset/logo.svg', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSI)
      .then((c) => Promise.allSettled(INTI.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;     // Supabase, CDN, font: biarkan browser
  if (url.pathname.endsWith('.mp3')) return;           // audio diminta per potongan (Range): langsung ke jaringan
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) { const salin = res.clone(); caches.open(VERSI).then((c) => c.put(req, salin)); }
        return res;
      })
      .catch(() => caches.match(req).then((s) => s || (req.mode === 'navigate' ? caches.match('./app/index.html') : Response.error())))
  );
});
