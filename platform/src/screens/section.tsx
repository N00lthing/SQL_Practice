import { Page } from '../app/nav'
import { SQL_TOPICS, TOPICS } from '../content'
import { useProgress } from '../progress/saved'
import { Block, Button, Ingot, List, Steps } from '../ui/ui'
import { nextStep, Out, plural, Sections, stateOf, video } from './common'

const WORD = { none: 'не почато', learning: 'вчу', silver: 'перевірено', gold: 'закріплено' }

export function SqlSection() {
  const p = useProgress()
  const next = nextStep(p)?.topic ?? TOPICS[0]
  return (
    <>
      <Sections p={p} active="sql" />
      <Page title="SQL" sub={`Порядок тем як у відео. Відкрито ${plural(TOPICS.length, 'тему', 'теми', 'тем')} з ${SQL_TOPICS.length}, решта готується.`}
        action={<Button full href={`#/sql/${next.id.slice(4)}`}>Відкрити тему {next.id.slice(4)}</Button>}>
        <div class="tiles">
          {SQL_TOPICS.map(([name, time], i) => {
            const num = String(i + 1).padStart(2, '0')
            const topic = TOPICS.find((t) => t.id === `sql-${num}`)
            const s = topic && stateOf(p, topic)
            const now = topic?.lessons.findIndex((l) => !p.lessons[l.id]) ?? -1
            const learning = s?.metal === 'learning'
            const metal = s?.metal === 'silver' || s?.metal === 'gold' ? `plate plate-${s.metal}` : `card${learning ? ' card-hot' : ''}`
            const body = <>
              <span class="tile-name"><span class="tile-num">{num}</span>{name}</span>
              {learning && <div class="tile-steps"><Steps total={topic!.lessons.length} current={now < 0 ? topic!.lessons.length + 1 : now + 1} /></div>}
              <span class="tile-foot"><span>Відео з {time}</span>
                <span class="tile-state">{!topic ? 'Готується' : s!.refresh ? 'Освіжити' : !learning ? '' : now < 0 ? 'Перевірка' : `Заняття ${now + 1} з ${topic.lessons.length}`}</span></span>
            </>
            return topic ? <a key={num} class={`tile ${metal}`} href={`#/sql/${num}`} aria-label={`Тема ${num}, ${name}, ${WORD[s!.metal]}${s!.refresh ? ', варто освіжити' : ''}`}>{body}</a> : <div key={num} class="tile card">{body}</div>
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
            <List items={['теми 01–12 перевірено', '20 шаблонів написано без підглядання']} />
            <p>Теми 13–16 можна лишити на час Databricks.</p>
          </Block>
          <Block title="Порядок як у відео"><p>Data with Baraa, SQL Full Course, 30 годин.</p><div><Out href={video('0:00')}>Відкрити відео</Out></div></Block>
          <Block title="PostgreSQL і T-SQL"><p>Код виконує PostgreSQL. Де T-SQL пишеться інакше, поруч є варіант для SQL Server.</p></Block>
        </div>
      </Page>
    </>
  )
}
