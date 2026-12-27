import type { TableName } from './tables'

export type Lang = 'sql' | 'python'
type Base = { id: string; text: string; explain: string }
/** Що підготувати перед запуском: таблиці для SQL, рядки введення й файли для Python. */
export type Data = { tables?: TableName[]; stdin?: string[]; files?: Record<string, string>; api?: Api }
/** Навчальний сервер для requests. about: що бачить учень, рядок «запит → відповідь». reply: код із функцією reply(r), див. engine/requests.ts. */
export type Api = { about: string[]; reply: string }
/** Швидке завдання. proof: код, яким тести доводять правильну відповідь (у Python це вираз). lang додає index.ts.
 *  «Що виведе…» у Python доводить себе саме: тести запускають code. */
export type Quick = Base & { title?: string; code?: string; lang?: Lang; proof?: { code: string; tables?: TableName[] } } & (
  | { kind: 'choice'; options: string[] } // перший варіант правильний, на екрані перемішуємо
  | { kind: 'fill'; code: string; gaps?: string[][] } // [[правильне|теж правильне]], gaps: хибні набори для всіх пропусків
  | { kind: 'bug'; code: string; lines: number[] }
  | { kind: 'order'; items: string[] })
/** Після правильного коду в занятті. line: питання про рядок, у якому є quote; перший варіант правильний, proof повертає t.
 *  change: нова умова для того самого запиту. */
export type Then =
  | { kind: 'line'; quote: string; ask: string; options: string[]; explain: string; proof: string }
  | { kind: 'change'; title: string; text: string; explain: string; right: string[]; wrong: string[] }
export type SqlCode = Base & {
  kind: 'code'; lang?: 'sql'; title: string; tables: TableName[]; ordered?: boolean; probe?: string
  right: string[] // перший є еталоном
  wrong: string[] // типові помилки, які перевірка мусить не зарахувати
  hints?: [string, string] // у перевірці підказок немає
  then?: Then // є в кожному завданні занять, у перевірці немає
  tsql: string // 'same' або запит для SQL Server
  translate?: true // редактор відкривається із запитом tsql, його треба переписати для PostgreSQL
}
/** call і want: вирази Python. Помічники в call: _raises(f, Помилка), _out(f), _main([рядки введення]), _vars({змінна: значення}, 'вираз'), _read('файл'). */
export type PyTest = { name: string; call: string; want: string }
export type PyThen =
  | Extract<Then, { kind: 'line' }>
  | { kind: 'change'; title: string; text: string; explain: string; right: string[]; wrong: string[]; tests?: PyTest[]; stdout?: string }
export type PyCode = Base & Omit<Data, 'tables'> & {
  kind: 'code'; lang?: 'python'; title: string
  start?: string // з чим відкривається редактор
  stdout?: string // точний вивід
  tests?: PyTest[] // перший показуємо як приклад, якщо немає stdout
  right: string[]; wrong: string[]; hints?: [string, string]; then?: PyThen
}
export type CodeTask = SqlCode | PyCode
export type Task = Quick | CodeTask
export const isPy = (t: CodeTask): t is PyCode => t.lang === 'python'
/** З чого починається порожній редактор. */
export const startCode = (t: CodeTask) => (isPy(t) ? t.start ?? '' : t.translate ? t.tsql : '')
export type Theory = Data & { title: string; text: string; code: string; tryIt: string; mistake: string }
export type Lesson = { id: string; title: string; file: string; video?: string; theory: Theory[]; tasks: string[] }
/** Тема, яку проходять у своєму терміналі. code: команди, рядок із # означає дію руками. see: що видно, коли крок вийшов. */
export type Step = { title: string; see: string; why: string; code: string; file?: { name: string; text: string } }
export type WorkTopic = {
  id: string; name: string; short: string; about: string; result: string; steps: Step[]
  link: { label: string; example: string }; ask: string
  trouble: { title: string; text: string; code?: string }[]
  review: [Quick, Quick] // питання через 7 і через 21 день
}
export type Topic = {
  id: string; name: string; sub: string; video?: string // теми після 16 не з відео
  can: string[]; atWork: string; lessons: Lesson[]; checks: string[][]
  weak: Record<string, number> // завдання перевірки → номер заняття, де цього вчать
}
