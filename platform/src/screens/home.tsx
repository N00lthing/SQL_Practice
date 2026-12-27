import { useState } from 'preact/hooks'
import '../home.css'
import { getTask, known, langOf, num, SECTIONS, TOPICS } from '../content'
import type { Topic } from '../content/types'
import { examOver } from '../progress/exam'
import { over } from '../progress/lesson'
import { day, minutes, plus, queue, type Progress } from '../progress/model'
import { useProgress } from '../progress/saved'
import { ahead, doneToday, planFor, wasAway, type Step } from '../progress/today'
import { Code } from '../ui/code'
import { Block, Button, Chips, Ingot, Link } from '../ui/ui'
import { ingotOf, plural, stateOf } from './common'
import { reviewMinutes, sectionName } from './review'
import { copyAge, saveCopy } from './summary'

const weekday = new Intl.DateTimeFormat('uk', { weekday: 'long' })
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
/** Номер теми. SQL головний розділ, тож назву додаємо лише в решти. */
const topicNum = (t: Topic) => (langOf(t.id) === 'sql' ? '' : `${SECTIONS[langOf(t.id)].name} `) + num(t.id)
const lessonOf = (s: Step) => (s.topic && s.n ? s.topic.lessons[s.n - 1] : undefined)
/** Тем кілька, і в кожній є своє «Заняття 1». */
const lessonName = (s: Step) => `Тема ${topicNum(s.topic!)}. ${lessonOf(s)!.title}`
const stepHref = (s: Step) =>
  s.kind === 'lesson' ? `#/zaniattia/${s.id}` : s.kind === 'check' ? `#/perevirka/${s.id}` : '#/povtorennia/zaraz'
const stepMetal = (s: Step) => (s.kind === 'lesson' ? 'bronze' : s.kind === 'check' ? 'silver' : 'gold')
const fmtHours = (h: number) => (Math.round(h * 10) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',')
const hoursWord = (h: number) => {
  const r = Math.round(h * 10) / 10
  return Number.isInteger(r) ? plural(r, 'годину', 'години', 'годин') : `${fmtHours(r)} години`
}

function stepName(s: Step) {
  if (s.kind === 'lesson') return `Заняття ${s.n}`
  if (s.kind === 'check') return `Перевірка теми ${topicNum(s.topic!)}`
  return 'Повторення'
}

function doneTitle(done: Step[]) {
  const lessons = done.filter((s) => s.kind === 'lesson')
  const checks = done.filter((s) => s.kind === 'check')
  const lText = lessons.length === 1 ? `Заняття ${lessons[0].n}`
    : lessons.length === 2 ? `Заняття ${lessons[0].n} і ${lessons[1].n}`
    : lessons.length > 2 ? `Заняття ${lessons.map((s) => s.n).join(', ')}` : ''
  const cText = checks.length === 1 ? `перевірка теми ${topicNum(checks[0].topic!)}`
    : checks.length > 1 ? `перевірка тем ${checks.map((s) => topicNum(s.topic!)).join(', ')}` : ''
  if (lText && cText) return `${lText} і ${cText}`
  return lText || cap(cText)
}

function planTitle(p: Progress, plan: Step[]): [string, string] {
  if (!plan.length) return ['На сьогодні', 'все готово']
  if (plan.length === 2 && plan[0].kind === 'lesson' && plan[1].kind === 'lesson') {
    const t = plan[0].topic!
    const left = t.lessons.filter((l) => !p.lessons[l.id]).length
    if (plan[1].topic?.id === t.id && left === 2) return [`Сьогодні вся тема ${topicNum(t)}`, 'стане бронзовою']
    return [`Заняття ${plan[0].n} і ${plan[1].n}`, 'стануть бронзовими']
  }
  const first = plan[0]
  if (first.kind === 'lesson') return [`Сьогодні заняття ${first.n}`, 'стане бронзовим']
  if (first.kind === 'check') return ['Сьогодні перевірка', `теми ${topicNum(first.topic!)}`]
  return ['Сьогодні лише', 'повторення']
}

