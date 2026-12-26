import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { findCyrillic } from '../check/cyrillic'
import { badCells } from '../check/compare'
import { count, type Engines, type Grade } from '../check/grade'
import { TABLES, setup, type TableName } from '../content/tables'
import { python, sql, TooLong } from '../engine/runner'
import type { Table } from '../engine/types'
import { Answer, DataTable } from '../ui/ui'

export const engines: Engines = { sql: (j) => sql.run(j), python: (j) => python.run(j) }

/** Ліва колонка: таблиці, з якими працює завдання. */
export const Sources = ({ names }: { names: TableName[] }) => <>{names.map((n) => (
  <section key={n} class="source">
    <h2>Таблиця {n}</h2>
    <DataTable columns={Object.keys(TABLES[n].columns)} rows={TABLES[n].rows.map((r) => r.map((v) => (v === null ? null : String(v))))} />
  </section>
))}</>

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
  | { kind: 'run'; table?: Table }
  | { kind: 'grade'; grade: Grade }
  | { kind: 'stop'; title: string; text: string; line?: number; mono?: boolean }

export function Output({ out, children, title }: { out: Out; children?: ComponentChildren; title?: string }) {
  if (out.kind === 'run') return out.table
    ? <div class="fit" role="status"><Rows title={`${title ?? 'Результат запуску'}: ${count(out.table.rows.length)}`} table={out.table} /></div>
    : <p class="note" role="status">Запит виконано. Таблиці він не повертає.</p>
  if (out.kind === 'stop') return <Answer tone="fix" title={out.title}><p class={out.mono ? 'mono' : ''}>{out.text}</p>{children}</Answer>
  const { state, title: head, text, mine, expected, diff } = out.grade
  if (state === 'error') return <Answer tone="fix" title={head}><p class="mono">{text}</p>{children}</Answer>
  const d = diff && !diff.ok && diff.why !== 'columns' ? diff : undefined
  return (
    <Answer tone={state === 'ok' ? 'ok' : 'fix'} title={head}>
      <p>{text}</p>
      <div class="pair fit">
        {mine && <Rows title={state === 'ok' ? undefined : 'Твій результат'} table={mine} tone="fix" bad={d && expected && badCells(mine, d.mine, expected, d.expected)} />}
        {state !== 'ok' && expected && <Rows title="Очікуваний" table={expected} tone="ok" bad={d && mine && badCells(expected, d.expected, mine, d.mine)} />}
      </div>
      {children}
    </Answer>
  )
}

/** Запуск і перевірка: одна робота за раз, зупинка й збій рушія мають свій текст. */
export function useWork() {
  const [out, setOut] = useState<Out>()
  const [busy, setBusy] = useState(false)
  const [typo, setTypo] = useState('')
  async function work(code: string, job: () => Promise<Out>) {
    if (busy) return
    if (!code.trim()) return void (setTypo(''), setOut({ kind: 'stop', title: 'Поле порожнє', text: 'Напиши запит і спробуй ще раз.' }))
    setBusy(true)
    let next: Out
    try { next = await job() } catch (e) {
      next = e instanceof TooLong
        ? { kind: 'stop', title: 'Код працював надто довго', text: 'Зупинено через 5 секунд. Перевір, чи запит не множить рядки без потреби.' }
        : !navigator.onLine ? { kind: 'stop', title: 'Немає інтернету', text: 'PostgreSQL ще не збережено на цьому пристрої. Твій код лишився, спробуй, коли з’явиться зв’язок.' }
        : { kind: 'stop', title: 'PostgreSQL не відповів', text: `Твоя відповідь не оцінена. Спробуй ще раз. ${(e as Error).message}` }
    }
    const c = next.kind === 'run' || (next.kind === 'grade' && next.grade.state === 'ok') ? undefined : findCyrillic(code, 'sql')
    setTypo(c ? `У слові ${c.word} (рядок ${c.line}) українська літера «${c.letter}». Заміни її на латинську.` : '')
    setOut(next)
    setBusy(false)
    return next
  }
  const run = (names: TableName[], code: string, probe?: string) => work(code, async () => {
    let { table, error } = await sql.run({ setup: setup(names), code })
    // запит нічого не повернув: показуємо, що він змінив
    if (!table && !error && probe) ({ table, error } = await sql.run({ setup: setup(names), code, probe }))
    return error ? { kind: 'stop', title: error.line ? `Код зупинився в рядку ${error.line}` : 'Код зупинився з помилкою', text: error.message, line: error.line, mono: true }
      : { kind: 'run', table }
  })
  const clear = () => { setOut(undefined); setTypo('') }
  const line = out?.kind === 'stop' ? out.line : out?.kind === 'grade' && out.grade.state === 'error' ? Number(out.grade.title.match(/\d+$/)?.[0]) || undefined : undefined
  return { out, busy, typo, line, work, run, clear }
}
export const Waiting = () => <p class="note" role="status">Виконую запит. Перший запуск довший: вмикається PostgreSQL.</p>
