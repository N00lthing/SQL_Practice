import { useState } from 'preact/hooks'
import { go } from '../app/router'
import { known, num as numOf, SECTIONS, langOf, TOPICS } from '../content'
import { fromOld, readOld, type Progress } from '../progress/model'
import { current, join, update } from '../progress/saved'
import { Answer, Button, Card, Chips, Link, Plate, Tag } from '../ui/ui'
import { nextStep, plural } from './common'
import { Frame } from './frame'
import { FileButton, restore } from './settings'

const HOURS = [5, 7, 10]
/** Скільки годин на тиждень: три звичні варіанти або своє число. */
export function Hours({ button, onSave }: { button: string; onSave: () => void }) {
  const saved = current().settings.hours
  const [text, setText] = useState(String(saved))
  const [other, setOther] = useState(!HOURS.includes(saved))
  const n = Number(text), ok = Number.isInteger(n) && n >= 1 && n <= 40
  const lessons = (m: number) => Math.round((n * 60) / m)
  const save = (e: Event) => {
    e.preventDefault()
    if (!ok) return
    update((p) => ({ ...p, settings: { ...p.settings, at: new Date().toISOString(), hours: n } }))
    // просимо браузер не стирати прогрес, коли бракує місця
    void navigator.storage?.persist?.()
    onSave()
  }
  return (
    <form class="desk-form" onSubmit={save}>
      <Chips items={[...HOURS.map((h) => plural(h, 'година', 'години', 'годин')), 'Інше']} value={other ? HOURS.length : HOURS.indexOf(n)}
        onChange={(i) => { setOther(i === HOURS.length); if (i < HOURS.length) setText(String(HOURS[i])) }} />
      {other && <label class="field"><span>Годин на тиждень, від 1 до 40</span><input inputMode="numeric" autocomplete="off" value={text} onInput={(e) => setText(e.currentTarget.value)} /></label>}
      <p class="note">{ok ? `Це приблизно ${plural(lessons(25), 'заняття', 'заняття', 'занять')} по 25 хвилин або ${lessons(50)} по 50.` : 'Впиши ціле число від 1 до 40.'}</p>
      <div class="row"><Button type="submit" disabled={!ok}>{button}</Button></div>
    </form>
  )
}

/** Прогрес SQL-тренажера, якщо він відкривався в цьому браузері на цій самій адресі. */
function found(): Progress | undefined {
  try {
    const raw = localStorage.getItem('sqlTrainer.v2') ?? localStorage.getItem('sqlTrainer.v1')
    const p = raw ? fromOld(raw, 's', new Date(), known) : undefined
    return p && Object.keys(p.tasks).length ? p : undefined
  } catch { return undefined }
}
const tasksIn = (p: Progress) => `${plural(Object.keys(p.tasks).length, 'завдання', 'завдання', 'завдань')} з відповіддю`

function Move({ again, onNext }: { again: boolean; onNext: () => void }) {
  const [here] = useState(found)
  const [old, setOld] = useState<{ s?: Progress; p?: Progress }>({ s: here })
  const [error, setError] = useState('')
  const [paste, setPaste] = useState(false)
  const [text, setText] = useState('')
  const read = (t: string) => {
    try {
      const { kind, old: p } = readOld(t, new Date(), known)
      setOld((o) => ({ ...o, [kind]: p })); setError(''); setPaste(false); setText('')
    } catch (e) { setError((e as Error).message) }
  }
  const card = (kind: 's' | 'p', name: string, how: string) => {
    const p = old[kind]
    return (
      <Card hot={!!p} class="wide-row">
        <div><h3>{name}</h3><p class="note">{p ? tasksIn(p) : how}</p></div>
        {p ? <Tag kind="ok">{p === here ? 'Знайдено на цьому пристрої' : 'Прочитано'}</Tag> : kind === 's' ? <FileButton onText={read}>Вибрати файл</FileButton> : <Button kind="line" onClick={() => setPaste(true)}>Вставити текст</Button>}
      </Card>
    )
  }
  return (
    <>
      {card('s', 'SQL-тренажер', 'Відкрий цю сторінку в браузері, де був тренажер: прогрес знайдеться сам. Або вибери раніше збережений файл.')}
      {card('p', 'Python-тренажер', 'Відкрий його в Claude, натисни «Експорт», потім «Скопіювати».')}
      {error && <Answer tone="fix" title="Прогрес не прочитано"><p>{error}</p></Answer>}
      {paste
        ? <form class="desk-form" onSubmit={(e) => { e.preventDefault(); read(text) }}>
            <label class="field"><span>Скопійований текст</span><textarea rows={4} autoFocus spellcheck={false} value={text} onInput={(e) => setText(e.currentTarget.value)} /></label>
            <div class="row"><Button kind="line" type="submit" disabled={!text.trim()}>Прочитати текст</Button></div>
          </form>
        : <p class="note">Є скопійований текст прогресу? <Link onClick={() => setPaste(true)}>Встав його</Link>.</p>}
      <p class="note">Старі відповіді матимуть стан «Вчу». Срібло дає лише перевірка теми з кодом.</p>
      <div class="row">
        <Button disabled={!old.s && !old.p} onClick={() => { for (const p of [old.s, old.p]) if (p) join(p); onNext() }}>Перенести прогрес</Button>
        {again ? <Button kind="line" href="#/dani">Скасувати</Button> : <>
          <Button kind="line" onClick={onNext}>Почати з нуля</Button>
          <FileButton link onText={(t) => { const e = restore(t); if (e) setError(e); else go('') }}>Відновити з копії</FileButton>
        </>}
      </div>
    </>
  )
}

