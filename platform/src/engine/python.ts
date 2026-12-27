import type { PyodideAPI } from 'pyodide'
import type { CodeError, PyJob, PyOut, Started } from './types'

const HOME = '/home/pyodide'
const CLEAN = `
import importlib, logging, os, shutil, sys
os.chdir('${HOME}')
for name, m in list(sys.modules.items()):
    if str(getattr(m, '__file__', '')).startswith('${HOME}/'): del sys.modules[name]
importlib.invalidate_caches()
logging.root.handlers.clear()
logging.root.setLevel(logging.WARNING)
for f in os.listdir():
    shutil.rmtree(f) if os.path.isdir(f) and not os.path.islink(f) else os.remove(f)
`

function failure(e: any): CodeError {
  const text = String(e?.message ?? e).trimEnd()
  const lines = [...text.matchAll(/File "main\.py", line (\d+)/g)]
  return { message: text.split('\n').at(-1)!, line: lines.length ? Number(lines.at(-1)![1]) : undefined }
}

export async function runPython(py: PyodideAPI, job: PyJob, started: Started = () => {}): Promise<PyOut> {
  await py.loadPackagesFromImports(job.code, { messageCallback: () => {} })
  // перший імпорт довгий, він не має з’їдати час твого коду
  if (/\bpandas\b/.test(job.code)) py.runPython('import pandas', { globals: py.toPy({}) })
  py.runPython(CLEAN, { globals: py.toPy({}) })
  for (const [name, text] of Object.entries(job.files ?? {})) py.FS.writeFile(`${HOME}/${name}`, text)

  const bytes: number[] = []
  const write = (b: Uint8Array) => { bytes.push(...b); return b.length }
  py.setStdout({ write })
  py.setStderr({ write })
  const input = [...(job.stdin ?? [])]
  py.setStdin({ stdin: () => input.shift() ?? null })

  const globals = py.toPy({ __name__: '__main__', _source: job.code })
  const out: PyOut = { stdout: '', passed: 0 }
  started()
  try {
    py.runPython(job.code, { globals, filename: 'main.py' })
    py.runPython('import sys; sys.stdout.flush(); sys.stderr.flush()', { globals: py.toPy({}) })
    out.stdout = new TextDecoder().decode(new Uint8Array(bytes))
    for (const t of job.tests ?? []) {
      try {
        py.runPython(t.code, { globals, filename: 'test.py' })
        out.passed++
      } catch (e) {
        out.failed ??= { name: t.name, ...failure(e) }
      }
    }
  } catch (e) {
    out.stdout = new TextDecoder().decode(new Uint8Array(bytes))
    out.error = failure(e)
  } finally {
    globals.destroy()
  }
  return out
}
