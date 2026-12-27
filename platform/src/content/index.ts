import type { TaskRef } from '../progress/model'
import { ENV } from './env'
import { GIT } from './git'
import oldPython from './old/python.json'
import oldSql from './old/sql.json'
import type { Lang, Quick, Task, Topic } from './types'

type Part = {
  topic: Topic; tasks: Task[]
  gaps?: Record<string, string[][]> // хибні варіанти для старих завдань із пропуском
  outs?: Record<string, string[]> // хибні варіанти для старих завдань «Що виведе»
}
// нова тема з’являється сама, щойно є файл sql-NN.ts або python-NN.ts
const read = (files: Record<string, Part>) => Object.values(files).sort((a, b) => a.topic.id.localeCompare(b.topic.id))
const READY: [Lang, Part[]][] = [
  ['sql', read(import.meta.glob<Part>('./sql-*.ts', { eager: true }))],
  ['python', read(import.meta.glob<Part>('./python-*.ts', { eager: true }))],
]
export const SQL: Topic[] = READY[0][1].map((x) => x.topic)
export const PYTHON: Topic[] = READY[1][1].map((x) => x.topic)
/** Усі теми із заняттями в порядку навчання. */
export const TOPICS: Topic[] = [...SQL, ...PYTHON]
type Old = Quick | { id: string; kind: 'output'; text: string; code: string; answers: string[]; explain: string }
const old = new Map(([...oldSql, ...oldPython] as unknown as Old[]).map((t) => [t.id, t]))

const all = new Map<string, { task: Task; ref: TaskRef }>()
for (const [lang, parts] of READY) for (const { topic, tasks, gaps, outs } of parts) {
  const own = new Map(tasks.map((t) => [t.id, t]))
  const add = (id: string, check: boolean) => {
    const base = own.get(id) ?? old.get(id)
    if (!base) throw new Error(`${topic.id}: немає завдання ${id}`)
    if (all.has(id)) throw new Error(`${topic.id}: завдання ${id} уже є в іншій темі`)
    const task = (base.kind === 'output' ? { ...base, lang, kind: 'choice', options: [base.answers[0], ...outs![id]] }
      : base.kind === 'fill' ? { ...base, lang, gaps: gaps?.[id] ?? base.gaps } : { ...base, lang }) as Task
    all.set(id, { task, ref: { id, topic: topic.id, check } })
  }
  topic.lessons.forEach((l) => l.tasks.forEach((id) => add(id, false)))
  topic.checks.flat().forEach((id) => add(id, true))
}

/** Теми, які проходять у своєму терміналі. */
export const WORK = [...GIT, ENV]
for (const t of WORK) for (const task of t.review) all.set(task.id, { task, ref: { id: task.id, topic: t.id, check: true } })

const names = new Map([...TOPICS, ...WORK].map((t) => [t.id, t.name]))
export const topicName = (id: string) => names.get(id)!
/** sql-11 → #/sql/11, git-02 → #/git/02 */
export const topicHref = (id: string) => `#/${id.replace('-', '/')}`

/** Розділ теми й мова її коду: python-03 → python. */
export const langOf = (topic: string) => topic.slice(0, -3) as Lang
export const num = (topic: string) => topic.slice(-2)

export { ENV, GIT }
export const known = (id: string) => all.has(id)
export const getTask = (id: string) => all.get(id)
/** Заняття, де вчать це завдання: туди веде «Відкрити теорію». */
export const findLesson = (id: string) => {
  for (const topic of TOPICS) {
    const n = topic.lessons.findIndex((l) => l.id === id || l.tasks.includes(id))
    if (n >= 0) return { topic, lesson: topic.lessons[n], n: n + 1 }
  }
}
export const topicIds = (t: Topic) => ({ lessons: t.lessons.map((l) => l.id), tasks: [...t.lessons.flatMap((l) => l.tasks), ...t.checks.flat()] })

/** Зміст розділу SQL. Перші 16 тем у порядку відео з таймкодами, далі теми без відео. */
export const SQL_TOPICS: [name: string, video?: string][] = [
  ['Вступ і налаштування', '7:38'],
  ['SELECT', '34:01'],
  ['DDL: CREATE, ALTER, DROP', '1:32:31'],
  ['DML: INSERT, UPDATE, DELETE', '1:43:44'],
  ['Фільтрація', '2:08:03'],
  ['JOIN', '2:47:57'],
  ['Set Operators', '4:02:09'],
  ['Функції: рядки, числа, дати, NULL', '4:47:41'],
  ['CASE', '8:07:50'],
  ['Агрегатні функції', '8:43:36'],
  ['Window Functions', '8:50:11'],
  ['Підзапити та CTE', '12:40:34'],
  ['Views, CTAS, процедури, тригери', '15:35:02'],
  ['Індекси та продуктивність', '18:23:42'],
  ['AI і SQL', '22:24:25'],
  ['Проєкти: DWH, EDA, аналітика', '23:21:04'],
  ['Відмінності T-SQL'],
  ['Якість даних'],
]

/** Зміст розділу Python. Перші 10 тем за відео, далі теми без нього. */
export const PYTHON_TOPICS: [name: string, video?: string][] = [
  ['Вступ, print(), коментарі', '0:00'],
  ['Змінні, input(), типи даних', '52:01'],
  ['Рядки', '1:46:54'],
  ['Числа', '2:59:31'],
  ['Boolean та оператори', '3:28:04'],
  ['if, elif, match case', '4:19:19'],
  ['Цикли for і while', '5:24:56'],
  ['Списки, lambda, comprehension', '7:10:04'],
  ['Tuples, sets, dictionaries', '10:12:01'],
  ['Функції', '11:09:45'],
  ['Файли, JSON, CSV, модулі'],
  ['Exceptions, logging, тести'],
  ['ООП і генератори'],
  ['pandas'],
  ['API'],
  ['База даних із Python'],
  ['Якість даних'],
  ['Середовище й розклад'],
]
export const SECTIONS = {
  sql: { name: 'SQL', list: SQL_TOPICS, ready: SQL, video: 'SSKVgrwhzus' },
  python: { name: 'Python', list: PYTHON_TOPICS, ready: PYTHON, video: 'Rq5gJVxz55Q' },
}
