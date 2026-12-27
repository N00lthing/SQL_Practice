import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Quick } from '../content/types'
import type { Result } from '../progress/model'
import { Code, Rich } from '../ui/code'
import { Answer, Button, Link, Plate, type Metal } from '../ui/ui'
import { Sources } from './work'

const LABEL = { choice: 'Вибери відповідь', fill: 'Пропуск у коді', bug: 'Знайди рядок із помилкою', order: 'Порядок рядків' }
export const shuffle = <T,>(a: T[]) => {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
/** Останнє речення стає заголовком: у ньому саме питання. */
export function heading(t: { title?: string; text: string }) {
  if (t.title) return { title: t.title, body: t.text }
  const parts = t.text.split(/(?<=[.?!]) (?=\p{Lu})/u)
  return { title: parts.at(-1)!, body: parts.slice(0, -1).join(' ') }
}
const gapsOf = (code: string) => [...code.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1].split('|')[0])

export type Option = { text: string; ok: boolean; gaps?: string[] }
function optionsOf(t: Quick): Option[] {
  if (t.kind === 'choice') return shuffle(t.options.map((text, i) => ({ text, ok: i === 0 })))
  if (t.kind === 'fill') return shuffle([gapsOf(t.code), ...(t.gaps ?? [])].map((gaps, i) => ({ text: gaps.join(', '), ok: i === 0, gaps })))
  if (t.kind === 'bug') return t.code.split('\n').map((s, i) => ({ text: `${i + 1}  ${s.trim()}`, ok: t.lines.includes(i + 1) }))
  return []
}

export function Options({ label, options, picked, onPick, done, mono }: { label: string; options: Option[]; picked?: number; onPick: (i: number) => void; done: boolean; mono?: boolean }) {
  return (
    <fieldset class="options" disabled={done}>
      <legend class="sr">{label}</legend>
      {options.map((o, i) => {
        const mine = i === picked, tone = !done ? '' : o.ok ? ' option-ok' : mine ? ' option-fix' : ' option-off'
        return (
          <label key={i} class={`option${mine && !done ? ' option-on' : ''}${tone}`}>
            <input type="radio" name="answer" checked={mine} onChange={() => onPick(i)} />
            <span class="option-dot" aria-hidden="true">{done && o.ok ? '✓' : done && mine ? '✕' : ''}</span>
            <span class={mono ? 'option-text mono' : 'option-text'}><Rich text={o.text} /></span>
            {done && (mine || o.ok) && <span class="option-note">{mine ? 'Твоя відповідь' : 'Правильна відповідь'}</span>}
          </label>
        )
      })}
    </fieldset>
  )
}

export const SKIP = 'Пропущене рахується як помилка'
export const ExamNote = () => <p class="note side-foot">Довідник і підказки вимкнено. Правильність побачиш наприкінці.</p>

export type QuickProps = { task: Quick; metal: Metal; again: boolean; onAnswer: (r: Result) => void; onNext: () => void; onTheory?: () => void; note?: string; skipped?: string; exam?: boolean }

export function QuickScreen({ task, metal, again, onAnswer, onNext, onTheory, note, skipped, exam }: QuickProps) {
  const [result, setResult] = useState<Result>()
  const [picked, setPicked] = useState<number>()
  const [placed, setPlaced] = useState<number[]>([])
  const options = useMemo(() => optionsOf(task), [])
  const { title, body } = heading(task)
  const next = useRef<HTMLDivElement>(null)
  useEffect(() => { if (result) next.current?.querySelector('button')?.focus() }, [result])

  const ready = task.kind === 'order' ? placed.length === task.items.length : picked !== undefined
  const answer = (r: Result) => { if (!exam) setResult(r); onAnswer(r) }
  const check = (e: Event) => {
    e.preventDefault()
    if (!ready || result) return
    const ok = task.kind === 'order' ? placed.every((k, i) => task.items[k] === task.items[i]) : options[picked!].ok
    answer(ok ? 'right' : 'wrong')
  }
  const chosen = picked === undefined ? undefined : options[picked]
  const mono = task.kind === 'fill' || task.kind === 'bug'
  return (
    <div class="split">
      <aside class="side">
        <Plate metal={metal} title={<Rich text={title} />}>{body && <p><Rich text={body} /></p>}</Plate>
        <Sources data={{ tables: task.proof?.tables }} />
        {exam && <ExamNote />}
      </aside>
      <main class="desk">
        <h2 class="desk-label">{LABEL[task.kind]}</h2>
        {task.kind !== 'order' && task.code && <Code lang={task.lang} code={task.code} gaps={chosen?.gaps} tone={!result || !chosen ? 'wait' : chosen.ok ? 'ok' : 'fix'} />}
        <form class="desk-form" onSubmit={check}>
          {task.kind === 'order' ? <Order title={task.lang === 'python' ? 'Твій код' : 'Твій запит'} items={task.items} placed={placed} onChange={setPlaced} locked={!!result} /> : (
            <Options label={LABEL[task.kind]} options={options} picked={picked} onPick={setPicked} done={!!result} mono={mono} />
          )}
          {!result && <div class="row"><Button type="submit" disabled={!ready}>{exam ? 'Відповісти й далі' : 'Перевірити'}</Button><Link onClick={() => answer('helped')}>{exam ? 'Пропустити' : 'Не знаю'}</Link>
            <p class="note">{exam ? SKIP : 'Покажемо пояснення й повернемо завдання завтра'}</p></div>}
        </form>
        {result && <>
          <Answer tone={result === 'right' ? 'ok' : result === 'wrong' ? 'fix' : 'plain'} title={result === 'right' ? 'Правильно' : result === 'wrong' ? 'Поки що ні' : 'Пояснення'}>
            <p><Rich text={task.explain} /></p>
            {task.kind === 'order' && result !== 'right' && <Code lang={task.lang} code={task.items.join('\n')} />}
            <p class="note">{result === 'wrong' && !again ? 'Завдання повернеться наприкінці заняття і ще раз завтра.' : note}</p>
          </Answer>
          <div class="row" ref={next}><Button onClick={onNext}>Далі</Button>{result !== 'right' && onTheory && <Link onClick={onTheory}>Відкрити теорію</Link>}{skipped && <p class="note">{skipped}</p>}</div>
        </>}
      </main>
    </div>
  )
}

