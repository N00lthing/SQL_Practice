import { keepCode, spent } from './lesson'
import { answer, checkId, finishCheck, pickCheck, type Exam, type Progress, type Result, type TaskRef } from './model'

export const examOver = (e: Exam) => e.answers.length >= e.tasks.length

/** Продовжує перевірку теми або починає нову з іншим набором. */
export function openExam(p: Progress, topic: string, sets: string[][], now: Date): Progress {
  if (p.exams[topic]) return p
  const at = now.toISOString()
  return { ...p, exams: { ...p.exams, [topic]: { at, start: at, tasks: pickCheck(p, topic, sets), answers: [] } } }
}
/** Відповідь остаточна. Після останньої рахуємо результат усієї перевірки. */
export function answerExam(p: Progress, topic: string, r: { ok: boolean; note: string; code?: string }, now: Date, isCode: (id: string) => boolean): Progress {
  const e = p.exams[topic], id = e.tasks[e.answers.length]
  const next: Exam = { ...e, at: now.toISOString(), answers: [...e.answers, { ok: r.ok, note: r.note }] }
  const out = spent(keepCode({ ...p, exams: { ...p.exams, [topic]: next } }, id, r.ok ? r.code : undefined, now), e, 0, 1)
  return examOver(next)
    ? finishCheck(out, checkId(topic, next), topic, next.tasks.map((t, i) => ({ id: t, ok: next.answers[i].ok, code: isCode(t) })), now)
    : out
}
export function closeExam(p: Progress, topic: string): Progress {
  const { [topic]: e, ...exams } = p.exams
  return e && examOver(e) ? { ...p, exams } : p
}

export type Mark = { tries: number; helped: boolean }
/** Повторення: у журнал іде перша помилка, на «Освіжити» впливає лише перша відповідь. */
export function answerReview(p: Progress, task: TaskRef, r: Result, m: Mark, now: Date): Progress {
  return m.helped || (r === 'wrong' && m.tries) ? p : answer(p, task, r, now, !m.tries)
}
