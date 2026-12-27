// Готовий сайт для GitHub Pages: ../app. Pages публікує гілку main як є, тому збірка лежить у репозиторії.
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs'

const to = '../app'
rmSync(to, { recursive: true, force: true })
cpSync('dist', to, { recursive: true, filter: (f) => !/[\\/](proba[^\\/]*|pyodide)$/.test(f) })
const list = JSON.parse(readFileSync(`${to}/sw.js`, 'utf8').match(/\["\.\/".*?\]/)[0])
const lost = list.filter((f) => !existsSync(`${to}/${f}`))
if (lost.length) throw new Error(`Офлайн-список називає файли, яких немає: ${lost}`)
