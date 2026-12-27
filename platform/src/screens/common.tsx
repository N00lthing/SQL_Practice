import type { ComponentChildren } from 'preact'
import { SectionBar } from '../app/nav'
import { ahead } from '../progress/today'
import { ENV, GIT, num, PYTHON, PYTHON_TOPICS, SECTIONS, SQL, SQL_TOPICS, TOPICS, topicIds } from '../content'
import type { Lang, Topic } from '../content/types'
import type { IngotState } from '../ui/ui'
import { day, plus, topicState, type Day, type Progress } from '../progress/model'

export const video = (time: string, lang: Lang) => {
  const s = time.split(':').reduce((n, x) => n * 60 + Number(x), 0)
  return `https://www.youtube.com/watch?v=${SECTIONS[lang].video}&t=${s}s`
}
export const Out = ({ href, children }: { href: string; children: ComponentChildren }) =>
  <a class="link" href={href} target="_blank" rel="noopener">{children}</a>

const forms = new Intl.PluralRules('uk')
export const plural = (n: number, one: string, few: string, many: string) =>
  `${n} ${{ one, few }[forms.select(n) as string] ?? many}`

/** «сьогодні», «завтра», «через 5 днів». */
export function when(due: Day, now = new Date()) {
  if (due <= day(now)) return 'сьогодні'
  if (due === plus(now, 1)) return 'завтра'
  return `через ${plural(Math.round((Date.parse(due) - Date.parse(day(now))) / 864e5), 'день', 'дні', 'днів')}`
}
export const nextTime = (p: Progress, id: string) => {
  const due = p.tasks[id]?.due
  return due ? `Наступне повторення ${when(due)}.` : 'Засвоєно: у повторення більше не потрапить.'
}
/** Що робити далі: заняття, потім перевірка. Перевірену тему пропускаємо. */
export function nextStep(p: Progress, topics = TOPICS) {
  const s = ahead(p, topics)[0]
  if (!s) return
  const topic = s.topic!
  return s.kind === 'lesson'
    ? { topic, href: `#/zaniattia/${s.id}`, label: `Почати заняття ${s.n}`, about: `${topic.lessons[s.n! - 1].title}, близько 25 хвилин` }
    : { topic, href: `#/perevirka/${s.id}`, label: `Перевірка теми ${num(s.id)}`, about: '6 завдань, 30–40 хвилин' }
}

export const stateOf = (p: Progress, t: Topic) => topicState(p, t.id, topicIds(t))

/** Злиток теми: бронзовий, коли всі заняття пройдено, а перевірки ще не було. */
export const ingotOf = (p: Progress, t?: Topic): IngotState => {
  if (!t) return 'soon'
  const { metal } = stateOf(p, t)
  return metal !== 'learning' ? metal : t.lessons.every((l) => p.lessons[l.id]) ? 'bronze' : 'learning'
}
export const gitState = (p: Progress, id: string) => topicState(p, id, { lessons: [], tasks: [] }).metal
const passed = (m: string) => m === 'silver' || m === 'gold'
const ready = (p: Progress, topics: Topic[]) => topics.filter((t) => passed(stateOf(p, t).metal)).length
/** Скільки тем розділу перевірено. */
export const doneIn = (p: Progress) => ({ sql: ready(p, SQL), python: ready(p, PYTHON) + Number(passed(gitState(p, ENV.id))), git: GIT.filter((t) => passed(gitState(p, t.id))).length })
/** Скільки тем буде в розділах, яких ще немає: ці самі числа показують «Шлях» і рядок розділів. */
export const SOON = { bi: 6, line: 4, auto: 4, docker: 1, project: 9 }

export function Sections({ p, active }: { p: Progress; active: string }) {
  const done = doneIn(p)
  return <SectionBar active={active} items={[
    { id: 'sql', name: 'SQL', done: done.sql, total: SQL_TOPICS.length },
    { id: 'python', name: 'Python', done: done.python, total: PYTHON_TOPICS.length },
    { id: 'git', name: 'Git і GitHub', done: done.git, total: GIT.length },
    { id: 'bi', name: 'Power BI', total: SOON.bi },
    { id: 'vyrobnytstvo', name: 'Виробництво', total: SOON.line },
    { id: 'avtomatyzatsiia', name: 'Автоматизація', total: SOON.auto + SOON.docker },
    { id: 'proiekt', name: 'Проєкт', total: SOON.project },
    { id: 'robota', name: 'Робота' },
  ]} />
}
