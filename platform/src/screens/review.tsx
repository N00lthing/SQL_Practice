import { useEffect, useState } from 'preact/hooks'
import { Page } from '../app/nav'
import { go } from '../app/router'
import { getTask, known, num, SECTIONS, topicName } from '../content'
import { answerReview, type Mark } from '../progress/exam'
import { keepCode, spent, tickAt } from '../progress/lesson'
import { controlOf, day, mistakes, plus, queue, type Progress, type Result } from '../progress/model'
import { current, update, useProgress } from '../progress/saved'
import { Rich } from '../ui/code'
import { Block, Button, Chips, Ingot, Link } from '../ui/ui'
import { CodeScreen } from './code-task'
import { nextStep, nextTime, plural, when } from './common'
import { Frame, useDraft, useMinutes } from './frame'
import { heading, QuickScreen } from './quick'

const HOME = '#/povtorennia'
const tasksText = (n: number) => plural(n, 'завдання', 'завдання', 'завдань')
/** Приблизно: хвилина на швидке завдання, п’ять на код. */
export const reviewMinutes = (ids: string[]) => ids.reduce((n, id) => n + (getTask(id)!.task.kind === 'code' ? 5 : 1), 0)
/** Скільки завдань закрито щойно: для рядка злитків після повторення. */
let justDone = 0

const names = [...Object.values(SECTIONS).map((s) => s.name), 'Git']
export const sectionName = (id: string) => names.find((n) => getTask(id)!.ref.topic.startsWith(n.toLowerCase()))!
const about = (p: Progress, id: string) => {
  const t = p.tasks[id], ref = getTask(id)!.ref
  const what = t.helped ? 'з допомогою' : t.wrong > 1 ? plural(t.wrong, 'помилка', 'помилки', 'помилок') : t.last === 0 && t.at && day(t.at) === day(new Date()) ? 'помилка сьогодні' : '1 помилка'
  return `${sectionName(id)} ${num(ref.topic)} ${topicName(ref.topic)}, ${what}`
}
const weekday = new Intl.DateTimeFormat('uk', { weekday: 'long' })
const SHOW = 5

export function ReviewHome() {
  const p = useProgress()
  const now = new Date()
  const ids = queue(p, now, known), all = mistakes(p, known)
  const helped = all.filter((id) => p.tasks[id].helped)
  const [chip, setChip] = useState(0)
  const [more, setMore] = useState(false)
  const [done] = useState(() => { const n = justDone; justDone = 0; return n })
  const list = chip ? helped : all
  const days = [1, 2, 3].map((n) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n), key = plus(now, n)
    const name = n === 1 ? 'завтра' : weekday.format(d)
    return { name: name[0].toUpperCase() + name.slice(1), n: Object.entries(p.tasks).filter(([id, t]) => t.due === key && known(id)).length }
  })
  const top = Math.max(1, ...days.map((d) => d.n))
  const next = nextStep(p)
  const ever = Object.keys(p.tasks).some(known)
  const later = Object.entries(p.tasks).filter(([id, t]) => t.due && known(id)).map(([, t]) => t.due!).sort()[0]
  const laterN = Object.entries(p.tasks).filter(([id, t]) => t.due === later && known(id)).length
  const go = next && <><Button full href={next.href}>{next.label}</Button><p class="note center">{next.about}</p></>
  return (
    <Page title={ids.length ? `На сьогодні ${tasksText(ids.length)}` : ever ? 'На сьогодні все повторено' : 'Повторювати ще нічого'}
      sub={ids.length ? `Помилки й завдання, які час пригадати. Близько ${plural(reviewMinutes(ids), 'хвилини', 'хвилин', 'хвилин')}.`
        : later ? `${laterN === 1 ? 'Наступне завдання прийде' : `Наступні ${tasksText(laterN)} прийдуть`} ${when(later)}.`
        : ever ? 'Усі завдання засвоєно.' : 'Завдання з’являться тут наступного дня після першого заняття.'}
      action={ids.length ? <Button full href={`${HOME}/zaraz`}>Почати повторення</Button> : go}>
      {names.map((name) => ({ name, n: ids.filter((id) => sectionName(id) === name).length })).map(({ name, n }) => n > 0 && <div key={name} class="plate plate-gold due"><h2>{name}</h2><p>{tasksText(n)}</p></div>)}
      {!ids.length && done > 0 && <div class="track poured" role="img" aria-label={`Повторено: ${tasksText(done)}`}>{Array.from({ length: Math.min(done, 24) }, (_, i) => <Ingot key={i} state="gold" />)}</div>}
      <div class="review">
        {all.length > 0 && <Block title="Мої помилки">
          <Chips items={[`Усі ${all.length}`, `З допомогою ${helped.length}`]} value={chip} onChange={(i) => { setChip(i); setMore(false) }} />
          {list.length ? <ul class="rows-list">{list.slice(0, more ? undefined : SHOW).map((id) => (
            <li key={id}><div><h3><Rich text={heading(getTask(id)!.task).title} /></h3><p>{about(p, id)}</p></div>
              <span class={p.tasks[id].due! <= day(now) ? 'soon' : ''}>{when(p.tasks[id].due!)}</span></li>
          ))}</ul> : <p class="note">Таких завдань немає.</p>}
          {list.length > SHOW && !more && <div><Link onClick={() => setMore(true)}>Показати всі {list.length}</Link></div>}
        </Block>}
        <div class="review-side">
          {ever && <Block title="Найближчі дні"><ul class="bars">{days.map((d) => (
            <li key={d.name}><strong>{d.n}</strong><span class="bar" style={{ height: `${d.n ? 20 + (80 * d.n) / top : 2}px` }} /><span>{d.name}</span></li>))}</ul></Block>}
          <Block title="Як це працює"><p>Правильна відповідь відсуває завдання на 1, 3, 7, потім 21 день. Помилка повертає його на завтра.</p>
            <p>Після перевірки теми будуть дві контрольні: через 7 днів вона дає золото, через 21 день показує, чи варто освіжити.</p></Block>
        </div>
      </div>
    </Page>
  )
}

