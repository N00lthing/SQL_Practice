import type { ComponentChildren } from 'preact'
import { SectionBar } from '../app/nav'
import { SQL_TOPICS, TOPICS, topicIds } from '../content'
import type { Topic } from '../content/types'
import { topicState, type Progress } from '../progress/model'

export const video = (time: string) => {
  const s = time.split(':').reduce((n, x) => n * 60 + Number(x), 0)
  return `https://www.youtube.com/watch?v=SSKVgrwhzus&t=${s}s`
}
export const Out = ({ href, children }: { href: string; children: ComponentChildren }) =>
  <a class="link" href={href} target="_blank" rel="noopener">{children}</a>

const forms = new Intl.PluralRules('uk')
export const plural = (n: number, one: string, few: string, many: string) =>
  `${n} ${{ one, few }[forms.select(n) as string] ?? many}`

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
