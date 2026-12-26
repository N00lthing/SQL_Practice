import { useEffect, useRef, useState } from 'preact/hooks'
import { grade } from '../check/grade'
import { startCode, type CodeTask, type Then } from '../content/types'
import { setup } from '../content/tables'
import { Code, Editor, Rich } from '../ui/code'
import { Answer, Button, Card, Link, Plate, type Metal } from '../ui/ui'
import { Options, shuffle } from './quick'
import { engines, Output, Sources, useWork, Waiting } from './work'

const clean = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
/** Коли спроба відрізняється від розв’язку одним рядком, показуємо саме його. */
export function oneLine(mine: string, right: string) {
  const a = mine.trimEnd().split('\n'), b = right.split('\n')
  if (a.length !== b.length) return
  const bad = b.flatMap((s, i) => (clean(s) === clean(a[i]) ? [] : [i]))
  if (bad.length === 1) return { line: bad[0] + 1, was: a[bad[0]].trim(), now: b[bad[0]].trim() }
}
/** Рядок коду, у якому є потрібний фрагмент. */
export const lineOf = (code: string, quote: string) => code.split('\n').findIndex((l) => clean(l).includes(clean(quote))) + 1 || undefined
const NTH = ['', 'першої', 'другої', 'третьої', 'четвертої', 'п’ятої']
export const tryText = (n: number) => (n < 2 ? '' : NTH[n] ? `з ${NTH[n]} спроби` : `спроб: ${n}`)

export type CodeProps = {
  task: CodeTask; metal: Metal; draft: string; tries: number; helped: boolean; note: string
  onDraft: (code: string) => void; onFail: () => void; onSolution: () => void; onDone: (code: string) => void; onNext: () => void
  onAgain?: () => void // є лише в занятті: тоді після правильного коду йде питання про нього
}
export function CodeScreen(p: CodeProps) {
  const { task } = p
  const [code, setCode] = useState(p.draft || startCode(task))
  const [hints, setHints] = useState(0)
  const [solution, setSolution] = useState<{ mine: string }>()
  const [memory, setMemory] = useState(p.helped)
  // ask: код зараховано, лишилося питання або нова умова. Закрити сторінку тут можна, відповідь на код уже збережено
  const [stage, setStage] = useState<'code' | 'ask' | 'end'>('code')
  const [gaveUp, setGaveUp] = useState(false)
  const done = stage === 'end'
  const then = p.onAgain && task.then
  const change = stage !== 'code' && then?.kind === 'change' ? then : undefined
  const line = stage !== 'code' && then?.kind === 'line' ? then : undefined
  const goal = change ?? task
  const [other, setOther] = useState(false)
  const w = useWork()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (done) end.current?.querySelector('button')?.focus() }, [done])

  const edit = (c: string) => { setCode(c); if (stage === 'code') p.onDraft(c) }
  const run = () => { if (!line) void w.run(task.tables, code, task.probe) }
  const check = async () => {
    const sent = code
    const out = await w.work(sent, async () => ({ kind: 'grade', grade: await grade({ ...task, ...goal, lang: 'sql', setup: setup(task.tables) }, sent, engines) }))
    if (done || out?.kind !== 'grade') return
    if (change) return out.grade.state === 'ok' ? setStage('end') : undefined
    if (out.grade.state !== 'ok') return p.onFail()
    p.onDone(sent)
    setStage(then ? 'ask' : 'end')
    if (then) w.clear()
  }
  const show = () => { p.onSolution(); setSolution({ mine: code }) }
  const diff = solution && oneLine(solution.mine, task.right[0])
  const total = task.hints?.length ?? 0
  const good = w.out?.kind === 'grade' && w.out.grade.state === 'ok'
  const attempt = tryText(p.tries + 1)
  const out = good && w.out?.kind === 'grade' && !memory && attempt
    ? { ...w.out, grade: { ...w.out.grade, title: `Правильно, ${attempt}` } } : w.out

  const ways = (task.right[1] || task.tsql !== 'same') && <>
    <Link onClick={() => setOther(!other)}>{other ? 'Сховати' : task.right[1] ? 'Показати інший спосіб' : 'Показати запит для SQL Server'}</Link>
    {other && <>{task.right[1] && <Code code={task.right[1]} />}{task.tsql !== 'same' && <><p class="note">SQL Server:</p><Code code={task.tsql} /></>}</>}
  </>

  return (
    <div class="split">
      <aside class="side">
        <Plate metal={p.metal} title={<Rich text={goal.title} />}><p><Rich text={goal.text} /></p></Plate>
        <Sources names={task.tables} />
        {stage === 'code' && !memory && !solution && task.hints?.slice(0, hints).map((h, i) => <div key={i} class="tip" role="status"><h2>Підказка {i + 1}</h2><p><Rich text={h} /></p></div>)}
        {change && !done && <div class="side-foot"><div><Link onClick={() => { p.onAgain!(); setGaveUp(true); setStage('end'); w.clear() }}>Показати розв’язок</Link></div><p class="note">Перший варіант уже зараховано. Після розв’язку завдання повернеться завтра.</p></div>}
        {stage === 'code' && !solution && (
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
          <div class="row"><Button onClick={() => { setSolution(undefined); setMemory(true); edit(startCode(task)); w.clear() }}>Сховати й написати з пам’яті</Button><p class="note">Завдання повернеться завтра як нове</p></div>
        </main>
      ) : (
        <main class="desk">
          {memory && stage === 'code' && <h2 class="desk-title">Тепер напиши запит із пам’яті</h2>}
          <div class="desk-head"><h2>PostgreSQL</h2>{!line && <Link onClick={() => { edit(startCode(task)); if (stage === 'code') w.clear() }}>Скинути</Link>}</div>
          <Editor key={String(memory)} value={code} onChange={edit} onRun={run} tall bad={w.line} mark={line && lineOf(code, line.quote)} autoFocus />
          {!line && <div class="row">
            <Button kind={done ? 'line' : 'main'} onClick={check} disabled={w.busy}>Перевірити</Button>
            <Button kind="line" onClick={run} disabled={w.busy}>Запустити</Button>
            <p class="note">Ctrl + Enter запускає без перевірки</p>
          </div>}
          {w.busy && !out && <Waiting />}
          {line && <>
            <Answer tone="ok" title={done ? 'Правильно' : 'Правильно. Лишилося одне питання про твій код'}>{done && <><p><Rich text={task.explain} /></p>{ways}</>}</Answer>
            <Ask q={line} code={code} sample={task.right[0]} onAnswer={(ok) => { if (!ok) p.onAgain!(); setStage('end') }} />
          </>}
          {change && !out && !gaveUp && <Answer tone="ok" title="Перший варіант правильний. Тепер зміни той самий запит"><p><Rich text={task.explain} /></p>{ways}</Answer>}
          {gaveUp && <Answer tone="plain" title="Розв’язок"><Code code={change!.right[0]} /><p><Rich text={change!.explain} /></p></Answer>}
          {out && <Output out={out}>
            {w.typo && <p>{w.typo}</p>}
            {good && <>
              <p><Rich text={goal.explain} /></p>
              {!change && ways}
            </>}
          </Output>}
          {memory && !out && stage === 'code' && <div class="card tight"><h3>З допомогою</h3><p class="note">Розв’язок відкрито, тому завдання повернеться завтра як нове.</p></div>}
          {done && <div class="row" ref={end}><Button onClick={p.onNext}>Далі</Button><p class="note">{p.note}</p></div>}
        </main>
      )}
    </div>
  )
}

