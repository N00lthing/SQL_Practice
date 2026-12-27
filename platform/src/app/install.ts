import { useEffect, useState } from 'preact/hooks'

/** Подія Chrome і Edge: дозволяє показати вікно встановлення, але лише раз. Її немає у стандартних типах. */
type Ask = Event & { prompt(): Promise<unknown> }
type State = 'can' | 'done' | 'no'

let ask: Ask | undefined
let done = false
const views = new Set<() => void>()
const tell = () => views.forEach((f) => f())

/** Викликати одразу під час запуску: подія приходить раніше, ніж відкриють «Налаштування». */
export function watchInstall() {
  done = matchMedia('(display-mode: standalone)').matches
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as Ask; done = false; tell() })
  window.addEventListener('appinstalled', () => { ask = undefined; done = true; tell() })
}

export const installState = (): State => (done ? 'done' : ask ? 'can' : 'no')

export function install() {
  const e = ask
  ask = undefined
  tell()
  return e?.prompt().catch(() => {})
}

export function useInstall() {
  const [state, set] = useState(installState)
  useEffect(() => {
    const f = () => set(installState())
    views.add(f)
    f()
    return () => { views.delete(f) }
  }, [])
  return state
}
