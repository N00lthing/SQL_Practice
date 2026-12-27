import { useEffect, useMemo, useState } from 'preact/hooks'
import { grade, toTask, type Grade } from '../check/grade'
import { go } from '../app/router'
import { getTask, langOf, num as numOf, SECTIONS, topicHref } from '../content'
import { isPy, startCode, type CodeTask, type Lang, type Quick, type Topic } from '../content/types'
import { answerExam, closeExam, examOver, openExam } from '../progress/exam'
import { solved, tickAt } from '../progress/lesson'
import { checkId, PASS, silverAt, type Exam, type Progress } from '../progress/model'
import { current, update, useProgress } from '../progress/saved'
import { Editor, Rich } from '../ui/code'
import { Block, Button, Ingot, Link, Plate } from '../ui/ui'
import { plural, stateOf } from './common'
import { probeOf } from './code-task'
import { Frame, useDraft, useMinutes } from './frame'
import { ExamNote, QuickScreen, SKIP } from './quick'
import { codeOf, save } from './summary'
import { engines, Output, Sources, TALK, useWork, Waiting } from './work'

const isCode = (id: string) => getTask(id)!.task.kind === 'code'
const DIFF = { empty: 'Немає таблиці', columns: 'Інші стовпці', count: 'Інша кількість рядків', rows: 'Інші значення', order: 'Інший порядок рядків' }
/** Коротко, чому код не зараховано. */
export const reason = (g: Grade) => (g.state === 'error' ? g.title.replace('Код зупинився', 'Зупинився')
  : g.diff && !g.diff.ok ? DIFF[g.diff.why] : g.wanted !== undefined ? 'Інший вивід' : g.state === 'differs' ? 'Не всі тести пройдено' : '')

export function CheckScreen({ topic }: { topic: Topic }) {
  // відкриваємо раніше, ніж читаємо прогрес, щоб екран одразу мав стан
  useState(() => update((x) => openExam(x, topic.id, topic.checks, new Date())))
  const p = useProgress()
  const { draft, drop } = useDraft()
  useMinutes(() => { const e = current().exams[topic.id]; if (e && !examOver(e)) update((x) => tickAt(x, e, 0.5)) })
  // результат показуємо один раз: наступне відкриття починає нову перевірку
  useEffect(() => () => update((x) => closeExam(x, topic.id)), [])
  const e = p.exams[topic.id]
  const at = e?.answers.length ?? 0
  useEffect(() => { document.querySelectorAll('.side, .desk, .lesson-body').forEach((x) => x.scrollTo(0, 0)); scrollTo(0, 0) }, [at])

  const home = topicHref(topic.id)
  if (!e) return (
    <main class="page"><h1 class="page-title">Перевірку закрито в іншій вкладці</h1><p class="page-sub">Результат збережено. <a class="link" href={home}>Повернутися до теми</a></p></main>
  )
  const total = e.tasks.length, end = examOver(e), id = e.tasks[at]
  const say = (ok: boolean, note: string, code?: string) => { drop(); update((x) => answerExam(x, topic.id, { ok, note, code }, new Date(), isCode)) }
  const task = end ? undefined : getTask(id)?.task
  return (
    <Frame name={`Перевірка: ${topic.name}`} href={home} onClose={() => go(home)}
      steps={end ? undefined : { total, current: at + 1, metal: 'silver' }} label={end ? `${total} з ${total}` : `Завдання ${at + 1} з ${total}`}>
      <div class="lesson-body">
        {end ? <Result p={p} e={e} topic={topic} home={home} />
          : task!.kind === 'code' ? <ExamCode key={id} task={task as CodeTask} draft={p.drafts[id]?.code ?? ''} onDraft={draft(id)} onAnswer={say} />
          : <QuickScreen key={id} exam task={task as Quick} metal="silver" again={false} onNext={() => {}}
              onAnswer={(r) => say(r === 'right', r === 'helped' ? 'Пропущено' : r === 'wrong' ? 'Інша відповідь' : '')} />}
      </div>
    </Frame>
  )
}