function Order({ title, items, placed, onChange, locked }: { title: string; items: string[]; placed: number[]; onChange: (p: number[]) => void; locked: boolean }) {
  const all = useMemo(() => shuffle(items.map((_, i) => i)), [])
  const left = all.filter((i) => !placed.includes(i))
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<number | undefined>(undefined)
  const focus = useRef('')
  // рядок переїхав, а фокус лишається на ньому, щоб працювала клавіатура
  useEffect(() => {
    if (focus.current) (box.current!.querySelector<HTMLElement>(focus.current) ?? box.current!.querySelector<HTMLElement>('button:not(:disabled)'))?.focus()
    focus.current = ''
  }, [placed])
  // рядки переїжджають зі старого місця на нове; перетягнутий уже під курсором
  const from = useRef<Map<string, number> | undefined>(undefined)
  const rows = () => [...box.current!.querySelectorAll<HTMLElement>('[data-k]')]
  const change = (p: number[], held?: number) => {
    from.current = new Map(rows().filter((e) => e.dataset.k !== String(held)).map((e) => [e.dataset.k!, e.getBoundingClientRect().top]))
    onChange(p)
  }
  useLayoutEffect(() => {
    const old = from.current
    from.current = undefined
    if (!old || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const all = rows()
    all.forEach((e) => e.getAnimations().forEach((a) => a.cancel()))
    all.map((e) => [e, (old.get(e.dataset.k!) ?? NaN) - e.getBoundingClientRect().top] as const)
      .forEach(([e, y]) => { if (y) e.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }) })
  }, [placed])
  const put = (item: number, at: number) => {
    const rest = placed.filter((k) => k !== item)
    change([...rest.slice(0, at), item, ...rest.slice(at)], drag.current)
  }
  const drop = (at: number) => (e: DragEvent) => {
    e.preventDefault()
    if (drag.current !== undefined && !locked) put(drag.current, at)
    drag.current = undefined
  }
  const grab = (item: number) => ({ draggable: !locked, onDragStart: (e: DragEvent) => { drag.current = item; e.dataTransfer!.setData('text/plain', items[item]) }, onDragEnd: () => { drag.current = undefined } })
  const allow = (e: DragEvent) => { if (drag.current !== undefined) e.preventDefault() }
  const move = (i: number, d: number) => { focus.current = `[data-row="${placed[i]}-${d}"]`; put(placed[i], i + d) }
  return (
    <div class="order" ref={box}>
      <h3>{title}</h3>
      <ol>
        {placed.map((k, i) => (
          <li key={k} data-k={k} class={`line ${locked ? (items[k] === items[i] ? 'option-ok' : 'option-fix') : ''}`} {...grab(k)} onDragOver={allow} onDrop={drop(i)}>
            <span class="note mono">{i + 1}</span><span class="line-code mono">{items[k].trim()}</span>
            {!locked && <>
              <button type="button" class="mini" data-row={`${k}--1`} aria-label={`Вище: рядок ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" class="mini" data-row={`${k}-1`} aria-label={`Нижче: рядок ${i + 1}`} disabled={i === placed.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" class="mini" aria-label={`Прибрати: рядок ${i + 1}`} onClick={() => { focus.current = `[data-add="${k}"]`; change(placed.filter((x) => x !== k)) }}>×</button>
            </>}
          </li>
        ))}
        {left.length > 0 && !locked && <li class="line line-empty" onDragOver={allow} onDrop={drop(placed.length)}>Сюди наступний рядок</li>}
      </ol>
      {left.length > 0 && !locked && <>
        <h3>Доступні рядки</h3>
        <ul>{left.map((k, i) => (
          <li key={k} data-k={k} class="line line-free" {...grab(k)}><span class="line-code mono">{items[k].trim()}</span>
            <button type="button" class="mini mini-add" data-add={k} aria-label={`Додати: ${items[k].trim()}`}
              onClick={() => { focus.current = `[data-add="${left[i + 1] ?? left[i - 1]}"]`; change([...placed, k]) }}>+</button></li>
        ))}</ul>
      </>}
      {!locked && <p class="note">Рядки можна перетягувати або переставляти кнопками й клавіатурою.</p>}
    </div>
  )
}
