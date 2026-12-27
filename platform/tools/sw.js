// Офлайн: платформа й PostgreSQL. Список файлів і версію вписує vite.config.ts під час збірки.
const CACHE = 'de.app.__VERSION__'
const FILES = __FILES__
// Python важить понад 10 МБ, тому зберігаємо його лише тоді, коли його вперше запустили.
const PY = 'de.py.__PYODIDE__'

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) =>
  c.addAll(FILES.map((f) => new Request(f, { cache: f === './' ? 'reload' : 'default' }))))))
// На цій адресі є й інші сайти: прибираємо лише свої попередні версії.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((all) => Promise.all(all.filter((k) => /^de\.(app|py)\./.test(k) && k !== CACHE && k !== PY).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return
  // ignoreVary: сервер може додати «Vary: Origin», і тоді збережений файл не впізнається
  const saved = () => caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true, ignoreVary: true }))
  if (r.url.includes('/pyodide/')) return e.respondWith(caches.open(PY).then(async (c) => {
    const hit = await c.match(r, { ignoreVary: true })
    if (hit) return hit
    const got = await fetch(r)
    if (got.ok) e.waitUntil(c.put(r, got.clone()).catch(() => {})) // бракує місця: Python працює, але лише з інтернетом
    return got
  }))
  // сторінка: спершу мережа, щоб нова версія приходила одразу; решта файлів має версію в назві
  e.respondWith(r.mode === 'navigate'
    ? fetch(r).catch(async () => (await saved()) ?? Response.error())
    : saved().then((hit) => hit ?? fetch(r)))
})
