import { expect, test } from 'vitest'
import { way } from '../src/app/router'

test('екран рухається в бік, куди йдеш', () => {
  const go = (a: string, b: string) => way(a.split('/').filter(Boolean), b.split('/').filter(Boolean))
  for (const [a, b] of [['', 'shliakh'], ['shliakh', 'sql'], ['sql', 'python'], ['sql', 'sql/03'], ['sql/03', 'sql/04'], ['sql/03', 'zaniattia/sql-03-1'],
    ['', 'zaniattia/sql-03-1'], ['povtorennia', 'povtorennia/zaraz'], ['dani', 'dani/vydalyty']]) {
    expect(go(a, b), `${a} → ${b}`).toBe(1)
    expect(go(b, a), `${b} → ${a}`).toBe(-1)
  }
  expect(go('sql', 'sql')).toBe(0)
})