function ExamCode({ task, draft, onDraft, onAnswer }: { task: CodeTask; draft: string; onDraft: (c: string) => void; onAnswer: (ok: boolean, note: string, code?: string) => void }) {
  const [code, setCode] = useState(draft || startCode(task))
  const lang = task.lang ?? 'sql'
  const w = useWork(lang)
  const edit = (c: string) => { setCode(c); onDraft(c) }
  const run = () => void w.run(task, code, probeOf(task))
  // відповідь записуємо всередині роботи: якщо рушій збоїть, завдання лишається без оцінки
  const send = () => void w.work(code, async () => {
    const g = await grade(toTask(task), code, engines)
    onAnswer(g.state === 'ok', reason(g), code)
    return { kind: 'run' }
  })
  return (
    <div class="split">
      <aside class="side">
        <Plate metal="silver" title={<Rich text={task.title} />}><p><Rich text={task.text} /></p></Plate>
        <Sources data={task} goal={isPy(task) ? task : undefined} />
        <ExamNote />
      </aside>
      <main class="desk">
        <div class="desk-head"><h2>{TALK[lang].engine}</h2><Link onClick={() => { edit(startCode(task)); w.clear() }}>Скинути</Link></div>
        <Editor lang={lang} value={code} onChange={edit} onRun={run} tall bad={w.line} autoFocus />
        <div class="row">
          <Button onClick={send} disabled={w.busy}>Відповісти й далі</Button>
          <Button kind="line" onClick={run} disabled={w.busy}>Запустити</Button>
          <Link onClick={() => { if (!w.busy) onAnswer(false, 'Пропущено') }}>Пропустити</Link>
          <p class="note">{SKIP}</p>
        </div>
        {w.busy && !w.out ? <Waiting lang={lang} /> : w.out && <Output key={w.n} out={w.out}>{w.typo && <p>{w.typo}</p>}</Output>}
      </main>
    </div>
  )
}

const KIND = { code: 'Код', choice: 'Вибір', fill: 'Пропуск у коді', bug: 'Помилка в коді', order: 'Порядок рядків' }
const date = new Intl.DateTimeFormat('uk', { day: 'numeric', month: 'long' })
const after = (iso: string, days: number) => { const d = new Date(iso); return date.format(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)) }

