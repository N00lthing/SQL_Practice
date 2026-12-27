import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { grade, type Engines } from '../src/check/grade'
import { getTask, SQL } from '../src/content'
import type { SqlCode } from '../src/content/types'
import { setup } from '../src/content/tables'
import { runSql } from '../src/engine/sql'
import { lineOf } from '../src/screens/code-task'

// рушій браузера тут не потрібен, запускаємо PostgreSQL напряму
vi.mock('../src/engine/runner', () => ({}))

let db: PGlite, run: Engines
beforeAll(async () => {
  db = await PGlite.create()
  run = { sql: (j) => runSql(db, j), python: () => { throw new Error('тут лише SQL') } }
})

describe.each(SQL)('$name', (topic) => {
  const ids = [...topic.lessons.flatMap((l) => l.tasks), ...topic.checks.flat()]
  const list = ids.map((id) => getTask(id)!.task)

  test('кожне завдання один раз, у перевірці 6 і 4 з них із кодом', () => {
    expect(new Set(ids).size).toBe(ids.length)
    for (const set of topic.checks) {
      expect(set).toHaveLength(6)
      expect(set.filter((id) => getTask(id)!.task.kind === 'code')).toHaveLength(4)
    }
  })
  test('приклади теорії виконуються', async () => {
    for (const t of topic.lessons.flatMap((l) => l.theory)) {
      const { error, table } = await runSql(db, { setup: setup(t.tables!), code: t.code })
      expect(error, t.title).toBeUndefined()
      expect(table!.rows.length, t.title).toBeGreaterThan(0)
    }
  })
  const code = list.filter((t) => t.kind === 'code') as SqlCode[]
  describe.each(code)('$id $title', (t) => {
    const g = (c: string) => grade({ ...t, lang: 'sql', setup: setup(t.tables) }, c, run)
    test.each(t.right)('зараховує %s', async (c) => expect(await g(c)).toMatchObject({ state: 'ok' }))
    // запит для SQL Server, з яким відкривається редактор, сам не підходить
    test.each(t.translate ? [...t.wrong, t.tsql] : t.wrong)('не зараховує %s', async (c) => expect((await g(c)).state).not.toBe('ok'))
    test('є підказки в занятті й запит для SQL Server', () => {
      expect(!!t.hints).toBe(!topic.checks.flat().includes(t.id))
      expect(t.tsql).toBeTruthy()
    })
  })
  test('після кожного завдання заняття є питання або нова умова, у перевірці немає', () => {
    for (const t of code) expect(!!t.then, t.id).toBe(!topic.checks.flat().includes(t.id))
  })
  test.each(code.filter((t) => t.then))('$id продовження перевірено', async (t) => {
    const n = t.then!
    if (n.kind === 'line') {
      expect(lineOf(t.right[0], n.quote)).toBeTruthy()
      expect(new Set(n.options).size).toBe(3)
      const { error, table } = await runSql(db, { setup: setup(t.tables), code: n.proof })
      expect(error).toBeUndefined()
      return expect(table!.rows[0][0]).toBe('t')
    }
    const g = async (c: string) => (await grade({ ...t, ...n, lang: 'sql', setup: setup(t.tables) }, c, run)).state
    for (const c of n.right) expect(await g(c), c).toBe('ok')
    // перший запит без змін теж не підходить
    for (const c of [...n.wrong, t.right[0]]) expect(await g(c), c).not.toBe('ok')
  })
  test.each(list.filter((t) => t.kind !== 'code' && t.proof))('$id доведено запуском', async (t) => {
    if (t.kind === 'code') return
    const go = (c: string) => runSql(db, { setup: setup(t.proof!.tables ?? []), code: c })
    if (t.kind === 'choice') expect((await go(t.proof!.code)).table?.rows[0][0]).toBe(t.options[0])
    if (t.kind === 'bug') expect(t.lines).toContain((await go(t.code)).error?.line)
    if (t.kind === 'order') expect((await go(t.items.join('\n'))).error).toBeUndefined()
  })
  test('для кожного пропуску є хибні варіанти', () => {
    for (const t of list) if (t.kind === 'fill') {
      const right = [...t.code.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1].split('|')[0])
      expect(t.gaps?.length, t.id).toBeGreaterThan(1)
      for (const g of t.gaps!) { expect(g, t.id).toHaveLength(right.length); expect(g, t.id).not.toEqual(right) }
    }
  })
  test('варіанти відповіді різні', () => {
    for (const t of list) if (t.kind === 'choice') expect(new Set(t.options).size, t.id).toBe(t.options.length)
  })
})
