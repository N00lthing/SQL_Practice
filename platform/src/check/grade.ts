import type { Task } from '../content/probe'
import type { PyJob, PyOut, SqlJob, SqlOut, Table } from '../engine/types'
import { compare, type Diff } from './compare'

export type Engines = { sql: (j: SqlJob) => Promise<SqlOut>; python: (j: PyJob) => Promise<PyOut> }
export type Grade = {
  state: 'ok' | 'differs' | 'error'; title: string; text: string
  mine?: Table; expected?: Table; diff?: Diff; stdout?: string
}

const lines = new Intl.PluralRules('uk')
export const count = (n: number) => `${n} ${{ one: 'рядок', few: 'рядки' }[lines.select(n) as string] ?? 'рядків'}`
const stopped = (e: { message: string; line?: number }): Pick<Grade, 'state' | 'title' | 'text'> =>
  ({ state: 'error', title: e.line ? `Код зупинився в рядку ${e.line}` : 'Код зупинився з помилкою', text: e.message })

const WHY = {
  empty: () => 'Запит не повернув таблиці.',
  columns: (a: Table | undefined, b: Table) => `Очікувані стовпці: ${b.columns.join(', ')}. У тебе: ${a!.columns.join(', ')}.`,
  count: (a: Table | undefined, b: Table) => `Потрібно ${count(b.rows.length)}, у тебе ${count(a!.rows.length)}.`,
  rows: (a: Table | undefined, _b: Table, n: number) => `Кількість збігається: ${count(a!.rows.length)}. З них відрізняється ${n}.`,
  order: () => 'Рядки правильні, але порядок інший.',
}

export async function grade(task: Task, code: string, run: Engines): Promise<Grade> {
  if (task.lang === 'sql') {
    const out = await run.sql({ setup: task.setup, code, probe: task.probe })
    if (out.error) return stopped(out.error)
    const { table: expected } = await run.sql({ setup: task.setup, code: task.right[0], probe: task.probe })
    if (!expected) throw new Error(`${task.id}: еталон не повернув таблиці`)
    const diff = compare(out.table, expected, task.ordered)
    return diff.ok
      ? { state: 'ok', title: 'Правильно', text: `Збіглося все: ${count(expected.rows.length)}.`, mine: out.table }
      : { state: 'differs', title: 'Запит працює, але результат не той', text: WHY[diff.why](out.table, expected, diff.mine.length), mine: out.table, expected, diff }
  }
  const { stdout, error, passed, failed } = await run.python({ code, stdin: task.stdin, files: task.files, tests: task.tests })
  if (error) return { ...stopped(error), stdout }
  const total = task.tests?.length ?? 0
  if (failed) return { state: 'differs', title: 'Код працює, але результат не той', stdout,
    text: `Тести: пройдено ${passed} з ${total}. Перший, що не пройшов: ${failed.name}${failed.message === 'AssertionError' ? '' : ` (${failed.message})`}.` }
  if (task.stdout !== undefined && stdout.trimEnd() !== task.stdout)
    return { state: 'differs', title: 'Код працює, але результат не той', stdout, text: `Очікуваний вивід: ${task.stdout}` }
  return { state: 'ok', title: 'Правильно', text: total ? `Тести: пройдено ${total} з ${total}.` : 'Вивід збігся.', stdout }
}
