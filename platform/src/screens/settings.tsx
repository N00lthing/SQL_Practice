import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { Page } from '../app/nav'
import { install, useInstall } from '../app/install'
import { go } from '../app/router'
import { dropFiles } from '../progress/files'
import { parse } from '../progress/model'
import { join, useProgress, wipe } from '../progress/saved'
import { Answer, Block, Button, Card, Link, Tag } from '../ui/ui'
import { plural } from './common'
import { Hours } from './start'
import { copyAge, saveCopy } from './summary'

/** Кнопка або посилання, що відкриває вибір файла й віддає його текст. */
export function FileButton({ link, onText, children }: { link?: boolean; onText: (text: string) => void; children: ComponentChildren }) {
  const input = useRef<HTMLInputElement>(null)
  const open = () => input.current!.click()
  return <>
    {link ? <Link onClick={open}>{children}</Link> : <Button kind="line" onClick={open}>{children}</Button>}
    <input ref={input} type="file" accept=".json,application/json,text/plain" hidden onChange={async (e) => {
      const el = e.currentTarget, file = el.files?.[0]
      el.value = '' // той самий файл можна вибрати ще раз
      if (file) onText(await file.text().catch(() => ''))
    }} />
  </>
}

/** Додає копію до поточного прогресу. Повертає текст помилки, якщо файл не підійшов: тоді нічого не змінено. */
export function restore(text: string) {
  try { join(parse(text)) } catch (e) { return (e as Error).message }
}

export function SettingsScreen() {
  const p = useProgress()
  const [said, setSaid] = useState<{ ok: boolean; text: string }>()
  const [hours, setHours] = useState(false)
  const [ready, setReady] = useState(false)
  const app = useInstall()
  const can = 'serviceWorker' in navigator
  useEffect(() => { if (can) void navigator.serviceWorker.ready.then(() => setReady(true)) }, [])
  const read = (text: string) => {
    const error = restore(text)
    setSaid(error ? { ok: false, text: `${error} Поточний прогрес не змінено.` } : { ok: true, text: 'Копію додано до поточного прогресу. Де записи відрізнялися, лишився новіший.' })
  }
  return (
    <Page title="Налаштування і дані">
      <div class="review">
        <div class="review-side settings">
          <Card hot>
            <h2 class="block-title">Прогрес</h2>
            <p class="ink">Зберігається лише в цьому браузері. {copyAge(p.settings.copied)}</p>
            <p>Браузер може стерти прогрес, якщо довго не заходити. Зберігай копію раз на тиждень.</p>
            <div class="row"><Button onClick={saveCopy}>Зберегти копію</Button><FileButton onText={read}>Відновити з файлу</FileButton></div>
            <p class="note">На іншому пристрої прогрес окремий. Щоб з’єднати, збережи копію на одному й віднови на іншому.</p>
          </Card>
          {said && <Answer tone={said.ok ? 'ok' : 'fix'} title={said.ok ? 'Прогрес відновлено' : 'Копію не відновлено'}><p class="ink">{said.text}</p></Answer>}
          <Block title="План"><ul class="rows-list"><li>
            <div><h3>Години на тиждень</h3><p>{plural(p.settings.hours, 'година', 'години', 'годин')}</p></div>
            {!hours && <Link onClick={() => setHours(true)}>Змінити</Link>}</li></ul>
            {hours && <Hours button="Зберегти план" onSave={() => setHours(false)} />}
          </Block>
          <Block title="Робота без інтернету"><ul class="rows-list">
            <li><div><h3>SQL</h3><p>{!can ? 'Цей браузер не вміє працювати без інтернету' : ready ? 'Платформу й PostgreSQL збережено' : 'Зберігається у фоні, близько 6 МБ'}</p></div>{ready && <Tag kind="ok">Готово</Tag>}</li>
            <li><div><h3>Python</h3><p>Збережеться після першого запуску коду, до 20 МБ</p></div></li>
          </ul></Block>
        </div>
        <div class="review-side">
          <Block title="Програма">
            {app === 'done' ? <Tag kind="ok">Встановлено</Tag> : app === 'can' ? <>
              <p>Відкривається у власному вікні, зі значком серед інших програм. Прогрес той самий, що й у цьому браузері.</p>
              <div><Button kind="line" onClick={() => void install()}>Встановити</Button></div>
            </> : <p>Щоб встановити, відкрий цю сторінку в Chrome або Edge і знайди в меню браузера пункт «Встановити». Якщо програма вже є, цього пункту не буде.</p>}
          </Block>
          <Block title="Видалення"><p>Перед видаленням запропонуємо зберегти копію.</p><div><Link className="link-fix" href="#/dani/vydalyty">Видалити весь прогрес</Link></div></Block>
          <Block title="Права й приватність"><p>Що лишається в браузері, чиї матеріали використано й за якими ліцензіями.</p><div><Link href="#/dani/prava">Переглянути</Link></div></Block>
        </div>
      </div>
    </Page>
  )
}

export function DeleteScreen() {
  const p = useProgress()
  const [text, setText] = useState('')
  const ok = text.trim().toLowerCase() === 'видалити'
  const tasks = Object.keys(p.tasks).length, lessons = Object.keys(p.lessons).length
  return (
    <Page title="Видалити весь прогрес?" crumb={{ href: '#/dani', text: 'Налаштування і дані' }}
      sub={`Зникнуть відповіді на ${plural(tasks, 'завдання', 'завдання', 'завдань')}${lessons ? `, ${plural(lessons, 'пройдене заняття', 'пройдені заняття', 'пройдених занять')}` : ''}, твій код, докази з Git і план тижня. Повернути можна лише з файла копії.`}>
      <div class="narrow">
        <Card hot><h2 class="block-title">Спершу збережи копію</h2><p>{copyAge(p.settings.copied)}</p><div><Button onClick={saveCopy}>Зберегти копію</Button></div></Card>
        <form class="answer answer-fix" onSubmit={(e) => { e.preventDefault(); if (ok) { wipe(); void dropFiles().catch(() => {}); go('start') } }}>
          <label class="field"><span>Щоб видалити, напиши: видалити</span><input autocomplete="off" autocapitalize="off" value={text} onInput={(e) => setText(e.currentTarget.value)} /></label>
          <div class="row"><Button kind="danger" type="submit" disabled={!ok}>Видалити прогрес</Button><Button kind="line" href="#/dani">Скасувати</Button></div>
        </form>
      </div>
    </Page>
  )
}
