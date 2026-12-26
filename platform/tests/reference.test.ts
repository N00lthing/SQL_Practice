import { PGlite } from '@electric-sql/pglite'
import { expect, test } from 'vitest'
import { ENTRIES, find, near } from '../src/content/reference'

const titles = (q: string) => find(q).map((e) => e.title)

test('пошук: назва важливіша за текст, регістр і відмінок не заважають', () => {
  expect(titles('running total')[0]).toBe('Running total')
  expect(titles('RUNNING TOTAL')).toEqual(titles('running total'))
  expect(titles('дублікатів')).toEqual(titles('дублікати'))
  expect(titles('дублікати')[0].toLowerCase()).toContain('дублікат')
})
test('нічого не знайдено: показуємо близьке або порожньо', () => {
  expect(find('coalesceee')).toEqual([])
  expect(near('coalesceee').length).toBeGreaterThan(0)
  expect(near('ъъъ')).toEqual([])
})
test('id не повторюються, шаблон веде на тему', () => {
  expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length)
  for (const e of ENTRIES) if (e.kind === 'template') expect(e.topic, e.title).toMatch(/^sql-\d\d$/)
})

const cols = {
  customers: 'customer_id int primary key, first_name text, last_name text, country text, score int',
  orders: 'order_id int, product_id int, customer_id int, sales_person_id int, order_date date, ship_date date, order_status text, ship_address text, bill_address text, quantity int, sales int, creation_time timestamp',
  products: 'product_id int, product text, category text, price int',
  employees: 'employee_id int, first_name text, last_name text, department text, birth_date date, gender text, salary int, manager_id int',
}
const made = (name: string, c: string) => `CREATE TABLE ${name} (${c});`
const camel = (c: string) => c.replace(/\w+(?= (int|text|date|timestamp))/g, (w) => w.replaceAll('_', ''))
const SETUP = [
  ...Object.entries(cols).map(([n, c]) => made(n, c)), made('orders_archive', cols.orders), made('stg_orders', cols.orders), made('dwh_orders', cols.orders),
  made('stg_customers', cols.customers), made('dwh_customers', cols.customers), 'CREATE TABLE events (user_id int, event_time timestamp);',
  'CREATE TABLE etl_watermarks (table_name text, last_loaded_at timestamp);', 'CREATE TABLE employee_logs (employee_id int, log_message text, log_date timestamptz);',
  'CREATE SCHEMA sales; CREATE SCHEMA stg; CREATE SCHEMA dwh;',
  ...Object.entries(cols).map(([n, c]) => made(`sales.${n}`, camel(c))), made('sales.ordersarchive', camel(cols.orders)), made('stg.orders', camel(cols.orders)), made('dwh.orders', camel(cols.orders)),
].join('\n')

test('кожен шаблон для PostgreSQL виконується', async () => {
  const db = await PGlite.create(), bad: string[] = []
  await db.exec(SETUP)
  for (const e of ENTRIES) {
    if (e.kind !== 'template') continue
    await db.exec('BEGIN')
    // власні BEGIN і COMMIT шаблону тут прибираємо, щоб відкотити зміни після кожного
    await db.exec((e.pg ?? e.tsql).replace(/^(BEGIN|COMMIT);/gm, '')).catch((x) => bad.push(`${e.title}: ${x.message}`))
    await db.exec('ROLLBACK')
  }
  expect(bad).toEqual([])
}, 30000)
