// Офлайн: платформа й PostgreSQL. Список файлів і версію вписує vite.config.ts під час збірки.
const CACHE = 'de.app.__VERSION__'
const FILES = __FILES__

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) =>
  c.addAll(FILES.map((f) => new Request(f, { cache: f === './' ? 'reload' : 'default' }))))))
// На цій адресі є й інші сайти: прибираємо лише свої попередні версії.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((all) => Promise.all(all.filter((k) => k.startsWith('de.app.') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return
  // ignoreVary: сервер може додати «Vary: Origin», і тоді збережений файл не впізнається
  const saved = () => caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true, ignoreVary: true }))
  // сторінка: спершу мережа, щоб нова версія приходила одразу; решта файлів має версію в назві
  e.respondWith(r.mode === 'navigate'
    ? fetch(r).catch(async () => (await saved()) ?? Response.error())
    : saved().then((hit) => hit ?? fetch(r)))
})
