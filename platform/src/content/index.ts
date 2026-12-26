import type { TaskRef } from '../progress/model'
import oldSql from './old/sql.json'
import * as sql01 from './sql-01'
import * as sql02 from './sql-02'
import * as sql03 from './sql-03'
import * as sql04 from './sql-04'
import * as sql05 from './sql-05'
import * as sql11 from './sql-11'
import type { Quick, Task, Topic } from './types'

const READY = [sql01, sql02, sql03, sql04, sql05, sql11]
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

/** Зміст розділу SQL, порядок і таймкоди з відео. */
export const SQL_TOPICS: [name: string, video: string][] = [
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
]
