import { useEffect, useRef, useState } from 'preact/hooks'
import { Page } from '../app/nav'
import { ENV, GIT, topicHref } from '../content'
import type { WorkTopic } from '../content/types'
import type { Work } from '../progress/model'
import { dropFile, getFile, MAX_FILE, putFile } from '../progress/files'
import { tickAt } from '../progress/lesson'
import { update, useProgress } from '../progress/saved'
import { change, finish, left, linkOk, NOTE, noWork, toggled } from '../progress/work'
import { Code } from '../ui/code'
import { Block, Button, Card, Link, List, Plate } from '../ui/ui'
import { gitState, plural, Sections } from './common'
import { useMinutes } from './frame'
import { save } from './summary'

const BAD_LINK = 'Потрібне повне посилання, що починається з https://'
const date = new Intl.DateTimeFormat('uk', { day: 'numeric', month: 'long', year: 'numeric' })

export function GitSection() {
  const p = useProgress()
  const done = GIT.filter((t) => p.work[t.id]?.done).length
  const next = GIT.find((t) => !p.work[t.id]?.done)
  const first = GIT[0]
  const savedRepo = p.work[first.id]?.link ?? ''
  const [repo, setRepo] = useState(savedRepo)
  const [repoMsg, setRepoMsg] = useState<{ ok: boolean; text: string }>()

  useEffect(() => {
    setRepo(savedRepo)
  }, [savedRepo])

  const saveRepo = (e: Event) => {
    e.preventDefault()
    const trimmed = repo.trim()
    if (!linkOk(trimmed)) {
      setRepoMsg({ ok: false, text: BAD_LINK })
      return
    }
    update((cur) => change(cur, first.id, first.steps.length, { link: trimmed }, new Date()))
    setRepoMsg({ ok: true, text: 'Посилання збережено.' })
  }

  return (
    <>
      <Sections p={p} active="git" />
      <Page
        title="Git і GitHub"
        sub={`${done} з ${GIT.length} тем перевірено.`}
        action={next && <Button full href={topicHref(next.id)}>{gitState(p, next.id) === 'none' ? 'Почати' : 'Продовжити'} тему {next.id.slice(4)}</Button>}
      >
        <div class="git-tiles">
          {GIT.map((t) => {
            const num = t.id.slice(4)
            const w = p.work[t.id] ?? noWork()
            const isDone = !!w.done
            const isGold = isDone && !!p.gold[t.id]
            const isCurrent = next?.id === t.id
            const k = t.steps.findIndex((_, i) => !w.steps[i])
            const cls = isDone ? `plate plate-${isGold ? 'gold' : 'silver'}` : `card${isCurrent ? ' card-hot' : ''}`
            const state = isDone
              ? isGold ? 'Закріплено' : `Перевірено, ${linkOk(w.link) ? 'посилання' : 'файл'} збережено`
              : isCurrent
                ? w.steps.some(Boolean)
                  ? `Крок ${k >= 0 ? k + 1 : t.steps.length} з ${t.steps.length}`
                  : 'Почати'
                : 'Попереду'
            return (
              <a
                key={t.id}
                class={`tile ${cls}`}
                href={topicHref(t.id)}
                aria-label={`Тема ${num}, ${t.name}, ${state}`}
              >
                <span class="tile-name"><span class="tile-num">{num}</span>{t.name}</span>
                <span class="git-about">{t.about}</span>
                <span class="tile-foot"><span class="tile-state">{state}</span></span>
              </a>
            )
          })}
        </div>
        <div class="columns">
          <Block title="Розділ завершено, коли">
            <List items={['3 теми перевірено', 'розв’язки SQL лежать у репозиторії', 'один pull request злито']} />
          </Block>
          <form class="block" onSubmit={saveRepo}>
            <label class="field">
              <span>Твій репозиторій</span>
              <input
                type="url"
                value={repo}
                placeholder={first.link.example}
                onInput={(e) => {
                  setRepo(e.currentTarget.value)
                  setRepoMsg(undefined)
                }}
              />
            </label>
            <div class="row">
              <Button kind="line" type="submit">Зберегти</Button>
              {repoMsg && <span class={repoMsg.ok ? 'note' : 'note git-err'} role="status">{repoMsg.text}</span>}
            </div>
          </form>
          <Block title="Чого платформа не бачить">
            <p>Вона не заходить у твій GitHub. Посилання лежить лише в цьому браузері й у файлі копії.</p>
          </Block>
        </div>
      </Page>
    </>
  )
}

