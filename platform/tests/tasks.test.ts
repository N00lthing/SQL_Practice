import { PGlite } from '@electric-sql/pglite'
import { loadPyodide, type PyodideAPI } from 'pyodide'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, test } from 'vitest'
import { grade, type Engines } from '../src/check/grade'
import { TASKS } from '../src/content/probe'
import { runPython } from '../src/engine/python'
import { runSql } from '../src/engine/sql'

let db: PGlite, py: PyodideAPI, run: Engines
beforeAll(async () => {
  db = await PGlite.create()
  py = await loadPyodide({ indexURL: fileURLToPath(new URL('../public/pyodide/', import.meta.url)) })
  run = { sql: (j) => runSql(db, j), python: (j) => runPython(py, j) }
})

describe.each(TASKS)('$id $title', (t) => {
  test.each(t.right)('зараховує: %s', async (c) => { expect(await grade(t, c, run)).toMatchObject({ state: 'ok' }) })
  test.each(t.wrong)('не зараховує: %s', async (c) => { expect((await grade(t, c, run)).state).not.toBe('ok') })
})

test('SQL: рядок помилки', async () => {
  const { error } = await runSql(db, { setup: '', code: 'SELECT 1;\nSELECT\n  nope' })
  expect(error).toMatchObject({ line: 3 })
})
test('SQL: чужі сліди зникають', async () => {
  await runSql(db, { setup: '', code: `CREATE SCHEMA s; CREATE TABLE s.t(); CREATE TEMP TABLE q(); CREATE ROLE r; GRANT USAGE ON SCHEMA s TO r; SET search_path = s; PREPARE z AS SELECT 1; BEGIN` })
  const out = await runSql(db, { setup: 'CREATE TABLE t(a int)', code: `SELECT count(*) FILTER (WHERE relname IN ('t','q')) n, (SELECT count(*) FROM pg_roles WHERE rolname='r') r, current_schema() c FROM pg_class` })
  expect(out.table?.rows).toEqual([['1', '0', 'public']])
})
test('Python: помилка, вивід до неї, чиста область', async () => {
  const out = await runPython(py, { code: "x = 1\nprint('ї')\n1/0" })
  expect(out).toMatchObject({ stdout: 'ї\n', error: { line: 3, message: 'ZeroDivisionError: division by zero' } })
  expect((await runPython(py, { code: 'x' })).error?.message).toContain('NameError')
  expect((await runPython(py, { code: 'def f(:\n  pass' })).error).toMatchObject({ line: 1 })
})
