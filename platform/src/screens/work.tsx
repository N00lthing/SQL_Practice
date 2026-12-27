import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { findCyrillic } from '../check/cyrillic'
import { badCells } from '../check/compare'
import { count, stopTitle, type Engines, type Grade } from '../check/grade'
import { explain } from '../check/pyerror'
import { sample } from '../check/pytest'
import { TABLES, setup } from '../content/tables'
import type { Data, Lang, PyCode } from '../content/types'
import { python, sql, TooLong } from '../engine/runner'
import type { Table } from '../engine/types'
import { Code } from '../ui/code'
import { Answer, DataTable } from '../ui/ui'

export const engines: Engines = { sql: (j) => sql.run(j), python: (j) => python.run(j) }

/** Слова, які залежать від мови завдання. */
export const TALK = {
  sql: { engine: 'PostgreSQL', it: 'запит', ext: '.sql', mark: '--' },
  python: { engine: 'Python', it: 'код', ext: '.py', mark: '#' },
}

/** Ліва колонка: таблиці, файли, введення й приклад, з якими працює завдання. */
export const Sources = ({ data, goal }: { data: Data; goal?: Pick<PyCode, 'tests' | 'stdout'> }) => <>
  {(data.tables ?? []).map((n) => (
  <section key={n} class="source">
    <h2>Таблиця {n}</h2>
    <DataTable columns={Object.keys(TABLES[n].columns)} rows={TABLES[n].rows.map((r) => r.map((v) => (v === null ? null : String(v))))} />
  </section>))}
  {Object.entries(data.files ?? {}).map(([name, text]) => <section key={name} class="source"><h2>Файл {name}</h2><Plain text={text} /></section>)}
  {data.api && <section class="source"><h2>Навчальний API</h2><Plain text={data.api.about.join('\n')} /><p class="note">Сервер імітує платформа. Код такий самий, як для справжнього.</p></section>}
  {data.stdin && <section class="source"><h2>Введення</h2><Plain text={data.stdin.join('\n')} /></section>}
  {goal && <Goal {...goal} />}
</>
/** Текст як є: вивід програми, файл, введення. */
const Plain = ({ text }: { text: string }) => <pre class="code" tabIndex={0}><code>{text.trimEnd() || 'порожньо'}</code></pre>
function Goal(t: Pick<PyCode, 'tests' | 'stdout'>) {
  const first = sample(t)
  return <>
    {first && <section class="source"><h2>Приклад</h2><Code lang="python" code={first.call} /></section>}
    {first && <section class="source"><h2>Дає</h2><Code lang="python" code={first.want} /></section>}
    {t.stdout !== undefined && <section class="source"><h2>Має вивести</h2><Plain text={t.stdout} /></section>}
    {t.tests && <p class="note">Перевіримо: {t.tests.map((x) => x.name).join(', ')}.</p>}
  </>
}

const MAX = 50
export function Rows({ title, table, bad, tone }: { title?: string; table: Table; bad?: boolean[][]; tone?: 'ok' | 'fix' }) {
  return (
    <section class="rows">
      {title && <h3>{title}</h3>}
      <DataTable columns={table.columns} rows={table.rows.slice(0, MAX)} bad={bad} tone={tone} />
      {table.rows.length > MAX && <p class="note">Показано {MAX} з {count(table.rows.length)}.</p>}
    </section>
  )
}

export type Out =
  | { kind: 'run'; table?: Table; stdout?: string }
  | { kind: 'grade'; grade: Grade }
  | { kind: 'stop'; title: string; text: string; line?: number; mono?: boolean; stdout?: string; help?: string }

