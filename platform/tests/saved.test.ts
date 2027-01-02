import { beforeEach, expect, test, vi } from 'vitest'
import { empty } from '../src/progress/model'

const KEY = 'de.progress.v1'
let data: Map<string, string>, full: boolean
beforeEach(() => {
  data = new Map(); full = false
  vi.resetModules()
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => data.delete(k),
    setItem: (k: string, v: string) => { if (full && !data.has(k)) throw new Error('quota'); data.set(k, v) },
  })
})
const load = async () => { const m = await import('../src/progress/saved'); m.start(); m.update((p) => ({ ...p })); return m }

test('прогрес зберігається і читається', async () => {
  const m = await load()
  m.update((p) => ({ ...p, lessons: { L1: '2027-01-01T10:00:00.000Z' } }))
  vi.resetModules()
  expect((await load()).current().lessons).toEqual({ L1: '2027-01-01T10:00:00.000Z' })
})
test('пошкоджений прогрес відкладено', async () => {
  data.set(KEY, '{bad')
  expect((await load()).broken).toBe(true)
  expect(data.get(`${KEY}.broken`)).toBe('{bad')
  expect(JSON.parse(data.get(KEY)!)).toEqual(empty())
})
test('немає місця для копії: оригінал не затерто', async () => {
  data.set(KEY, '{bad'); full = true
  expect((await load()).unsaved).toBe(true)
  expect(data.get(KEY)).toBe('{bad')
})
test('видалення стирає лише записи платформи', async () => {
  data.set(KEY, '{bad'); data.set('sqlTrainer.v2', 'x'); data.set('de.reference.recent', '["join"]')
  const m = await load()
  m.wipe()
  expect(m.broken).toBe(false)
  expect([...data.keys()].sort()).toEqual([KEY, 'sqlTrainer.v2'])
  expect(JSON.parse(data.get(KEY)!)).toEqual(empty())
})
