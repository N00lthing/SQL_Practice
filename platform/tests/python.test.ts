import { loadPyodide, type PyodideAPI } from 'pyodide'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { grade, toTask, type Engines } from '../src/check/grade'
import { HELPERS, sample } from '../src/check/pytest'
import { getTask, PYTHON } from '../src/content'
import { startCode, type PyCode } from '../src/content/types'
import { runPython } from '../src/engine/python'
import { lineOf } from '../src/screens/code-task'

vi.mock('../src/engine/runner', () => ({}))

let py: PyodideAPI, run: Engines
beforeAll(async () => {
  py = await loadPyodide({ indexURL: fileURLToPath(new URL('../public/pyodide/', import.meta.url)) })
  run = { python: (j) => runPython(py, j), sql: () => { throw new Error('тут лише Python') } }
})
const state = async (t: PyCode, code: string) => (await grade(toTask(t), code, run)).state
// доказ бачить імпорти й файли розв’язку
const val = async (expr: string, t?: PyCode) => {
  const imports = t?.right[0].split('\n').filter((l) => /^(from|import) /.test(l)).join('\n') ?? ''
  return (await runPython(py, { files: t?.files, api: t?.api, code: `${imports}\n${HELPERS}\nprint(${expr})` })).stdout.trimEnd()
}

test('перевірка: типи, дробові числа, помічники, рядок помилки', async () => {
  const t = (call: string, want: string, stdin?: string[]): PyCode => ({ id: 't', kind: 'code', lang: 'python', title: '', text: '', explain: '', stdin, tests: [{ name: 'a', call, want }], right: [], wrong: [] })
  const src = 'def f(x):\n    print("ой")\n    return x\ndef bad():\n    return {}["a"]'
  for (const [call, want, ok] of [['f(1)', 'True', false], ['f(0.1 + 0.2)', '0.3', true], ['f([1, True])', '[1, 1]', false], ['f((1, 2))', '[1, 2]', false], ['_raises(bad, KeyError)', 'True', true], ['_out(lambda: f(1))', "'ой'", true]] as const)
    expect(await state(t(call, want), src), call).toBe(ok ? 'ok' : 'differs')
  expect(await grade(toTask(t('bad()', '1')), src, run)).toMatchObject({ state: 'error', line: 5, title: 'Код зупинився в рядку 5' })
  expect(await state(t("_main(['5'])", "'Скільки? 10'", ['1']), 'n = int(input("Скільки? "))\nprint(n * 2)')).toBe('ok')
  expect(await state(t("_vars({'a': 5}, 'b')", '10'), 'a = 1\nb = a * 2')).toBe('ok')
  expect(await state(t("_vars({'a': 5}, 'b')", '10'), 'a = 5\nb = 10\na = 1')).toBe('ok')
  expect(await state(t("_vars({'a': 5}, 'b')", '10'), 'a = 1\nb = 2')).toBe('differs')
  expect((await grade(toTask(t('f(1)', '2')), 'def f(x): pass', run)).text).toContain('перевір return')
})

test('навчальний requests: сторінки, помилки, пауза, прибирання', async () => {
  const api = { reply: "def reply(r):\n    if r.n == 1: return 503, 'busy', {'Retry-After': '2'}\n    if r.params.get('page') == '9': raise Timeout('read timed out')\n    return 200, {'page': r.params['page']}" }
  const out = await runPython(py, { api, code: `import requests, time
r = requests.get('https://a.b/x', params={'page': 1}, timeout=5)
print(r.status_code, r.headers['Retry-After'], r.ok)
try: r.raise_for_status()
except requests.HTTPError as e: print(e, e.response.status_code)
time.sleep(60)
print(requests.get('https://a.b/x?page=2').json(), requests.sleeps, [c.timeout for c in requests.calls])
try: requests.get('https://a.b/x', params={'page': 9})
except requests.exceptions.RequestException as e: print(type(e).__name__)` })
  expect(out.error).toBeUndefined()
  expect(out.stdout.trim().split('\n')).toEqual(['503 2 False', '503 Error for url: https://a.b/x?page=1 503', "{'page': '2'} [60] [5, None]", 'Timeout'])
  expect((await runPython(py, { code: 'import requests' })).error?.message).toContain('requests')
})

