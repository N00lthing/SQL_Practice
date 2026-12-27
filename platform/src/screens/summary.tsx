import { getTask, langOf } from '../content'
import type { Lang, Lesson, Topic } from '../content/types'
import { result, solved } from '../progress/lesson'
import type { Progress, Session } from '../progress/model'
import { current, update } from '../progress/saved'
import { Rich } from '../ui/code'
import { Block, Button, Link, Tag } from '../ui/ui'
import { tryText } from './code-task'
import { plural } from './common'
import { TALK } from './work'

export function save(name: string, body: string | Blob, type?: string) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([body], { type })), download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Файл заняття: умова й твій код для кожного зарахованого завдання. */
export const codeFile = (p: Progress, topic: Topic, lesson: Lesson, n: number) => codeOf(p, `${topic.name}. Заняття ${n}: ${lesson.title}`, lesson.tasks, langOf(topic.id))
export function codeOf(p: Progress, name: string, ids: string[], lang: Lang) {
  const comment = (s: string) => s.replaceAll('`', '').split('\n').map((l) => `${TALK[lang].mark} ${l}`).join('\n')
  const parts = ids.flatMap((id) => {
    const t = getTask(id)!.task, mine = p.drafts[solved(id)]
    return t.kind === 'code' && mine ? [`${comment(t.title)}\n${comment(t.text)}\n${mine.code.trim()}`] : []
  })
  return parts.length ? `${comment(`${name}\n${TALK[lang].engine}`)}\n\n${parts.join('\n\n')}\n` : ''
}
export function copyAge(at: string | null) {
  if (!at) return 'Копії прогресу ще немає.'
  const days = Math.floor((Date.now() - Date.parse(at)) / 864e5)
  return days < 1 ? 'Копію прогресу збережено сьогодні.' : `Остання копія прогресу ${plural(days, 'день', 'дні', 'днів')} тому.`
}
export function saveCopy() {
  const now = new Date().toISOString()
  update((p) => ({ ...p, settings: { ...p.settings, at: now, copied: now } }))
  save(`de-progres-${now.slice(0, 10)}.json`, JSON.stringify(current()), 'application/json')
}

const SHOW = 5
function Names({ ids, kind, extra }: { ids: string[]; kind: 'ok' | 'back'; extra: (id: string) => string }) {
  return (
    <ul class="names">
      {ids.slice(0, SHOW).map((id) => {
        const { task } = getTask(id)!, more = extra(id)
        return <li key={id}><Tag kind={kind}><Rich text={task.title ?? task.text} />{more && `, ${more}`}</Tag></li>
      })}
      {ids.length > SHOW && <li class="note">І ще {plural(ids.length - SHOW, 'завдання', 'завдання', 'завдань')}</li>}
    </ul>
  )
}

export function Summary({ p, s, topic, lesson, n, onClose }: { p: Progress; s: Session; topic: Topic; lesson: Lesson; n: number; onClose: () => void }) {
  const { ids, helped, tries } = result(s)
  const isCode = (id: string) => getTask(id)!.task.kind === 'code'
  const own = ids.filter((id) => !helped(id) && (!tries(id) || isCode(id)))
  const back = ids.filter((id) => !own.includes(id))
  const minutes = Math.max(1, Math.round(p.log[s.start]?.minutes ?? 0))
  const next = topic.lessons.findIndex((l) => !p.lessons[l.id])
  const file = codeFile(p, topic, lesson, n)
  return (
    <main class="page">
      <div class="page-hero">
        <div class="page-hero-main">
          <h1 class="big-title">Заняття {n}<br />стало бронзовим</h1>
          <p class="page-sub">{plural(minutes, 'хвилина', 'хвилини', 'хвилин')}, {own.length} із {plural(ids.length, 'завдання', 'завдань', 'завдань')} самостійно. На сьогодні цього досить, решта за бажанням.</p>
        </div>
        <div class="page-action wide">
          <p class="note">Далі: {next >= 0 ? `${topic.lessons[next].title}, 25 хвилин` : 'перевірка теми, 30–40 хвилин'}</p>
          {next >= 0 ? <Button full href={`#/zaniattia/${topic.lessons[next].id}`}>Наступне заняття</Button> : <Button full href={`#/perevirka/${topic.id}`}>Перевірка теми</Button>}
          <Button full kind="line" onClick={onClose}>На сьогодні досить</Button>
        </div>
      </div>
      <Block title={`Тема ${topic.id.slice(-2)}: ${topic.name}`}>
        <div class="lessons lessons-low">
          {topic.lessons.map((l, i) => p.lessons[l.id]
            ? <div key={l.id} class={`plate plate-bronze${l === lesson ? ' now poured' : ''}`}><h2>Заняття {i + 1}</h2><p>{l.title}</p><p class="down">{l === lesson ? <strong>Пройдено сьогодні</strong> : 'Пройдено'}</p></div>
            : <div key={l.id} class={`card${i === next ? ' card-hot' : ''}`}><h2>Заняття {i + 1}</h2><p>{l.title}</p><p class="down">{i === next ? 'Далі' : ''}</p></div>)}
          <div class={`card${next < 0 ? ' card-hot' : ' card-line'}`}><h2>Перевірка теми</h2><p>5 правильних із 6 дадуть срібло</p><p class="down">{next < 0 ? 'Далі' : `Після заняття ${topic.lessons.length}`}</p></div>
        </div>
      </Block>
      <div class="columns">
        {own.length > 0 && <Block title="Вийшло самостійно"><Names ids={own} kind="ok" extra={(id) => tryText(tries(id) + 1)} /></Block>}
        {back.length > 0 && <Block title="Повернеться завтра"><Names ids={back} kind="back" extra={(id) => (helped(id) ? 'з допомогою' : '')} /></Block>}
        {file && <Block title="Забери свій код"><p>{lesson.file} для репозиторію на GitHub</p><div><Button kind="line" onClick={() => save(lesson.file, file, 'text/plain;charset=utf-8')}>Завантажити {TALK[langOf(topic.id)].ext}</Button></div></Block>}
      </div>
      <p class="page-foot">{copyAge(p.settings.copied)} <Link onClick={saveCopy}>Зберегти копію</Link></p>
    </main>
  )
}
