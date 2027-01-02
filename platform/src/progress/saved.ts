import { useEffect, useState } from 'preact/hooks'
import { empty, merge, parse, type Progress } from './model'

const KEY = 'de.progress.v1'
/** Останні пошуки в довіднику. */
export const RECENT = 'de.reference.recent'
let now: Progress = empty()
/** Збережене не прочиталося: оригінал відкладено, показуємо про це повідомлення. */
export let broken = false
/** Браузер не дав записати: немає місця або сховище вимкнено. */
export let unsaved = false
/** Оригінал не вдалося відкласти: нічого не пишемо, щоб його не затерти. */
let locked = false
const listeners = new Set<() => void>()

function load() {
  const text = localStorage.getItem(KEY)
  if (text === null) return empty()
  try { return parse(text) } catch {
    broken = locked = true
    localStorage.setItem(`${KEY}.broken`, text)
    locked = false
    return empty()
  }
}
function set(p: Progress, write: boolean) {
  now = p
  if (write && !locked) try { localStorage.setItem(KEY, JSON.stringify(p)); unsaved = false } catch { unsaved = true }
  listeners.forEach((f) => f())
}

export function start() {
  try { now = load() } catch { unsaved = true }
  // платформа, відкрита у двох вкладках: беремо зміни з іншої
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    try { set(e.newValue ? parse(e.newValue) : empty(), false) } catch { /* чужий запис не псує поточний прогрес */ }
  })
}
export const current = () => now
export const update = (change: (p: Progress) => Progress) => set(change(now), true)
/** Стирає прогрес разом із відкладеним пошкодженим записом і останніми пошуками. Старих тренажерів не торкається. */
export function wipe() {
  try { localStorage.removeItem(`${KEY}.broken`); localStorage.removeItem(RECENT) } catch { /* сховище вимкнено: стирати нічого */ }
  broken = locked = false
  set(empty(), true)
}
export const join = (other: Progress) => update((p) => merge(p, other))

export function useProgress() {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick((n) => n + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  return now
}
