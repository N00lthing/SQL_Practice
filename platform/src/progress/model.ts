export type Day = string // 2026-12-25, місцева дата
export type TaskLog = {
  right: number; wrong: number
  last: 0 | 1 | null
  helped: boolean
  at: string | null // null: перенесено зі старого тренажера, коли саме, невідомо
  step: number; due: Day | null
  control?: Day // контрольна через 21 день після срібла
}
/** Перевірка теми, що триває або щойно закінчилася. note: чому відповідь не зараховано. */
export type Exam = { at: string; start: string; tasks: string[]; answers: { ok: boolean; note: string }[] }
export type Check = { topic: string; at: string; results: Record<string, boolean> }
/** tasks: повторення, екрани теорії theory:0…, завдання, наприкінці ті, де була помилка. tries: невдалі спроби. */
export type Session = { lesson: string; start: string; tasks: string[]; at: number; tries: Record<string, number>; helped: string[] }
/** Тема, яку закриває чекліст: позначені кроки, доказ і коли стала срібною. Сам файл лежить у files.ts. */
export type Work = { at: string; steps: boolean[]; link: string; note: string; file: { name: string; size: number } | null; done: string | null }
export type Progress = {
  v: 1
  tasks: Record<string, TaskLog>
  lessons: Record<string, string>
  checks: Record<string, Check>
  gold: Record<string, string>
  misses: Record<string, { n: number; at: string }>
  log: Record<string, { at: string; minutes: number; tasks: number }>
  drafts: Record<string, { code: string; at: string; later: boolean }>
  session: { at: string; now: Session | null }
  exams: Record<string, Exam>
  work: Record<string, Work>
  settings: { at: string; hours: number; copied: string | null }
}
export type TaskRef = { id: string; topic: string; check?: boolean }

/** Дата «ще ніколи»: будь-який запис із датою новіший. */
export const OLD = '1970-01-01T00:00:00.000Z'
export const empty = (): Progress => ({
  v: 1, tasks: {}, lessons: {}, checks: {}, gold: {}, misses: {}, log: {}, drafts: {},
  session: { at: OLD, now: null }, exams: {}, work: {}, settings: { at: OLD, hours: 7, copied: null },
})

// ---- дні
const pad = (n: number) => String(n).padStart(2, '0')
export const day = (d: Date | string): Day => {
  const x = new Date(d)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
export const plus = (d: Date, n: number): Day => day(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n))

// ---- відповіді й повторення
const STEPS = [1, 3, 7, 21]
export type Result = 'right' | 'wrong' | 'helped'

/** Правильно без допомоги: 1, 3, 7, 21 день, потім завдання засвоєне. Інакше завтра й спочатку. */
export function answer(p: Progress, task: TaskRef, result: Result, now: Date, review = false): Progress {
  const old = p.tasks[task.id]
  const early = old?.due ? old.due > day(now) : false
  const step = old?.step ?? 0
  const next = result !== 'right' ? { step: 0, due: plus(now, 1) }
    : early ? { step, due: old.due } // відповідь раніше строку його не відсуває
    : { step: step + 1, due: step < STEPS.length ? plus(now, STEPS[step]) : null }
  const at = now.toISOString()
  const control = !!old?.control && old.control <= day(now) && !early
  const out: Progress = {
    ...p,
    tasks: { ...p.tasks, [task.id]: {
      right: (old?.right ?? 0) + (result === 'right' ? 1 : 0),
      wrong: (old?.wrong ?? 0) + (result === 'wrong' ? 1 : 0),
      last: result === 'right' ? 1 : 0, helped: result === 'helped', at, ...next,
      ...(old?.control && !control ? { control: old.control } : {}),
    } },
  }
  if (review) out.misses = { ...p.misses, [task.topic]: { n: result === 'right' ? 0 : (p.misses[task.topic]?.n ?? 0) + 1, at } }
  // помилка в контрольній через 21 день одразу додає «Освіжити», золото лишається
  if (control && result !== 'right') out.misses = { ...p.misses, [task.topic]: { n: Math.max(2, out.misses[task.topic]?.n ?? 0), at } }
  const silver = silverAt(p, task.topic)
  if (result === 'right' && task.check && !early && silver && !p.gold[task.topic] && day(now) >= plus(new Date(silver), 7))
    out.gold = { ...p.gold, [task.topic]: at }
  return out
}

