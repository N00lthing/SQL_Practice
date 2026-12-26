import { useEffect, useState } from 'preact/hooks'
import { go } from '../app/router'
import { findLesson, getTask, known } from '../content'
import type { Lesson, Topic } from '../content/types'
import { askAgain, close, codeDone, codeFailed, codeShown, open, over, place, quick, readTheory, result, theoryAt, tick } from '../progress/lesson'
import { current, update, useProgress } from '../progress/saved'
import { CodeScreen } from './code-task'
import { nextTime, plural } from './common'
import { Frame, useDraft, useMinutes } from './frame'
import { QuickScreen } from './quick'
import { Summary } from './summary'
import { TheoryScreen } from './theory'

const kindOf = (id: string) => getTask(id)?.task.kind ?? ''
const NAME = { warm: 'Повторення', theory: 'Теорія', task: 'Завдання', again: 'Ще раз' }
export function LessonScreen({ topic, lesson, n }: { topic: Topic; lesson: Lesson; n: number }) {
  const plan = { id: lesson.id, tasks: lesson.tasks, theory: lesson.theory.length }
  // відкриваємо раніше, ніж читаємо прогрес, щоб екран одразу мав стан
  const [view, setView] = useState(() => { update((x) => open(x, plan, new Date(), known)); return current().session.now!.at })
  const p = useProgress()
  const [skipped, setSkipped] = useState(0)
  const [peek, setPeek] = useState<number>()
  const { keep, draft, drop } = useDraft()
  useMinutes(() => { const s = current().session.now; if (s && !over(s)) update((x) => tick(x, 0.5)) })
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
        onAgain={at.kind === 'task' ? () => update((x) => askAgain(x, id, new Date())) : undefined}
        onDone={(code) => { drop(); update((x) => codeDone(x, plan, ref, code, new Date())) }} />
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
    <Frame name={`Заняття ${n}: ${lesson.title}`} href={`#/sql/${topic.id.slice(4)}`} onClose={leave} label={label}
      steps={{ total: at ? at.total : all.length, current: at ? Math.max(at.done, at.n - 1) + 1 : all.length + 1, metal }}>
      <div class="lesson-body" style={{ display: peek === undefined ? undefined : 'none' }}>{screen()}</div>
      {peek !== undefined && <div class="lesson-body"><TheoryScreen key={peek} lesson={lesson} n={peek} onBack={peek ? () => setPeek(peek - 1) : undefined}
        onNext={() => setPeek(peek + 1 < lesson.theory.length ? peek + 1 : undefined)} next={peek + 1 < lesson.theory.length ? 'Далі' : 'До завдання'} /></div>}
    </Frame>
  )
}
