import { expect, test } from 'vitest'
import oldPython from '../src/content/old/python.json'
import oldSql from '../src/content/old/sql.json'
import { known, WORK } from '../src/content'
import { answer, empty, merge, parse, queue, topicState, type Progress } from '../src/progress/model'
import { change, finish, left, linkOk, noWork, toggled } from '../src/progress/work'

const at = (d: string) => new Date(`2027-${d}T12:00:00`)
const none = { lessons: [], tasks: [] }, T = 'git-02', R: [string, string] = ['git-02-r1', 'git-02-r2']
const metal = (p: Progress) => topicState(p, T, none).metal
const full = { steps: Array(6).fill(true), link: 'https://github.com/a/b/pull/1', note: 'Той самий рядок змінено двічі.' }
const silver = () => finish(change(empty(), T, 6, full, at('01-10')), T, 6, R, at('01-10'))

test('чого бракує до срібла', () => {
  expect(left(noWork(), 6)).toEqual({ steps: 6, proof: true, note: true })
  expect(left({ ...noWork(), ...full, link: '', file: { name: 'a.txt', size: 1 } }, 6)).toEqual({ steps: 0, proof: false, note: false })
  expect(['http://github.com/a', 'github.com/a', 'https://github.com/', 'javascript:alert(1)', 'https://github.com/a/b'].map(linkOk)).toEqual([false, false, false, false, true])
  expect(toggled(noWork(), 3, 2)).toEqual([false, false, true])
})
test('без доказу теми не завершити', () => {
  const p = change(empty(), T, 6, { ...full, link: '' }, at('01-10'))
  expect(finish(p, T, 6, R, at('01-10'))).toBe(p)
  expect(metal(p)).toBe('learning')
})
test('срібло, через 7 днів золото, через 21 контрольна', () => {
  const p = silver()
  expect(metal(p)).toBe('silver')
  expect(queue(p, at('01-16'), known)).toEqual([])
  expect(queue(p, at('01-17'), known)).toEqual([R[0]])
  const gold = answer(p, { id: R[0], topic: T, check: true }, 'right', at('01-17'), true)
  expect(metal(gold)).toBe('gold')
  expect(gold.tasks[R[1]]).toMatchObject({ due: '2027-01-31', control: '2027-01-31' })
})
test('знята позначка або прибране посилання повертають «вчу»', () => {
  const p = silver()
  expect(metal(change(p, T, 6, { steps: toggled(p.work[T], 6, 0) }, at('01-11')))).toBe('learning')
  expect(metal(change(p, T, 6, { link: '' }, at('01-11')))).toBe('learning')
  const other = change(p, T, 6, { link: 'https://github.com/a/c' }, at('01-11'))
  expect(other.work[T].done).toBe(p.work[T].done)
})
test('копія: завершене не затирає новіша незакінчена робота, старі копії читаються', () => {
  const p = silver(), fresh = change(empty(), T, 6, { steps: [true] }, at('02-01'))
  expect(merge(p, fresh).work[T].done).toBeTruthy()
  expect(merge(fresh, p).work[T].done).toBeTruthy()
  expect(parse(JSON.stringify(p))).toEqual(p)
  const { work: _, ...old } = empty()
  expect(parse(JSON.stringify(old)).work).toEqual({})
  expect(() => parse(JSON.stringify({ ...p, work: { [T]: { ...p.work[T], steps: [null] } } }))).toThrow()
})
test('питання після срібла є на платформі', () => { for (const t of WORK) for (const q of t.review) expect(known(q.id)).toBe(true) })

test('кожне завдання зі старих тренажерів є на платформі', () => {
  expect([...oldSql, ...oldPython].map((t) => t.id).filter((id) => !known(id))).toEqual([])
})
