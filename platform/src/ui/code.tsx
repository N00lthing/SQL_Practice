import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { python, pythonLanguage } from '@codemirror/lang-python'
import { PostgreSQL, sql } from '@codemirror/lang-sql'
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { Compartment, EditorState } from '@codemirror/state'
import { Decoration, drawSelection, EditorView, keymap, lineNumbers } from '@codemirror/view'
import { highlightCode, tagHighlighter, tags } from '@lezer/highlight'
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'

const paint = tagHighlighter([
  { tag: tags.keyword, class: 'c-key' },
  { tag: tags.string, class: 'c-str' },
  { tag: tags.comment, class: 'c-mut' },
])
type GapTone = 'wait' | 'fix' | 'ok'

/** Код лише для читання. gaps: чим заповнити пропуски [[…]]. mark: рядок із підсвіткою. shell: команди термінала. */
export function Code({ code, gaps, tone = 'wait', mark, shell, lang = 'sql' }: { code: string; gaps?: string[]; tone?: GapTone; mark?: number; shell?: boolean; lang?: 'sql' | 'python' }) {
  let text = '', from = 0, n = 0
  const inGap: number[] = []
  for (const m of code.matchAll(/\[\[(.+?)\]\]/g)) {
    text += code.slice(from, m.index)
    const fill = gaps?.[n] ?? '      '
    n++
    for (let i = 0; i < fill.length; i++) inGap[text.length + i] = n
    text += fill
    from = m.index + m[0].length
  }
  text += code.slice(from)

  const lines: { text: string; cls: string; gap: number }[][] = shell ? text.split('\n').map((s) => [{ text: s, cls: s.startsWith('#') ? 'c-mut' : '', gap: 0 }]) : [[]]
  let pos = 0
  const parser = lang === 'python' ? pythonLanguage.parser : PostgreSQL.language.parser
  if (!shell) highlightCode(text, parser.parse(text), paint, (part, cls) => {
    for (const ch of part) {
      const row = lines.at(-1)!, last = row.at(-1), gap = inGap[pos] ?? 0
      if (last && last.cls === cls && last.gap === gap) last.text += ch
      else row.push({ text: ch, cls, gap })
      pos += ch.length
    }
  }, () => { lines.push([]); pos++ })
  return (
    <pre class="code" tabIndex={0} role="region" aria-label="Код"><code>
      {lines.map((row, i) => (
        <span key={i} class={mark === i + 1 ? 'code-line code-mark' : 'code-line'}>
          {!shell && <span class="code-num" aria-hidden="true">{i + 1}</span>}
          <span>{row.map((s, k) => <span key={k} class={s.gap ? `gap gap-${tone}` : s.cls}>{s.text}</span>)}{'\n'}</span>
        </span>
      ))}
    </code></pre>
  )
}

/** Текст, у якому `код` позначено зворотними лапками. */
export const Rich = ({ text }: { text: string }) =>
  <>{text.split(/`([^`]+)`/).map((s, i) => (i % 2 ? <code key={i} class="mono">{s}</code> : s))}</>

const theme = [
  syntaxHighlighting(HighlightStyle.define([
    { tag: tags.keyword, color: 'var(--acc)', fontWeight: '600' },
    { tag: tags.string, color: 'var(--str)' },
    { tag: tags.comment, color: 'var(--mut)' },
  ])),
  EditorView.theme({
    '&': { backgroundColor: 'var(--code)', color: 'var(--ink)', fontSize: '15px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: "'IBM Plex Mono', monospace", fontVariantLigatures: 'none', lineHeight: '24px' },
    '.cm-content': { padding: '14px 0', caretColor: 'var(--acc)' },
    '.cm-line': { padding: '0 16px 0 12px' },
    '.cm-cursor': { borderLeftColor: 'var(--acc)', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--mut)', border: '0' },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 14px 0 16px', minWidth: '20px' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { background: '#4a3f35' },
    '.cm-matchingBracket': { backgroundColor: 'var(--soft)', outline: '1px solid var(--line)' },
  }, { dark: true }),
]

export type EditorProps = {
  value: string; onChange: (code: string) => void; onRun: () => void
  tall?: boolean; bad?: number; mark?: number; autoFocus?: boolean; lang?: 'sql' | 'python'
}
/** Поле коду. Нове value ззовні (Скинути) замінює текст, його можна повернути через Ctrl + Z. */
export function Editor({ value, onChange, onRun, tall, bad, mark, autoFocus, lang = 'sql' }: EditorProps) {
  const box = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | undefined>(undefined)
  const marks = useRef(new Compartment())
  const calls = useRef({ onChange, onRun })
  calls.current = { onChange, onRun }

  // до першого кадру, інакше кнопки під полем стрибають униз
  useLayoutEffect(() => {
    const py = lang === 'python'
    const v = view.current = new EditorView({
      parent: box.current!, doc: value,
      extensions: [
        lineNumbers(), history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(),
        EditorState.tabSize.of(py ? 4 : 2), ...(py ? [indentUnit.of('    ')] : []), EditorView.lineWrapping,
        keymap.of([{ key: 'Mod-Enter', run: () => (calls.current.onRun(), true) }, ...closeBracketsKeymap, ...(py ? [indentWithTab] : []), ...defaultKeymap, ...historyKeymap]),
        py ? python() : sql({ dialect: PostgreSQL }), theme, marks.current.of([]),
        EditorView.contentAttributes.of({ 'aria-label': 'Поле коду' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) calls.current.onChange(u.state.doc.toString()) }),
      ],
    })
    if (autoFocus) v.focus()
    return () => v.destroy()
  }, [])
  useEffect(() => {
    const v = view.current!
    if (v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
  }, [value])
  useEffect(() => {
    const { doc } = view.current!.state
    const n = mark ?? bad
    view.current!.dispatch({ effects: marks.current.reconfigure(n && n <= doc.lines
      ? [EditorView.decorations.of(Decoration.set([Decoration.line({ class: mark ? 'code-mark' : 'code-bad' }).range(doc.line(n).from)])), mark ? EditorState.readOnly.of(true) : []] : []) })
  }, [bad, mark])
  return <div ref={box} class={tall ? 'editor editor-tall' : 'editor'} />
}
