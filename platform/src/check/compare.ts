import type { Table } from '../engine/types'

export type Diff =
  | { ok: true }
  | { ok: false; why: 'empty' | 'columns' | 'count' | 'rows' | 'order'; mine: number[]; expected: number[] }

const NUMERIC = new Set([20, 21, 23, 700, 701, 1700])

/** numeric 80.00 і integer 80 рівні, а текст '80.00' і '80' ні. */
function cell(v: string | null, type: number) {
  if (v === null) return '\0'
  if (!NUMERIC.has(type) || !/^-?\d+(\.\d+)?$/.test(v)) return v
  const s = v.includes('.') ? v.replace(/\.?0+$/, '') : v
  return s === '-0' ? '0' : s
}
const keys = (t: Table) => t.rows.map((r) => JSON.stringify(r.map((v, i) => cell(v, t.types[i]))))

/** Номери рядків a, яким не знайшлося пари в b. */
function unmatched(a: string[], b: string[]) {
  const left = new Map<string, number>()
  for (const k of b) left.set(k, (left.get(k) ?? 0) + 1)
  return a.flatMap((k, i) => {
    const n = left.get(k) ?? 0
    left.set(k, n - 1)
    return n > 0 ? [] : [i]
  })
}

/** Які клітинки фарбувати: рядок без пари порівнюємо з найсхожішим рядком іншої таблиці. */
export function badCells(t: Table, rows: number[], other: Table, otherRows: number[]): boolean[][] {
  const same = (i: number, j: number) => t.rows[i].map((v, c) => c < other.columns.length && cell(v, t.types[c]) === cell(other.rows[j][c], other.types[c]))
  const out: boolean[][] = []
  for (const i of rows) {
    const best = otherRows.map((j) => same(i, j)).sort((a, b) => b.filter(Boolean).length - a.filter(Boolean).length)[0]
    out[i] = best && best.some((x) => !x) ? best.map((x) => !x) : t.columns.map(() => true)
  }
  return out
}

export function compare(mine: Table | undefined, expected: Table, ordered = false): Diff {
  const no = (why: 'empty' | 'columns' | 'count' | 'rows' | 'order', a: number[] = [], b: number[] = []): Diff =>
    ({ ok: false, why, mine: a, expected: b })
  if (!mine) return no('empty')
  const names = (t: Table) => t.columns.join('\0').toLowerCase()
  if (names(mine) !== names(expected)) return no('columns')
  const a = keys(mine), b = keys(expected)
  const x = unmatched(a, b), y = unmatched(b, a)
  if (a.length !== b.length) return no('count', x, y)
  if (x.length) return no('rows', x, y)
  const moved = a.flatMap((k, i) => (k === b[i] ? [] : [i]))
  return ordered && moved.length ? no('order', moved, moved) : { ok: true }
}
