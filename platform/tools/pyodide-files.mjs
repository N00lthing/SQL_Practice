// Кладе Pyodide і pandas у public/pyodide, щоб сайт не залежав від чужого сервера.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

const from = new URL('../node_modules/pyodide/', import.meta.url)
const to = new URL('../public/pyodide/', import.meta.url)
const { version } = JSON.parse(await readFile(new URL('package.json', from), 'utf8'))
const { packages } = JSON.parse(await readFile(new URL('pyodide-lock.json', from), 'utf8'))
await mkdir(to, { recursive: true })
for (const f of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip'])
  await copyFile(new URL(f, from), new URL(f, to))

const sha = (b) => createHash('sha256').update(b).digest('hex')
const need = new Set()
const add = (n) => { if (!need.has(n)) { need.add(n); packages[n].depends.forEach(add) } }
add('pandas')
for (const n of need) {
  const { file_name, sha256 } = packages[n]
  const path = new URL(file_name, to)
  if (await readFile(path).then((b) => sha(b) === sha256, () => false)) continue
  const res = await fetch(`https://cdn.jsdelivr.net/pyodide/v${version}/full/${file_name}`)
  if (!res.ok) throw new Error(`${file_name}: ${res.status}`)
  const body = Buffer.from(await res.arrayBuffer())
  if (sha(body) !== sha256) throw new Error(`${file_name}: контрольна сума не збігається`)
  await writeFile(path, body)
}
console.log('Pyodide', version, [...need].join(', '))
