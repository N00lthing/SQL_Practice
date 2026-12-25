export type Progress = { v: 1; tasks: Record<string, { right: number; wrong: number; at: string }>; drafts: Record<string, string> }
const empty = (): Progress => ({ v: 1, tasks: {}, drafts: {} })

/** Перевіряємо файл повністю, перш ніж чіпати збережене. */
export function parse(text: string): Progress {
  let x: any
  try { x = JSON.parse(text) } catch { throw new Error('Це не файл копії: його не вдалося прочитати.') }
  const obj = (o: any) => o && typeof o === 'object' && !Array.isArray(o)
  const good = obj(x) && x.v === 1 && obj(x.tasks) && obj(x.drafts)
    && Object.values<any>(x.tasks).every((t) => obj(t) && Number.isInteger(t.right) && Number.isInteger(t.wrong) && !isNaN(Date.parse(t.at)))
    && Object.values(x.drafts).every((d) => typeof d === 'string')
  if (!good) throw new Error('Це не файл копії або він пошкоджений.')
  return { v: 1, tasks: x.tasks, drafts: x.drafts }
}

export const open = (key: string, box: Storage = localStorage) => ({
  read(): Progress {
    const text = box.getItem(key)
    return text === null ? empty() : parse(text)
  },
  write: (p: Progress) => box.setItem(key, JSON.stringify(p)),
})
