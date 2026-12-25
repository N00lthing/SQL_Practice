import type { ComponentChildren } from 'preact'
import { SectionBar } from '../app/nav'
import { SQL_TOPICS, TOPICS, topicIds } from '../content'
import type { Topic } from '../content/types'
import { day, plus, topicState, type Day, type Progress } from '../progress/model'

export const video = (time: string) => {
  const s = time.split(':').reduce((n, x) => n * 60 + Number(x), 0)
  return `https://www.youtube.com/watch?v=SSKVgrwhzus&t=${s}s`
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
export function nextStep(p: Progress) {
  for (const t of TOPICS) {
    if (['silver', 'gold'].includes(stateOf(p, t).metal)) continue
    const n = t.lessons.findIndex((l) => !p.lessons[l.id])
    if (n >= 0) return { href: `#/zaniattia/${t.lessons[n].id}`, label: `Почати заняття ${n + 1}`, about: `${t.lessons[n].title}, близько 25 хвилин` }
    return { href: `#/perevirka/${t.id}`, label: `Перевірка теми ${t.id.slice(4)}`, about: '6 завдань, 30–40 хвилин' }
  }
}

export const stateOf = (p: Progress, t: Topic) => topicState(p, t.id, topicIds(t))

export function Sections({ p, active }: { p: Progress; active: string }) {
  const done = TOPICS.filter((t) => ['silver', 'gold'].includes(stateOf(p, t).metal)).length
  return <SectionBar active={active} items={[
    { id: 'sql', name: 'SQL', done, total: SQL_TOPICS.length },
    { id: 'python', name: 'Python', total: 13 },
    { id: 'git', name: 'Git і GitHub', total: 3 },
    { id: 'de', name: 'Data Engineering', total: 4 },
    { id: 'proiekt', name: 'Проєкт', total: 9 },
    { id: 'robota', name: 'Робота' },
  ]} />
}
