import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

/** Ліцензії вимагають, щоб їхній текст ішов разом із сайтом: наші пояснення, потім усі бібліотеки, що потрапляють у збірку. */
function licenses() {
  const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8')) as { packages: Record<string, { dev?: boolean; version: string }> }
  const own = readdirSync('tools/licenses').sort().map((f) => [f === '00-about.txt' ? '' : f.replace('.txt', ''), readFileSync(`tools/licenses/${f}`, 'utf8')])
  const libs = Object.keys(packages).filter((k) => k && !packages[k].dev && k !== 'node_modules/pyodide') // його ліцензія в tools/licenses
    .map((k) => [`${k.replace(/.*node_modules\//, '')} ${packages[k].version}`, readFileSync(`${k}/LICENSE`, 'utf8')])
  return [...own, ...libs].map(([name, text]) => `${name && `${'='.repeat(72)}\n${name}\n\n`}${text.trim()}\n`).join('\n')
}

/** Пише dist/sw.js: що зберегти для роботи без інтернету. Сам Pyodide зберігає sw.js під час першого запуску, сторінку проби не зберігаємо. */
const offline = {
  name: 'offline', apply: 'build' as const,
  writeBundle() {
    writeFileSync('dist/licenses.txt', licenses())
    const files = readdirSync('dist/assets').filter((f) => !/\.woff$|^proba/.test(f)).map((f) => `assets/${f}`)
    const code = readFileSync('tools/sw.js', 'utf8')
    const version = createHash('sha256').update(code + files.join() + readFileSync('dist/index.html')).digest('hex').slice(0, 12)
    const pyodide = JSON.parse(readFileSync('node_modules/pyodide/package.json', 'utf8')).version
    writeFileSync('dist/sw.js', code.replace('__VERSION__', version).replace('__PYODIDE__', pyodide).replace('__FILES__', JSON.stringify(['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', ...files])))
  },
}

export default defineConfig({
  base: './',
  plugins: [offline],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@electric-sql/pglite', 'pyodide'] },
  build: { target: 'es2023', rolldownOptions: { input: ['index.html', 'proba.html'] } },
  test: { testTimeout: 60_000, hookTimeout: 60_000 },
})
