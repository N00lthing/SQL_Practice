import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { ENV } from '../src/content/env'

// pip тут не викликаємо, щоб тест не залежав від мережі: замість python-dotenv стоїть найменша заміна
const DOTENV = `import os
def load_dotenv(path):
    for line in open(path, encoding='utf-8'):
        k, _, v = line.strip().partition('=')
        os.environ.setdefault(k, v)`
const hasPython = spawnSync('python', ['--version']).status === 0

test.skipIf(!hasPython)('daily.py: працює з іншої папки, пише журнал в UTC, помилку показує кодом 1', () => {
  const box = mkdtempSync(join(tmpdir(), 'de-env-')), root = join(box, 'data-training')
  try {
    for (const d of ['src', 'data', 'lib']) mkdirSync(join(root, d), { recursive: true })
    writeFileSync(join(root, 'src/daily.py'), ENV.steps.find((s) => s.file)!.file!.text)
    writeFileSync(join(root, 'lib/dotenv.py'), DOTENV)
    writeFileSync(join(root, 'data/stops.csv'), 'machine,minutes\nM1,12\nM2,35\n')
    const run = (source: string) => {
      writeFileSync(join(root, '.env'), `SOURCE_FILE=${source}\n`)
      return spawnSync('python', [join(root, 'src/daily.py')], { cwd: box, env: { ...process.env, PYTHONPATH: join(root, 'lib') } }).status
    }
    expect([run('data/stops.csv'), run('data/none.csv')]).toEqual([0, 1])
    const log = readFileSync(join(root, 'daily.log'), 'utf8')
    expect(log).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ INFO Рядків: 2, хвилин: 47/)
    expect(Math.abs(Date.parse(log.slice(0, 20)) - Date.now())).toBeLessThan(60_000)
    expect(log).toContain('ERROR Запуск не вдався')
  } finally { rmSync(box, { recursive: true, force: true }) }
}, 30_000)

test.skipIf(process.platform !== 'win32')('команди PowerShell розбираються без помилок', () => {
  for (const s of [...ENV.steps, ...ENV.trouble]) if (s.code) {
    const check = '$e=$null;[void][System.Management.Automation.Language.Parser]::ParseInput([Environment]::GetEnvironmentVariable("CODE"),[ref]$null,[ref]$e);$e.Count'
    expect(execFileSync('powershell', ['-NoProfile', '-Command', check], { env: { ...process.env, CODE: s.code }, encoding: 'utf8' }).trim(), s.title).toBe('0')
  }
}, 60_000)

test('кроків шість, два різні питання', () => {
  expect(ENV.steps).toHaveLength(6)
  for (const q of ENV.review) if (q.kind === 'choice') expect(new Set(q.options).size).toBe(4)
})
