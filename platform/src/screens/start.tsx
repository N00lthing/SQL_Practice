import { useState } from 'preact/hooks'
import { go } from '../app/router'
import { num as numOf, SECTIONS, langOf, TOPICS } from '../content'
import { current, update } from '../progress/saved'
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

const STEPS = [
  { name: 'План тижня', title: 'Скільки часу є на тиждень?', text: 'За цим числом «Головна» показує, як іде тиждень. Змінити можна будь-коли.' },
  { name: 'Перший крок', title: 'З чого почнемо?', text: 'Почни з першої теми або з тієї, яку зараз вивчаєш. Готові відкриті в будь-якому порядку.' },
]
export function StartScreen() {
  const [at, setAt] = useState(0)
  const [error, setError] = useState('')
  const close = () => {
    // закриття теж відповідь: більше не показуємо цей екран самі
    update((p) => ({ ...p, settings: { ...p.settings, at: new Date().toISOString() } }))
    go('')
  }
  const next = nextStep(current())
  const topic = next?.topic ?? TOPICS[0], num = numOf(topic.id)
  return (
    <Frame name="Перший вхід" href="#/" onClose={close} steps={{ total: STEPS.length, current: at + 1 }} label={`Крок ${at + 1} з ${STEPS.length}`}>
      <div class="lesson-body"><div class="split">
        <aside class="side">
          <Plate title={STEPS[at].title}><p>{STEPS[at].text}</p></Plate>
          <ol class="rows-list">{STEPS.map((s, i) => <li key={s.name}><strong>{s.name}</strong>
            {i < at ? <Tag kind="ok">Готово</Tag> : <span class={i === at ? 'soon' : ''}>{i === at ? 'Зараз' : 'Далі'}</span>}</li>)}</ol>
        </aside>
        <main class="desk" key={at}>
          {at === 0 && <>
            <Hours button="Зберегти план" onSave={() => setAt(1)} />
            {error && <Answer tone="fix" title="Прогрес не прочитано"><p>{error}</p></Answer>}
            <p class="note">Вже є прогрес на іншому пристрої? <FileButton link onText={(t) => { const e = restore(t); if (e) setError(e); else go('') }}>Відновити з копії</FileButton></p>
          </>}
          {at === 1 && <>
            {next && <Card hot class="wide-row"><div><p class="note">Радимо</p><h3>{SECTIONS[langOf(topic.id)].name}, тема {num}. {topic.name}</h3><p class="note">{next.about}</p></div><Button href={next.href}>{next.label}</Button></Card>}
            <Card class="wide-row"><div><h3>Матеріал уже знайомий</h3><p class="note">6 завдань без підказок. 5 правильних дадуть теми срібло.</p></div><Button kind="line" href={`#/perevirka/${topic.id}`}>Перевірити тему {num}</Button></Card>
            <Card class="wide-row"><div><h3>Інша тема або Python</h3><p class="note">Готові теми можна починати одразу.</p></div><Button kind="line" href="#/shliakh">Подивитися теми</Button></Card>
          </>}
        </main>
      </div></div>
    </Frame>
  )
}
