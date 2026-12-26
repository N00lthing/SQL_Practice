import { describe, expect, it } from 'vitest'
import type { Topic } from '../src/content/types'
import { empty, PASS, type Progress } from '../src/progress/model'
import { ahead, doneToday, planFor, wasAway, type Step } from '../src/progress/today'

const makeTopic = (id: string, lessonIds: string[]): Topic => ({
  id,
  name: `Topic ${id}`,
  sub: '',
  video: '',
  can: [],
  atWork: '',
  lessons: lessonIds.map((lid, i) => ({
    id: lid,
    title: `Lesson ${i + 1}`,
    file: `${lid}.sql`,
    video: '',
    theory: [],
    tasks: [`${lid}-t1`],
  })),
  checks: [[`${id}-c1`, `${id}-c2`, `${id}-c3`, `${id}-c4`, `${id}-c5`, `${id}-c6`]],
  weak: {},
})

const t1 = makeTopic('sql-11', ['sql-11-1', 'sql-11-2', 'sql-11-3'])
const t2 = makeTopic('sql-12', ['sql-12-1', 'sql-12-2'])
const review: Step = { kind: 'review', id: 'review', minutes: 12 }
const passedResults = (topic: Topic) =>
  Object.fromEntries(topic.checks[0].map((id, i) => [id, i < PASS]))

const now = new Date(2026, 11, 26, 12, 0, 0)
const daysAgo = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 10, 0, 0).toISOString()

describe('ahead', () => {
  it('lists all unfinished lessons in order and then the check', () => {
    const p = empty()
    const steps = ahead(p, [t1])
    expect(steps.map((s) => [s.kind, s.id, s.minutes, s.n])).toEqual([
      ['lesson', 'sql-11-1', 25, 1],
      ['lesson', 'sql-11-2', 25, 2],
      ['lesson', 'sql-11-3', 25, 3],
      ['check', 'sql-11', 35, undefined],
    ])
  })

  it('omits completed lessons and keeps the check when one lesson is left', () => {
    const p: Progress = {
      ...empty(),
      lessons: { 'sql-11-1': daysAgo(2), 'sql-11-2': daysAgo(1) },
    }
    const steps = ahead(p, [t1])
    expect(steps.map((s) => [s.kind, s.id, s.n])).toEqual([
      ['lesson', 'sql-11-3', 3],
      ['check', 'sql-11', undefined],
    ])
  })

  it('skips silver and gold topics and continues with the next topic', () => {
    const p: Progress = {
      ...empty(),
      checks: {
        'sql-11@1': { topic: 'sql-11', at: daysAgo(10), results: passedResults(t1) },
      },
      gold: { 'sql-12': daysAgo(1) },
    }
    expect(ahead(p, [t1, t2])).toEqual([])

    const pSilver: Progress = {
      ...empty(),
      checks: {
        'sql-11@1': { topic: 'sql-11', at: daysAgo(3), results: passedResults(t1) },
      },
    }
    expect(ahead(pSilver, [t1, t2]).map((s) => s.id)).toEqual(['sql-12-1', 'sql-12-2', 'sql-12'])
  })
})

