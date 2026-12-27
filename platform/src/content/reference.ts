import { ENV, GIT, langOf, num, PYTHON, SECTIONS, SQL, TOPICS, WORK } from '.'
import templates from './old/templates.json'
import theory from './old/theory.json'
import type { Lang } from './types'

type Row = string[]
export type Entry = { id: string; title: string; where: string; topic?: string } & (
  | { kind: 'template'; use: string; tsql: string; pg?: string } // без pg: приклад однаковий в обох базах
  | { kind: 'theory'; text: string; code: string; mistake?: string; shell?: true; lang?: Lang }
  | { kind: 'notes'; intro: string; tables: { h: string; rows: Row[] }[] })

const topicName = (id: string) => `${SECTIONS[langOf(id)].name} ${num(id)}. ${SECTIONS[langOf(id)].list[Number(num(id)) - 1][0]}`

export const ENTRIES: Entry[] = [
  ...templates.flatMap((g) => g.items.map((i, n): Entry => (
    { id: `${g.id}-${n}`, kind: 'template', title: i.n, where: `Шаблон, ${g.name}`, topic: g.topic, use: i.use, tsql: i.code, pg: 'pg' in i ? i.pg : undefined }))),
  ...TOPICS.flatMap((t) => t.lessons.flatMap((l) => l.theory.map((c, n): Entry => (
    { id: `${l.id}-${n}`, kind: 'theory', title: c.title, where: `Теорія, ${topicName(t.id)}`, topic: t.id, text: c.text, code: c.code, mistake: c.mistake, lang: langOf(t.id) })))),
  ...WORK.flatMap((t) => t.steps.map((s, n): Entry => (
    { id: `${t.id}-${n}`, kind: 'theory', title: s.title, where: `Теорія, ${t === ENV ? 'Python' : 'Git'} ${num(t.id)}. ${t.name}`, topic: t.id, text: s.why, ...(s.file ? { code: s.file.text, lang: 'python' } : { code: s.code, shell: true }) }))),
  ...theory.map((s): Entry => ({ id: `notes-${s.id}`, kind: 'notes', title: s.title, where: 'Конспект відео, SQL Server', intro: s.intro ?? '', tables: s.tables as { h: string; rows: Row[] }[] })),
]

const low = (s: string) => s.toLowerCase().replace(/['’`]/g, '’')
const body = (e: Entry) => low(e.kind === 'template' ? `${e.use} ${e.pg ?? ''} ${e.tsql}`
  : e.kind === 'theory' ? `${e.text} ${e.code} ${e.mistake ?? ''}` : `${e.intro} ${e.tables.map((t) => `${t.h} ${t.rows.flat().join(' ')}`).join(' ')}`)
const index = ENTRIES.map((e) => ({ e, title: low(e.title), where: low(e.where), body: body(e) }))

// відмінки: «дублікати» мають знайти «дублікатів», тож у довгих українських слів закінчення не важить
const stem = (w: string) => (/^[а-яіїєґ’]{6,}$/.test(w) ? w.slice(0, -2) : w)
const words = (q: string) => low(q).split(/\s+/).filter(Boolean).map(stem)

/** Усі слова мають трапитися в записі. Спершу збіги в назві, потім у темі, потім у тексті. */
export function find(q: string, kind?: Entry['kind']) {
  const w = words(q)
  const rank = (x: (typeof index)[number]) => w.reduce((n, s) => n + (x.title.includes(s) ? 0 : x.where.includes(s) ? 1 : x.body.includes(s) ? 3 : Infinity), 0)
  return index.filter((x) => !kind || x.e.kind === kind).map((x) => ({ e: x.e, r: rank(x) }))
    .filter((x) => x.r < Infinity).sort((a, b) => a.r - b.r).map((x) => x.e)
}

/** Коли нічого не знайдено: записи, де є хоча б одне слово або його початок. */
export function near(q: string) {
  const w = words(q).flatMap((s) => (s.length > 4 ? [s, s.slice(0, 4)] : s.length > 2 ? [s] : []))
  return index.map((x) => ({ e: x.e, n: w.filter((s) => x.title.includes(s)).length * 2 + w.filter((s) => x.body.includes(s)).length }))
    .filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.e)
}
export const GIT_GROUPS = GIT.map((t) => t.name)
export const TOPIC_GROUPS = SQL.map((t) => t.name)
export const PYTHON_GROUPS = [...PYTHON, ENV].map((t) => t.name)
export const TEMPLATE_GROUPS = templates.map((g) => g.name)
