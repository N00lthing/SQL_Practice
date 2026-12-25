import { basicSetup, EditorView } from 'codemirror'
import { python as pyLang } from '@codemirror/lang-python'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { PostgreSQL, sql as sqlLang } from '@codemirror/lang-sql'
import { findCyrillic } from './check/cyrillic'
import { count, grade, type Engines } from './check/grade'
import { TASKS, type Task } from './content/probe'
import { python, sql, TooLong } from './engine/runner'
import type { Table } from './engine/types'
import { open, parse, type Progress } from './progress/store'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const engines: Engines = { sql: (j) => sql.run(j), python: (j) => python.run(j) }
const store = open('de.probe.v1')
let progress: Progress = store.read()
let task: Task, view: EditorView

const LOOP = {
  sql: 'SELECT count(*) FROM generate_series(1, 10000000) a, generate_series(1, 1000) b;',
  python: 'while True:\n    pass',
}
const colors = syntaxHighlighting(HighlightStyle.define([
  { tag: tags.keyword, color: '#e0b08c', fontWeight: '600' },
  { tag: tags.string, color: '#e3c27a' },
  { tag: tags.comment, color: '#a5a29d' },
]))
const el = (tag: string, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls })

function draw(t: Table, bad: number[] = [], name = '') {
  const box = el('div'), table = el('table')
  if (name) box.append(el('strong', name))
  const row = (cells: (string | null)[], tag: string, cls = '') => {
    const tr = el('tr', '', cls)
    tr.append(...cells.map((c) => el(tag, c ?? 'NULL')))
    return tr
  }
  table.append(row(t.columns, 'th'), ...t.rows.slice(0, 200).map((r, i) => row(r, 'td', bad.includes(i) ? 'bad' : '')))
  box.append(table)
  if (t.rows.length > 200) box.append(el('p', `Показано 200 з ${count(t.rows.length)}.`))
  return box
}

function show(cls: string, title: string, text = '', ...more: HTMLElement[]) {
  $('out').className = cls
  $('out').replaceChildren(el('h2', title), ...(text ? [el('p', text)] : []), ...more)
}

function stat() {
  const s = progress.tasks[task.id]
  $('stat').textContent = s ? `Правильно: ${s.right}, з помилкою: ${s.wrong}` : 'Ще не було спроб'
}

function pick(id: string) {
  task = TASKS.find((t) => t.id === id)!
  $('title').textContent = `${task.title} (${task.lang === 'sql' ? 'PostgreSQL' : 'Python'})`
  $('text').textContent = task.text
  view?.destroy()
  view = new EditorView({
    parent: $('editor'), doc: progress.drafts[id] ?? task.start ?? '',
    extensions: [basicSetup, task.lang === 'sql' ? sqlLang({ dialect: PostgreSQL }) : pyLang(), colors,
      EditorView.theme({ '&': { fontSize: '15px' }, '.cm-content': { minHeight: '180px', fontFamily: 'ui-monospace, monospace' }, '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#171718' }, '.cm-gutters': { backgroundColor: '#0a0a0b', color: '#a5a29d' } }, { dark: true }),
      EditorView.contentAttributes.of({ 'aria-label': 'Код' }),
      EditorView.updateListener.of((u) => {
        if (!u.docChanged) return
        progress.drafts[id] = u.state.doc.toString()
        store.write(progress)
      })],
  })
  $('out').replaceChildren()
  stat()
}
const put = (text: string) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } })

async function work(job: (t: Task, code: string) => Promise<void>) {
  const code = view.state.doc.toString(), t = task
  const buttons = [...document.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('button, select')]
  buttons.forEach((b) => (b.disabled = true))
  show('', 'Виконую код…', 'Перший запуск довший: завантажується рушій.')
  try {
    if (!code.trim()) show('', 'Поле порожнє', 'Напиши код і запусти ще раз.')
    else await job(t, code)
  } catch (e) {
    if (e instanceof TooLong) show('error', '✕ Код працював надто довго', 'Зупинено через 5 секунд. Перевір, чи цикл або запит колись закінчується.')
    else show('error', '✕ Рушій не відповів', String(e))
  }
  const c = findCyrillic(code, t.lang)
  if (c) $('out').append(el('p', `У слові ${c.word} (рядок ${c.line}) українська літера «${c.letter}». Заміни її на латинську.`))
  buttons.forEach((b) => (b.disabled = false))
}

