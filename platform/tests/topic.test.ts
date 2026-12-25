import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, test } from 'vitest'
import { grade, type Engines } from '../src/check/grade'
import { getTask, TOPICS } from '../src/content'
import { setup } from '../src/content/tables'
import { runSql } from '../src/engine/sql'

let db: PGlite, run: Engines
beforeAll(async () => {
  db = await PGlite.create()
  run = { sql: (j) => runSql(db, j), python: () => { throw new Error('тут лише SQL') } }
})

describe.each(TOPICS)('$name', (topic) => {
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
      const { error, table } = await runSql(db, { setup: setup(t.tables), code: t.code })
      expect(error, t.title).toBeUndefined()
      expect(table!.rows.length, t.title).toBeGreaterThan(0)
    }
  })
  const code = list.filter((t) => t.kind === 'code')
  describe.each(code)('$id $title', (t) => {
    const g = (c: string) => grade({ ...t, lang: 'sql', setup: setup(t.tables) }, c, run)
    test.each(t.right)('зараховує %s', async (c) => expect(await g(c)).toMatchObject({ state: 'ok' }))
    test.each(t.wrong)('не зараховує %s', async (c) => expect((await g(c)).state).not.toBe('ok'))
    test('є підказки в занятті й запит для SQL Server', () => {
      expect(!!t.hints).toBe(!topic.checks.flat().includes(t.id))
      expect(t.tsql).toBeTruthy()
    })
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
