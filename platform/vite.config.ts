import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@electric-sql/pglite', 'pyodide'] },
  build: { target: 'es2023', rolldownOptions: { input: ['index.html', 'proba.html'] } },
  test: { testTimeout: 60_000, hookTimeout: 60_000 },
})
