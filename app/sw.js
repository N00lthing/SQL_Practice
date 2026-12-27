// Офлайн: платформа й PostgreSQL. Список файлів і версію вписує vite.config.ts під час збірки.
const CACHE = 'de.app.0ed4c593f1fb'
const FILES = ["./","manifest.webmanifest","icon.svg","icon-192.png","assets/ibm-plex-mono-cyrillic-400-normal-DLZYduzh.woff2","assets/ibm-plex-mono-cyrillic-600-normal-BC4SwWNq.woff2","assets/ibm-plex-mono-latin-400-normal-B6RhGwqP.woff2","assets/ibm-plex-mono-latin-600-normal-BIgdCK9e.woff2","assets/ibm-plex-sans-cyrillic-400-normal-DZqxrq2p.woff2","assets/ibm-plex-sans-cyrillic-500-normal-CocWQlwt.woff2","assets/ibm-plex-sans-cyrillic-600-normal-71GNu3SW.woff2","assets/ibm-plex-sans-latin-400-normal-CDDApCn2.woff2","assets/ibm-plex-sans-latin-500-normal-6ng42L7E.woff2","assets/ibm-plex-sans-latin-600-normal-CuJfVYMP.woff2","assets/index-Cg_s9ysy.js","assets/index-CY2eRYRq.css","assets/initdb-ClfUoPcB.wasm","assets/memfs2opfs-BMHtEH8t.js","assets/nodefs-J6kwSp3L.js","assets/opfs-ahp-CHiXLFqR.js","assets/pglite-B_GYKitX.wasm","assets/pglite-CxES49tc.data","assets/python.worker-C91KAmZQ.js","assets/runner-DdQ60lCo.js","assets/sql.worker-BNZvHUMJ.js","assets/__vite-browser-external-CXf-Dpho.js","assets/__vite-browser-external-DzMV1Biu.js"]
// Python важить понад 10 МБ, тому зберігаємо його лише тоді, коли його вперше запустили.
const PY = 'de.py.314.0.8'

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
