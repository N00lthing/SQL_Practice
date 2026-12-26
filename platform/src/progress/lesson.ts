import { answer, day, plus, queue, type Progress, type Result, type Session, type TaskRef } from './model'

export type Plan = { id: string; tasks: string[]; theory: number }
export type Item = TaskRef & { kind: string }
type Part = 'warm' | 'theory' | 'task' | 'again'

export const theoryAt = (id: string) => (id.startsWith('theory:') ? Number(id.slice(7)) : -1)
export const over = (s: Session) => s.at >= s.tasks.length

/** Продовжує незакінчене заняття або починає нове: до 3 повторень, теорія, завдання. */
export function open(p: Progress, plan: Plan, now: Date, known: (id: string) => boolean): Progress {
  const s = p.session.now
  if (s?.lesson === plan.id && (!over(s) || day(p.session.at) === day(now))) return p
  const warm = queue(p, now, known).filter((id) => !plan.tasks.includes(id)).slice(0, 3)
  const theory = Array.from({ length: plan.theory }, (_, i) => `theory:${i}`)
  // shortcut: місце зберігаємо лише для одного незакінченого заняття, коли знадобиться кілька, session стане записом за lesson
  return save(p, { lesson: plan.id, start: now.toISOString(), tasks: [...warm, ...theory, ...plan.tasks], at: 0, tries: {}, helped: [] }, now)
}
const save = (p: Progress, s: Session | null, now: Date): Progress => ({ ...p, session: { at: now.toISOString(), now: s } })
export const close = (p: Progress, now: Date) => save(p, null, now)

function part(s: Session, i: number, plan: Plan): Part {
  const id = s.tasks[i]
  return theoryAt(id) >= 0 ? 'theory' : s.tasks.indexOf(id) < i ? 'again' : plan.tasks.includes(id) ? 'task' : 'warm'
}
/** Де ми: «Завдання 6 з 9». done рахує вже закриті в цій частині. */
export function place(s: Session, i: number, plan: Plan) {
  const kind = part(s, i, plan)
  const same = s.tasks.map((_, k) => k).filter((k) => part(s, k, plan) === kind)
  return { kind, n: same.indexOf(i) + 1, total: same.length, done: same.filter((k) => k < s.at).length }
}

export const spent = (p: Progress, s: { start: string }, minutes: number, tasks: number): Progress => {
  const l = p.log[s.start] ?? { at: s.start, minutes: 0, tasks: 0 }
  return { ...p, log: { ...p.log, [s.start]: { ...l, minutes: l.minutes + minutes, tasks: l.tasks + tasks } } }
}
export const tickAt = (p: Progress, s: { start: string }, minutes: number) => spent(p, s, minutes, 0)
export const tick = (p: Progress, minutes: number) => (p.session.now ? tickAt(p, p.session.now, minutes) : p)

function forward(p: Progress, s: Session, now: Date, tasks: number): Progress {
  const next = { ...s, at: s.at + 1 }
  const out = spent(save(p, next, now), next, 0, tasks)
  return over(next) ? { ...out, lessons: { ...out.lessons, [s.lesson]: out.lessons[s.lesson] ?? now.toISOString() } } : out
}
export const readTheory = (p: Progress, now: Date) => forward(p, p.session.now!, now, 0)

/** Чи це перша відповідь на завдання з повторення: лише вона впливає на «Освіжити». */
const review = (s: Session, plan: Plan, id: string) => part(s, s.at, plan) === 'warm' && !s.tries[id] && !s.helped.includes(id)

export function quick(p: Progress, plan: Plan, task: Item, result: Result, now: Date, kindOf: (id: string) => string): Progress {
  const s = p.session.now!, where = part(s, s.at, plan)
  const next: Session = { ...s, tasks: [...s.tasks] }
  if (result === 'wrong') {
    next.tries = { ...s.tries, [task.id]: (s.tries[task.id] ?? 0) + 1 }
    if (where !== 'again') next.tasks.push(task.id)
  }
  if (result === 'helped') next.helped = [...s.helped, task.id]
  const prev = s.tasks[s.at - 1]
  if (result === 'right' && where === 'task' && s.at && part(s, s.at - 1, plan) === 'task'
    && kindOf(prev) !== 'code' && !s.tries[prev] && !s.helped.includes(prev)) {
    // дві правильні підряд: завдання з вибором до найближчого коду вже легші, пропускаємо
    const ahead = s.tasks.slice(s.at + 1)
    const code = ahead.findIndex((id) => kindOf(id) === 'code')
    const easy = new Set((code < 0 ? ahead : ahead.slice(0, code)).filter((id) => kindOf(id) === 'choice' && !s.tries[id]))
    next.tasks = next.tasks.filter((id, i) => i <= s.at || !easy.has(id))
  }
  return forward(answer(p, task, result, now, review(s, plan, task.id)), next, now, 1)
}

/** Невдала перевірка коду. У журнал помилка йде один раз, далі рахуємо лише спроби. */
export function codeFailed(p: Progress, plan: Plan, task: TaskRef, now: Date): Progress {
  const s = p.session.now!
  const out = s.tries[task.id] || s.helped.includes(task.id) ? p : answer(p, task, 'wrong', now, review(s, plan, task.id))
  return save(out, { ...s, tries: { ...s.tries, [task.id]: (s.tries[task.id] ?? 0) + 1 } }, now)
}
export function codeShown(p: Progress, plan: Plan, task: TaskRef, now: Date): Progress {
  const s = p.session.now!
  if (s.helped.includes(task.id)) return p
  return save(answer(p, task, 'helped', now, review(s, plan, task.id)), { ...s, helped: [...s.helped, task.id] }, now)
}
export function codeDone(p: Progress, plan: Plan, task: TaskRef, code: string, now: Date): Progress {
  const s = p.session.now!
  const out = s.helped.includes(task.id) ? p : answer(p, task, 'right', now, review(s, plan, task.id))
  return forward(keepCode(out, task.id, code, now), s, now, 1)
}
/** Код правильний, але питання про нього ні: «Правильно» лишається, завдання повертається завтра. */
export function askAgain(p: Progress, id: string, now: Date): Progress {
  const t = p.tasks[id]
  return t ? { ...p, tasks: { ...p.tasks, [id]: { ...t, step: 0, due: plus(now, 1) } } } : p
}
/** Чернетку прибираємо, зарахований код лишаємо. */
export function keepCode(p: Progress, id: string, code: string | undefined, now: Date): Progress {
  const { [id]: _, ...drafts } = p.drafts
  return { ...p, drafts: code === undefined ? drafts : { ...drafts, [solved(id)]: { code, at: now.toISOString(), later: false } } }
}
/** Зарахований код лежить окремо від чернетки: у повторенні поле знову порожнє. */
export const solved = (id: string) => `${id}.ok`

export function result(s: Session) {
  const ids = [...new Set(s.tasks.filter((id) => theoryAt(id) < 0))]
  return { ids, helped: (id: string) => s.helped.includes(id), tries: (id: string) => s.tries[id] ?? 0 }
}
