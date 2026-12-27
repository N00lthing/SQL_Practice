import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

/** Пише dist/sw.js: що зберегти для роботи без інтернету. Сам Pyodide зберігає sw.js під час першого запуску, сторінку проби не зберігаємо. */
const offline = {
  name: 'offline', apply: 'build' as const,
  writeBundle() {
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