export function GitTopicScreen({ topic }: { topic: WorkTopic }) {
  const p = useProgress()
  const w = p.work[topic.id] ?? noWork()
  const total = topic.steps.length, isDone = !!w.done, isGold = isDone && !!p.gold[topic.id]
  const python = topic === ENV, next = python ? undefined : GIT[GIT.indexOf(topic) + 1]
  // у зарахованій темі поля записуються лише кнопкою, інакше срібло зникало б посеред набору
  const [form, setForm] = useState({ link: w.link, note: w.note })
  const [open, setOpen] = useState(() => (isDone ? [] : [topic.steps.findIndex((_, k) => !w.steps[k])]))
  const [fileErr, setFileErr] = useState('')
  const [said, setSaid] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const [was] = useState(isDone)
  const [start] = useState(() => new Date().toISOString())
  useMinutes(() => update((x) => tickAt(x, { start }, 0.5)))

  const mine = { ...w, ...form }
  const dirty = form.link !== w.link || form.note !== w.note
  const miss = left(mine, total)
  const parts = [miss.steps ? plural(miss.steps, 'крок', 'кроки', 'кроків') : '', miss.proof ? 'посилання або файл' : '',
    miss.note ? (form.note.trim() ? `довше пояснення, хоча б ${NOTE} знаків` : 'пояснення') : ''].filter(Boolean)
  const write = (patch: Partial<Work>) => { setSaid(''); update((x) => change(x, topic.id, total, patch, new Date())) }
  const type = (patch: Partial<typeof form>) => { setForm({ ...form, ...patch }); if (isDone) setSaid(''); else write(patch) }

  const pick = async (e: Event) => {
    const el = e.currentTarget as HTMLInputElement, file = el.files?.[0]
    el.value = '' // той самий файл можна вибрати ще раз
    if (!file) return
    if (file.size > MAX_FILE) return setFileErr('Файл більший за 1 МБ. Вибери менший або встав посилання.')
    try {
      await putFile(topic.id, file)
      setFileErr('')
      write({ file: { name: file.name, size: file.size } })
    } catch { setFileErr('Браузер не дав зберегти файл. Встав посилання.') }
  }
  const load = async () => {
    const blob = await getFile(topic.id).catch(() => undefined)
    if (blob) save(w.file!.name, blob)
    else setFileErr('У цьому браузері файлу немає. Він лишився там, де його додано.')
  }
  const remove = async () => {
    await dropFile(topic.id).catch(() => {}) // запис прибираємо, навіть якщо самого файлу вже немає
    setFileErr('')
    write({ file: null })
  }
  const submit = (e: Event) => {
    e.preventDefault()
    if (isDone) {
      write({ link: form.link.trim(), note: form.note.trim() })
      return setSaid('Зміни збережено.')
    }
    update((x) => finish(x, topic.id, total, [topic.review[0].id, topic.review[1].id], new Date()))
    setOpen([])
    scrollTo(0, 0) // угорі видно срібло
  }

  return (
    <>
      <Sections p={p} active={python ? 'python' : 'git'} />
      <Page title={topic.name} crumb={python ? { href: '#/python', text: 'Усі теми Python' } : { href: '#/git', text: 'Git і GitHub' }}
        sub={isDone ? `Перевірено ${date.format(new Date(w.done!)).replace(' р.', '')}. Усі ${total} кроків позначено.` : `${total} кроків у твоєму терміналі. Познач крок, коли бачиш описаний результат.`}
        action={isDone && next ? <Button full href={topicHref(next.id)}>Далі: {next.short}</Button> : undefined}>
        <div class="git-split">
          <div class="git-main">
            <ol class="git-steps">
              {topic.steps.map((step, i) => {
                const shown = open.includes(i), id = `${topic.id}-${i}`
                return (
                  <li key={i}>
                    <div class="git-step">
                      <label>
                        <input type="checkbox" class="git-check" checked={!!w.steps[i]} onChange={() => write({ steps: toggled(w, total, i) })} />
                        <span><strong>{i + 1}. {step.title}</strong><span class="note">{step.see}</span></span>
                      </label>
                      <button type="button" class="link" aria-expanded={shown} aria-controls={id} aria-label={`${shown ? 'Сховати' : 'Показати'} команди: крок ${i + 1}`}
                        onClick={() => setOpen(shown ? open.filter((x) => x !== i) : [...open, i])}>{shown ? 'Сховати' : 'Показати'} команди</button>
                    </div>
                    {shown && <div id={id} class="git-panel"><p>{step.why}</p><Code shell code={step.code} />{step.file && <section class="source"><h2>Файл {step.file.name}</h2><Code code={step.file.text} lang="python" /></section>}</div>}
                  </li>
                )
              })}
            </ol>
            <Card>
              <form class="git-proof" onSubmit={submit}>
                <h2 class="block-title">{isDone ? 'Збережено' : 'Посилання або файл'}</h2>
                <label class="field"><span>{topic.link.label}</span>
                  <input type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck={false} value={form.link} placeholder={topic.link.example} onInput={(e) => type({ link: e.currentTarget.value })} /></label>
                {form.link.trim() && !linkOk(form.link) && <p class="note git-err">{BAD_LINK}</p>}
                <div class="git-file">
                  {w.file && <p class="git-file-row"><span>{w.file.name}, {Math.max(1, Math.round(w.file.size / 1024))} КБ</span><Link onClick={() => void load()}>Завантажити</Link><Link onClick={() => void remove()}>Прибрати</Link></p>}
                  <Link onClick={() => input.current!.click()}>{w.file ? 'Замінити файл' : isDone ? 'Замінити файлом до 1 МБ' : 'Немає посилання? Вибери файл до 1 МБ'}</Link>
                  <input ref={input} type="file" hidden onChange={(e) => void pick(e)} />
                  {w.file && <p class="note">Файл лежить лише в цьому браузері. У копію прогресу входить тільки його назва.</p>}
                  {fileErr && <p class="note git-err" role="alert">{fileErr}</p>}
                </div>
                <label class="field"><span>{topic.ask}</span>
                  <textarea rows={2} value={form.note} placeholder="Два речення своїми словами" onInput={(e) => type({ note: e.currentTarget.value })} /></label>
                <div class="row">
                  {isDone ? <Button kind="line" type="submit" disabled={!dirty}>Зберегти зміни</Button>
                    : <Button kind={parts.length ? 'line' : 'main'} type="submit" disabled={parts.length > 0}>Завершити тему</Button>}
                  <p class="note" role="status">{!parts.length ? said : isDone ? `Бракує: ${parts.join(', ')}. Якщо зберегти так, срібло зникне.` : `Лишилося: ${parts.join(', ')}`}</p>
                </div>
              </form>
            </Card>
          </div>
          <aside class="git-side">
            <Plate key={String(isDone)} poured={isDone && !was} metal={isGold ? 'gold' : isDone ? 'silver' : 'bronze'}>
              <h2>{isGold ? 'Золото: тему закріплено' : isDone ? 'Срібло: тему перевірено' : 'Має вийти'}</h2>
              <p>{isGold ? 'Через 21 день після срібла буде контрольна.' : isDone ? 'Через 7 днів прийде питання. Правильна відповідь дасть золото. Через 21 день буде контрольна.' : topic.result}</p>
            </Plate>
            <Block title="Якщо не працює">{topic.trouble.map((t) => (
              <details key={t.title}><summary class="link">{t.title}</summary><p>{t.text}</p>{t.code && <Code shell code={t.code} />}</details>))}</Block>
            <Block title="Як зараховується"><p>{isDone ? 'Якщо зняти позначку або прибрати посилання, тема повернеться в стан «Вчу».'
              : `Срібло: усі ${total} кроків, посилання або файл і пояснення. Платформа не заходить у GitHub, тож перевіряєш ти.`}</p></Block>
          </aside>
        </div>
      </Page>
    </>
  )
}
