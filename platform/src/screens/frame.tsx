import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { update } from '../progress/saved'
import { Steps, type StepsProps } from '../ui/ui'

/** Заняття, перевірка й повторення: без меню, угорі «Закрити», назва й місце. */
export function Frame({ name, href, onClose, steps, label, children }: { name: string; href: string; onClose: () => void; steps?: StepsProps; label: string; children: ComponentChildren }) {
  return (
    <div class="lesson">
      <header class="lesson-top">
        <a class="link" href={href} onClick={(e) => { e.preventDefault(); onClose() }}>Закрити</a>
        <p class="lesson-name">{name}</p>
        <div class="lesson-steps">{steps && <Steps {...steps} label={label} />}<span class="note">{label}</span></div>
      </header>
      {children}
    </div>
  )
}

/** Чернетка записується за мить після останньої літери й одразу, коли сторінку закривають. */
export function useDraft() {
  const typing = useRef<{ id: string; code: string } | undefined>(undefined)
  const timer = useRef(0)
  const drop = () => { clearTimeout(timer.current); typing.current = undefined }
  const keep = () => {
    const d = typing.current
    drop()
    if (d) update((x) => ({ ...x, drafts: { ...x.drafts, [d.id]: { code: d.code, at: new Date().toISOString(), later: false } } }))
  }
  const draft = (id: string) => (code: string) => {
    drop()
    typing.current = { id, code }
    timer.current = window.setTimeout(keep, 400)
  }
  useEffect(() => {
    addEventListener('pagehide', keep)
    return () => { removeEventListener('pagehide', keep); keep() }
  }, [])
  return { keep, draft, drop }
}

const HALF = 30_000, IDLE = 180_000
/** Кожні пів хвилини, поки сторінку видно й нею користуються. */
export function useMinutes(half: () => void) {
  useEffect(() => {
    let last = Date.now()
    const alive = () => { last = Date.now() }
    const id = setInterval(() => { if (!document.hidden && Date.now() - last < IDLE) half() }, HALF)
    const events = ['keydown', 'pointerdown', 'pointermove', 'wheel']
    events.forEach((e) => addEventListener(e, alive, { passive: true }))
    return () => { clearInterval(id); events.forEach((e) => removeEventListener(e, alive)) }
  }, [])
}
