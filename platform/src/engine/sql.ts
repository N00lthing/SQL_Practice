import type { PGlite, Results } from '@electric-sql/pglite'
import type { SqlJob, SqlOut, Started, Table } from './types'

// Значення лишаємо текстом, як їх віддає PostgreSQL: без втрат у numeric, bigint і датах.
const raw = new Proxy({}, { get: () => (v: string) => v }) as Record<number, (v: string) => string>

const RESET = `
DO $$ DECLARE x text; BEGIN
  FOR x IN SELECT nspname FROM pg_namespace WHERE nspname !~ '^pg_' AND nspname <> 'information_schema'
    LOOP EXECUTE format('DROP SCHEMA %I CASCADE', x); END LOOP;
  FOR x IN SELECT rolname FROM pg_roles WHERE rolname !~ '^pg_' AND rolname <> current_user
    LOOP EXECUTE format('DROP OWNED BY %I', x); EXECUTE format('DROP ROLE %I', x); END LOOP;
  CREATE SCHEMA public;
END $$`

async function reset(db: PGlite, setup: string) {
  await db.exec('ROLLBACK')
  await db.exec('RESET SESSION AUTHORIZATION')
  await db.exec('DISCARD ALL')
  await db.exec(RESET)
  await db.exec(setup)
}

const table = (r?: Results<any>): Table | undefined =>
  r && { columns: r.fields.map((f) => f.name), types: r.fields.map((f) => f.dataTypeID), rows: r.rows }

/** Щоразу чиста база. probe: запит, яким дивимося на таблиці після INSERT, UPDATE тощо. */
export async function runSql(db: PGlite, job: SqlJob, started: Started = () => {}): Promise<SqlOut> {
  await reset(db, job.setup)
  started()
  const opt = { rowMode: 'array', parsers: raw } as const
  try {
    let out = await db.exec(job.code, opt)
    if (job.probe) {
      await db.exec('ROLLBACK') // незавершена транзакція не рахується
      await db.exec('RESET SESSION AUTHORIZATION')
      out = await db.exec(job.probe, opt)
    }
    return { table: table(out.findLast((r) => r.fields.length)) }
  } catch (e: any) {
    const at = Number(e.position)
    return { error: { message: e.message, line: at ? [...job.code].slice(0, at - 1).join('').split('\n').length : undefined } }
  }
}
