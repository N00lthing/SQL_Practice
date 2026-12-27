import { Page } from '../app/nav'
import { ENV, num as numOf, SECTIONS, topicHref } from '../content'
import type { Lang } from '../content/types'
import { useProgress } from '../progress/saved'
import { Block, Button, Ingot, List, Steps } from '../ui/ui'
import { gitState, nextStep, Out, plural, Sections, stateOf, video } from './common'

const WORD = { none: 'не почато', learning: 'вчу', silver: 'перевірено', gold: 'закріплено' }

const ABOUT = {
  sql: {
    sub: 'Теми 01–16 ідуть за відео, 17 і 18 після них.', done: ['усі 18 тем перевірено', '20 шаблонів написано без підглядання'],
    course: 'Data with Baraa, SQL Full Course, 30 годин. Теми 17 і 18 додано для роботи з SQL Server і перевірки даних.',
    engine: ['PostgreSQL і T-SQL', 'Код виконує PostgreSQL. Де T-SQL пишеться інакше, поруч є варіант для SQL Server.'],
  },
  python: {
    sub: 'Теми 01–10 ідуть за відео, решта після них.', done: ['усі 18 тем перевірено', 'скрипт читає, чистить і зберігає файл', 'розв’язки лежать у твоєму GitHub'],
    course: 'Data with Baraa, Python Full Course, 13 годин. Теми 11–18 додано для роботи з файлами, API та базою.',
    engine: ['Де виконується код', 'Python працює просто в браузері, встановлювати нічого не треба. Перший запуск завантажує близько 10 МБ.'],
  },
} satisfies Record<Lang, unknown>

export function Section({ lang }: { lang: Lang }) {
  const p = useProgress()
  const { name: section, list, ready } = SECTIONS[lang], about = ABOUT[lang]
  const env = lang === 'python' && !p.work[ENV.id]?.done ? ENV : undefined
  const next = nextStep(p, ready)?.topic ?? env ?? ready[0]
  return (
    <>
      <Sections p={p} active={lang} />
      <Page title={section} sub={about.sub}
        action={<Button full href={topicHref(next.id)}>Відкрити тему {numOf(next.id)}</Button>}>
        <div class="tiles">
          {list.map(([name, time], i) => {
            const num = String(i + 1).padStart(2, '0')
            const topic = ready.find((t) => numOf(t.id) === num)
            if (!topic && lang === 'python' && numOf(ENV.id) === num) { // тема з кроками в терміналі, без занять
              const metal = gitState(p, ENV.id), step = ENV.steps.findIndex((_, k) => !p.work[ENV.id]?.steps[k])
              return <a key={num} class={`tile ${metal === 'silver' || metal === 'gold' ? `plate plate-${metal}` : `card${metal === 'learning' ? ' card-hot' : ''}`}`} href={topicHref(ENV.id)} aria-label={`Тема ${num}, ${name}, ${WORD[metal]}`}>
                <span class="tile-name"><span class="tile-num">{num}</span>{name}</span>
                <span class="tile-foot"><span>У твоєму терміналі</span><span class="tile-state">{metal === 'learning' ? `Крок ${step < 0 ? ENV.steps.length : step + 1} з ${ENV.steps.length}` : ''}</span></span></a>
            }
            const s = topic && stateOf(p, topic)
            const now = topic?.lessons.findIndex((l) => !p.lessons[l.id]) ?? -1
            const learning = s?.metal === 'learning'
            const metal = s?.metal === 'silver' || s?.metal === 'gold' ? `plate plate-${s.metal}` : `card${learning ? ' card-hot' : ''}`
            const body = <>
              <span class="tile-name"><span class="tile-num">{num}</span>{name}</span>
              {learning && <div class="tile-steps"><Steps total={topic!.lessons.length} current={now < 0 ? topic!.lessons.length + 1 : now + 1} /></div>}
              <span class="tile-foot"><span>{time ? `Відео з ${time}` : 'Без відео'}</span>
                <span class="tile-state">{!topic ? 'Готується' : s!.refresh ? 'Освіжити' : !learning ? '' : now < 0 ? 'Перевірка' : `Заняття ${now + 1} з ${topic.lessons.length}`}</span></span>
            </>
            return topic ? <a key={num} class={`tile ${metal}`} href={topicHref(topic.id)} aria-label={`Тема ${num}, ${name}, ${WORD[s!.metal]}${s!.refresh ? ', варто освіжити' : ''}`}>{body}</a> : <div key={num} class="tile card">{body}</div>
          })}
        </div>
        <div class="columns">
          <Block title="Стани теми">
            <div class="metals">
              <div><Ingot state="learning" w={20} h={20} /><span>Вчу: тему почато</span></div>
              <div><Ingot state="silver" w={20} h={20} /><span>Перевірено: 5 із 6 без підказок</span></div>
              <div><Ingot state="gold" w={20} h={20} /><span>Закріплено: правильно й через 7 днів</span></div>
              <p>Дві помилки в повторенні або одна в контрольній через 21 день додають «Освіжити». Метал лишається.</p>
            </div>
          </Block>
          <Block title="Розділ завершено, коли">
            <List items={about.done} />
          </Block>
          <Block title="Порядок як у відео"><p>{about.course}</p><div><Out href={video('0:00', lang)}>Відкрити відео</Out></div></Block>
          <Block title={about.engine[0]}><p>{about.engine[1]}</p></Block>
        </div>
      </Page>
    </>
  )
}
