import { Page } from '../app/nav'
import { langOf, SECTIONS } from '../content'
import type { Topic } from '../content/types'
import { over } from '../progress/lesson'
import { examOver } from '../progress/exam'
import { useProgress } from '../progress/saved'
import { Block, Button, Card, Link, List } from '../ui/ui'
import { Out, plural, Sections, stateOf, video } from './common'

export function TopicScreen({ topic }: { topic: Topic }) {
  const p = useProgress(), lang = langOf(topic.id)
  const now = topic.lessons.findIndex((l) => !p.lessons[l.id])
  const done = topic.lessons.filter((l) => p.lessons[l.id]).length
  const { metal, refresh } = stateOf(p, topic)
  const going = p.session.now && !over(p.session.now) ? topic.lessons.findIndex((l) => l.id === p.session.now!.lesson) : -1
  const exam = p.exams[topic.id], checking = exam && !examOver(exam)
  const passed = metal === 'silver' || metal === 'gold'
  const state = metal === 'gold' ? 'Тему закріплено.' : metal === 'silver' ? 'Тему перевірено.' : `Пройдено ${plural(done, 'заняття', 'заняття', 'занять')} з ${topic.lessons.length}.`
  return (
    <>
      <Sections p={p} active={lang} />
      <Page title={topic.name} crumb={{ href: `#/${lang}`, text: `Усі теми ${SECTIONS[lang].name}` }}
        sub={`${topic.sub} ${state}${refresh ? ' Варто освіжити.' : ''}`}
        action={going >= 0 ? <Button full href={`#/zaniattia/${topic.lessons[going].id}`}>Продовжити заняття {going + 1}</Button>
          : checking ? <Button full href={`#/perevirka/${topic.id}`}>Продовжити перевірку</Button>
          : now >= 0 ? <Button full href={`#/zaniattia/${topic.lessons[now].id}`}>Почати заняття {now + 1}</Button>
          : <Button full href={`#/perevirka/${topic.id}`}>{passed ? 'Пройти перевірку ще раз' : 'Почати перевірку'}</Button>}>
        <div class="lessons">
          {topic.lessons.map((l, i) => {
            const about = `${plural(l.tasks.length, 'завдання', 'завдання', 'завдань')}${l.video ? `, відео з ${l.video}` : ''}`
            if (p.lessons[l.id]) return (
              <a key={l.id} class="plate plate-bronze" href={`#/zaniattia/${l.id}`}>
                <h2>Заняття {i + 1}</h2><p>{l.title}</p><p class="down">{about}</p><p><strong>Пройдено</strong></p>
              </a>
            )
            if (i === now) return (
              <Card key={l.id} hot class="now">
                <p>Зараз, близько 25 хвилин</p><h2>Заняття {i + 1}</h2><p class="now-title">{l.title}</p>
                {l.video && <div class="down"><Out href={video(l.video, lang)}>Відео з {l.video}</Out></div>}
              </Card>
            )
            return <Card key={l.id}><h2>Заняття {i + 1}</h2><p>{l.title}</p><p class="down">{about}</p></Card>
          })}
          <Card class="check">
            <h2>Перевірка теми</h2><p>6 нових завдань, 4 з кодом. 30–40 хвилин без підказок.</p>
            <div class="down">{checking ? <Link href={`#/perevirka/${topic.id}`}>Продовжити: завдання {exam.answers.length + 1} з {exam.tasks.length}</Link>
              : passed ? <strong>Складено</strong> : <Link href={`#/perevirka/${topic.id}`}>Почати перевірку</Link>}</div>
          </Card>
        </div>
        <div class="columns">
          <Block title="Після теми зможеш"><List items={topic.can} /></Block>
          <Block title="Де це в роботі"><p>{topic.atWork}</p></Block>
          <Block title="Як тема стане срібною"><p>Потрібно 5 правильних із 6. Перевірку можна пройти й раніше, якщо матеріал знайомий.</p></Block>
        </div>
      </Page>
    </>
  )
}
