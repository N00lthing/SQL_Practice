import { useEffect, useRef, useState } from 'preact/hooks'
import { grade } from '../check/grade'
import type { CodeTask } from '../content/types'
import { setup } from '../content/tables'
import { Code, Editor, Rich } from '../ui/code'
import { Button, Link, Plate, type Metal } from '../ui/ui'
import { engines, Output, Sources, useWork, Waiting } from './work'

const clean = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
/** Коли спроба відрізняється від розв’язку одним рядком, показуємо саме його. */
export function oneLine(mine: string, right: string) {
  const a = mine.trimEnd().split('\n'), b = right.split('\n')
  if (a.length !== b.length) return
  const bad = b.flatMap((s, i) => (clean(s) === clean(a[i]) ? [] : [i]))
  if (bad.length === 1) return { line: bad[0] + 1, was: a[bad[0]].trim(), now: b[bad[0]].trim() }
}
const NTH = ['', 'першої', 'другої', 'третьої', 'четвертої', 'п’ятої']
export const tryText = (n: number) => (n < 2 ? '' : NTH[n] ? `з ${NTH[n]} спроби` : `спроб: ${n}`)

export type CodeProps = {
  task: CodeTask; metal: Metal; draft: string; tries: number; helped: boolean; note: string
  onDraft: (code: string) => void; onFail: () => void; onSolution: () => void; onDone: (code: string) => void; onNext: () => void
}
export function CodeScreen(p: CodeProps) {
  const { task } = p
  const [code, setCode] = useState(p.draft)
  const [hints, setHints] = useState(0)
  const [solution, setSolution] = useState<{ mine: string }>()
  const [memory, setMemory] = useState(p.helped)
  const [done, setDone] = useState(false)
  const [other, setOther] = useState(false)
  const w = useWork()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (done) end.current?.querySelector('button')?.focus() }, [done])

  const edit = (c: string) => { setCode(c); if (!done) p.onDraft(c) }
  const run = () => void w.run(task.tables, code)
  const check = async () => {
    const sent = code
    const out = await w.work(sent, async () => ({ kind: 'grade', grade: await grade({ ...task, lang: 'sql', setup: setup(task.tables) }, sent, engines) }))
    if (done || out?.kind !== 'grade') return
    if (out.grade.state !== 'ok') return p.onFail()
    setDone(true)
    p.onDone(sent)
  }
  const show = () => { p.onSolution(); setSolution({ mine: code }) }
  const diff = solution && oneLine(solution.mine, task.right[0])
  const total = task.hints?.length ?? 0
  const good = w.out?.kind === 'grade' && w.out.grade.state === 'ok'
  const attempt = tryText(p.tries + 1)
  const out = good && w.out?.kind === 'grade' && !memory && attempt
    ? { ...w.out, grade: { ...w.out.grade, title: `Правильно, ${attempt}` } } : w.out

  return (
    <div class="split">
      <aside class="side">
        <Plate metal={p.metal} title={<Rich text={task.title} />}><p><Rich text={task.text} /></p></Plate>
        <Sources names={task.tables} />
        {!memory && !solution && task.hints?.slice(0, hints).map((h, i) => <div key={i} class="tip" role="status"><h2>Підказка {i + 1}</h2><p><Rich text={h} /></p></div>)}
        {!done && !solution && (
          <div class="side-foot">
            <div class="row">
              {!memory && hints < total && <Button kind="line" onClick={() => setHints(hints + 1)}>Підказка {hints + 1} з {total}</Button>}
              <Link onClick={show}>{memory ? 'Показати розв’язок ще раз' : 'Показати розв’язок'}</Link>
            </div>
            {!memory && <p class="note">{hints < total && 'Підказки не впливають на результат. '}{(hints === 0 || hints === total) && 'Після розв’язку завдання повернеться завтра.'}</p>}
          </div>
        )}
      </aside>
      {solution ? (
        <main class="desk">
          <div><h2 class="desk-title">Розв’язок</h2><p class="note">{diff ? 'Прочитай, що змінилося, а потім напиши запит без підглядання.' : 'Прочитай запит, а потім напиши його без підглядання.'}</p></div>
          <Code code={task.right[0]} mark={diff?.line} />
          <div class="card">
            <h3>{diff ? 'Відрізняється один рядок' : 'Чому саме так'}</h3>
            {diff && <dl class="was"><dt>Було</dt><dd class="mono">{diff.was}</dd><dt>Стало</dt><dd class="mono was-new">{diff.now}</dd></dl>}
            <p><Rich text={task.explain} /></p>
            <p class="note">{task.tsql === 'same' ? 'У SQL Server цей запит такий самий.' : 'У SQL Server запит трохи інший:'}</p>
            {task.tsql !== 'same' && <Code code={task.tsql} />}
          </div>
          <div class="row"><Button onClick={() => { setSolution(undefined); setMemory(true); edit(''); w.clear() }}>Сховати й написати з пам’яті</Button><p class="note">Завдання повернеться завтра як нове</p></div>
        </main>
      ) : (
        <main class="desk">
          {memory && !done && <h2 class="desk-title">Тепер напиши запит із пам’яті</h2>}
          <div class="desk-head"><h2>PostgreSQL</h2><Link onClick={() => { edit(''); if (!done) w.clear() }}>Скинути</Link></div>
          <Editor key={String(memory)} value={code} onChange={edit} onRun={run} tall bad={w.line} autoFocus />
          <div class="row">
            <Button kind={done ? 'line' : 'main'} onClick={check} disabled={w.busy}>Перевірити</Button>
            <Button kind="line" onClick={run} disabled={w.busy}>Запустити</Button>
            <p class="note">Ctrl + Enter запускає без перевірки</p>
          </div>
          {w.busy && !out && <Waiting />}
          {out && <Output out={out}>
            {w.typo && <p>{w.typo}</p>}
            {good && <>
              <p><Rich text={task.explain} /></p>
              {(task.right[1] || task.tsql !== 'same') && <Link onClick={() => setOther(!other)}>{other ? 'Сховати' : task.right[1] ? 'Показати інший спосіб' : 'Показати запит для SQL Server'}</Link>}
              {other && <>{task.right[1] && <Code code={task.right[1]} />}{task.tsql !== 'same' && <><p class="note">SQL Server:</p><Code code={task.tsql} /></>}</>}
            </>}
          </Output>}
          {memory && !out && !done && <div class="card tight"><h3>З допомогою</h3><p class="note">Розв’язок відкрито, тому завдання повернеться завтра як нове.</p></div>}
          {done && <div class="row" ref={end}><Button onClick={p.onNext}>Далі</Button><p class="note">{p.note}</p></div>}
        </main>
      )}
    </div>
  )
}