type OutputProps = { out: Out; children?: ComponentChildren; title?: string }
/** Результат запуску або перевірки. На малому екрані він нижче краю, тому підтягуємо його. still: приклад запустився сам, екран не рухаємо. */
export function Output({ still, ...rest }: OutputProps & { still?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!still) box.current!.querySelector('h2, h3, p')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])
  return <div class="output" ref={box}><Shown {...rest} /></div>
}
function Shown({ out, children, title }: OutputProps) {
  if (out.kind === 'run' && out.stdout !== undefined) return out.stdout.trim()
    ? <section class="rows" role="status"><h3>{title ?? 'Результат запуску'}</h3><Plain text={out.stdout} /></section>
    : <p class="note" role="status">Код виконано, але він нічого не вивів. Додай print(), щоб побачити значення.</p>
  if (out.kind === 'run') return out.table
    ? <div class="fit" role="status"><Rows title={`${title ?? 'Результат запуску'}: ${count(out.table.rows.length)}`} table={out.table} /></div>
    : <p class="note" role="status">Запит виконано. Таблиці він не повертає.</p>
  if (out.kind === 'stop') return <Answer tone="fix" title={out.title}><p class={out.mono ? 'mono' : ''}>{out.text}</p>{out.help && <p>{out.help}</p>}{children}{out.stdout?.trim() && <Printed title="Вивід до помилки" text={out.stdout} />}</Answer>
  const { state, title: head, text, mine, expected, diff, stdout, wanted, help, note } = out.grade
  if (state === 'error') return <Answer tone="fix" title={head}><p class="mono">{text}</p>{help && <p>{help}</p>}{children}{note && <p class="note">{note}</p>}</Answer>
  const d = diff && !diff.ok && diff.why !== 'columns' ? diff : undefined
  return (
    <Answer tone={state === 'ok' ? 'ok' : 'fix'} title={head}>
      {text && <p>{text}</p>}
      {note && <p class="note">{note}</p>}
      {wanted !== undefined && <div class="pair"><Printed title="Твій вивід" text={stdout ?? ''} /><Printed title="Потрібний" text={wanted} /></div>}
      <div class="pair fit">
        {mine && <Rows title={state === 'ok' ? undefined : 'Твій результат'} table={mine} tone="fix" bad={d && expected && badCells(mine, d.mine, expected, d.expected)} />}
        {state !== 'ok' && expected && <Rows title="Очікуваний" table={expected} tone="ok" bad={d && mine && badCells(expected, d.expected, mine, d.mine)} />}
      </div>
      {children}
    </Answer>
  )
}

const Printed = ({ title, text }: { title: string; text: string }) => <section class="rows"><h3>{title}</h3><Plain text={text} /></section>

/** Запуск і перевірка: одна робота за раз, зупинка й збій рушія мають свій текст. */
export function useWork(lang: Lang) {
  const { engine, it } = TALK[lang]
  const [out, setOut] = useState<Out>()
  const [n, setN] = useState(0) // номер запуску: той самий результат удруге теж має бути помітним
  const [busy, setBusy] = useState(false)
  const [typo, setTypo] = useState('')
  async function work(code: string, job: () => Promise<Out>) {
    if (busy) return
    if (!code.trim()) return void (setTypo(''), setN((x) => x + 1), setOut({ kind: 'stop', title: 'Поле порожнє', text: `Напиши ${it} і спробуй ще раз.` }))
    setBusy(true)
    let next: Out
    try { next = await job() } catch (e) {
      next = e instanceof TooLong
        ? { kind: 'stop', title: 'Код працював надто довго', text: `Зупинено через 5 секунд. Перевір, чи ${lang === 'sql' ? 'запит не множить рядки без потреби' : 'цикл колись закінчується'}.` }
        : !navigator.onLine ? { kind: 'stop', title: 'Немає інтернету', text: `${engine} ще не збережено на цьому пристрої. Твій код лишився, спробуй, коли з’явиться зв’язок.` }
        : { kind: 'stop', title: `${engine} не відповів`, text: `Твоя відповідь не оцінена. Спробуй ще раз. ${(e as Error).message}` }
    }
    const c = next.kind === 'run' || (next.kind === 'grade' && next.grade.state === 'ok') ? undefined : findCyrillic(code, lang)
    setTypo(c ? `У слові ${c.word} (рядок ${c.line}) українська літера «${c.letter}». Заміни її на латинську.` : '')
    setOut(next)
    setN((x) => x + 1)
    setBusy(false)
    return next
  }
  /** probe: що показати, коли код сам нічого не вивів. У SQL це запит, у Python вираз. */
  const run = (data: Data, code: string, probe?: string) => work(code, async () => {
    if (lang === 'python') {
      let { stdout, error } = await python.run({ ...data, code })
      if (!error && !stdout.trim() && probe) ({ stdout, error } = await python.run({ ...data, code: `${code}\n\nprint(repr(${probe}))` }))
      return error ? { kind: 'stop', title: stopTitle(error), text: error.message, line: error.line, mono: true, stdout, help: explain(error.message) } : { kind: 'run', stdout }
    }
    const names = data.tables ?? []
    let { table, error } = await sql.run({ setup: setup(names), code })
    // запит нічого не повернув: показуємо, що він змінив
    if (!table && !error && probe) ({ table, error } = await sql.run({ setup: setup(names), code, probe }))
    return error ? { kind: 'stop', title: stopTitle(error), text: error.message, line: error.line, mono: true }
      : { kind: 'run', table }
  })
  const clear = () => { setOut(undefined); setTypo('') }
  const line = out?.kind === 'stop' ? out.line : out?.kind === 'grade' ? out.grade.line : undefined
  return { out, n, busy, typo, line, work, run, clear }
}
export const Waiting = ({ lang }: { lang: Lang }) => <p class="note" role="status">Виконую {TALK[lang].it}. Перший запуск довший: вмикається {TALK[lang].engine}.</p>
