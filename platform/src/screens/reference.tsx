import { useState } from 'preact/hooks'
import { Page } from '../app/nav'
import { useRoute } from '../app/router'
import { topicHref } from '../content'
import { ENTRIES, find, GIT_GROUPS, near, PYTHON_GROUPS, TEMPLATE_GROUPS, TOPIC_GROUPS, type Entry } from '../content/reference'
import { RECENT } from '../progress/saved'
import { Code } from '../ui/code'
import { Block, Button, Card, Chips, Link } from '../ui/ui'
import { plural } from './common'

const KINDS: [string, Entry['kind']?][] = [['Усе'], ['Теорія', 'theory'], ['Шаблони', 'template'], ['Конспект відео', 'notes']]
const SHOW = 12
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]') } catch { return [] } }

function Copy({ code }: { code: string }) {
  const [said, setSaid] = useState('')
  return <><Button onClick={() => navigator.clipboard.writeText(code).then(() => setSaid('Скопійовано'), () => setSaid('Браузер не дав скопіювати. Виділи код і натисни Ctrl + C.'))}>Скопіювати</Button>
    <span class="note" role="status">{said}</span></>
}

function Open({ e, pg }: { e: Entry; pg: boolean }) {
  const code = e.kind === 'template' ? (pg ? e.pg ?? e.tsql : e.tsql) : e.kind === 'theory' ? e.code : ''
  return (
    <Card hot class="ref-open">
      <p class="note">{e.where}</p>
      <h2>{e.title}</h2>
      {e.kind === 'theory' && <p>{e.text}</p>}
      {e.kind === 'notes' && <>{e.intro && <p>{e.intro}</p>}{e.tables.map((t) => (
        <section key={t.h}><h3>{t.h}</h3><dl>{t.rows.map((r, i) => <div key={i}><dt>{r[0]}</dt><dd>{r[1] && <code class="mono">{r[1]}</code>}{r[2] && <p>{r[2]}</p>}</dd></div>)}</dl></section>))}</>}
      {code && <Code key={code} code={code} lang={e.kind === 'theory' ? e.lang : 'sql'} shell={e.kind === 'theory' && e.shell} />}
      {e.kind === 'template' && e.use && <p>{e.use}</p>}
      {e.kind === 'theory' && e.mistake && <p><strong>Типова помилка.</strong> {e.mistake}</p>}
      {code && <div class="row"><Copy key={code} code={code} />{e.topic && <Link href={topicHref(e.topic)}>Потренувати</Link>}</div>}
    </Card>
  )
}

export function ReferenceScreen() {
  const [, fromUrl = ''] = useRoute()
  const [q, setQ] = useState(fromUrl)
  const [kind, setKind] = useState(0)
  const [open, setOpen] = useState<string>()
  const [more, setMore] = useState(false)
  const [pg, setPg] = useState(true)
  const [recent, setRecent] = useState(readRecent)
  const search = (text: string) => {
    setQ(text); setOpen(undefined); setMore(false)
    history.replaceState(null, '', `#/dovidnyk${text.trim() ? `/${encodeURIComponent(text.trim())}` : ''}`) // щоб «Назад» із теми повернуло до пошуку
  }
  const show = (e: Entry) => {
    const next = [e.id, ...recent.filter((id) => id !== e.id)].slice(0, 5)
    setOpen(e.id); setRecent(next)
    try { localStorage.setItem(RECENT, JSON.stringify(next)) } catch { /* без історії довідник працює так само */ }
  }
  const asked = q.trim() !== ''
  const list = asked || kind ? find(q, KINDS[kind][1]) : []
  const current = list.find((e) => e.id === open) ?? (asked ? list[0] : undefined)
  const rows = (items: Entry[]) => <ul class="rows-list ref-rows">{items.map((e) => (
    <li key={e.id}><button type="button" onClick={() => { if (!list.includes(e)) { search(e.title); setKind(0) } show(e) }}><h3>{e.title}</h3><p>{e.where}</p></button></li>))}</ul>
  const groups = (names: string[], k: number) => <ul class="ref-groups">{names.map((n) => <li key={n}><Link onClick={() => { search(n); setKind(k) }}>{n}</Link></li>)}</ul>
  const last = recent.flatMap((id) => ENTRIES.find((e) => e.id === id) ?? [])
  return (
    <Page title="Довідник">
      <div class="ref-find">
        <label class="field"><span>Пошук</span><input type="search" autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="search" value={q} onInput={(e) => search(e.currentTarget.value)} /></label>
        <Chips items={KINDS.map((k) => k[0])} value={kind} onChange={(i) => { setKind(i); setOpen(undefined); setMore(false) }} />
      </div>
      <div class="review">
        <div class="review-side ref-list">
          {!asked && !kind ? <><Block title="Теми SQL">{groups(TOPIC_GROUPS, 1)}</Block>{PYTHON_GROUPS.length > 0 && <Block title="Теми Python">{groups(PYTHON_GROUPS, 1)}</Block>}<Block title="Git і GitHub">{groups(GIT_GROUPS, 1)}</Block><Block title="Шаблони SQL">{groups(TEMPLATE_GROUPS, 2)}</Block></>
            : list.length ? <>
              <p class="note" role="status">{plural(list.length, 'результат', 'результати', 'результатів')}</p>
              {current && <Open key={current.id} e={current} pg={pg} />}
              {rows(list.filter((e) => e !== current).slice(0, more ? undefined : SHOW))}
              {!more && list.length > SHOW + 1 && <div><Link onClick={() => setMore(true)}>Показати всі {list.length}</Link></div>}
            </> : <>
              <div role="status"><h2 class="block-title">За словом «{q.trim()}» нічого немає</h2><p>{near(q).length ? 'Перевір написання або вибери близьке.' : 'Перевір написання або спробуй інше слово.'}</p></div>
              {rows(near(q))}
              <div><Button kind="line" onClick={() => { search(''); setKind(0) }}>Очистити пошук</Button></div>
            </>}
        </div>
        <div class="review-side">
          {current?.kind === 'template' && <Block title="Варіант SQL"><Chips items={['PostgreSQL', 'T-SQL']} value={pg ? 0 : 1} onChange={(i) => setPg(i === 0)} />
            <p>{current.pg ? 'T-SQL це мова SQL Server, з якою працює автор відео.' : 'Приклад однаковий в обох.'}</p></Block>}
          {last.length > 0 && <Block title="Нещодавно відкриті"><ul class="ref-recent">{last.map((e) => <li key={e.id}><Link onClick={() => { search(e.title); setKind(0); setOpen(e.id) }}>{e.title}</Link></li>)}</ul></Block>}
        </div>
      </div>
    </Page>
  )
}
