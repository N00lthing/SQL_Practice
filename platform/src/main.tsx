import { render } from 'preact'
import { Page, TopNav, type NavSection } from './app/nav'
import { useRoute } from './app/router'
import { findLesson, known, TOPICS, WORK } from './content'
import { easeIn, OLD, queue } from './progress/model'
import { broken, current, start, unsaved, update, useProgress } from './progress/saved'
import { CheckScreen } from './screens/check'
import { GitSection, GitTopicScreen } from './screens/git'
import { Home } from './screens/home'
import { LessonScreen } from './screens/lesson'
import { PathScreen } from './screens/path'
import { ReferenceScreen } from './screens/reference'
import { ReviewHome, ReviewRun } from './screens/review'
import { RightsScreen } from './screens/rights'
import { Section } from './screens/section'
import { DeleteScreen, SettingsScreen } from './screens/settings'
import { StartScreen } from './screens/start'
import { watchInstall } from './app/install'
import { TopicScreen } from './screens/topic'
import './styles.css'
import { Answer, Button } from './ui/ui'

const TABS: Record<string, NavSection> = { '': 'home', povtorennia: 'review', dovidnyk: 'reference', dani: 'settings' }

function App() {
  const [a = '', b] = useRoute()
  const due = queue(useProgress(), new Date(), known).length
  const topic = TOPICS.find((t) => t.id === `${a}-${b}`)
  const work = WORK.find((t) => t.id === `${a}-${b}`)
  const screen = work ? <GitTopicScreen key={b} topic={work} />
    : topic ? <TopicScreen topic={topic} />
    : a === '' ? <Home />
    : a === 'povtorennia' ? <ReviewHome />
    : a === 'dovidnyk' ? <ReferenceScreen />
    : a === 'dani' ? (b === 'vydalyty' ? <DeleteScreen /> : b === 'prava' ? <RightsScreen /> : <SettingsScreen />)
    : a === 'shliakh' ? <PathScreen />
    : (a === 'sql' || a === 'python') && !b ? <Section key={a} lang={a} />
    : a === 'git' && !b ? <GitSection />
    : <Page title="Ще готується" sub="Цей екран з’явиться на наступних кроках." action={<Button full href="#/sql">Відкрити теми SQL</Button>} />
  const lesson = a === 'zaniattia' && TOPICS.some((t) => t.lessons.some((l) => l.id === b)) && findLesson(b)
  const check = a === 'perevirka' && TOPICS.find((t) => t.id === b)
  const full = lesson ? <LessonScreen key={b} {...lesson} /> : check ? <CheckScreen key={b} topic={check} /> : a === 'povtorennia' && b ? <ReviewRun />
    : a === 'start' ? <StartScreen /> : undefined
  return (
    <>
      {!full && <TopNav active={TABS[a] ?? 'path'} due={due} />}
      {(broken || unsaved) && <div class="notice"><Answer tone="fix" title={unsaved ? 'Прогрес не зберігається' : 'Збережений прогрес не прочитався'}>
        <p>{unsaved ? 'Браузер не дозволив записати дані. Перевір, чи є місце й чи не вимкнено дані сайтів.' : 'Його копію відкладено, вона не зникла. Поки що показуємо порожній прогрес.'}</p>
      </Answer></div>}
      {full ?? screen}
    </>
  )
}

start()
update((p) => easeIn(p, new Date(), known))
const p = current()
if (!location.hash && p.settings.at === OLD && !Object.keys(p.tasks).length) location.replace('#/start')
watchInstall()
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {})
render(<App />, document.getElementById('app')!)