/** Питання про рядок. Якщо в запиті такого рядка немає (розв’язано інакше), показуємо звичайний розв’язок. */
function Ask({ q, code, sample, onAnswer }: { q: Extract<Then, { kind: 'line' }>; code: string; sample: string; onAnswer: (ok: boolean) => void }) {
  const [options] = useState(() => shuffle(q.options.map((text, i) => ({ text, ok: i === 0 }))))
  const [picked, setPicked] = useState<number>()
  const [result, setResult] = useState<'ok' | 'fix' | 'plain'>()
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => form.current?.querySelector('input')?.focus(), [])
  const say = (r: 'ok' | 'fix' | 'plain') => { setResult(r); onAnswer(r === 'ok') }
  return <>
    <Card>
      <form ref={form} class="desk-form" onSubmit={(e) => { e.preventDefault(); if (picked !== undefined && !result) say(options[picked].ok ? 'ok' : 'fix') }}>
        <h3><Rich text={q.ask} /></h3>
        {!lineOf(code, q.quote) && <><p class="note">Твій запит розв’язує це інакше, тому питання про такий варіант:</p><Code code={sample} mark={lineOf(sample, q.quote)} /></>}
        <Options label={q.ask} options={options} picked={picked} onPick={setPicked} done={!!result} />
        {!result && <div class="row"><Button type="submit" disabled={picked === undefined}>Відповісти</Button><Link onClick={() => say('plain')}>Не знаю</Link><p class="note">Помилка не скасує «Правильно», завдання повернеться завтра</p></div>}
      </form>
    </Card>
    {result && <Answer tone={result} title={result === 'ok' ? 'Так і є' : result === 'fix' ? 'Поки що ні' : 'Пояснення'}><p><Rich text={q.explain} /></p></Answer>}
  </>
}
