import { PGlite } from '@electric-sql/pglite'
import { runSql } from './sql'

const db = PGlite.create()
onmessage = async ({ data }) => {
  try {
    postMessage({ done: await runSql(await db, data, () => postMessage({ started: true })) })
  } catch (e) {
    postMessage({ broken: String(e) })
  }
}
