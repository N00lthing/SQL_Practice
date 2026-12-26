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
  operators: {
    columns: { id: 'int', name: 'text', line: 'text', boss_id: 'int' },
    rows: [[1, 'Olena', 'L1', null], [2, 'Max', 'L1', 1], [3, 'Ira', 'L2', 1], [4, 'Jonas', 'L2', 3], [5, 'Anna', null, 3]],
  },
  // оператора 9 немає в довіднику, машину M7 вписали помилково, Анна ще не працювала
  shifts: {
    columns: { id: 'int', operator_id: 'int', machine: 'text', worked_on: 'date', hours: 'numeric' },
    rows: [[1, 1, 'M1', '2026-03-02', 8], [2, 2, 'M2', '2026-03-02', 7.5], [3, 1, 'M1', '2026-03-03', 8], [4, 3, 'M3', '2026-03-03', 6],
      [5, 9, 'M2', '2026-03-04', 8], [6, 2, 'M7', '2026-03-04', 4], [7, null, 'M1', '2026-03-04', 8], [8, 4, 'M3', '2026-03-05', 8]],
  },
  plan_march: {
    columns: { product: 'text', qty: 'int' },
    rows: [['Frame', 130], ['Door', 35], ['Panel', 75], ['Door', 35], ['Cover', null]],
  },
  plan_april: {
    columns: { product: 'text', qty: 'int' },
    rows: [['Frame', 130], ['Door', 50], ['Shelf', 40], ['Cover', null]],
  },
  repairs: {
    columns: { id: 'int', machine: 'text', started_at: 'timestamp', ended_at: 'timestamp', cost: 'numeric' },
    rows: [[1, 'M1', '2026-01-12 08:00:00', '2026-01-12 11:30:00', 240], [2, 'M3', '2026-01-28 14:00:00', '2026-01-29 09:00:00', 1250.5], [3, 'M2', '2026-02-03 07:15:00', '2026-02-03 08:00:00', 80],
      [4, 'M1', '2026-02-20 22:30:00', '2026-02-21 01:00:00', 310], [5, 'M3', '2026-03-05 06:00:00', null, null], [6, 'M2', '2026-03-31 10:00:00', '2026-03-31 10:20:00', 0]],
  },
  // так контакти прийшли з Excel: пробіли, регістр, різні позначки порожнього
  raw_contacts: {
    columns: { id: 'int', full_name: 'text', email: 'text', phone: 'text', hired: 'text' },
    rows: [[1, '  Olena Koval ', 'OLENA@example.com', '+49 151-234-567', '2024-05-01'], [2, 'Max Braun', 'max@example.com', '0151 777 888', '2025-11-17'], [3, 'ira  bondar', '', null, '2023-02-28'],
      [4, 'Jonas Weber', null, 'n/a', ''], [5, 'Anna Klein', ' anna@example.com', '+49-160-111-222', '2025-01-09']],
  },
  // склад виробу: parent_id вказує, у що входить деталь
  parts: {
    columns: { id: 'int', name: 'text', parent_id: 'int', qty: 'int' },
    rows: [[1, 'Door', null, 1], [2, 'Panel', 1, 1], [3, 'Lock', 1, 1], [4, 'Steel sheet', 2, 2], [5, 'Bolt M8', 2, 8], [6, 'Spring', 3, 1], [7, 'Bolt M8', 3, 4]],
  },
  // шар bronze: усе текстом, рядок 3 завантажено двічі
  raw_lines: {
    columns: { line_no: 'text', machine: 'text', work_date: 'text', qty: 'text', scrap: 'text', loaded_at: 'timestamp' },
    rows: [['1', ' m1', '2026-03-02', '480', '12', '2026-03-03 06:00:00'], ['2', 'M2', '2026-03-02', '510', '', '2026-03-03 06:00:00'], ['3', 'M1', '2026-03-03', '500', '10', '2026-03-04 06:00:00'],
      ['3', 'M1', '2026-03-03', '505', '10', '2026-03-05 06:00:00'], ['4', 'm3 ', '2026-03-03', 'n/a', '9', '2026-03-04 06:00:00'], ['5', 'M2', '2026-03-04', '510', '15', '2026-03-05 06:00:00']],
  },
  // SCD Type 2: M3 переїхав на іншу лінію
  dim_machine: {
    key: 'machine_key',
    columns: { machine_key: 'int', machine: 'text', line: 'text', valid_from: 'date', valid_to: 'date', is_current: 'boolean' },
    rows: [[1, 'M1', 'L1', '2026-01-01', null, 'true'], [2, 'M2', 'L1', '2026-01-01', null, 'true'], [3, 'M3', 'L1', '2026-01-01', '2026-03-04', 'false'], [4, 'M3', 'L2', '2026-03-04', null, 'true']],
  },
  fact_production: {
    columns: { work_date: 'date', machine_key: 'int', qty: 'int', scrap: 'int' },
    rows: [['2026-03-02', 1, 480, 12], ['2026-03-02', 2, 510, null], ['2026-03-03', 1, 500, 10], ['2026-03-03', 3, 300, 9], ['2026-03-04', 2, 510, 15], ['2026-03-04', 1, 460, null], ['2026-03-05', 4, 320, 8]],
  },
  events: {
    columns: { id: 'int', machine: 'text', logged_at: 'timestamp', code: 'text' },
    rows: [[1, 'M1', '2025-12-31 23:50:00', 'E101'], [2, 'M2', '2026-01-01 00:00:00', 'W205'], [3, 'M1', '2026-01-15 09:00:00', 'e101'], [4, 'M3', '2026-01-31 18:20:00', 'E117'],
      [5, 'M2', '2026-02-01 00:00:00', 'I300'], [6, 'M1', '2026-02-10 07:30:00', 'E200']],
  },
  // контроль деталей: пропуски, подвоєний номер, збій датчика -999, M9 немає в довіднику
  inspections: {
    columns: { id: 'int', part_no: 'text', machine: 'text', temp: 'numeric', scrap_pct: 'numeric', checked_on: 'date' },
    rows: [[1, 'P-1001', 'M1', 21.5, 2.5, '2026-03-02'], [2, 'P-1002', 'M2', 22, 0, '2026-03-02'], [3, 'p1003', 'M1', 19.8, 1.2, '2026-03-03'], [4, 'P-1002', 'M2', 22, 0, '2026-03-03'],
      [5, null, 'M3', -999, 3, '2026-03-03'], [6, 'P-1005', 'M9', 23.1, 140, '2026-03-04'], [7, 'P-10O6', null, 20.4, null, '2026-03-04'], [8, 'P-1007', 'M3', null, 0.5, '2062-03-05'], [9, 'P-10081', 'M1', 21, 1, '2026-03-05']],
  },
  // довідник матеріалів із дублікатами; Paint у літрах і Paint у кілограмах це різні матеріали
  material_master: {
    columns: { id: 'int', name: 'text', unit: 'text', supplier: 'text', price: 'numeric', updated_at: 'date' },
    rows: [[1, 'Bolt M8', 'pcs', 'Fixo', 0.12, '2026-01-10'], [2, 'bolt m8 ', 'pcs', null, 0.13, '2026-03-01'], [3, 'BOLT  M8', 'pcs', 'Fixo', null, '2026-02-15'], [4, 'Paint', 'l', 'Color', 9.5, '2026-01-20'],
      [5, 'Paint', 'kg', 'Color', 8.1, '2026-02-01'], [6, 'Grease', 'kg', null, 6, '2026-01-05'], [7, ' grease', 'kg', 'Oilex', 6.2, '2026-02-20'], [8, 'Steel rod', 'kg', 'Nord', 3.1, '2026-01-15']],
  },
  material_map: {
    columns: { old_id: 'int', master_id: 'int' },
    rows: [[1, 3], [2, 3], [3, 3], [4, 4], [5, 5], [6, 7], [7, 7], [8, 8]],
  },
  stock_moves: {
    columns: { id: 'int', material_id: 'int', qty: 'int' },
    rows: [[1, 1, 200], [2, 2, 50], [3, 3, -30], [4, 6, 5], [5, 7, 10], [6, 8, 40], [7, 99, 15]],
  },
  // стара система: усе текстом, німецький запис дат і чисел. У erp_orders A-4 загубилося, A-6 подвоїлося, в A-2 і A-5 інші значення
  legacy_orders: {
    columns: { order_no: 'text', client: 'text', order_date: 'text', amount: 'text', state: 'text' },
    rows: [['A-1', 'Kranbau', '05.01.2026', '1.250,50', 'O'], ['A-2', 'Metallix', '12.01.2026', '80,00', 'C'], ['A-3', 'Kranbau', '28.01.2026', '430,10', 'C'],
      ['A-4', 'Holzer', '02.02.2026', '99,90', 'X'], ['A-5', 'Metallix', '15.02.2026', '2.000,00', 'O'], ['A-6', 'Holzer', '20.02.2026', null, 'O']],
  },
  erp_orders: {
    columns: { order_no: 'text', client: 'text', order_date: 'date', amount: 'numeric', status: 'text' },
    rows: [['A-1', 'Kranbau', '2026-01-05', 1250.5, 'open'], ['A-2', 'Metallix', '2026-12-01', 80, 'closed'], ['A-3', 'Kranbau', '2026-01-28', 430.1, 'closed'],
      ['A-5', 'Metallix', '2026-02-15', 2, 'open'], ['A-6', 'Holzer', '2026-02-20', null, 'open'], ['A-6', 'Holzer', '2026-02-20', null, 'open']],
  },
  status_map: {
    columns: { state: 'text', status: 'text' },
    rows: [['O', 'open'], ['C', 'closed']],
  },
} satisfies Record<string, Def>
export type TableName = keyof typeof TABLES

const value = (v: string | number | null) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`)
export const setup = (names: TableName[]) => names.map((n) => {
  const { columns, rows, key }: Def = TABLES[n]
  return `CREATE TABLE ${n} (${Object.entries(columns).map(([c, t]) => `${c} ${t}${c === key ? ' PRIMARY KEY' : ''}`).join(', ')});
INSERT INTO ${n} VALUES ${rows.map((r) => `(${r.map(value).join(', ')})`).join(', ')};`
}).join('\n')
