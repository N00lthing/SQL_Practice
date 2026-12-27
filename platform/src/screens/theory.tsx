import { useEffect, useState } from 'preact/hooks'
import { langOf } from '../content'
import type { Lesson } from '../content/types'
import { Editor } from '../ui/code'
import { Button, Link, Plate } from '../ui/ui'
import { Out as OutLink, video } from './common'
import { Output, Sources, useWork, Waiting } from './work'

export function TheoryScreen({ lesson, n, onBack, onNext, next = 'Далі' }: { lesson: Lesson; n: number; onBack?: () => void; onNext: () => void; next?: string }) {
  const t = lesson.theory[n]
  const [code, setCode] = useState(t.code)
  const lang = langOf(lesson.id.slice(0, -2))
  const w = useWork(lang)
  useEffect(() => { void w.run(t, t.code) }, [])
  const run = () => void w.run(t, code)
  return (
    <div class="split">
      <aside class="side">
        <Plate title={t.title}><p>{t.text}</p></Plate>
        <Sources data={t} />
        <div class="tip"><h2>Типова помилка</h2><p>{t.mistake}</p></div>
        {lesson.video && <div class="side-foot"><OutLink href={video(lesson.video, lang)}>Відео з {lesson.video}</OutLink></div>}
      </aside>
      <main class="desk">
        <div class="desk-head"><h2>Приклад можна змінювати</h2><Link onClick={() => { setCode(t.code); void w.run(t, t.code) }}>Скинути</Link></div>
        <Editor lang={lang} value={code} onChange={setCode} onRun={run} bad={w.line} />
        <div class="row"><Button kind="line" onClick={run} disabled={w.busy}>Запустити</Button><p class="note">{t.tryIt}</p></div>
        {w.busy && !w.out ? <Waiting lang={lang} /> : w.out && <Output key={w.n} still={w.n === 1} out={w.out} title="Результат">{w.typo && <p>{w.typo}</p>}</Output>}
        <div class="desk-foot">{onBack ? <Button kind="line" onClick={onBack}>Назад</Button> : <span />}<Button onClick={onNext}>{next}</Button></div>
      </main>
    </div>
  )
}
