import { describe, expect, test } from 'vitest'
import { answer, day, easeIn, empty, finishCheck, fromOld, merge, minutes, parse, pickCheck, plus, queue, readOld, moved, topicState, type Progress } from '../src/progress/model'

const at = (d: string, h = 20) => new Date(2027, Number(d.slice(0, 2)) - 1, Number(d.slice(3)), h)
const t = { id: 'x', topic: 'T' }
const all = () => true
const has = { lessons: ['L1'], tasks: ['x', 'c1'] }
const six = (ok: number) => [1, 2, 3, 4, 5, 6].map((n) => ({ id: `c${n}`, ok: n <= ok, code: n !== 1 }))

describe('повторення', () => {
  test('1, 3, 7, 21 день, потім засвоєно', () => {
    let p = empty(), now = at('01-04')
    for (const gap of [1, 3, 7, 21]) {
      p = answer(p, t, 'right', now)
      expect(p.tasks.x.due).toBe(plus(now, gap))
      now = new Date(now.getFullYear(), now.getMonth(), now.getDate() + gap, 9)
      expect(queue(p, now, all)).toEqual(['x'])
    }
    expect(answer(p, t, 'right', now).tasks.x.due).toBeNull()
  })
  test('помилка і розв’язок повертають завтра', () => {
    const p = answer(answer(empty(), t, 'right', at('01-04')), t, 'wrong', at('01-05'))
    expect(p.tasks.x).toMatchObject({ step: 0, due: '2027-01-06', right: 1, wrong: 1, last: 0 })
    expect(answer(p, t, 'helped', at('01-06')).tasks.x).toMatchObject({ helped: true, due: '2027-01-07', wrong: 1 })
  })
  test('правильно в той самий день після помилки не відсуває завтрашнє', () => {
    const p = answer(answer(empty(), t, 'wrong', at('01-04')), t, 'right', at('01-04', 21))
    expect(p.tasks.x).toMatchObject({ step: 0, due: '2027-01-05', last: 1 })
  })
  test('невідомі завдання в чергу не йдуть', () => {
    expect(queue(answer(empty(), t, 'wrong', at('01-04')), at('01-09'), () => false)).toEqual([])
  })
  test('після перерви 8 сьогодні, решта по 10 на день', () => {
    let p = empty()
    for (let i = 0; i < 40; i++) p = answer(p, { id: `t${i}`, topic: 'T' }, i % 2 ? 'right' : 'wrong', at('01-04'))
    expect(easeIn(p, at('01-10'), all)).toBe(p)
    const now = at('01-20'), q = easeIn(p, now, all)
    expect(queue(q, now, all)).toHaveLength(8)
    expect(queue(q, now, all).every((id) => q.tasks[id].last === 1)).toBe(true)
    expect(queue(q, at('01-21'), all)).toHaveLength(18)
    expect(queue(q, at('01-24'), all)).toHaveLength(40)
  })
})

describe('метал', () => {
  const now = at('01-10')
  test('не почато, вчу, срібло', () => {
    expect(topicState(empty(), 'T', has).metal).toBe('none')
    expect(topicState(answer(empty(), t, 'wrong', now), 'T', has).metal).toBe('learning')
    expect(topicState(finishCheck(empty(), 'k', 'T', six(4), now), 'T', has).metal).toBe('learning')
    expect(topicState(finishCheck(empty(), 'k', 'T', six(5), now), 'T', has).metal).toBe('silver')
  })
  test('золото через 7 днів після срібла, не раніше', () => {
    const p = finishCheck(empty(), 'k', 'T', six(5), now)
    expect(p.tasks.c2.due).toBe('2027-01-17')
    expect(p.tasks.c6.due).toBe('2027-01-11')
    const c = { id: 'c2', topic: 'T', check: true }
    expect(answer(p, c, 'right', at('01-16'), true).gold.T).toBeUndefined()
    expect(answer(p, t, 'right', at('01-17'), true).gold.T).toBeUndefined()
    expect(answer(p, c, 'helped', at('01-17'), true).gold.T).toBeUndefined()
    const g = answer(answer(p, c, 'wrong', at('01-17'), true), c, 'right', at('01-18'), true)
    expect(topicState(g, 'T', has)).toEqual({ metal: 'gold', refresh: false })
  })
  test('помилка й правильно того самого дня золота не дають', () => {
    const p = finishCheck(empty(), 'k', 'T', six(5), now), c = { id: 'c2', topic: 'T', check: true }
    expect(answer(answer(p, c, 'wrong', at('01-17'), true), c, 'right', at('01-17', 21)).gold.T).toBeUndefined()
  })
  test('дві помилки поспіль: освіжити, метал лишається', () => {
    let p = finishCheck(empty(), 'k', 'T', six(6), now)
    p = answer(answer(p, t, 'wrong', at('01-11'), true), t, 'wrong', at('01-12'), true)
    expect(topicState(p, 'T', has)).toEqual({ metal: 'silver', refresh: true })
    expect(topicState(answer(p, t, 'right', at('01-13'), true), 'T', has).refresh).toBe(false)
  })
  test('друга спроба дає інший набір', () => {
    const sets = [['c1', 'c2'], ['d1', 'd2']]
    expect(pickCheck(empty(), 'T', sets)).toBe(sets[0])
    expect(pickCheck(finishCheck(empty(), 'k', 'T', six(4), now), 'T', sets)).toBe(sets[1])
  })
})

