import { describe, expect, test, vi } from 'vitest'
import { TOPICS } from '../src/content'
import { answerExam, answerReview, closeExam, openExam } from '../src/progress/exam'
import { solved } from '../src/progress/lesson'
import { answer, controlOf, empty, merge, mistakes, parse, queue, topicState, type Progress } from '../src/progress/model'
import { reviewMinutes } from '../src/screens/review'

vi.mock('../src/engine/runner', () => ({}))
const at = (d: number, h = 20) => new Date(2027, 0, d, h)
const sets = [['k1', 'k2', 'k3', 'c1', 'k4', 'c2'], ['x1', 'x2', 'x3', 'x4', 'x5', 'x6']]
const isCode = (id: string) => id[0] === 'k'
const has = { lessons: [], tasks: [] }
const go = (p: Progress, oks: boolean[], d = 1) => oks.reduce((q, ok) => answerExam(q, 'T', { ok, note: ok ? '' : 'Інше', code: 'SELECT 1' }, at(d), isCode), openExam(p, 'T', sets, at(d)))
const T = true, F = false
const check = (id: string) => ({ id, topic: 'T', check: true })

describe('перевірка', () => {
  test('продовжується з того самого місця й не чіпає заняття', () => {
    const p = go({ ...empty(), session: { at: at(1).toISOString(), now: { lesson: 'L', start: at(1).toISOString(), tasks: ['a'], at: 0, tries: {}, helped: [] } } }, [T, F])
    expect(openExam(p, 'T', sets, at(3))).toBe(p)
    expect(p.exams.T.answers).toHaveLength(2)
    expect(p.checks).toEqual({})
    expect(p.tasks).toEqual({})
    expect(p.session.now!.lesson).toBe('L')
    expect(parse(JSON.stringify(p))).toEqual(p)
  })
  test('4 із 6 срібла не дає, 5 із 6 дає, код зберігається лише правильний', () => {
    expect(topicState(go(empty(), [T, T, F, T, F, T]), 'T', has).metal).toBe('none')
    const p = go(empty(), [T, T, F, T, T, T])
    expect(topicState(p, 'T', has).metal).toBe('silver')
    expect(Object.keys(p.drafts)).toEqual(['k1', 'k2', 'c1', 'k4', 'c2'].map(solved))
    expect(p.log[at(1).toISOString()].tasks).toBe(6)
  })
  test('після результату нова перевірка має інший набір, незакінчену не закриває', () => {
    const p = go(empty(), [F, F, F, F, F, F])
    expect(openExam(closeExam(p, 'T'), 'T', sets, at(1, 21)).exams.T.tasks).toEqual(sets[1])
    const half = go(empty(), [T])
    expect(closeExam(half, 'T')).toBe(half)
  })
  test('закінчене на одному пристрої не оживає з іншого', () => {
    const half = go(empty(), [T, T]), full = closeExam([T, T, T, T].reduce((q, ok) => answerExam(q, 'T', { ok, note: '' }, at(1), isCode), half), 'T')
    expect(merge(full, half).exams).toEqual({})
    expect(merge(empty(), half).exams.T.answers).toHaveLength(2)
  })
})

describe('контрольні', () => {
  const p = go(empty(), [T, T, F, T, T, T])
  test('одна через 7 днів, інша через 21', () => {
    expect(p.tasks.k1.due).toBe('2027-01-08')
    expect(p.tasks.k2).toMatchObject({ due: '2027-01-22', control: '2027-01-22' })
    expect(controlOf(p, check('k1'), at(7))).toBe(0)
    expect(controlOf(p, check('k1'), at(8))).toBe(7)
    expect(controlOf(p, check('k2'), at(21))).toBe(0)
    expect(controlOf(p, check('k2'), at(22))).toBe(21)
    expect(parse(JSON.stringify(p))).toEqual(p)
  })
  const gold = answer(p, check('k1'), 'right', at(8), true)
  test('помилка через 21 день: золото лишається, тему варто освіжити', () => {
    expect(topicState(gold, 'T', has)).toEqual({ metal: 'gold', refresh: false })
    const bad = answer(gold, check('k2'), 'wrong', at(22), true)
    expect(topicState(bad, 'T', has)).toEqual({ metal: 'gold', refresh: true })
    expect(bad.tasks.k2.control).toBeUndefined()
    expect(topicState(answer(bad, check('k2'), 'right', at(23), true), 'T', has).refresh).toBe(false)
    expect(topicState(answer(gold, check('k2'), 'helped', at(22), true), 'T', has).refresh).toBe(true)
  })
  test('правильно через 21 день: освіжати не треба, контрольної більше немає', () => {
    const ok = answer(gold, check('k2'), 'right', at(25), true)
    expect(topicState(ok, 'T', has)).toEqual({ metal: 'gold', refresh: false })
    expect(ok.tasks.k2.control).toBeUndefined()
  })
  test('помилка до строку контрольну не скасовує', () => {
    const early = answer(gold, check('k2'), 'wrong', at(10))
    expect(early.tasks.k2).toMatchObject({ due: '2027-01-11', control: '2027-01-22' })
    expect(topicState(early, 'T', has).refresh).toBe(false)
  })
})

test('повторення: у журналі одна помилка, розв’язок не стає правильною відповіддю', () => {
  const t = { id: 'a', topic: 'T' }
  let p = answerReview(empty(), t, 'wrong', { tries: 0, helped: false }, at(1))
  p = answerReview(p, t, 'wrong', { tries: 1, helped: false }, at(1))
  expect(p.tasks.a).toMatchObject({ wrong: 1, due: '2027-01-02' })
  expect(p.misses.T.n).toBe(1)
  p = answerReview(p, t, 'right', { tries: 1, helped: false }, at(1))
  expect(p.tasks.a).toMatchObject({ right: 1, due: '2027-01-02' })
  expect(p.misses.T.n).toBe(1)
  const h = answerReview(empty(), t, 'helped', { tries: 0, helped: false }, at(1))
  expect(answerReview(h, t, 'right', { tries: 0, helped: true }, at(1))).toBe(h)
  expect(queue(p, at(1), () => true)).toEqual([])
  expect(mistakes(p, () => true)).toEqual(['a'])
})
test('копія, зроблена до появи перевірок, читається', () => {
  const { exams: _, ...old } = empty()
  expect(parse(JSON.stringify(old))).toEqual(empty())
  expect(() => parse(JSON.stringify({ ...empty(), exams: { T: { at: 'x' } } }))).toThrow()
})
test('кожне завдання перевірки веде до заняття', () => {
  for (const t of TOPICS) for (const id of t.checks.flat()) expect(t.lessons[t.weak[id] - 1], id).toBeDefined()
  expect(reviewMinutes(TOPICS[0].checks[0])).toBe(22)
})