export function ReviewRun() {
  // порядок беремо один раз; закриті завдання самі йдуть із черги, тож після перерви лишається решта
  const [ids] = useState(() => queue(current(), new Date(), known))
  const [start] = useState(() => new Date().toISOString())
  const [at, setAt] = useState(0)
  const [mark, setMark] = useState<Mark>({ tries: 0, helped: false })
  const [control, setControl] = useState(() => (ids[0] ? controlOf(current(), getTask(ids[0])!.ref, new Date()) : 0))
  const [gold, setGold] = useState(false)
  const p = useProgress()
  const { keep, draft, drop } = useDraft()
  useMinutes(() => { if (at < ids.length) update((x) => tickAt(x, { start }, 0.5)) })
  useEffect(() => { document.querySelectorAll('.side, .desk').forEach((e) => e.scrollTo(0, 0)); scrollTo(0, 0) }, [at])
  useEffect(() => { if (!ids.length) go(HOME) }, [])
  const id = ids[at]
  if (!id) return null
  const { task, ref } = getTask(id)!, name = topicName(ref.topic)

  const say = (r: Result, last: boolean, code?: string) => {
    const had = current().gold[ref.topic]
    update((x) => {
      const out = answerReview(x, ref, r, mark, new Date())
      return last ? spent(code === undefined ? out : keepCode(out, id, code, new Date()), { start }, 0, 1) : out
    })
    if (last) justDone = at + 1
    if (!had && current().gold[ref.topic]) setGold(true)
    setMark((m) => ({ tries: m.tries + (r === 'wrong' ? 1 : 0), helped: m.helped || r === 'helped' }))
  }
  const step = () => {
    keep()
    if (at + 1 >= ids.length) return go(HOME)
    setMark({ tries: 0, helped: false }); setGold(false)
    setControl(controlOf(current(), getTask(ids[at + 1])!.ref, new Date()))
    setAt(at + 1)
  }
  const note = gold ? `Тема «${name}» стала золотою. ${nextTime(p, id)}` : nextTime(p, id)
  return (
    <Frame name={control ? `Контрольна через ${control === 7 ? '7 днів' : '21 день'}: ${name}` : `Повторення: ${name}`} href={HOME} onClose={() => go(HOME)}
      steps={ids.length <= 15 ? { total: ids.length, current: at + 1, metal: 'gold' } : undefined} label={`Повторення ${at + 1} з ${ids.length}`}>
      <div class="lesson-body">
        {task.kind === 'code'
          ? <CodeScreen key={id} task={task} metal="gold" draft={p.drafts[id]?.code ?? ''} tries={mark.tries} helped={mark.helped} note={note}
              onDraft={draft(id)} onNext={step} onFail={() => say('wrong', false)} onSolution={() => { keep(); say('helped', false) }} onDone={(code) => { drop(); say('right', true, code) }} />
          : <QuickScreen key={id} task={task} metal="gold" again note={note} onNext={step} onAnswer={(r) => say(r, true)} />}
      </div>
    </Frame>
  )
}
