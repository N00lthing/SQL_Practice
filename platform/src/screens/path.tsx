import { Page } from '../app/nav'
import { GIT, SQL_TOPICS, TOPICS } from '../content'
import type { Progress } from '../progress/model'
import { useProgress } from '../progress/saved'
import { Button, Ingot, type IngotState } from '../ui/ui'
import { doneIn, gitState, ingotOf, nextStep, plural, SOON, stateOf } from './common'

type Row = { name: string; about: string; ingots: IngotState[]; state: string; href?: string }
const soon = (name: string, about: string, n: number): Row => ({ name, about, ingots: Array<IngotState>(n).fill('soon'), state: 'Готується' })
const word = (done: number, ingots: IngotState[]) => (done ? `${done} перевірено` : ingots.some((s) => s !== 'none' && s !== 'soon') ? 'Почато' : 'Не почато')

function rows(p: Progress): [stage: string, about: string, rows: Row[]][] {
  const done = doneIn(p)
  const sql = SQL_TOPICS.map((_, i) => ingotOf(p, TOPICS[i])), git = GIT.map((t) => gitState(p, t.id))
  return [
    ['Старт', 'Етап 0', [soon('Чотири напрями роботи', 'Якість даних, виробництво, BI, автоматизація', 1)]],
    ['Основа', 'Етап 1, близько 125 годин', [
      { name: 'SQL', about: `${plural(sql.length, 'тема', 'теми', 'тем')}, 16 із них за відео`, ingots: sql, state: word(done.sql, sql), href: '#/sql' },
      soon('Python', `${SOON.python} тем, разом із pandas, API та базою`, SOON.python),
      { name: 'Git і GitHub', about: '3 теми, доказ у твоєму GitHub', ingots: git, state: word(done.git, git), href: '#/git' }]],
    ['BI та виробництво', 'Етап 2, близько 50 годин', [
      soon('Power BI та модель даних', 'Power Query, DAX, звіт, Excel', SOON.bi),
      soon('Дані у виробництві', 'ERP, MES, SCADA, OPC UA, показники', SOON.line)]],
    ['Автоматизація і проєкт', 'Етап 3, близько 50 годин', [
      soon('Автоматизація процесів', 'Опис процесу, n8n, Python, ШІ', SOON.auto),
      soon('Docker', 'Образ, контейнер, база', SOON.docker),
      soon('Проєкт', 'Від файлів лінії до звіту', SOON.project)]],
    ['Робота', 'Після проєкту', [soon('Співбесіда німецькою', '20 хвилин, CV і заявки', 1)]],
  ]
}

export function PathScreen() {
  const p = useProgress()
  const now = nextStep(p) ? 'SQL' : doneIn(p).git < GIT.length ? 'Git і GitHub' : undefined
  const begun = now === 'SQL' ? TOPICS.some((t) => stateOf(p, t).metal !== 'none') : GIT.some((t) => gitState(p, t.id) !== 'none')
  return (
    <Page title="Шлях" sub="Порядок рекомендований. Відкрити можна будь-який готовий розділ."
      action={now && <Button full href={now === 'SQL' ? '#/sql' : '#/git'}>{begun ? 'Продовжити' : 'Почати'} {now === 'SQL' ? 'SQL' : 'Git'}</Button>}>
      {rows(p).map(([stage, about, list]) => (
        <section key={stage} class="path-stage">
          <h2>{stage} <span>{about}</span></h2>
          {list.map((r) => {
            const body = <><div><h3>{r.name}</h3><p>{r.about}</p></div><div class="path-ingots">{r.ingots.map((s, i) => <Ingot key={i} state={s} />)}</div><span class="path-state">{r.state}</span></>
            return r.href ? <a key={r.name} class={`path-row${r.name === now ? ' path-now' : ''}`} href={r.href}>{body}</a> : <div key={r.name} class="path-row">{body}</div>
          })}
        </section>
      ))}
      <div class="path-foot">
        <div><span><Ingot state="bronze" w={20} h={20} />Бронза: пройдено заняття</span><span><Ingot state="silver" w={20} h={20} />Срібло: здано перевірку</span><span><Ingot state="gold" w={20} h={20} />Золото: закріплено повтореннями</span></div>
        <p>Після першої роботи: PySpark, Databricks, Airflow, dbt, Kubernetes.</p>
      </div>
    </Page>
  )
}