/** Яка це контрольна сьогодні: через 7 днів після срібла (дає золото), через 21 день або жодна. */
export function controlOf(p: Progress, task: TaskRef, now: Date): 0 | 7 | 21 {
  const t = p.tasks[task.id], silver = silverAt(p, task.topic)
  if (!task.check || !silver || !t?.due || t.due > day(now)) return 0
  if (t.control && t.control <= day(now)) return 21
  return !p.gold[task.topic] && day(now) >= plus(new Date(silver), 7) ? 7 : 0
}

/** Чому завдання чекає сьогодні. known: лише завдання, які вже є на платформі. */
export function queue(p: Progress, now: Date, known: (id: string) => boolean) {
  const today = day(now)
  return Object.entries(p.tasks)
    .filter(([id, t]) => t.due && t.due <= today && known(id))
    .sort(([a, x], [b, y]) => (x.last ?? 0) - (y.last ?? 0) || x.due!.localeCompare(y.due!) || a.localeCompare(b))
    .map(([id]) => id)
}

/** Завдання з помилкою або допомогою, які ще не засвоєно. */
export const mistakes = (p: Progress, known: (id: string) => boolean) =>
  Object.entries(p.tasks).filter(([id, t]) => t.due && (t.wrong > 0 || t.helped) && known(id))
    .sort(([a, x], [b, y]) => x.due!.localeCompare(y.due!) || a.localeCompare(b)).map(([id]) => id)

export const lastDay = (p: Progress) =>
  [...Object.values(p.tasks).map((t) => t.at), ...Object.values(p.log).map((l) => l.at)].reduce<string | null>((a, b) => (b && (!a || b > a) ? b : a), null)

/** Після двох тижнів перерви: сьогодні 8 найзнайоміших, решта по 10 на день. */
export function easeIn(p: Progress, now: Date, known: (id: string) => boolean): Progress {
  const last = lastDay(p)
  const all = queue(p, now, known)
  if (!last || day(last) > plus(now, -14) || all.length <= 8) return p
  const best = [...all].sort((a, b) => p.tasks[b].step - p.tasks[a].step || (p.tasks[b].last ?? 0) - (p.tasks[a].last ?? 0))
  const tasks = { ...p.tasks }
  best.slice(8).forEach((id, i) => { tasks[id] = { ...tasks[id], due: plus(now, 1 + Math.floor(i / 10)) } })
  return { ...p, tasks }
}

// ---- теми
export type Metal = 'none' | 'learning' | 'silver' | 'gold'
export const PASS = 5
const passed = (c: Check) => Object.values(c.results).filter(Boolean).length >= PASS

export function silverAt(p: Progress, topic: string) {
  if (p.work[topic]) return p.work[topic].done ?? undefined
  return Object.values(p.checks).filter((c) => c.topic === topic && passed(c)).map((c) => c.at).sort()[0] as string | undefined
}
export function topicState(p: Progress, topic: string, has: { lessons: string[]; tasks: string[] }): { metal: Metal; refresh: boolean } {
  const w = p.work[topic]
  // знято позначку або прибрано доказ: тема знову «вчу», навіть якщо була золотою
  if (w && !w.done) return { metal: w.steps.some(Boolean) || w.link || w.note || w.file ? 'learning' : 'none', refresh: false }
  const metal: Metal = p.gold[topic] ? 'gold' : silverAt(p, topic) ? 'silver'
    : has.lessons.some((l) => p.lessons[l]) || has.tasks.some((t) => p.tasks[t]) ? 'learning' : 'none'
  return { metal, refresh: (p.misses[topic]?.n ?? 0) >= 2 }
}

