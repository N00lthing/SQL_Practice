import { plus, type Progress, type Work } from './model'

export const noWork = (at = ''): Work => ({ at, steps: [], link: '', note: '', file: null, done: null })
export const linkOk = (s: string) => {
  try { const u = new URL(s.trim()); return u.protocol === 'https:' && u.hostname.includes('.') && u.pathname.length > 1 } catch { return false }
}
/** Платформа не читає пояснення, лише не дає лишити замість нього одне слово. */
export const NOTE = 20

/** Чого ще бракує до срібла. Порожньо: тему можна завершити. */
export function left(w: Work, total: number) {
  const steps = Array.from({ length: total }, (_, i) => !w.steps[i]).filter(Boolean).length
  return { steps, proof: !w.file && !linkOk(w.link), note: w.note.trim().length < NOTE }
}
export const ready = (w: Work, total: number) => { const l = left(w, total); return !l.steps && !l.proof && !l.note }

/** Зміна в чеклісті. Якщо доказу або кроку забракло, срібло зникає. */
export function change(p: Progress, topic: string, total: number, patch: Partial<Work>, now: Date): Progress {
  const next = { ...(p.work[topic] ?? noWork()), ...patch, at: now.toISOString() }
  return { ...p, work: { ...p.work, [topic]: ready(next, total) ? next : { ...next, done: null } } }
}

/** Срібло. Через 7 днів прийде питання, що дає золото, через 21 день контрольна. */
export function finish(p: Progress, topic: string, total: number, review: [string, string], now: Date): Progress {
  const w = p.work[topic]
  if (!w || w.done || !ready(w, total)) return p
  const at = now.toISOString()
  const log = { right: 0, wrong: 0, last: null, helped: false, at, step: 3 } as const
  return { ...p,
    work: { ...p.work, [topic]: { ...w, at, done: at } },
    tasks: p.gold[topic] ? p.tasks : { ...p.tasks, [review[0]]: { ...log, due: plus(now, 7) }, [review[1]]: { ...log, due: plus(now, 21), control: plus(now, 21) } } }
}
export const toggled = (w: Work, total: number, i: number) => Array.from({ length: total }, (_, k) => (k === i ? !w.steps[k] : !!w.steps[k]))
