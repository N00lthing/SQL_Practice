import type { TableName } from './tables'

type Base = { id: string; text: string; explain: string }
/** Швидке завдання. proof: запит, яким тести доводять правильну відповідь. */
export type Quick = Base & { title?: string; code?: string; proof?: { code: string; tables?: TableName[] } } & (
  | { kind: 'choice'; options: string[] } // перший варіант правильний, на екрані перемішуємо
  | { kind: 'fill'; code: string; gaps?: string[][] } // [[правильне|теж правильне]], gaps: хибні набори для всіх пропусків
  | { kind: 'bug'; code: string; lines: number[] }
  | { kind: 'order'; items: string[] })
/** Після правильного коду в занятті. line: питання про рядок, у якому є quote; перший варіант правильний, proof повертає t.
 *  change: нова умова для того самого запиту. */
export type Then =
  | { kind: 'line'; quote: string; ask: string; options: string[]; explain: string; proof: string }
  | { kind: 'change'; title: string; text: string; explain: string; right: string[]; wrong: string[] }
export type CodeTask = Base & {
  kind: 'code'; title: string; tables: TableName[]; ordered?: boolean; probe?: string
  right: string[] // перший є еталоном
  wrong: string[] // типові помилки, які перевірка мусить не зарахувати
  hints?: [string, string] // у перевірці підказок немає
  then?: Then // є в кожному завданні занять, у перевірці немає
  tsql: string // 'same' або запит для SQL Server
  translate?: true // редактор відкривається із запитом tsql, його треба переписати для PostgreSQL
}
export type Task = Quick | CodeTask
/** З чого починається порожній редактор. */
export const startCode = (t: CodeTask) => (t.translate ? t.tsql : '')
export type Theory = { title: string; text: string; tables: TableName[]; code: string; tryIt: string; mistake: string }
export type Lesson = { id: string; title: string; file: string; video?: string; theory: Theory[]; tasks: string[] }
/** Тема, яку проходять у своєму терміналі. code: команди, рядок із # означає дію руками. see: що видно, коли крок вийшов. */
export type Step = { title: string; see: string; why: string; code: string }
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