/** Помилки приходять завтра, одне правильне завдання з кодом через 7 днів (дає золото), ще одне через 21. */
export function finishCheck(p: Progress, id: string, topic: string, results: { id: string; ok: boolean; code: boolean }[], now: Date): Progress {
  let out: Progress = { ...p, checks: { ...p.checks, [id]: { topic, at: now.toISOString(), results: Object.fromEntries(results.map((r) => [r.id, r.ok])) } } }
  for (const r of results) out = answer(out, { id: r.id, topic, check: true }, r.ok ? 'right' : 'wrong', now)
  const [week, late] = results.filter((r) => r.ok).sort((a, b) => Number(b.code) - Number(a.code))
  if (silverAt(out, topic) && !silverAt(p, topic)) out.tasks = { ...out.tasks,
    [week.id]: { ...out.tasks[week.id], step: 3, due: plus(now, 7) },
    [late.id]: { ...out.tasks[late.id], step: 3, due: plus(now, 21), control: plus(now, 21) } }
  return out
}

export const checkId = (topic: string, e: Exam) => `${topic}@${e.start}`

/** Набір, якого ще не було; коли були всі, той, що був найдавніше. */
export function pickCheck(p: Progress, topic: string, sets: string[][]): string[] {
  const last = (set: string[]) => Object.values(p.checks)
    .filter((c) => c.topic === topic && set.some((id) => id in c.results)).map((c) => c.at).sort().at(-1) ?? ''
  return [...sets].sort((a, b) => last(a).localeCompare(last(b)))[0]
}

export function minutes(p: Progress, now: Date) {
  const today = day(now), monday = plus(now, -((now.getDay() + 6) % 7))
  const sum = (from: Day) => Object.values(p.log).filter((l) => day(l.at) >= from && day(l.at) <= today).reduce((n, l) => n + l.minutes, 0)
  return { today: sum(today), week: sum(monday) }
}

// ---- два пристрої
const both = <T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T) =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) =>
    [k, !Object.hasOwn(a, k) ? b[k] : !Object.hasOwn(b, k) ? a[k] : pick(a[k], b[k])]))
const newer = <T extends { at: string | null }>(x: T, y: T) => ((y.at ?? '') > (x.at ?? '') ? y : x)
const first = (x: string, y: string) => (x < y ? x : y)

export function merge(a: Progress, b: Progress): Progress {
  const checks = both(a.checks, b.checks, (x) => x)
  return {
    v: 1,
    // обидва зі старого тренажера, дат немає: новіший той, де більше відповідей
    tasks: both(a.tasks, b.tasks, (x, y) => (x.at || y.at ? newer(x, y) : y.right + y.wrong > x.right + x.wrong ? y : x)),
    lessons: both(a.lessons, b.lessons, first),
    checks,
    // перевірку, яку вже закінчено на іншому пристрої, не продовжуємо
    exams: Object.fromEntries(Object.entries(both(a.exams, b.exams, newer)).filter(([t, e]) => e.answers.length >= e.tasks.length || !checks[checkId(t, e)])),
    // завершену тему не затирає новіша, але незакінчена з іншого пристрою
    work: both(a.work, b.work, (x, y) => (!x.done === !y.done ? newer(x, y) : x.done ? x : y)),
    gold: both(a.gold, b.gold, first),
    misses: both(a.misses, b.misses, newer),
    log: both(a.log, b.log, (x, y) => (y.minutes > x.minutes ? y : x)),
    drafts: both(a.drafts, b.drafts, newer),
    session: newer(a.session, b.session),
    settings: newer(a.settings, b.settings),
  }
}

// ---- файл копії
const isObj = (o: unknown): o is Record<string, any> => !!o && typeof o === 'object' && !Array.isArray(o)
const isTime = (s: unknown) => typeof s === 'string' && !Number.isNaN(Date.parse(s))
const isNum = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0
const isInt = (n: unknown) => isNum(n) && Number.isInteger(n)
const isDay = (d: unknown) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)
const isTexts = (a: unknown) => Array.isArray(a) && a.every((t) => typeof t === 'string')
const every = (o: unknown, ok: (v: any) => boolean) => isObj(o) && Object.values(o).every(ok)