const STEPS = [
  { name: 'Прогрес', title: 'SQL і Python тепер на одній платформі', text: 'Перенеси прогрес зі старих тренажерів. Старі дані не зміняться.' },
  { name: 'План тижня', title: 'Скільки часу є на тиждень?', text: 'За цим числом «Головна» показує, як іде тиждень. Змінити можна будь-коли.' },
  { name: 'Перший крок', title: 'З чого почнемо?', text: 'Почни з першої теми або з тієї, яку зараз вивчаєш. Готові відкриті в будь-якому порядку.' },
]
/** again: прийшли з «Налаштувань» лише перенести прогрес. */
export function StartScreen({ again }: { again: boolean }) {
  const [at, setAt] = useState(0)
  const close = () => {
    // закриття теж відповідь: більше не показуємо цей екран самі
    if (!again) update((p) => ({ ...p, settings: { ...p.settings, at: new Date().toISOString() } }))
    go(again ? 'dani' : '')
  }
  const next = nextStep(current())
  const topic = next?.topic ?? TOPICS[0], num = numOf(topic.id)
  return (
    <Frame name={again ? 'Перенесення прогресу' : 'Перший вхід'} href="#/" onClose={close} steps={again ? undefined : { total: 3, current: at + 1 }} label={again ? '' : `Крок ${at + 1} з 3`}>
      <div class="lesson-body"><div class="split">
        <aside class="side">
          <Plate title={STEPS[at].title}><p>{STEPS[at].text}</p></Plate>
          {!again && <ol class="rows-list">{STEPS.map((s, i) => <li key={s.name}><strong>{s.name}</strong>
            {i < at ? <Tag kind="ok">Готово</Tag> : <span class={i === at ? 'soon' : ''}>{i === at ? 'Зараз' : 'Далі'}</span>}</li>)}</ol>}
        </aside>
        <main class="desk" key={at}>
          {at === 0 && <Move again={again} onNext={() => (again ? go('dani') : setAt(1))} />}
          {at === 1 && <Hours button="Зберегти план" onSave={() => setAt(2)} />}
          {at === 2 && <>
            {next && <Card hot class="wide-row"><div><p class="note">Радимо</p><h3>{SECTIONS[langOf(topic.id)].name}, тема {num}. {topic.name}</h3><p class="note">{next.about}</p></div><Button href={next.href}>{next.label}</Button></Card>}
            <Card class="wide-row"><div><h3>Матеріал уже знайомий</h3><p class="note">6 завдань без підказок. 5 правильних дадуть теми срібло.</p></div><Button kind="line" href={`#/perevirka/${topic.id}`}>Перевірити тему {num}</Button></Card>
            <Card class="wide-row"><div><h3>Інша тема або Python</h3><p class="note">Готові теми можна починати одразу.</p></div><Button kind="line" href="#/shliakh">Подивитися теми</Button></Card>
          </>}
        </main>
      </div></div>
    </Frame>
  )
}
