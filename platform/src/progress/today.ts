import { topicIds } from '../content'
import type { Topic } from '../content/types'
import { day, lastDay, plus, topicState, type Progress } from './model'

export type Step = {
  kind: 'lesson' | 'check' | 'review'
  id: string
  minutes: number
  topic?: Topic
  n?: number
}

/** Усі ще не закриті кроки по темах: спершу вже почата тема, далі порядок відео. */
export function ahead(p: Progress, topics: Topic[]): Step[] {
  const out: Step[] = []
  const begun = (t: Topic) => t.lessons.some((l) => p.lessons[l.id] || p.session.now?.lesson === l.id)
  for (const topic of [...topics.filter(begun), ...topics.filter((t) => !begun(t))]) {
    const metal = topicState(p, topic.id, topicIds(topic)).metal
    if (metal === 'silver' || metal === 'gold') continue
    topic.lessons.forEach((l, i) => {
      if (!p.lessons[l.id]) out.push({ kind: 'lesson', id: l.id, minutes: 25, topic, n: i + 1 })
    })
    out.push({ kind: 'check', id: topic.id, minutes: 35, topic })
  }
  return out
}

/** План на 25 або 50 хвилин та до трьох кроків у запасі. */
export function planFor(time: 25 | 50, steps: Step[], review?: Step): { plan: Step[]; rest: Step[] } {
  if (!steps.length) return { plan: review ? [review] : [], rest: [] }
  const plan: Step[] = [steps[0]]
  let used = 1
  if (time === 50) {
    if (steps[0].kind === 'lesson' && steps[1]?.kind === 'lesson') {
      plan.push(steps[1])
      used = 2
    } else if (review) {
      plan.push(review)
    }
  }
  const rest = [...(review && !plan.includes(review) ? [review] : []), ...steps.slice(used)].slice(0, 3)
  return { plan, rest }
}

/** Заняття й перевірки, завершені сьогодні (спершу заняття, потім перевірки). */
export function doneToday(p: Progress, topics: Topic[], now: Date): Step[] {
  const today = day(now)
  const lessons: Step[] = []
  const checks: Step[] = []
  for (const topic of topics) {
    topic.lessons.forEach((l, i) => {
      if (p.lessons[l.id] && day(p.lessons[l.id]) === today)
        lessons.push({ kind: 'lesson', id: l.id, minutes: 25, topic, n: i + 1 })
    })
    if (Object.values(p.checks).some((c) => c.topic === topic.id && day(c.at) === today))
      checks.push({ kind: 'check', id: topic.id, minutes: 35, topic })
  }
  return [...lessons, ...checks]
}

/** Чи остання активність (у завданнях або журналі) була щонайменше 14 днів тому. */
export function wasAway(p: Progress, now: Date): boolean {
  const last = lastDay(p)
  return !!last && day(last) <= plus(now, -14)
}