function Result({ p, e, topic, home }: { p: Progress; e: Exam; topic: Topic; home: string }) {
  const num = numOf(topic.id), lang = langOf(topic.id), { list, ready } = SECTIONS[lang]
  const at = p.checks[checkId(topic.id, e)]?.at
  const right = e.answers.filter((a) => a.ok).length, bad = e.tasks.filter((_, i) => !e.answers[i].ok)
  const pass = right >= PASS, silver = silverAt(p, topic.id), first = silver === at, gold = p.gold[topic.id]
  const weak = [...new Set(bad.map((id) => topic.weak[id]))].sort()
  const seen = Object.values(p.checks).filter((c) => c.topic === topic.id)
  const fresh = topic.checks.some((set) => !seen.some((c) => set[0] in c.results))
  const next = list[Number(num)], open = ready.find((t) => Number(numOf(t.id)) === Number(num) + 1)
  const file = useMemo(() => codeOf({ ...p, drafts: Object.fromEntries(e.tasks.flatMap((id, i) => (e.answers[i].ok && p.drafts[solved(id)] ? [[solved(id), p.drafts[solved(id)]]] : []))) }, `${topic.name}. Перевірка`, e.tasks, lang), [])
  const name = `${num}_perevirka${TALK[lang].ext}`
  const metal = gold ? 'золотою' : 'срібною'
  return (
    <main class="page">
      <div class="page-hero">
        <div class="page-hero-main">
          <h1 class="big-title">{gold && gold === at ? <>Тема {num} стала<br />золотою</> : pass && first ? <>Тема {num} стала<br />срібною</>
            : pass ? <>{right} із {e.tasks.length}. Тема<br />лишається {metal}</> : silver ? <>{right} із {e.tasks.length}. Тема<br />лишається {metal}</>
            : <>{right} із {e.tasks.length}. Для срібла<br />потрібно {PASS}</>}</h1>
          <p class="page-sub">{!pass ? silver ? 'Метал не знижується. Помилки прийдуть завтра в повторенні.' : 'Тема лишається в стані «Вчу». Решта прогресу не змінилася.' : `${right} із ${e.tasks.length} правильно. Тему ${topic.name} ${gold ? 'закріплено' : 'перевірено'}.`}</p>
        </div>
        <div class="page-action wide">
          {!pass && weak.length > 0 ? <>
            <Button full href={`#/zaniattia/${topic.lessons[weak[0] - 1].id}`}>Повторити слабке</Button>
            <p class="note center">{plural(weak.length, 'заняття', 'заняття', 'занять')}, близько {weak.length * 25} хвилин</p>
          </> : <>
            {open && <Button full href={topicHref(open.id)}>Почати тему {numOf(open.id)}</Button>}
            <Button full kind={open ? 'line' : 'main'} href={home}>На сьогодні досить</Button>
            {next && <p class="note center">Далі: {next[0]}{next[1] && `, відео з ${next[1]}`}.{open ? '' : ' Тема ще готується.'}</p>}
          </>}
        </div>
      </div>
      {pass && <Track p={p} lang={lang} fresh={first || (gold && gold === at) ? topic.id : undefined} />}
      <ol class="results">
        {e.tasks.map((id, i) => {
          const { task } = getTask(id)!, a = e.answers[i]
          return <li key={id} class={`result ${a.ok ? 'answer-ok' : 'answer-fix'}`}>
            <span class="answer-mark" aria-hidden="true">{a.ok ? '✓' : '✕'}</span><span class="sr">{a.ok ? 'Правильно:' : 'Помилка:'}</span>
            <h2><Rich text={task.title ?? task.text} /></h2><p>{a.ok || !a.note ? KIND[task.kind] : a.note}</p></li>
        })}
      </ol>
      <div class="columns">
        {!pass && <Block title="Що повторити"><ul class="todo">{weak.map((n) => (
          <li key={n}><a href={`#/zaniattia/${topic.lessons[n - 1].id}`}><strong>Заняття {n}</strong><span>{topic.lessons[n - 1].title}</span></a></li>))}</ul></Block>}
        {!pass && <Block title="Коли спробувати ще раз"><p>Сьогодні або пізніше. {fresh ? 'Завдання будуть інші.' : 'Обидва набори вже були, тому завдання повторяться.'}</p></Block>}
        {pass && bad.length > 0 && <Block title="Одне завдання не вийшло"><p>{getTask(bad[0])!.task.title}. Прийде завтра в повторенні.</p></Block>}
        {pass && first && !gold && <Block title="Коли буде золото"><p>{after(at!, 7)} прийде завдання з цієї перевірки. Правильна відповідь зробить тему золотою. Ще одна контрольна прийде {after(at!, 21)}.</p></Block>}
        {file && <Block title="Забери свій код"><p>{name}, {plural(e.tasks.filter((id, i) => e.answers[i].ok && isCode(id)).length, 'розв’язок', 'розв’язки', 'розв’язків')} для GitHub.</p>
          <div><Button kind="line" onClick={() => save(name, file, 'text/plain;charset=utf-8')}>Завантажити {TALK[lang].ext}</Button></div></Block>}
      </div>
    </main>
  )
}

const WORD = { none: 'не почато', learning: 'вчу', silver: 'перевірено', gold: 'закріплено' }
/** fresh: тема, яка щойно отримала метал. */
function Track({ p, lang, fresh }: { p: Progress; lang: Lang; fresh?: string }) {
  const { name: section, list, ready } = SECTIONS[lang]
  return <ul class="track" aria-label={`Теми ${section}`}>{list.map(([name], i) => {
    const t = ready.find((x) => Number(numOf(x.id)) === i + 1), metal = t ? stateOf(p, t).metal : 'none'
    return <li key={name} title={`${name}: ${WORD[metal]}`}><Ingot state={metal} poured={!!t && t.id === fresh} /><span class="sr">{name}: {WORD[metal]}</span></li>
  })}</ul>
}