function mainButton(p: Progress, first: Step) {
  if (first.kind === 'lesson') {
    const active = !!p.session.now && p.session.now.lesson === first.id && !over(p.session.now)
    return active ? `Продовжити заняття ${first.n}` : `Почати із заняття ${first.n}`
  }
  if (first.kind === 'check') {
    const exam = p.exams[first.topic!.id]
    return exam && !examOver(exam) ? 'Продовжити перевірку' : 'Почати перевірку'
  }
  return 'Почати повторення'
}

export function Home() {
  const p = useProgress()
  const [time, setTime] = useState<25 | 50>(25)
  const now = new Date()

  const ids = queue(p, now, known)
  const review: Step | undefined = ids.length ? { kind: 'review', id: 'review', minutes: reviewMinutes(ids) } : undefined
  const steps = ahead(p, TOPICS)
  const done = doneToday(p, TOPICS, now)
  const away = wasAway(p, now)
  const { plan, rest } = planFor(time, steps, review)
  const planMin = plan.reduce((n, s) => n + s.minutes, 0)

  const state: 'done' | 'away' | 'plan' = done.length ? 'done' : away && review ? 'away' : 'plan'
  const weekMin = minutes(p, now).week
  const goalH = p.settings.hours
  const leftH = (goalH * 60 - weekMin) / 60
  const weekH = weekMin / 60
  const afterH = (weekMin + planMin) / 60

  // злитки показуємо для розділу, у якому наступний крок
  const { name: section, list, ready } = SECTIONS[langOf((steps[0]?.topic ?? TOPICS[0]).id)]
  const silverN = ready.filter((t) => stateOf(p, t).metal === 'silver').length
  const goldN = ready.filter((t) => stateOf(p, t).metal === 'gold').length
  const aheadN = list.length - silverN - goldN

  const needCopy = p.settings.copied
    ? Math.floor((now.getTime() - Date.parse(p.settings.copied)) / 864e5) > 7
    : Object.keys(p.tasks).length > 0

  const reviewCodeN = ids.filter((id) => getTask(id)?.task.kind === 'code').length
  const next = steps[0] ?? review

  const renderDone = () => {
    const todayKey = day(now)
    const todayLogs = Object.values(p.log).filter((l) => day(l.at) === todayKey)
    const todayMin = todayLogs.length ? Math.max(1, Math.round(todayLogs.reduce((n, l) => n + l.minutes, 0))) : 0
    const todayTasks = todayLogs.reduce((n, l) => n + l.tasks, 0)
    const onlyCheck = done.every((s) => s.kind === 'check')
    const tomorrow = plus(now, 1)
    const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const dueTomorrow = Object.entries(p.tasks).filter(([id, t]) => t.due && t.due <= tomorrow && known(id))
    const dueTomorrowMin = reviewMinutes(dueTomorrow.map(([id]) => id))

    return <>
      <div class="page-hero">
        <div class="page-hero-main">
          <h1 class="big-title">На сьогодні досить</h1>
          <p class="page-sub">
            {cap(weekday.format(now))}. {leftH <= 0 ? 'План на тиждень виконано.' : Math.round(leftH * 10) / 10 === 0 ? 'До плану на тиждень лишилося менше години.' : `До плану на тиждень лишилося ${hoursWord(leftH)}.`}
          </p>
        </div>
        {next && <div class="page-action">
          <Button full kind="line" href={stepHref(next)}>{mainButton(p, next)}</Button>
          <p class="note center">Якщо є ще сили</p>
        </div>}
      </div>

      <div class="home-done">
        <div class={`plate plate-${onlyCheck ? 'silver' : 'bronze'} home-done-plate`}>
          <div>
            <p class="home-plate-min">Сьогодні зроблено</p>
            <h2 class="home-plate-title">{doneTitle(done)}</h2>
            <ul class="home-done-list">
              {done.map((s) => <li key={`${s.kind}-${s.id}`}>{s.kind === 'lesson' ? lessonName(s) : s.topic?.name}</li>)}
            </ul>
          </div>
          <p class="home-plate-foot">
            {plural(todayMin, 'хвилина', 'хвилини', 'хвилин')}, {plural(todayTasks, 'завдання', 'завдання', 'завдань')}
          </p>
        </div>

        <Block title={`Завтра, ${weekday.format(tomorrowDate)}`}>
          <ul class="rows-list">
            {dueTomorrow.length > 0 && <li>
              <a class="home-row-link" href="#/povtorennia">
                <div><h3>Повторення</h3><p>{plural(dueTomorrow.length, 'завдання', 'завдання', 'завдань')}</p></div>
                <span>{dueTomorrowMin} хв</span>
              </a>
            </li>}
            {steps[0] && <li>
              <a class="home-row-link" href={stepHref(steps[0])}>
                <div>
                  <h3>{stepName(steps[0])}</h3>
                  <p>{steps[0].kind === 'lesson' ? lessonName(steps[0]) : steps[0].topic?.name}</p>
                </div>
                <span>{steps[0].minutes} хв</span>
              </a>
            </li>}
            {!dueTomorrow.length && !steps[0] && <li><div><h3>Завдань немає</h3><p>Нові теми ще готуються</p></div></li>}
          </ul>
        </Block>
      </div>
    </>
  }

  const renderAway = () => {
    const rev = review!
    return <>
      <div class="page-hero-main">
        <h1 class="big-title">З поверненням</h1>
        <p class="page-sub">Усі злитки на місці. Почнемо з короткого.</p>
      </div>
      <div class="home-away">
        <div class="plate plate-gold home-away-plate">
          <div>
            <p class="home-plate-min">Повторення</p>
            <h2 class="home-plate-title">Пригадати головне</h2>
            <p class="home-plate-desc">{plural(ids.length, 'завдання', 'завдання', 'завдань')} із тем, які були перед перервою.</p>
          </div>
          <p class="home-plate-foot">Близько {plural(rev.minutes, 'хвилини', 'хвилин', 'хвилин')}</p>
        </div>
        <div class="home-away-actions">
          <div class="home-away-btn"><Button full href="#/povtorennia/zaraz">Почати з повторення</Button></div>
          {steps[0] && <a class="home-skip-card" href={stepHref(steps[0])}>
            <strong>{steps[0].kind === 'lesson' ? `Одразу до заняття ${steps[0].n}` : `Одразу до перевірки теми ${topicNum(steps[0].topic!)}`}</strong>
            <span>{steps[0].kind === 'lesson' ? lessonName(steps[0]) : steps[0].topic?.name}</span>
          </a>}
        </div>
        {Object.values(p.tasks).some((t) => t.due === plus(now, 1)) && <p class="note">Решту повторень розкладено по 10 на день.</p>}
      </div>
    </>
  }

  const renderPlan = () => {
    const [line1, line2] = planTitle(p, plan)
    const first = plan[0]
    const soloLesson = plan.length === 1 && first.kind === 'lesson' ? lessonOf(first) : undefined
    const note = !plan.length
      ? 'Нові теми ще готуються.'
      : `${plural(planMin, 'хвилина', 'хвилини', 'хвилин')}. ${time === 25 || plan.length < 2 ? 'Далі за бажанням.' : 'Після першого заняття можна зупинитися.'}`

    return <>
      <div class="home-head">
        <h1 class="big-title home-head-title">{line1}<br />{line2}</h1>
        <div class="home-head-time">
          {first && <>
            <span class="home-time-label">Скільки є часу?</span>
            <Chips items={['25 хвилин', '50 хвилин']} value={time === 25 ? 0 : 1} onChange={(i) => setTime(i === 0 ? 25 : 50)} />
          </>}
          <p class="note">{note}</p>
        </div>
        {first && <div class="home-head-action">
          <Button full href={stepHref(first)}>{mainButton(p, first)}</Button>
        </div>}
      </div>

      {(plan.length > 0 || rest.length > 0) && <div class={`home-body${rest.length ? '' : ' home-body-solo'}`}>
        {plan.length > 0 && <div class="home-plates">
          {plan.map((s) => {
            const lesson = lessonOf(s)
            const codeCount = lesson ? lesson.tasks.filter((id) => getTask(id)?.task.kind === 'code').length : 0
            const showCode = !!soloLesson && s === first && !!soloLesson.theory[0]?.code
            const title = stepName(s)
            const name = s.kind === 'lesson' ? lessonName(s) : s.kind === 'check' ? s.topic!.name : [...new Set(ids.map((id) => sectionName(id)))].join(' і ')
            const desc = s.kind === 'lesson'
              ? lesson!.theory[0]?.title
              : s.kind === 'check'
                ? '5 правильних із 6 дадуть срібло'
                : 'Помилки й завдання, які час пригадати'
            const foot = s.kind === 'lesson'
              ? `${plural(lesson!.tasks.length, 'завдання', 'завдання', 'завдань')}${codeCount ? `, ${codeCount} з кодом` : ''}`
              : s.kind === 'check'
                ? `${plural(s.topic!.checks[0]?.length ?? 6, 'завдання', 'завдання', 'завдань')}, без підказок`
                : `${plural(ids.length, 'завдання', 'завдання', 'завдань')}${reviewCodeN ? `, ${reviewCodeN} з кодом` : ''}`

            return <a key={`${s.kind}-${s.id}`} href={stepHref(s)}
              class={`plate plate-${stepMetal(s)} home-plate${showCode ? ' home-plate-wide' : ''}`}
              style={{ flexGrow: s.minutes }}>
              <div class="home-plate-main">
                <p class="home-plate-min">{s.minutes} хв</p>
                <h2 class="home-plate-title">{title}</h2>
                <strong class="home-plate-name">{name}</strong>
                {desc && <p class="home-plate-desc">{desc}</p>}
                <p class="home-plate-foot">{foot}</p>
              </div>
              {showCode && <div class="home-plate-code"><Code lang={langOf(soloLesson ? first.topic!.id : 'sql-01')} code={soloLesson!.theory[0].code} /></div>}
            </a>
          })}
        </div>}

        {rest.length > 0 && <div class="home-rest">
          <Block title="Якщо лишиться час">
            <ul class="home-rest-list">
              {rest.map((s) => {
                const sub = s.kind === 'lesson' ? lessonName(s)
                  : s.kind === 'check' ? s.topic?.name
                  : plural(ids.length, 'завдання', 'завдання', 'завдань')
                return <li key={`${s.kind}-${s.id}`}>
                  <a class={`home-rest-card home-rest-${stepMetal(s)}`} href={stepHref(s)}>
                    <div class="home-rest-head">
                      <span class="home-rest-name">{stepName(s)}</span>
                      <span class="home-rest-min">{s.minutes} хв</span>
                    </div>
                    {sub && <span class="home-rest-desc">{sub}</span>}
                  </a>
                </li>
              })}
            </ul>
          </Block>
        </div>}
      </div>}
    </>
  }

  return (
    <main class="page">
      {state === 'done' ? renderDone() : state === 'away' ? renderAway() : renderPlan()}

      <Block title={`${list.length} тем ${section}`}>
        <div class="track" role="img" aria-label={`${section}: ${plural(silverN, 'срібний', 'срібні', 'срібних')}, ${plural(goldN, 'золотий', 'золоті', 'золотих')}, ${aheadN} попереду`}>
          {list.map(([name], i) => <Ingot key={name} state={ingotOf(p, ready[i])} />)}
        </div>
        <div class="home-legend">
          <div class="home-legend-items">
            <span class="home-legend-item"><Ingot state="bronze" w={20} h={20} />Бронза: пройдено заняття</span>
            <span class="home-legend-item"><Ingot state="silver" w={20} h={20} />Срібло: здано перевірку</span>
            <span class="home-legend-item"><Ingot state="gold" w={20} h={20} />Золото: закріплено повтореннями</span>
          </div>
          <span class="home-legend-sum">
            {plural(silverN, 'срібний', 'срібні', 'срібних')}, {plural(goldN, 'золотий', 'золоті', 'золотих')}, {aheadN} попереду
          </span>
        </div>
      </Block>

      {state === 'done' ? <section class="block" aria-label="План на тиждень">
        <div class="home-bar-head"><h2 class="block-title">План на тиждень</h2><span>{fmtHours(weekH)} з {plural(goalH, 'години', 'годин', 'годин')}</span></div>
        <div class="home-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (weekH / goalH) * 100)}%` }} /></div>
      </section> : <p class="home-week">
        За тиждень {fmtHours(weekH)} з {fmtHours(goalH)} {goalH === 1 ? 'години' : 'годин'}.
        {state === 'plan' && plan.length > 0 ? ` Після плану буде ${fmtHours(afterH)}.` : ''}
      </p>}

      {needCopy && <p class="page-foot">{copyAge(p.settings.copied)} <Link onClick={saveCopy}>Зберегти копію</Link></p>}
    </main>
  )
}
