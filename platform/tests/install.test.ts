import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { install, installState, watchInstall } from '../src/app/install'

test('кнопка «Встановити»: є після події браузера, спрацьовує раз, потім «Встановлено»', async () => {
  const w = new EventTarget()
  vi.stubGlobal('window', w)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  watchInstall()
  expect(installState()).toBe('no')
  const prompt = vi.fn(async () => {})
  const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt })
  w.dispatchEvent(e)
  expect(e.defaultPrevented).toBe(true)
  expect(installState()).toBe('can')
  await install()
  await install()
  expect(prompt).toHaveBeenCalledTimes(1)
  expect(installState()).toBe('no')
  w.dispatchEvent(new Event('appinstalled'))
  expect(installState()).toBe('done')
  vi.unstubAllGlobals()
})

test('значки програми мають розмір, який обіцяє опис', () => {
  const { icons } = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  for (const i of icons) {
    const png = readFileSync(`public/${i.src}`)
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(i.sizes)
  }
})
