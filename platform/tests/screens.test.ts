import { expect, test, vi } from 'vitest'
import { findLesson } from '../src/content'
import { solved } from '../src/progress/lesson'
import { empty } from '../src/progress/model'
import { oneLine, tryText } from '../src/screens/code-task'
import { codeFile } from '../src/screens/summary'

// рушії потребують браузера, а тут перевіряємо лише тексти
vi.mock('../src/engine/runner', () => ({}))

test('«Було / Стало» лише тоді, коли відрізняється рівно один рядок', () => {
  expect(oneLine('SELECT a\nFROM t\nORDER BY a', 'SELECT a\nFROM t\nORDER BY a DESC')).toEqual({ line: 3, was: 'ORDER BY a', now: 'ORDER BY a DESC' })
  expect(oneLine('select  a\nfrom t', 'SELECT a\nFROM t')).toBeUndefined()
  expect(oneLine('', 'SELECT a\nFROM t')).toBeUndefined()
  expect(oneLine('SELECT b\nFROM x', 'SELECT a\nFROM t')).toBeUndefined()
})
test('назва спроби', () => expect([1, 2, 5, 9].map(tryText)).toEqual(['', 'з другої спроби', 'з п’ятої спроби', 'спроб: 9']))
test('файл .sql містить лише зарахований код, умови закоментовані', () => {
  const { topic, lesson, n } = findLesson('sql-11-3')!
  const p = empty()
  expect(codeFile(p, topic, lesson, n)).toBe('')
  p.drafts = { 'sql-11-11': { code: 'чернетка', at: '', later: false }, [solved('sql-11-12')]: { code: 'SELECT 1;\n', at: '', later: false } }
  const file = codeFile(p, topic, lesson, n)
  expect(file).not.toContain('чернетка')
  expect(file.split('\n').filter((l) => l && !l.startsWith('-- '))).toEqual(['SELECT 1;'])
})
