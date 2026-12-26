type Def = { columns: Record<string, string>; rows: (string | number | null)[][]; key?: string }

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
  // виробнича лінія: scrap і minutes інколи не вписали, raw_production інколи завантажують двічі
  production: {
    columns: { id: 'int', machine: 'text', work_date: 'date', qty: 'int', scrap: 'int' },
    rows: [[1, 'M1', '2026-03-02', 480, 12], [2, 'M2', '2026-03-02', 510, null], [3, 'M1', '2026-03-03', 500, 10], [4, 'M3', '2026-03-03', 300, 9],
      [5, 'M2', '2026-03-04', 510, 15], [6, 'M1', '2026-03-04', 460, null], [7, 'M3', '2026-03-05', 320, 8]],
  },
  raw_production: {
    columns: { id: 'int', machine: 'text', work_date: 'date', qty: 'int', loaded_on: 'date' },
    rows: [[1, 'M1', '2026-03-02', 480, '2026-03-03'], [2, 'M2', '2026-03-02', 450, '2026-03-03'], [3, 'M2', '2026-03-02', 510, '2026-03-05'],
      [4, 'M1', '2026-03-03', 500, '2026-03-04'], [5, 'M1', '2026-03-03', 490, '2026-03-06'], [6, 'M1', '2026-03-03', 495, '2026-03-05'], [7, 'M2', '2026-03-04', null, '2026-03-05']],
  },
  stops: {
    columns: { id: 'int', machine: 'text', stopped_on: 'date', minutes: 'int' },
    rows: [[1, 'M1', '2026-03-02', 60], [2, 'M2', '2026-03-03', 45], [3, 'M1', '2026-03-03', 20], [4, 'M3', '2026-03-04', null], [5, 'M2', '2026-03-05', 15], [6, 'M1', '2026-03-05', 60]],
  },
  machines: {
    columns: { machine: 'text', name: 'text', line: 'text', built: 'int', status: 'text' },
    rows: [['M1', 'Press', 'L1', 2015, 'active'], ['M2', 'Lathe', 'L1', 2019, 'active'], ['M3', 'Mill', 'L2', 2021, 'repair'], ['M4', 'Packer', 'L2', null, 'active'], ['M5', 'Welder', 'L3', 2023, 'off']],
  },
  materials: {
    columns: { id: 'int', name: 'text', supplier: 'text', price: 'numeric', stock: 'int', min_stock: 'int', unit: 'text' },
    rows: [[1, 'Steel sheet', 'Nord', 2.4, 1200, 500, 'kg'], [2, 'Bolt M8', 'Fixo', 0.12, 300, 1000, 'pcs'], [3, 'Paint', null, 9.5, 80, 50, 'l'], [4, 'Copper wire', 'Nord', 1.8, 0, 200, 'm'],
      [5, 'Bolt M10', 'Fixo', 0.18, 2400, 1000, 'pcs'], [6, 'Grease', null, 6, 25, null, 'kg'], [7, 'Steel rod', 'Nord', 3.1, 640, 500, 'kg']],
  },
  work_orders: {
    key: 'id',
    columns: { id: 'int', product: 'text', qty: 'int', status: 'text', due: 'date', priority: 'int' },
    rows: [[101, 'Frame', 50, 'done', '2026-03-05', 1], [102, 'Door', 20, 'open', '2026-03-12', 2], [103, 'Frame', 80, 'open', '2026-03-09', 1], [104, 'Panel', 35, 'paused', '2026-03-20', 3],
      [105, 'Door', 15, 'done', '2026-03-06', 2], [106, 'Cover', 60, 'open', null, null], [107, 'Panel', 40, 'open', '2026-03-12', 3]],
  },
  archive_orders: {
    key: 'id',
    columns: { id: 'int', product: 'text', qty: 'int', status: 'text', due: 'date', priority: 'int' },
    rows: [[98, 'Cover', 25, 'done', '2026-02-24', 2]],
  },
  new_orders: {
    columns: { id: 'int', product: 'text', qty: 'int', due: 'date' },
    rows: [[103, 'Frame', 90, '2026-03-11'], [108, 'Frame', 30, '2026-03-25'], [109, 'Cover', null, '2026-03-26']],
  },
  events: {
    columns: { id: 'int', machine: 'text', logged_at: 'timestamp', code: 'text' },
    rows: [[1, 'M1', '2025-12-31 23:50:00', 'E101'], [2, 'M2', '2026-01-01 00:00:00', 'W205'], [3, 'M1', '2026-01-15 09:00:00', 'e101'], [4, 'M3', '2026-01-31 18:20:00', 'E117'],
      [5, 'M2', '2026-02-01 00:00:00', 'I300'], [6, 'M1', '2026-02-10 07:30:00', 'E200']],
  },
} satisfies Record<string, Def>
export type TableName = keyof typeof TABLES

const value = (v: string | number | null) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`)
export const setup = (names: TableName[]) => names.map((n) => {
  const { columns, rows, key }: Def = TABLES[n]
  return `CREATE TABLE ${n} (${Object.entries(columns).map(([c, t]) => `${c} ${t}${c === key ? ' PRIMARY KEY' : ''}`).join(', ')});
INSERT INTO ${n} VALUES ${rows.map((r) => `(${r.map(value).join(', ')})`).join(', ')};`
}).join('\n')
