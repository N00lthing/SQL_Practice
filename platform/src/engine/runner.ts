import type { PyJob, PyOut, SqlJob, SqlOut } from './types'

export class TooLong extends Error {}

/** Один рушій в окремому потоці. Завислий код зупиняємо разом із потоком, наступний запуск створює новий. */
class Runner<Job, Out> {
  private worker?: Worker
  private queue: Promise<unknown> = Promise.resolve()
  constructor(private make: () => Worker, private limit = 5000) {}

  run(job: Job): Promise<Out> {
    const next = this.queue.then(() => this.once(job))
    this.queue = next.catch(() => {})
    return next
  }

  stop() {
    this.worker?.terminate()
    this.worker = undefined
  }

  private once(job: Job): Promise<Out> {
    const w = (this.worker ??= this.make())
    return new Promise<Out>((ok, no) => {
      let timer = 0
      const fail = (e: Error) => { clearTimeout(timer); this.stop(); no(e) }
      w.onmessage = ({ data }) => {
        if (data.started) timer = window.setTimeout(() => fail(new TooLong('Код працював надто довго')), this.limit)
        else if (data.broken) fail(new Error(data.broken))
        else { clearTimeout(timer); ok(data.done) }
      }
      w.onerror = (e) => fail(new Error(e.message || 'Рушій не запустився'))
      w.postMessage(job)
    })
  }
}

export const sql = new Runner<SqlJob, SqlOut>(
  () => new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' }))

const py = new Runner<{ indexURL: string; job: PyJob }, PyOut>(
  () => new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' }))
const indexURL = new URL('pyodide/', document.baseURI).href
export const python = { run: (job: PyJob) => py.run({ indexURL, job }), stop: () => py.stop() }
