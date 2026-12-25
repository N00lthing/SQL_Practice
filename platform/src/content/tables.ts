type Def = { columns: Record<string, string>; rows: (string | number)[][] }

export const TABLES = {
  orders: {
    columns: { order_id: 'int', customer_id: 'int', order_date: 'date', amount: 'int' },
    rows: [[1, 1, '2026-01-05', 120], [2, 2, '2026-01-07', 80], [3, 1, '2026-01-19', 200], [4, 3, '2026-02-02', 50], [5, 2, '2026-02-11', 80], [6, 1, '2026-02-20', 95]],
  },
  employees: {
    columns: { name: 'text', department: 'text', salary: 'int' },
    rows: [['Олена', 'Data', 5000], ['Андрій', 'Data', 5000], ['Марія', 'Data', 4200], ['Іван', 'Data', 3800],
      ['Anna', 'Sales', 3900], ['John', 'Sales', 3900], ['Peter', 'Sales', 3500], ['Lena', 'Sales', 3100]],
  },
  daily: {
    columns: { order_date: 'date', revenue: 'int' },
    rows: [['2026-03-01', 100], ['2026-03-02', 140], ['2026-03-03', 90], ['2026-03-04', 90], ['2026-03-05', 200], ['2026-03-06', 160], ['2026-03-07', 120]],
  },
  monthly: {
    columns: { month: 'date', revenue: 'int' },
    rows: [['2026-01-01', 400], ['2026-02-01', 500], ['2026-03-01', 450], ['2026-04-01', 0], ['2026-05-01', 300], ['2026-06-01', 360]],
  },
  payments: {
    columns: { payment_id: 'int', paid_on: 'date', amount: 'int' },
    rows: [[1, '2026-04-01', 30], [2, '2026-04-02', 50], [3, '2026-04-02', 20], [4, '2026-04-03', 40], [5, '2026-04-03', 10]],
  },
  stg_customers: {
    columns: { customer_id: 'int', email: 'text', loaded_at: 'timestamp' },
    rows: [[1, 'olena@example.com', '2026-05-01 08:00:00'], [2, 'max@example.com', '2026-05-01 08:00:00'], [3, 'olena@example.com', '2026-05-03 08:00:00'],
      [4, 'ira@example.com', '2026-05-02 08:00:00'], [5, 'max@example.com', '2026-05-04 08:00:00'], [6, 'olena@example.com', '2026-05-02 08:00:00']],
  },
} satisfies Record<string, Def>
export type TableName = keyof typeof TABLES

const value = (v: string | number) => (typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`)
export const setup = (names: TableName[]) => names.map((n) => {
  const { columns, rows } = TABLES[n]
  return `CREATE TABLE ${n} (${Object.entries(columns).map(([c, t]) => `${c} ${t}`).join(', ')});
INSERT INTO ${n} VALUES ${rows.map((r) => `(${r.map(value).join(', ')})`).join(', ')};`
}).join('\n')