describe('planFor', () => {
  const all = ahead(empty(), [t1])

  it('takes one step for 25 minutes and puts review first in rest (max 3)', () => {
    const { plan, rest } = planFor(25, all, review)
    expect(plan.map((s) => s.id)).toEqual(['sql-11-1'])
    expect(rest.map((s) => s.id)).toEqual(['review', 'sql-11-2', 'sql-11-3'])
  })

  it('takes two lessons for 50 minutes when both first steps are lessons', () => {
    const { plan, rest } = planFor(50, all, review)
    expect(plan.map((s) => s.id)).toEqual(['sql-11-1', 'sql-11-2'])
    expect(rest.map((s) => s.id)).toEqual(['review', 'sql-11-3', 'sql-11'])
  })

  it('takes lesson plus review for 50 minutes when only one lesson is left before check', () => {
    const oneLeft = ahead({ ...empty(), lessons: { 'sql-11-1': daysAgo(2), 'sql-11-2': daysAgo(1) } }, [t1])
    const { plan, rest } = planFor(50, oneLeft, review)
    expect(plan.map((s) => s.id)).toEqual(['sql-11-3', 'review'])
    expect(rest.map((s) => s.id)).toEqual(['sql-11'])

    const noReview = planFor(50, oneLeft)
    expect(noReview.plan.map((s) => s.id)).toEqual(['sql-11-3'])
    expect(noReview.rest.map((s) => s.id)).toEqual(['sql-11'])
  })

  it('takes check plus review for 50 minutes when only check remains', () => {
    const checkOnly = all.slice(-1)
    const { plan, rest } = planFor(50, checkOnly, review)
    expect(plan.map((s) => s.id)).toEqual(['sql-11', 'review'])
    expect(rest).toEqual([])
  })

  it('handles nothing left with and without review', () => {
    expect(planFor(25, [], review)).toEqual({ plan: [review], rest: [] })
    expect(planFor(50, [], review)).toEqual({ plan: [review], rest: [] })
    expect(planFor(25, [])).toEqual({ plan: [], rest: [] })
    expect(planFor(50, [])).toEqual({ plan: [], rest: [] })
  })
})

describe('doneToday', () => {
  it('returns lessons completed today followed by checks completed today', () => {
    const p: Progress = {
      ...empty(),
      lessons: {
        'sql-11-1': daysAgo(1),
        'sql-11-2': daysAgo(0),
        'sql-12-1': daysAgo(0),
      },
      checks: {
        'sql-11@today': { topic: 'sql-11', at: daysAgo(0), results: passedResults(t1) },
        'sql-12@old': { topic: 'sql-12', at: daysAgo(2), results: passedResults(t2) },
      },
    }
    expect(doneToday(p, [t1, t2], now).map((s) => [s.kind, s.id, s.n])).toEqual([
      ['lesson', 'sql-11-2', 2],
      ['lesson', 'sql-12-1', 1],
      ['check', 'sql-11', undefined],
    ])
  })

  it('returns empty array when nothing was done today', () => {
    const p: Progress = {
      ...empty(),
      lessons: { 'sql-11-1': daysAgo(1) },
    }
    expect(doneToday(p, [t1], now)).toEqual([])
  })
})

describe('wasAway', () => {
  it('returns false with no dated activity', () => {
    expect(wasAway(empty(), now)).toBe(false)
    const migrated: Progress = {
      ...empty(),
      tasks: {
        s001: { right: 1, wrong: 0, last: 1, helped: false, at: null, step: 0, due: null },
      },
    }
    expect(wasAway(migrated, now)).toBe(false)
  })

  it('checks the 14-day threshold after a break', () => {
    const taskAt = (at: string): Progress => ({
      ...empty(),
      tasks: { s001: { right: 1, wrong: 0, last: 1, helped: false, at, step: 1, due: null } },
    })
    expect(wasAway(taskAt(daysAgo(13)), now)).toBe(false)
    expect(wasAway(taskAt(daysAgo(14)), now)).toBe(true)
    expect(wasAway(taskAt(daysAgo(30)), now)).toBe(true)
  })

  it('uses the latest timestamp across both tasks and log', () => {
    const p: Progress = {
      ...empty(),
      tasks: { s001: { right: 1, wrong: 0, last: 1, helped: false, at: daysAgo(20), step: 1, due: null } },
      log: { a: { at: daysAgo(5), minutes: 10, tasks: 3 } },
    }
    expect(wasAway(p, now)).toBe(false)

    const oldLog: Progress = {
      ...empty(),
      log: { a: { at: daysAgo(14), minutes: 20, tasks: 5 } },
    }
    expect(wasAway(oldLog, now)).toBe(true)
  })
})
