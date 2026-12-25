import { describe, expect, test } from 'vitest'
import { codeDone, codeFailed, codeShown, open, over, place, quick, readTheory, solved, tick } from '../src/progress/lesson'
import { answer, empty, parse, type Progress } from '../src/progress/model'

const now = new Date(2027, 0, 10, 20), later = new Date(2027, 0, 12, 20)
const plan = { id: 'L', theory: 1, tasks: ['c1', 'c2', 'c3', 'f1', 'k1', 'c4', 'k2'] }
const kind = (id: string) => ({ c: 'choice', f: 'fill', k: 'code', w: 'choice' })[id[0]]!
const ref = (id: string) => ({ id, topic: 'T', kind: kind(id) })
const start = (p: Progress = empty()) => open(p, plan, now, () => true)
const q = (p: Progress, id: string, r: 'right' | 'wrong' | 'helped') => {
  expect(p.session.now!.tasks[p.session.now!.at]).toBe(id)
  return quick(p, plan, ref(id), r, now, kind)
}

describe('заняття', () => {
  test('спершу до трьох повторень, потім теорія й завдання', () => {
    let p = empty()
    for (const id of ['w1', 'w2', 'w3', 'w4', 'c1']) p = answer(p, ref(id), 'wrong', new Date(2027, 0, 8))
    expect(start(p).session.now!.tasks).toEqual(['w1', 'w2', 'w3', 'theory:0', ...plan.tasks])
  })
  test('незакінчене продовжується, закінчене вчора починається знову', () => {
    const p = readTheory(start(), now)
    expect(open(p, plan, later, () => true)).toBe(p)
    const done = { ...p, session: { ...p.session, now: { ...p.session.now!, at: 8 } } }
    expect(open(done, plan, now, () => true)).toBe(done)
    expect(open(done, plan, later, () => true).session.now!.at).toBe(0)
  })
  test('дві правильні підряд прибирають легші до коду, але не далі', () => {
    const p = q(q(readTheory(start(), now), 'c1', 'right'), 'c2', 'right')
    expect(p.session.now!.tasks).toEqual(['theory:0', 'c1', 'c2', 'f1', 'k1', 'c4', 'k2'])
  })
  test('помилка повертає завдання в кінець один раз і не дає пропускати', () => {
    let p = q(q(readTheory(start(), now), 'c1', 'wrong'), 'c2', 'right')
    expect(p.session.now!.tasks).toEqual(['theory:0', ...plan.tasks, 'c1'])
    expect(place(p.session.now!, 8, plan)).toMatchObject({ kind: 'again', n: 1, total: 1 })
    p = q(p, 'c3', 'right')
    expect(p.session.now!.tasks).toEqual(['theory:0', ...plan.tasks, 'c1'])
    p = q(p, 'f1', 'right')
    p = codeDone(p, plan, ref('k1'), 'a', now)
    p = q(p, 'c4', 'helped')
    p = codeDone(p, plan, ref('k2'), 'b', now)
    expect(over(p.session.now!)).toBe(false)
    expect(p.lessons.L).toBeUndefined()
    p = q(p, 'c1', 'wrong')
    expect(over(p.session.now!)).toBe(true)
    expect(p.lessons.L).toBe(now.toISOString())
    expect(p.log[now.toISOString()].tasks).toBe(8)
    expect(parse(JSON.stringify(p))).toEqual(p)
  })
  test('лічильник: завдання окремо від теорії', () => {
    const p = q(readTheory(start(), now), 'c1', 'wrong')
    expect(place(p.session.now!, 1, plan)).toEqual({ kind: 'task', n: 1, total: 7, done: 1 })
    expect(place(p.session.now!, 0, plan)).toEqual({ kind: 'theory', n: 1, total: 1, done: 1 })
  })
})

describe('код', () => {
  const k = ref('k1')
  test('друга спроба: одна помилка в журналі, код збережено, чернетки немає', () => {
    let p = start()
    p = codeFailed(codeFailed({ ...p, drafts: { k1: { code: 'x', at: now.toISOString(), later: false } } }, plan, k, now), plan, k, now)
    expect(p.session.now!.tries.k1).toBe(2)
    p = codeDone(p, plan, k, 'SELECT 1', now)
    expect(p.tasks.k1).toMatchObject({ wrong: 1, right: 1, last: 1, due: '2027-01-11' })
    expect(Object.keys(p.drafts)).toEqual([solved('k1')])
  })
  test('після розв’язку завдання лишається «з допомогою»', () => {
    const p = codeDone(codeFailed(codeShown(codeShown(start(), plan, k, now), plan, k, now), plan, k, now), plan, k, 'a', now)
    expect(p.tasks.k1).toMatchObject({ helped: true, right: 0, wrong: 0, last: 0, due: '2027-01-11' })
  })
  test('у повторенні невдала спроба з розв’язком це одна помилка теми', () => {
    let p = start(answer(empty(), ref('kw'), 'wrong', new Date(2027, 0, 8)))
    expect(p.session.now!.tasks[0]).toBe('kw')
    p = codeShown(codeFailed(p, plan, ref('kw'), now), plan, ref('kw'), now)
    expect(p.misses.T.n).toBe(1)
    expect(codeDone(p, plan, ref('kw'), 'a', now).misses.T.n).toBe(1)
  })
})
test('хвилини додаються до заняття', () => expect(tick(tick(start(), 0.5), 0.5).log[now.toISOString()].minutes).toBe(1))
