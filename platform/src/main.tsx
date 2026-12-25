import { render } from 'preact'
import { Page, TopNav, type NavSection } from './app/nav'
import { useRoute } from './app/router'
import { findLesson, known, TOPICS } from './content'
import { easeIn, queue } from './progress/model'
import { broken, start, unsaved, update, useProgress } from './progress/saved'
import { LessonScreen } from './screens/lesson'
import { SqlSection } from './screens/section'
import { TopicScreen } from './screens/topic'
import './styles.css'
import { Answer, Button } from './ui/ui'

const TABS: Record<string, NavSection> = { '': 'home', povtorennia: 'review', dovidnyk: 'reference', dani: 'settings' }

function App() {
  const [a = '', b] = useRoute()
  const due = queue(useProgress(), new Date(), known).length
  const topic = a === 'sql' && TOPICS.find((t) => t.id === `sql-${b}`)
  const screen = topic ? <TopicScreen topic={topic} />
    : a === 'shliakh' || (a === 'sql' && !b) ? <SqlSection />
    : <Page title="Ще готується" sub="Цей екран з’явиться на наступних кроках." action={<Button full href="#/sql/11">Відкрити Window Functions</Button>} />
  const lesson = a === 'zaniattia' && TOPICS.some((t) => t.lessons.some((l) => l.id === b)) && findLesson(b)
  return (
    <>
      {!lesson && <TopNav active={TABS[a] ?? 'path'} due={due} />}
      {(broken || unsaved) && <div class="notice"><Answer tone="fix" title={unsaved ? 'Прогрес не зберігається' : 'Збережений прогрес не прочитався'}>
        <p>{unsaved ? 'Браузер не дозволив записати дані. Перевір, чи є місце й чи не вимкнено дані сайтів.' : 'Його копію відкладено, вона не зникла. Поки що показуємо порожній прогрес.'}</p>
      </Answer></div>}
      {lesson ? <LessonScreen key={b} {...lesson} /> : screen}
    </>
  )
}

start()
update((p) => easeIn(p, new Date(), known))
render(<App />, document.getElementById('app')!)
