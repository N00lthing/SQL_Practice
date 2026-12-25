const SKIP = {
  sql: /'(?:[^']|'')*'|--.*|\/\*[\s\S]*?\*\/|\$(\w*)\$[\s\S]*?\$\1\$/g,
  python: /('''|""")[\s\S]*?\1|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|#.*/g,
}
const TWINS = /^[аеорсхуіАВЕКМНОРСТХУІ]+$/

/** Українська літера в команді чи назві. Рядки, коментарі й повністю українські назви не чіпаємо. */
export function findCyrillic(code: string, lang: 'sql' | 'python') {
  const bare = code.replace(SKIP[lang], (s) => s.replace(/[^\n]/g, ' '))
  for (const m of bare.matchAll(/[\p{L}\p{N}_]+/gu)) {
    const letter = m[0].match(/\p{Script=Cyrillic}/u)?.[0]
    if (letter && (/[a-z]/i.test(m[0]) || TWINS.test(m[0])))
      return { word: m[0], letter, line: code.slice(0, m.index).split('\n').length }
  }
}
