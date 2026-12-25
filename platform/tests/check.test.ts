import { expect, test } from 'vitest'
import { compare } from '../src/check/compare'
import { findCyrillic } from '../src/check/cyrillic'
import { count } from '../src/check/grade'
import { open, parse } from '../src/progress/store'

const T = (rows: (string | null)[][], columns = ['a', 'b'], types = [23, 25]) => ({ columns, types, rows })
const why = (d: ReturnType<typeof compare>) => (d.ok ? 'ok' : d.why)

test('порівняння таблиць', () => {
  const e = T([['1', 'x'], ['2', null]])
  expect(why(compare(T([['2', null], ['1', 'x']]), e))).toBe('ok')
  expect(why(compare(T([['2', null], ['1', 'x']]), e, true))).toBe('order')
  expect(why(compare(T([['1', 'x'], ['2', '']]), e))).toBe('rows')
  expect(why(compare(T([['1', 'x']]), e))).toBe('count')
  expect(why(compare(T(e.rows, ['a', 'c']), e))).toBe('columns')
  expect(why(compare(undefined, e))).toBe('empty')
  // дублікати рахуються
  expect(why(compare(T([['1', 'x'], ['1', 'x'], ['2', 'y']]), T([['1', 'x'], ['2', 'y'], ['2', 'y']])))).toBe('rows')
})
test('числа рівні за значенням, текст ні', () => {
  expect(why(compare(T([['80.00', 'x']], undefined, [1700, 25]), T([['80', 'x']])))).toBe('ok')
  expect(why(compare(T([['100', 'x']]), T([['1', 'x']])))).toBe('rows')
  expect(why(compare(T([['1', '80.0']]), T([['1', '80']])))).toBe('rows')
})
test('українські літери в коді', () => {
  expect(findCyrillic('SELECT id,\n sсore FROM t', 'sql')).toEqual({ word: 'sсore', letter: 'с', line: 2 })
  expect(findCyrillic("SELECT 'sсore' AS імʼя -- sсore\n/* sсore */ FROM t", 'sql')).toBeUndefined()
  expect(findCyrillic('SELECT 1 AS "сума"', 'sql')).toBeUndefined()
  expect(findCyrillic('х = 1', 'python')?.letter).toBe('х')
  expect(findCyrillic('s = "сума" # sсore\nt = """sсore\n"""', 'python')).toBeUndefined()
})
test('рядок, рядки, рядків', () => expect([1, 3, 5, 11, 21].map(count)).toEqual(['1 рядок', '3 рядки', '5 рядків', '11 рядків', '21 рядок']))
test('копія прогресу', () => {
  const m = new Map<string, string>()
  const box = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage
  const s = open('de.t', box)
  const p = { v: 1 as const, tasks: { a: { right: 1, wrong: 0, at: '2026-12-25T10:00:00Z' } }, drafts: { a: 'ї' } }
  s.write(p)
  expect(s.read()).toEqual(p)
  for (const bad of ['', '[]', '{"v":2}', '{"v":1,"tasks":{"a":{"right":"1"}},"drafts":{}}']) expect(() => parse(bad)).toThrow('копії')
})

test('фарбуємо лише клітинки, які відрізняються', async () => {
  const { badCells } = await import('../src/check/compare')
  const t = (rows: string[][]) => ({ columns: ['id', 'c'], types: [23, 23], rows })
  expect(badCells(t([['1', '1'], ['4', '3']]), [0], t([['6', '1'], ['4', '3']]), [0])).toEqual([[true, false]])
  expect(badCells(t([['1', '1']]), [0], t([]), [])).toEqual([[true, true]])
})
