import type { Task } from '../content/probe'
import { setup } from '../content/tables'
import { isPy, type CodeTask } from '../content/types'
import type { PyJob, PyOut, SqlJob, SqlOut, Table } from '../engine/types'
import { compare, type Diff } from './compare'
import { explain } from './pyerror'
import { pyTask } from './pytest'

export type Engines = { sql: (j: SqlJob) => Promise<SqlOut>; python: (j: PyJob) => Promise<PyOut> }
export type Grade = {
  state: 'ok' | 'differs' | 'error'; title: string; text: string
  mine?: Table; expected?: Table; diff?: Diff
  stdout?: string; wanted?: string // Python: твій вивід і потрібний
  help?: string; note?: string // Python: що означає помилка і скільки тестів пройшло
  line?: number
}

const lines = new Intl.PluralRules('uk')
export const count = (n: number) => `${n} ${{ one: 'рядок', few: 'рядки' }[lines.select(n) as string] ?? 'рядків'}`
export const stopTitle = (e: { line?: number }) => (e.line ? `Код зупинився в рядку ${e.line}` : 'Код зупинився з помилкою')
const stopped = (e: { message: string; line?: number }) => ({ state: 'error' as const, title: stopTitle(e), text: e.message, line: e.line })

const WHY = {
  empty: () => 'Запит не повернув таблиці.',
  columns: (a: Table | undefined, b: Table) => `Очікувані стовпці: ${b.columns.join(', ')}. У тебе: ${a!.columns.join(', ')}.`,
  count: (a: Table | undefined, b: Table) => `Потрібно ${count(b.rows.length)}, у тебе ${count(a!.rows.length)}.`,
  rows: (a: Table | undefined, _b: Table, n: number) => `Кількість збігається: ${count(a!.rows.length)}. З них відрізняється ${n}.`,
  order: () => 'Рядки правильні, але порядок інший.',
}

/** Завдання платформи у вигляді, який розуміє перевірка. */
export const toTask = (t: CodeTask): Task => (isPy(t) ? pyTask(t) : { ...t, lang: 'sql', setup: setup(t.tables) })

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
  const { stdout, error, passed, failed } = await run.python({ code, stdin: task.stdin, files: task.files, api: task.api, tests: task.tests })
  if (error) return { ...stopped(error), stdout, help: explain(error.message) }
  const total = task.tests?.length ?? 0
  if (failed) {
    const note = `Тести: пройдено ${passed} з ${total}. Перший, що не пройшов: ${failed.name}.`
    const wrong = failed.message.match(/^AssertionError(?:: (.*))?$/)
    return wrong ? { state: 'differs', title: 'Код працює, але результат не той', stdout, note, text: wrong[1] ? wrong[1][0].toUpperCase() + wrong[1].slice(1) : '' }
      : { ...stopped(failed), stdout, note, help: explain(failed.message) }
  }
  if (task.stdout !== undefined && stdout.trimEnd() !== task.stdout)
    return { state: 'differs', title: 'Код працює, але результат не той', stdout, wanted: task.stdout, text: 'Вивід відрізняється.' }
  return { state: 'ok', title: 'Правильно', text: total ? `Тести: пройдено ${total} з ${total}.` : 'Вивід збігся.', stdout }
}
