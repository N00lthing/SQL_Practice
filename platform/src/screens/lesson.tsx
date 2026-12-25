import { useEffect, useRef, useState } from 'preact/hooks'
import { go } from '../app/router'
import { findLesson, getTask, known } from '../content'
import type { Lesson, Topic } from '../content/types'
import { close, codeDone, codeFailed, codeShown, open, over, place, quick, readTheory, result, theoryAt, tick } from '../progress/lesson'
import { day, plus, type Progress } from '../progress/model'
import { current, update, useProgress } from '../progress/saved'
import { Steps } from '../ui/ui'
import { CodeScreen } from './code-task'
import { plural } from './common'
import { QuickScreen } from './quick'
import { Summary } from './summary'
import { TheoryScreen } from './theory'

const kindOf = (id: string) => getTask(id)?.task.kind ?? ''
const NAME = { warm: 'Повторення', theory: 'Теорія', task: 'Завдання', again: 'Ще раз' }
const HALF = 30_000, IDLE = 180_000

function nextTime(p: Progress, id: string) {
  const due = p.tasks[id]?.due, now = new Date()
  if (!due) return 'Засвоєно: у повторення більше не потрапить.'
  if (due <= plus(now, 1)) return 'Наступне повторення завтра.'
  const days = Math.round((Date.parse(due) - Date.parse(day(now))) / 864e5)
  return `Наступне повторення через ${plural(days, 'день', 'дні', 'днів')}.`
}

export function LessonScreen({ topic, lesson, n }: { topic: Topic; lesson: Lesson; n: number }) {
  const plan = { id: lesson.id, tasks: lesson.tasks, theory: lesson.theory.length }
  // відкриваємо раніше, ніж читаємо прогрес, щоб екран одразу мав стан
  const [view, setView] = useState(() => { update((x) => open(x, plan, new Date(), known)); return current().session.now!.at })
  const p = useProgress()
  const [skipped, setSkipped] = useState(0)
  const [peek, setPeek] = useState<number>()
  const typing = useRef<{ id: string; code: string } | undefined>(undefined)
  const timer = useRef(0)

  const keep = () => {
    clearTimeout(timer.current)
    const d = typing.current
    typing.current = undefined
    if (d) update((x) => ({ ...x, drafts: { ...x.drafts, [d.id]: { code: d.code, at: new Date().toISOString(), later: false } } }))
  }
  const draft = (id: string) => (code: string) => {
    typing.current = { id, code }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(keep, 400)
  }
  useEffect(() => {
    let last = Date.now()
    const alive = () => { last = Date.now() }
    const id = setInterval(() => { const s = current().session.now; if (s && !over(s) && !document.hidden && Date.now() - last < IDLE) update((x) => tick(x, 0.5)) }, HALF)
    const events = ['keydown', 'pointerdown', 'pointermove', 'wheel']
    events.forEach((e) => addEventListener(e, alive, { passive: true }))
    addEventListener('pagehide', keep)
    return () => { clearInterval(id); events.forEach((e) => removeEventListener(e, alive)); removeEventListener('pagehide', keep); keep() }
  }, [])
  useEffect(() => { document.querySelectorAll('.side, .desk').forEach((e) => e.scrollTo(0, 0)); scrollTo(0, 0) }, [view, peek])

  const s = p.session.now
  const leave = () => { keep(); if (s && over(s)) update((x) => close(x, new Date())); go(`/sql/${topic.id.slice(4)}`) }
  // в іншій вкладці відкрили інше заняття або стерли прогрес
  if (!s || s.lesson !== lesson.id) return (
    <main class="page"><h1 class="page-title">Заняття відкрито в іншій вкладці</h1><p class="page-sub">Відповіді збережено. Продовжуй там або <a class="link" href={`#/sql/${topic.id.slice(4)}`}>повернися до теми</a>.</p></main>
  )
  const step = () => { keep(); setSkipped(0); setView((v) => v + 1) }
  const id = s.tasks[view]
  const at = id === undefined ? undefined : place(s, view, plan)
  const metal = at?.kind === 'warm' ? 'gold' : 'bronze'
  const all = result(s).ids
  const label = at ? `${NAME[at.kind]} ${at.n} з ${at.total}` : `${all.length} з ${all.length}`

  function screen() {
    if (!at) return <Summary p={p} s={s!} topic={topic} lesson={lesson} n={n} onClose={leave} />
    if (at.kind === 'theory') {
      const next = () => { if (view === current().session.now!.at) update((x) => readTheory(x, new Date())); step() }
      return <TheoryScreen key={view} lesson={lesson} n={theoryAt(id)} onNext={next} onBack={theoryAt(id) > 0 ? () => setView(view - 1) : undefined} />
    }
    const { task, ref } = getTask(id)!
    const left = s!.tasks.slice(view + 1).filter((x) => kindOf(x) === 'code').length
    if (task.kind === 'code') return (
      <CodeScreen key={view} task={task} metal={metal} draft={p.drafts[id]?.code ?? ''} tries={s!.tries[id] ?? 0} helped={s!.helped.includes(id)}
        note={left ? `Лишилося з кодом: ${plural(left, 'завдання', 'завдання', 'завдань')}` : nextTime(p, id)}
        onDraft={draft(id)} onNext={step}
        onFail={() => update((x) => codeFailed(x, plan, ref, new Date()))}
        onSolution={() => { keep(); update((x) => codeShown(x, plan, ref, new Date())) }}
        onDone={(code) => { clearTimeout(timer.current); typing.current = undefined; update((x) => codeDone(x, plan, ref, code, new Date())) }} />
    )
    const home = findLesson(id)
    return (
      <QuickScreen key={view} task={task} metal={metal} again={at.kind === 'again'} note={nextTime(p, id)} onNext={step}
        skipped={skipped ? `Далі складніше: пропускаємо ${plural(skipped, 'легше завдання', 'легші завдання', 'легших завдань')}.` : ''}
        onAnswer={(r) => {
          const before = s!.tasks.length
          update((x) => quick(x, plan, { ...ref, kind: task.kind }, r, new Date(), kindOf))
          if (r === 'right') setSkipped(before - current().session.now!.tasks.length)
        }}
        onTheory={home?.lesson === lesson ? () => setPeek(0) : undefined} />
    )
  }
  return (
    <div class="lesson">
      <header class="lesson-top">
        <a class="link" href={`#/sql/${topic.id.slice(4)}`} onClick={(e) => { e.preventDefault(); leave() }}>Закрити</a>
        <p class="lesson-name">Заняття {n}: {lesson.title}</p>
        <div class="lesson-steps"><Steps total={at ? at.total : all.length} current={at ? Math.max(at.done, at.n - 1) + 1 : all.length + 1} metal={metal} label={label} /><span class="note">{label}</span></div>
      </header>
      <div class="lesson-body" style={{ display: peek === undefined ? undefined : 'none' }}>{screen()}</div>
      {peek !== undefined && <div class="lesson-body"><TheoryScreen key={peek} lesson={lesson} n={peek} onBack={peek ? () => setPeek(peek - 1) : undefined}
        onNext={() => setPeek(peek + 1 < lesson.theory.length ? peek + 1 : undefined)} next={peek + 1 < lesson.theory.length ? 'Далі' : 'До завдання'} /></div>}
    </div>
  )
}