test('хвилини: сьогодні й від понеділка', () => {
  const p = empty()
  const add = (d: string, m: number) => { p.log[d] = { at: at(d).toISOString(), minutes: m, tasks: 1 } }
  add('01-03', 100); add('01-04', 25); add('01-10', 30)
  expect(minutes(p, at('01-10'))).toEqual({ today: 30, week: 55 }) // неділя
  expect(minutes(p, at('01-11'))).toEqual({ today: 0, week: 0 })
})
test('зимовий час не зсуває день', () => expect(plus(new Date(2027, 9, 30, 23, 30), 2)).toBe('2027-11-01'))

describe('два пристрої', () => {
  const a: Progress = { ...answer(empty(), t, 'wrong', at('01-05')), lessons: { L3: at('01-05').toISOString() }, gold: { T: at('01-09').toISOString() } }
  const b: Progress = { ...answer(empty(), t, 'right', at('01-06')), lessons: { L4: at('01-06').toISOString() }, gold: { T: at('01-07').toISOString() } }
  test('нічого не губиться', () => {
    const m = merge(a, b)
    expect(Object.keys(m.lessons).sort()).toEqual(['L3', 'L4'])
    expect(m.tasks.x).toEqual(b.tasks.x)
    expect(m.gold.T).toBe(b.gold.T)
    expect(merge(m, b)).toEqual(m)
    expect(merge(b, a)).toEqual(m)
  })
  test('старий прогрес не перезаписує новий', () => {
    const old = fromOld('{"p":{"17":{"c":2,"w":1,"l":1},"999":{"c":1,"w":0,"l":1},"3":{"c":0,"w":1,"l":0}}}', 's', at('01-08'), (id) => id !== 's017')
    expect(Object.keys(old.tasks).sort()).toEqual(['s003', 's017'])
    expect(old.tasks.s017).toMatchObject({ right: 2, wrong: 1, at: null, due: null })
    expect(old.tasks.s003.due).toBe('2027-01-09')
    const mine = answer(empty(), { id: 's017', topic: 'T' }, 'wrong', at('01-02'))
    expect(merge(mine, old).tasks.s017).toEqual(mine.tasks.s017)
    expect(merge(old, mine).tasks.s017).toEqual(mine.tasks.s017)
    expect(() => fromOld('[]', 's', at('01-08'), all)).toThrow('Старий прогрес')
  })
})

test('копія читається назад, пошкоджена ні', () => {
  let p = finishCheck(answer(empty(), t, 'wrong', at('01-05'), true), 'k', 'T', six(5), at('01-06'))
  p = { ...p, log: { a: { at: at('01-05').toISOString(), minutes: 12.5, tasks: 3 } }, drafts: { x: { code: 'ї', at: at('01-05').toISOString(), later: true } },
    session: { at: at('01-05').toISOString(), now: { lesson: 'L1', start: at('01-05').toISOString(), tasks: ['x'], at: 0, tries: { x: 2 }, helped: ['x'] } } }
  const text = JSON.stringify(p)
  expect(parse(text)).toEqual(p)
  for (const bad of ['', '[]', '{"v":1}', text.replace('"v":1', '"v":2'), text.replace('"minutes":12.5', '"minutes":-1'), text.replace('"step":0', '"step":"0"')])
    expect(() => parse(bad)).toThrow('копії')
})
test('день місцевий', () => expect(day(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05'))

test('експорт старого тренажера: читається, повторне перенесення додає нове, чужий файл ні', () => {
  const file = (c: number) => JSON.stringify({ trainer: 'python', v: 1, data: { p: { 5: { c, w: 0, l: 1 } } } })
  const a = readOld(file(1), at('01-08'), all), b = readOld(file(3), at('01-09'), all)
  expect(a.kind).toBe('p')
  expect(moved(a.old, 'p')).toBe(true)
  expect(moved(a.old, 's')).toBe(false)
  expect(merge(a.old, b.old).tasks.p005.right).toBe(3)
  expect(merge(b.old, a.old).tasks.p005.right).toBe(3)
  for (const bad of ['', '{}', JSON.stringify(empty()), JSON.stringify({ trainer: 'sql' })]) expect(() => readOld(bad, at('01-08'), all)).toThrow()
})