export function parse(text: string): Progress {
  let x: any
  try { x = JSON.parse(text) } catch { throw new Error('Це не файл копії: його не вдалося прочитати.') }
  const s = x?.session?.now
  if (isObj(x)) { x.exams ??= {}; x.work ??= {} } // копії до появи перевірок і чеклістів
  const good = isObj(x) && x.v === 1
    && every(x.tasks, (t) => isObj(t) && isInt(t.right) && isInt(t.wrong) && [0, 1, null].includes(t.last) && typeof t.helped === 'boolean'
      && (t.at === null || isTime(t.at)) && isInt(t.step) && (t.due === null || isDay(t.due)) && (t.control === undefined || isDay(t.control)))
    && every(x.lessons, isTime) && every(x.gold, isTime)
    && every(x.checks, (c) => isObj(c) && typeof c.topic === 'string' && isTime(c.at) && every(c.results, (r) => typeof r === 'boolean'))
    && every(x.misses, (m) => isObj(m) && isInt(m.n) && isTime(m.at))
    && every(x.log, (l) => isObj(l) && isTime(l.at) && isNum(l.minutes) && isInt(l.tasks))
    && every(x.drafts, (d) => isObj(d) && typeof d.code === 'string' && isTime(d.at) && typeof d.later === 'boolean')
    && every(x.exams, (e) => isObj(e) && isTime(e.at) && isTime(e.start) && isTexts(e.tasks) && e.tasks.length > 0 && Array.isArray(e.answers)
      && e.answers.length <= e.tasks.length && e.answers.every((r: any) => isObj(r) && typeof r.ok === 'boolean' && typeof r.note === 'string'))
    && every(x.work, (w) => isObj(w) && isTime(w.at) && Array.isArray(w.steps) && w.steps.every((s: unknown) => typeof s === 'boolean')
      && typeof w.link === 'string' && typeof w.note === 'string' && (w.done === null || isTime(w.done))
      && (w.file === null || (isObj(w.file) && typeof w.file.name === 'string' && isNum(w.file.size))))
    && isObj(x.session) && isTime(x.session.at)
    && (s === null || (isObj(s) && typeof s.lesson === 'string' && isTime(s.start) && isTexts(s.tasks) && isTexts(s.helped)
      && isInt(s.at) && every(s.tries, isInt)))
    && isObj(x.settings) && isTime(x.settings.at) && isNum(x.settings.hours) && (x.settings.copied === null || isTime(x.settings.copied))
  if (!good) throw new Error('Це не файл копії або він пошкоджений.')
  return x as Progress
}

// ---- старі тренажери
/** Запис sqlTrainer.v2 або pyTrainer.v1. Старий номер завдання входить у новий ID: 17 → s017. */
export function fromOld(raw: string, kind: 's' | 'p', now: Date, known: (id: string) => boolean): Progress {
  let p: any
  try { p = JSON.parse(raw)?.p } catch { p = null }
  if (!isObj(p)) throw new Error('Старий прогрес не вдалося прочитати.')
  const total = kind === 's' ? 221 : 128
  const list = Object.entries(p).filter(([n, t]) => /^\d+$/.test(n) && Number(n) < total && isObj(t) && isInt(t.c) && isInt(t.w))
    .sort(([, a], [, b]) => (a.l ? 1 : 0) - (b.l ? 1 : 0))
  const out = empty()
  let n = 0
  for (const [i, t] of list) {
    const id = kind + i.padStart(3, '0')
    out.tasks[id] = { right: t.c, wrong: t.w, last: t.l ? 1 : 0, helped: false, at: null, step: 0,
      due: known(id) ? plus(now, 1 + Math.floor(n++ / 10)) : null }
  }
  return out
}

/** Файл або текст із кнопки «Експорт» старого тренажера. */
export function readOld(text: string, now: Date, known: (id: string) => boolean) {
  let x: any
  try { x = JSON.parse(text) } catch { x = null }
  const kind = x?.trainer === 'sql' ? 's' as const : x?.trainer === 'python' ? 'p' as const : undefined
  if (!kind) throw new Error('Це не файл зі старого тренажера. Натисни в ньому «Експорт» і вибери збережений файл.')
  return { kind, old: fromOld(JSON.stringify(x.data), kind, now, known) }
}
/** Чи вже перенесено старий тренажер: такі записи не мають дати, доки на них не відповісти тут. */
export const moved = (p: Progress, kind: 's' | 'p') => Object.entries(p.tasks).some(([id, t]) => id.startsWith(kind) && /^\d+$/.test(id.slice(1)) && !t.at)