describe.each(PYTHON)('$name', (topic) => {
  const checks = topic.checks.flat()
  const ids = [...topic.lessons.flatMap((l) => l.tasks), ...checks]
  const list = ids.map((id) => getTask(id)!.task)

  test('кожне завдання один раз, у перевірці 6 і 4 з них із кодом', () => {
    expect(new Set(ids).size).toBe(ids.length)
    expect(topic.checks).toHaveLength(2)
    for (const set of topic.checks) {
      expect(set).toHaveLength(6)
      expect(set.filter((id) => getTask(id)!.task.kind === 'code')).toHaveLength(4)
    }
    expect(Object.keys(topic.weak).sort()).toEqual([...checks].sort())
    expect(list.some((t) => t.kind === 'bug')).toBe(true)
  })
  test('приклади теорії щось виводять', async () => {
    for (const t of topic.lessons.flatMap((l) => l.theory)) {
      const { error, stdout } = await runPython(py, t)
      expect(error, t.title).toBeUndefined()
      expect(stdout.trim(), t.title).not.toBe('')
    }
  })
  const code = list.filter((t) => t.kind === 'code') as PyCode[]
  describe.each(code)('$id $title', (t) => {
    test.each(t.right)('зараховує %s', async (c) => expect(await grade(toTask(t), c, run)).toMatchObject({ state: 'ok' }))
    test.each([...t.wrong, startCode(t)])('не зараховує %s', async (c) => expect(await state(t, c)).not.toBe('ok'))
    test('є що перевіряти, підказки й продовження лише в занятті', () => {
      expect(t.stdout !== undefined || t.tests?.length).toBeTruthy()
      expect(t.stdout !== undefined || sample(t), 'приклад на екрані').toBeTruthy()
      expect(t.wrong.length).toBeGreaterThan(0)
      expect([!!t.hints, !!t.then]).toEqual(Array(2).fill(!checks.includes(t.id)))
    })
  })
  test.each(code.filter((t) => t.then))('$id продовження перевірено', async (t) => {
    const n = t.then!
    if (n.kind === 'line') {
      expect(lineOf(t.right[0], n.quote)).toBeTruthy()
      expect(new Set(n.options).size).toBe(3)
      return expect(await val(n.proof, t)).toBe('True')
    }
    const next = { ...t, ...n, kind: 'code' } as PyCode
    for (const c of n.right) expect(await state(next, c), c).toBe('ok')
    for (const c of [...n.wrong, t.right[0]]) expect(await state(next, c), c).not.toBe('ok')
  })
  test.each(list.filter((t) => t.kind !== 'code'))('$id відповідь доведено', async (t) => {
    if (t.kind === 'choice') {
      expect(new Set(t.options).size).toBe(t.options.length)
      expect(t.options.length).toBeGreaterThan(2)
      if (/^Що виведе/.test(t.text)) {
        const { stdout, error } = await runPython(py, { code: t.code! })
        expect(error).toBeUndefined()
        expect(stdout.trim().split(/\s+/).join(' ')).toBe(t.options[0].split(/\s+/).join(' '))
      } else if (t.proof) expect(await val(t.proof.code)).toBe(t.options[0])
    }
    if (t.kind === 'fill') {
      const right = [...t.code.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1].split('|')[0])
      expect(t.gaps?.length).toBeGreaterThan(1)
      for (const g of t.gaps!) { expect(g).toHaveLength(right.length); expect(g).not.toEqual(right) }
    }
    if (t.kind === 'bug') {
      expect(Math.max(...t.lines)).toBeLessThanOrEqual(t.code.split('\n').length)
      if (t.proof) expect(t.lines).toContain((await runPython(py, { code: t.code })).error?.line)
    }
    if (t.kind === 'order' && t.proof) expect((await runPython(py, { code: t.items.join('\n') })).error).toBeUndefined()
  })
})
