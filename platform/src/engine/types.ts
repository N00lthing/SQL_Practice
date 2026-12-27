export type Table = { columns: string[]; types: number[]; rows: (string | null)[][] }
export type CodeError = { message: string; line?: number }
export type SqlJob = { setup: string; code: string; probe?: string }
export type SqlOut = { table?: Table; error?: CodeError }
export type PyJob = { code: string; stdin?: string[]; files?: Record<string, string>; api?: { reply: string }; tests?: { name: string; code: string }[] }
export type PyOut = { stdout: string; error?: CodeError; passed: number; failed?: { name: string; message: string; line?: number } }
/** Кличемо, коли все завантажено і починає виконуватися код: звідси рахується ліміт часу. */
export type Started = () => void