$('check').onclick = () => work(async (t, code) => {
  const g = await grade(t, code, engines)
  const s = (progress.tasks[t.id] ??= { right: 0, wrong: 0, at: '' })
  s[g.state === 'ok' ? 'right' : 'wrong']++
  s.at = new Date().toISOString()
  store.write(progress)
  stat()
  const tables = el('div', '', 'tables')
  if (g.mine) tables.append(draw(g.mine, g.diff && !g.diff.ok ? g.diff.mine : [], 'Твій результат'))
  if (g.expected) tables.append(draw(g.expected, g.diff && !g.diff.ok ? g.diff.expected : [], 'Очікуваний'))
  show(g.state, `${g.state === 'ok' ? '✓' : '✕'} ${g.title}`, g.text, tables, ...(g.stdout ? [el('pre', g.stdout)] : []))
})
$('run').onclick = () => work(async (t, code) => {
  if (t.lang === 'sql') {
    const { table, error } = await sql.run({ setup: t.setup, code })
    if (error) show('error', error.line ? `✕ Код зупинився в рядку ${error.line}` : '✕ Код зупинився з помилкою', error.message)
    else if (table) show('', `Результат запуску: ${count(table.rows.length)}`, '', draw(table))
    else show('', 'Запит виконано', 'Таблиці він не повертає.')
  } else {
    const { stdout, error } = await python.run({ code, stdin: t.stdin, files: t.files })
    if (error) show('error', error.line ? `✕ Код зупинився в рядку ${error.line}` : '✕ Код зупинився з помилкою', error.message, el('pre', stdout))
    else show('', 'Код виконано', stdout ? '' : 'Він нічого не вивів.', el('pre', stdout))
  }
})
$('reset').onclick = () => { put(task.start ?? ''); $('out').replaceChildren() }
$('loop').onclick = () => put(LOOP[task.lang])
$('answer').onclick = () => put(task.right[0])

$('save').onclick = () => {
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([JSON.stringify(progress)], { type: 'application/json' })),
    download: `de-proba-${new Date().toISOString().slice(0, 10)}.json`,
  })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
$('load').onclick = () => $('file').click()
$<HTMLInputElement>('file').onchange = async (e) => {
  const input = e.target as HTMLInputElement
  try {
    progress = parse(await input.files![0].text())
    store.write(progress)
    pick(task.id)
    $('copy').textContent = 'Прогрес відновлено.'
  } catch (err) {
    $('copy').textContent = `${(err as Error).message} Твій прогрес не змінився.`
  }
  input.value = ''
}

$('stress').onclick = async () => {
  const log = (s: string) => ($('log').textContent += s + '\n')
  $('log').textContent = ''
  $<HTMLButtonElement>('stress').disabled = true
  const step = async (name: string, n: number, job: (i: number) => Promise<unknown>) => {
    const times: number[] = []
    let bad = 0
    for (let i = 0; i < n; i++) {
      const t = performance.now()
      try { if ((await job(i)) !== true) bad++ } catch (e) { bad++; console.error(name, e) }
      times.push(performance.now() - t)
    }
    times.sort((a, b) => a - b)
    log(`${bad ? '✕' : '✓'} ${name}: ${n - bad} з ${n}, зазвичай ${Math.round(times[n >> 1])} мс, найдовше ${Math.round(times[n - 1])} мс`)
  }
  const one = async () => (await sql.run({ setup: 'CREATE TABLE t(a int); INSERT INTO t VALUES (1)', code: 'UPDATE t SET a = a + 1; SELECT a FROM t' })).table?.rows[0][0] === '2'
  const two = async () => (await python.run({ code: 'print(1 + 1)' })).stdout === '2\n'
  const pandas = async () => (await python.run({ code: 'import pandas as pd\nprint(pd.Series([1, 2]).sum())' })).stdout === '3\n'
  const long = async (r: Promise<unknown>) => r.then(() => false, (e) => e instanceof TooLong)
  await step('Запуск SQL з нуля', 20, () => (sql.stop(), one()))
  await step('Чиста база перед перевіркою', 50, one)
  await step('Перемикання SQL, Python, pandas', 10, async () => (await one()) && (await two()) && (await pandas()))
  await step('Зупинка довгого SQL, потім новий запуск', 5, async () => (await long(sql.run({ setup: '', code: LOOP.sql }))) && one())
  await step('Зупинка нескінченного Python, потім новий запуск', 5, async () => (await long(python.run({ code: LOOP.python }))) && two())
  const all = TASKS.flatMap((t) => [...t.right.map((c) => ({ t, c, ok: true })), ...t.wrong.map((c) => ({ t, c, ok: false }))])
  await step('Оцінка правильних і хибних відповідей', all.length, async (i) => ((await grade(all[i].t, all[i].c, engines)).state === 'ok') === all[i].ok)
  log('Готово.')
  $<HTMLButtonElement>('stress').disabled = false
}

$<HTMLSelectElement>('task').append(...TASKS.map((t) => new Option(`${t.id.slice(-2)}. ${t.title}`, t.id)))
$('task').onchange = () => pick($<HTMLSelectElement>('task').value)
pick(TASKS[0].id)
