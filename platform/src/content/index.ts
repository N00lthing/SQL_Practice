import type { TaskRef } from '../progress/model'
import { GIT } from './git'
import oldSql from './old/sql.json'
import type { Quick, Task, Topic } from './types'

// нова тема з’являється сама, щойно є файл sql-NN.ts
const READY = Object.values(import.meta.glob<{ topic: Topic; tasks: Task[]; gaps: Record<string, string[][]> }>('./sql-*.ts', { eager: true }))
  .sort((a, b) => a.topic.id.localeCompare(b.topic.id))
export const TOPICS: Topic[] = READY.map((x) => x.topic)
const old = new Map((oldSql as unknown as Quick[]).map((t) => [t.id, t]))

const all = new Map<string, { task: Task; ref: TaskRef }>()
for (const { topic, tasks, gaps } of READY) {
  const own = new Map(tasks.map((t) => [t.id, t]))
  const add = (id: string, check: boolean) => {
    const base = own.get(id) ?? old.get(id)
    const task = base?.kind === 'fill' ? { ...base, gaps: gaps[id] } : base
    if (!task) throw new Error(`${topic.id}: немає завдання ${id}`)
    if (all.has(id)) throw new Error(`${topic.id}: завдання ${id} уже є в іншій темі`)
    all.set(id, { task, ref: { id, topic: topic.id, check } })
  }
  topic.lessons.forEach((l) => l.tasks.forEach((id) => add(id, false)))
  topic.checks.flat().forEach((id) => add(id, true))
}

for (const t of GIT) for (const task of t.review) all.set(task.id, { task, ref: { id: task.id, topic: t.id, check: true } })

const names = new Map([...TOPICS, ...GIT].map((t) => [t.id, t.name]))
export const topicName = (id: string) => names.get(id)!
/** sql-11 → #/sql/11, git-02 → #/git/02 */
export const topicHref = (id: string) => `#/${id.replace('-', '/')}`

export { GIT }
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
