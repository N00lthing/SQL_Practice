import type { Task, Topic } from './types'

const MADE = 'made AS (\n  SELECT machine, SUM(qty) AS total_qty\n  FROM production\n  GROUP BY machine\n)'
const STOPPED = 'stopped AS (\n  SELECT machine, SUM(minutes) AS stop_min\n  FROM stops\n  GROUP BY machine\n)'
const DAYS = "WITH RECURSIVE days AS (\n  SELECT DATE '2026-03-01' AS day\n  UNION ALL\n  SELECT day + 1\n  FROM days\n  WHERE day < DATE '2026-03-07'\n)"
const NEED = "WITH RECURSIVE need AS (\n  SELECT id, name, 20 AS total_qty\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, n.total_qty * p.qty\n  FROM parts p\n  JOIN need n ON p.parent_id = n.id\n)"

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-12-01', kind: 'code', title: 'Вище за середній випуск', tables: ['production'],
    text: 'Виведи id, machine і qty записів, де qty більший за середній qty усієї таблиці production.',
    right: ['SELECT id, machine, qty\nFROM production\nWHERE qty > (\n  SELECT AVG(qty)\n  FROM production\n);', 'SELECT id, machine, qty\nFROM (\n  SELECT id, machine, qty, AVG(qty) OVER () AS avg_qty\n  FROM production\n) t\nWHERE qty > avg_qty;'],
    wrong: ['SELECT id, machine, qty FROM production WHERE qty > AVG(qty);', 'SELECT id, machine, qty FROM production WHERE qty < (SELECT AVG(qty) FROM production);', "SELECT id, machine, qty FROM production WHERE qty > (SELECT AVG(qty) FROM production WHERE machine = 'M1');"],
    hints: ['Спершу окремо порахуй середнє. Потім постав цей запит у дужках праворуч від знака >.', 'Каркас: WHERE qty > (SELECT … FROM production).'],
    explain: 'Підзапит повертає одне число, 440. Зовнішній запит порівнює з ним кожен рядок.', tsql: 'SELECT id, machine, qty\nFROM production\nWHERE qty > (\n  SELECT AVG(qty * 1.0)\n  FROM production\n);',
    then: {
      kind: 'line', quote: 'SELECT AVG(qty)', ask: 'Чому не можна дописати в підзапит GROUP BY machine?',
      options: ['Він поверне 3 значення, а для > потрібне одне', 'GROUP BY заборонено в дужках', 'Середнє стане цілим числом'], explain: 'Верстатів три, тож і середніх буде три. База зупинить запит: праворуч від > може бути лише одне значення.',
      proof: 'SELECT COUNT(*) = 3 FROM (SELECT AVG(qty) FROM production GROUP BY machine) t',
    },
  },
  {
    id: 'sql-12-02', kind: 'code', title: 'Скільки бракує до рекорду', tables: ['production'],
    text: 'Для кожного запису production виведи id, qty і to_best: на скільки qty менший за найбільший qty усієї таблиці. Для самого рекорду це 0.',
    right: ['SELECT id, qty,\n       (SELECT MAX(qty) FROM production) - qty AS to_best\nFROM production;', 'SELECT id, qty,\n       MAX(qty) OVER () - qty AS to_best\nFROM production;'],
    wrong: ['SELECT id, qty, MAX(qty) - qty AS to_best FROM production GROUP BY id, qty;', 'SELECT id, qty, qty - (SELECT MAX(qty) FROM production) AS to_best FROM production;', 'SELECT id, qty, (SELECT MAX(qty) FROM production) AS to_best FROM production;'],
    hints: ['Підзапит з одним значенням можна поставити прямо в SELECT і рахувати з ним.', 'Від (SELECT MAX(…) FROM …) відніми qty.'],
    explain: 'Підзапит дає 510 для кожного рядка. MAX разом із GROUP BY id порівняв би рядок лише із самим собою.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише велике відставання', text: 'Зміни запит: залиш тільки записи, де to_best більший за 50.',
      explain: 'WHERE не бачить псевдоніма to_best, тому вираз повторюють або беруть увесь запит у FROM.',
      right: ['SELECT id, qty,\n       (SELECT MAX(qty) FROM production) - qty AS to_best\nFROM production\nWHERE (SELECT MAX(qty) FROM production) - qty > 50;', 'SELECT id, qty, to_best\nFROM (\n  SELECT id, qty,\n         (SELECT MAX(qty) FROM production) - qty AS to_best\n  FROM production\n) t\nWHERE to_best > 50;'],
      wrong: ['SELECT id, qty, (SELECT MAX(qty) FROM production) - qty AS to_best FROM production WHERE to_best > 50;', 'SELECT id, qty, (SELECT MAX(qty) FROM production) - qty AS to_best FROM production WHERE (SELECT MAX(qty) FROM production) - qty >= 50;'],
    },
  },
  {
    id: 'sql-12-03', kind: 'bug', text: 'Потрібні верстати із сумою qty понад 1000. База відповіла: column "total_qty" does not exist. У якому рядку помилка?',
    code: 'SELECT machine, SUM(qty) AS total_qty\nFROM production\nWHERE total_qty > 1000\nGROUP BY machine;', lines: [3], proof: { tables: ['production'], code: '' },
    explain: 'Під час WHERE суми ще не існує. Або HAVING SUM(qty) > 1000, або цей запит без WHERE у FROM, а умова зовні.',
  },
  {
    id: 'sql-12-04', kind: 'code', title: 'Середнє від сум', tables: ['production'],
    text: 'Порахуй загальний випуск кожного верстата, а потім з цих сум один рядок: avg_total (середня сума на верстат, округлена до 2 знаків) і best_total (найбільша сума).',
    right: ['SELECT ROUND(AVG(total_qty), 2) AS avg_total,\n       MAX(total_qty) AS best_total\nFROM (\n  SELECT machine, SUM(qty) AS total_qty\n  FROM production\n  GROUP BY machine\n) t;', `WITH ${MADE}\nSELECT ROUND(AVG(total_qty), 2) AS avg_total,\n       MAX(total_qty) AS best_total\nFROM made;`],
    wrong: ['SELECT ROUND(AVG(qty), 2) AS avg_total, MAX(qty) AS best_total FROM production;', 'SELECT ROUND(AVG(SUM(qty)), 2) AS avg_total, MAX(SUM(qty)) AS best_total FROM production GROUP BY machine;', 'SELECT ROUND(AVG(total_qty), 2) AS avg_total, MAX(total_qty) AS best_total FROM (SELECT machine, SUM(qty) AS total_qty FROM production GROUP BY machine, work_date) t;'],
    hints: ['Тут два кроки: спершу суми за верстатами, потім AVG і MAX від них.', 'Перший крок постав у FROM (…) t і назви суму, щоб звернутися до неї зовні.'],
    explain: 'Агрегат в агрегаті писати не можна. Підзапит у FROM дає таблицю з трьох сум, і зовнішній запит рахує вже з неї.',
    tsql: 'SELECT ROUND(AVG(total_qty * 1.0), 2) AS avg_total,\n       MAX(total_qty) AS best_total\nFROM (\n  SELECT machine, SUM(qty) AS total_qty\n  FROM production\n  GROUP BY machine\n) t;',
    then: {
      kind: 'line', quote: 'GROUP BY machine', ask: 'Скільки рядків отримує зовнішній запит?',
      options: ['3', '7', '1'], explain: 'Внутрішній запит уже згорнув 7 записів до одного рядка на верстат.',
      proof: 'SELECT COUNT(*) = 3 FROM (SELECT machine, SUM(qty) AS total_qty FROM production GROUP BY machine) t',
    },
  },
  // ---- заняття 2
  {
    id: 'sql-12-05', kind: 'code', title: 'Зміни на лінії L1', tables: ['shifts', 'machines'],
    text: 'Виведи id, operator_id і machine змін на верстатах лінії L1. Які верстати стоять на L1, візьми з machines.',
    right: ["SELECT id, operator_id, machine\nFROM shifts\nWHERE machine IN (\n  SELECT machine\n  FROM machines\n  WHERE line = 'L1'\n);", "SELECT s.id, s.operator_id, s.machine\nFROM shifts s\nJOIN machines m ON m.machine = s.machine\nWHERE m.line = 'L1';", "SELECT s.id, s.operator_id, s.machine\nFROM shifts s\nWHERE EXISTS (\n  SELECT 1\n  FROM machines m\n  WHERE m.machine = s.machine AND m.line = 'L1'\n);"],
    wrong: ["SELECT id, operator_id, machine FROM shifts WHERE machine = (SELECT machine FROM machines WHERE line = 'L1');", 'SELECT id, operator_id, machine FROM shifts WHERE machine IN (SELECT machine FROM machines);', "SELECT id, operator_id, machine FROM shifts WHERE machine NOT IN (SELECT machine FROM machines WHERE line = 'L1');"],
    hints: ['Підзапит може дати список значень для IN.', 'У дужках вибери один стовпець machine з machines з умовою на line.'],
    explain: 'На L1 два верстати, M1 і M2. Знак = чекав би одне значення, а IN приймає список.', tsql: 'same',
    then: {
      kind: 'change', title: 'Верстат не з довідника', text: 'Зміни запит: покажи зміни, верстата яких узагалі немає в machines.',
      explain: 'M7 вписали помилково. NOT IN тут безпечний, бо стовпець machine у довіднику не має порожніх значень.',
      right: ['SELECT id, operator_id, machine\nFROM shifts\nWHERE machine NOT IN (\n  SELECT machine\n  FROM machines\n);', 'SELECT s.id, s.operator_id, s.machine\nFROM shifts s\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM machines m\n  WHERE m.machine = s.machine\n);', 'SELECT s.id, s.operator_id, s.machine\nFROM shifts s\nLEFT JOIN machines m ON m.machine = s.machine\nWHERE m.machine IS NULL;'],
      wrong: ["SELECT id, operator_id, machine FROM shifts WHERE machine NOT IN (SELECT machine FROM machines WHERE line = 'L1');", 'SELECT id, operator_id, machine FROM shifts WHERE machine IN (SELECT machine FROM machines);'],
    },
  },
  {
    id: 'sql-12-06', kind: 'code', title: 'Хто ще не працював', tables: ['operators', 'shifts'],
    text: 'Виведи id і name операторів, у яких немає жодної зміни в shifts. Зверни увагу: в одній зміні operator_id порожній.',
    right: ['SELECT o.id, o.name\nFROM operators o\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM shifts s\n  WHERE s.operator_id = o.id\n);', 'SELECT id, name\nFROM operators\nWHERE id NOT IN (\n  SELECT operator_id\n  FROM shifts\n  WHERE operator_id IS NOT NULL\n);', 'SELECT o.id, o.name\nFROM operators o\nLEFT JOIN shifts s ON s.operator_id = o.id\nWHERE s.id IS NULL;'],
    wrong: ['SELECT id, name FROM operators WHERE id NOT IN (SELECT operator_id FROM shifts);', 'SELECT o.id, o.name FROM operators o WHERE EXISTS (SELECT 1 FROM shifts s WHERE s.operator_id = o.id);', 'SELECT id, name FROM operators WHERE NOT EXISTS (SELECT 1 FROM shifts);'],
    hints: ['Потрібна перевірка «немає жодного такого рядка». Вона не має залежати від NULL у списку.', 'WHERE NOT EXISTS (SELECT 1 FROM shifts s WHERE …): у дужках зв’яжи зміну з оператором.'],
    explain: 'NOT EXISTS питає лише, чи знайшовся рядок. Порожній operator_id нікому не дорівнює, тому не заважає.', tsql: 'same',
    then: {
      kind: 'line', quote: 'NOT EXISTS', ask: 'Що дала б умова id NOT IN (SELECT operator_id FROM shifts)?',
      options: ['Жодного рядка', 'Той самий результат', 'Усіх операторів'], explain: 'У списку є NULL. База не знає, чи id дорівнює невідомому, тож умова ніколи не стає істинною.',
      proof: 'SELECT COUNT(*) = 0 FROM operators WHERE id NOT IN (SELECT operator_id FROM shifts)',
    },
  },
  {
    id: 'sql-12-07', kind: 'bug', text: 'Потрібні лише оператори, які мають зміни. Запит працює, але показує всіх, навіть Anna, яка ще не працювала. У якому рядку помилка?',
    code: 'SELECT o.id, o.name\nFROM operators o\nWHERE EXISTS (\n  SELECT 1\n  FROM shifts s\n  WHERE s.operator_id = s.operator_id\n);', lines: [6],
    explain: 'Умова порівнює стовпець shifts із самим собою, тому майже завжди істинна. Зв’язок із зовнішнім рядком: s.operator_id = o.id.',
  },
  {
    id: 'sql-12-08', kind: 'code', title: 'Краще за власне середнє', tables: ['production'],
    text: 'Виведи id, machine і qty записів, де qty більший за середній qty того самого верстата.',
    right: ['SELECT p.id, p.machine, p.qty\nFROM production p\nWHERE p.qty > (\n  SELECT AVG(x.qty)\n  FROM production x\n  WHERE x.machine = p.machine\n);', 'SELECT p.id, p.machine, p.qty\nFROM production p\nJOIN (\n  SELECT machine, AVG(qty) AS avg_qty\n  FROM production\n  GROUP BY machine\n) a ON a.machine = p.machine\nWHERE p.qty > a.avg_qty;', 'SELECT id, machine, qty\nFROM (\n  SELECT id, machine, qty, AVG(qty) OVER (PARTITION BY machine) AS avg_qty\n  FROM production\n) t\nWHERE qty > avg_qty;'],
    wrong: ['SELECT id, machine, qty FROM production WHERE qty > (SELECT AVG(qty) FROM production);', 'SELECT p.id, p.machine, p.qty FROM production p WHERE p.qty > (SELECT AVG(x.qty) FROM production x WHERE x.machine = x.machine);', 'SELECT p.id, p.machine, p.qty FROM production p WHERE p.qty >= (SELECT AVG(x.qty) FROM production x WHERE x.machine = p.machine);', 'SELECT p.id, p.machine, p.qty FROM production p WHERE p.qty > (SELECT AVG(qty) FROM production GROUP BY machine);'],
    hints: ['Середнє має рахуватися лише за верстатом поточного рядка. Дай двом копіям таблиці різні псевдоніми.', 'У підзапиті: FROM production x WHERE x.machine = p.machine.'],
    explain: 'Для M1 межа 480, для M2 510, для M3 310. У M2 обидва записи рівні середньому, тому жоден не потрапив.',
    tsql: 'SELECT p.id, p.machine, p.qty\nFROM production p\nWHERE p.qty > (\n  SELECT AVG(x.qty * 1.0)\n  FROM production x\n  WHERE x.machine = p.machine\n);',
    then: {
      kind: 'change', title: 'Найкращі записи верстата', text: 'Зміни запит: покажи записи з найбільшим qty свого верстата. Якщо найбільший qty повторюється, покажи всі такі записи.',
      explain: 'Порівняння з MAX зберігає однакові результати: у M2 два записи по 510. Відбір одного рядка на верстат загубив би один із них.',
      right: ['SELECT p.id, p.machine, p.qty\nFROM production p\nWHERE p.qty = (\n  SELECT MAX(x.qty)\n  FROM production x\n  WHERE x.machine = p.machine\n);', 'SELECT id, machine, qty\nFROM (\n  SELECT id, machine, qty, RANK() OVER (PARTITION BY machine ORDER BY qty DESC) AS place\n  FROM production\n) t\nWHERE place = 1;'],
      wrong: ['SELECT id, machine, qty FROM production WHERE qty = (SELECT MAX(qty) FROM production);', 'SELECT id, machine, qty FROM (SELECT id, machine, qty, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY qty DESC, id) AS rn FROM production) t WHERE rn = 1;'],
    },
  },
  // ---- заняття 3
  {
    id: 'sql-12-09', kind: 'code', title: 'Верстати, кращі за середній', tables: ['production'],
    text: 'Порахуй total_qty, загальний випуск кожного верстата. Виведи machine і total_qty верстатів, чия сума більша за середню суму на верстат.',
    right: ['WITH totals AS (\n  SELECT machine, SUM(qty) AS total_qty\n  FROM production\n  GROUP BY machine\n)\nSELECT machine, total_qty\nFROM totals\nWHERE total_qty > (SELECT AVG(total_qty) FROM totals);', 'SELECT machine, total_qty\nFROM (\n  SELECT machine, SUM(qty) AS total_qty, AVG(SUM(qty)) OVER () AS avg_total\n  FROM production\n  GROUP BY machine\n) t\nWHERE total_qty > avg_total;'],
    wrong: ['WITH totals AS (SELECT machine, SUM(qty) AS total_qty FROM production GROUP BY machine) SELECT machine, total_qty FROM totals WHERE total_qty > (SELECT AVG(qty) FROM production);', 'SELECT machine, SUM(qty) AS total_qty FROM production GROUP BY machine HAVING SUM(qty) > AVG(qty);', 'WITH totals AS (SELECT machine, SUM(qty) AS total_qty FROM production GROUP BY machine) SELECT machine, total_qty FROM totals;'],
    hints: ['Суми потрібні двічі: у самому списку і для середнього. Дай їм ім’я через WITH.', 'WITH totals AS (…) SELECT … FROM totals WHERE total_qty > (SELECT AVG(…) FROM totals).'],
    explain: 'До totals можна звернутися двічі, не повторюючи запит. Середня сума 1026.67, і вище за неї лише M1.', tsql: 'WITH totals AS (\n  SELECT machine, SUM(qty) AS total_qty\n  FROM production\n  GROUP BY machine\n)\nSELECT machine, total_qty\nFROM totals\nWHERE total_qty > (SELECT AVG(total_qty * 1.0) FROM totals);',
    then: {
      kind: 'line', quote: 'SELECT AVG(total_qty)', ask: 'Що станеться, якщо тут узяти AVG(qty) з production?',
      options: ['Залишаться всі три верстати', 'Результат не зміниться', 'Не залишиться жодного'], explain: 'Середнє семи записів це 440. Сума кожного верстата більша, тому умова нікого не відсіє.',
      proof: 'SELECT COUNT(*) = 3 FROM (SELECT SUM(qty) AS total_qty FROM production GROUP BY machine) t WHERE total_qty > (SELECT AVG(qty) FROM production)',
    },
  },
  {
    id: 'sql-12-10', kind: 'choice', text: 'Перший запит скрипта починається з WITH totals AS (…) і закінчується крапкою з комою. Що поверне наступний запит SELECT * FROM totals?',
    options: ['Помилку: такої таблиці немає', 'Ті самі рядки, що й перший запит', 'Порожній результат', 'Рядки, якщо обидва запити запущено разом'],
    explain: 'CTE існує лише всередині свого запиту. Щоб результат лишився для інших запитів, потрібна таблиця або view.',
  },
  {
    id: 'sql-12-11', kind: 'code', title: 'Випуск і простої поруч', tables: ['machines', 'production', 'stops'],
    text: 'Для кожного з п’яти верстатів у machines виведи machine, total_qty (сума qty з production) і stop_min (сума minutes зі stops). Якщо записів немає або minutes не вписано, покажи 0.',
    right: [`WITH ${MADE},\n${STOPPED}\nSELECT m.machine,\n       COALESCE(made.total_qty, 0) AS total_qty,\n       COALESCE(stopped.stop_min, 0) AS stop_min\nFROM machines m\nLEFT JOIN made ON made.machine = m.machine\nLEFT JOIN stopped ON stopped.machine = m.machine;`, 'SELECT m.machine,\n       COALESCE((SELECT SUM(p.qty) FROM production p WHERE p.machine = m.machine), 0) AS total_qty,\n       COALESCE((SELECT SUM(s.minutes) FROM stops s WHERE s.machine = m.machine), 0) AS stop_min\nFROM machines m;'],
    wrong: ['SELECT m.machine, COALESCE(SUM(p.qty), 0) AS total_qty, COALESCE(SUM(s.minutes), 0) AS stop_min FROM machines m LEFT JOIN production p ON p.machine = m.machine LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.machine;', `WITH ${MADE}, ${STOPPED} SELECT m.machine, COALESCE(made.total_qty, 0) AS total_qty, COALESCE(stopped.stop_min, 0) AS stop_min FROM machines m JOIN made ON made.machine = m.machine JOIN stopped ON stopped.machine = m.machine;`, `WITH ${MADE}, ${STOPPED} SELECT m.machine, made.total_qty, stopped.stop_min FROM machines m LEFT JOIN made ON made.machine = m.machine LEFT JOIN stopped ON stopped.machine = m.machine;`],
    hints: ['Згорни кожну таблицю окремо до одного рядка на верстат, а вже потім з’єднуй.', 'WITH made AS (…), stopped AS (…) і два LEFT JOIN до machines. Порожнє заміни через COALESCE.'],
    explain: 'Якщо з’єднати production і stops напряму, 3 записи M1 помножаться на 3 простої, і обидві суми виростуть утричі.', tsql: 'same',
    then: {
      kind: 'change', title: 'Третій крок', text: 'Додай ще один крок. Виведи machine і min_per_1000: скільки хвилин простою припадає на 1000 деталей, округлено до 1 знака. Невписані простої рахуй як 0. Лише для верстатів, де total_qty більший за 0.',
      explain: 'Третій CTE бере готові стовпці з попередніх. Умова total_qty > 0 прибирає M4 і M5, тож ділення на нуль не буде.',
      right: [`WITH ${MADE},\n${STOPPED},\nreport AS (\n  SELECT m.machine,\n         COALESCE(made.total_qty, 0) AS total_qty,\n         COALESCE(stopped.stop_min, 0) AS stop_min\n  FROM machines m\n  LEFT JOIN made ON made.machine = m.machine\n  LEFT JOIN stopped ON stopped.machine = m.machine\n)\nSELECT machine,\n       ROUND(stop_min * 1000.0 / total_qty, 1) AS min_per_1000\nFROM report\nWHERE total_qty > 0;`],
      wrong: [`WITH ${MADE}, ${STOPPED} SELECT made.machine, ROUND(COALESCE(stopped.stop_min, 0) * 1000 / made.total_qty, 1) AS min_per_1000 FROM made LEFT JOIN stopped ON stopped.machine = made.machine;`, `WITH ${MADE}, ${STOPPED} SELECT made.machine, ROUND(stopped.stop_min * 1000.0 / made.total_qty, 1) AS min_per_1000 FROM made LEFT JOIN stopped ON stopped.machine = made.machine;`, `WITH ${MADE}, ${STOPPED} SELECT m.machine, ROUND(COALESCE(stopped.stop_min, 0) * 1000.0 / NULLIF(made.total_qty, 0), 1) AS min_per_1000 FROM machines m LEFT JOIN made ON made.machine = m.machine LEFT JOIN stopped ON stopped.machine = m.machine;`],
    },
  },
  {
    id: 'sql-12-12', kind: 'code', title: 'Останній ремонт верстата', tables: ['repairs'],
    text: 'Для кожного верстата з repairs виведи один рядок, його найпізніший за started_at ремонт: machine, started_at, cost. Якщо cost порожня, лиши NULL.',
    right: ['SELECT DISTINCT ON (machine) machine, started_at, cost\nFROM repairs\nORDER BY machine, started_at DESC;', 'SELECT machine, started_at, cost\nFROM (\n  SELECT machine, started_at, cost,\n         ROW_NUMBER() OVER (PARTITION BY machine ORDER BY started_at DESC) AS rn\n  FROM repairs\n) t\nWHERE rn = 1;', 'SELECT r.machine, r.started_at, r.cost\nFROM repairs r\nWHERE r.started_at = (\n  SELECT MAX(x.started_at)\n  FROM repairs x\n  WHERE x.machine = r.machine\n);'],
    wrong: ['SELECT DISTINCT ON (machine) machine, started_at, cost FROM repairs ORDER BY machine, started_at;', 'SELECT machine, MAX(started_at) AS started_at, MAX(cost) AS cost FROM repairs GROUP BY machine;', 'SELECT machine, started_at, cost FROM repairs WHERE started_at = (SELECT MAX(started_at) FROM repairs);', 'SELECT DISTINCT machine, started_at, cost FROM repairs ORDER BY machine, started_at DESC;'],
    hints: ['У PostgreSQL DISTINCT ON лишає перший рядок кожної групи. Який саме перший, вирішує ORDER BY.', 'DISTINCT ON (machine) … ORDER BY machine, а далі час за спаданням.'],
    explain: 'Окремі MAX(started_at) і MAX(cost) склали б рядок із різних ремонтів. Тут cost справді належить останньому.',
    tsql: 'SELECT machine, started_at, cost\nFROM (\n  SELECT machine, started_at, cost,\n         ROW_NUMBER() OVER (PARTITION BY machine ORDER BY started_at DESC) AS rn\n  FROM repairs\n) t\nWHERE rn = 1;',
    then: {
      kind: 'line', quote: 'ORDER BY machine, started_at DESC', ask: 'Яку cost отримає M1, якщо прибрати DESC?',
      options: ['240, з найпершого ремонту', '310, бо порядок не впливає', 'NULL'], explain: 'Без DESC першим у групі стоїть найдавніший ремонт, від 12 січня.',
      proof: "SELECT cost = 240 FROM (SELECT DISTINCT ON (machine) machine, cost FROM repairs ORDER BY machine, started_at) t WHERE machine = 'M1'",
    },
  },
  // ---- заняття 4
  {
    id: 'sql-12-13', kind: 'code', title: 'Календар без пропусків', tables: ['production'],
    text: 'Побудуй усі дні від 2026-03-01 до 2026-03-07 включно. Для кожного виведи day (DATE) і total_qty: сума qty за цей день, а якщо записів немає, то 0.',
    right: [`${DAYS}\nSELECT d.day,\n       COALESCE(SUM(p.qty), 0) AS total_qty\nFROM days d\nLEFT JOIN production p ON p.work_date = d.day\nGROUP BY d.day;`, "SELECT d.day::date AS day,\n       COALESCE(SUM(p.qty), 0) AS total_qty\nFROM generate_series(DATE '2026-03-01', DATE '2026-03-07', INTERVAL '1 day') AS d(day)\nLEFT JOIN production p ON p.work_date = d.day::date\nGROUP BY d.day;"],
    wrong: ['SELECT work_date AS day, SUM(qty) AS total_qty FROM production GROUP BY work_date;', `${DAYS.replace('day <', 'day <=')} SELECT d.day, COALESCE(SUM(p.qty), 0) AS total_qty FROM days d LEFT JOIN production p ON p.work_date = d.day GROUP BY d.day;`, `${DAYS} SELECT d.day, COALESCE(SUM(p.qty), 0) AS total_qty FROM days d JOIN production p ON p.work_date = d.day GROUP BY d.day;`, `${DAYS} SELECT d.day, SUM(p.qty) AS total_qty FROM days d LEFT JOIN production p ON p.work_date = d.day GROUP BY d.day;`],
    hints: ['Перший SELECT дає 1 березня, рекурсивний додає один день. Потім приєднай production через LEFT JOIN.', "У рекурсивній частині: SELECT day + 1 FROM days WHERE day < DATE '2026-03-07'."],
    explain: 'Умова day < 7 березня перевіряє попередній день: з 6 березня ще можна зробити 7, а далі рекурсія зупиняється.',
    tsql: "WITH days AS (\n  SELECT CAST('2026-03-01' AS date) AS day\n  UNION ALL\n  SELECT DATEADD(day, 1, day)\n  FROM days\n  WHERE day < '2026-03-07'\n)\nSELECT d.day,\n       COALESCE(SUM(p.qty), 0) AS total_qty\nFROM days d\nLEFT JOIN production p ON p.work_date = d.day\nGROUP BY d.day;",
    then: {
      kind: 'change', title: 'Лише дні без випуску', text: 'Зміни запит: виведи тільки day для днів, коли в production немає жодного запису.',
      explain: 'Сама таблиця production про такі дні не знає, бо рядків там немає. Тому потрібен календар.',
      right: [`${DAYS}\nSELECT d.day\nFROM days d\nLEFT JOIN production p ON p.work_date = d.day\nWHERE p.id IS NULL;`, `${DAYS}\nSELECT d.day\nFROM days d\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM production p\n  WHERE p.work_date = d.day\n);`],
      wrong: [`${DAYS} SELECT d.day FROM days d LEFT JOIN production p ON p.work_date = d.day;`, `${DAYS} SELECT d.day FROM days d JOIN production p ON p.work_date = d.day WHERE p.id IS NULL;`],
    },
  },
  {
    id: 'sql-12-14', kind: 'code', title: 'Хто кому підпорядкований', tables: ['operators'],
    text: 'Стовпець boss_id містить id керівника. Виведи id, name і level: людина без керівника має level 1, її прямі підлеглі 2, підлеглі тих 3 і так далі.',
    right: ['WITH RECURSIVE org AS (\n  SELECT id, name, 1 AS level\n  FROM operators\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT e.id, e.name, o.level + 1\n  FROM operators e\n  JOIN org o ON e.boss_id = o.id\n)\nSELECT id, name, level\nFROM org;'],
    wrong: ['WITH RECURSIVE org AS (SELECT id, name, 1 AS level FROM operators WHERE boss_id IS NULL UNION ALL SELECT e.id, e.name, o.level + 1 FROM operators e JOIN org o ON e.id = o.id WHERE o.level < 3) SELECT id, name, level FROM org;', 'SELECT id, name, CASE WHEN boss_id IS NULL THEN 1 ELSE 2 END AS level FROM operators;', 'WITH RECURSIVE org AS (SELECT id, name, 1 AS level FROM operators WHERE boss_id IS NULL UNION ALL SELECT e.id, e.name, o.level FROM operators e JOIN org o ON e.boss_id = o.id) SELECT id, name, level FROM org;', 'WITH RECURSIVE org AS (SELECT id, name, 0 AS level FROM operators WHERE boss_id IS NULL UNION ALL SELECT e.id, e.name, o.level + 1 FROM operators e JOIN org o ON e.boss_id = o.id) SELECT id, name, level FROM org;'],
    hints: ['Початок це рядок без boss_id. Рекурсивна частина шукає тих, чий керівник уже знайдений.', 'JOIN org o ON e.boss_id = o.id, а рівень щоразу o.level + 1.'],
    explain: 'Перший крок знаходить Olena, другий Max та Ira, третій Jonas і Anna. Далі нових рядків немає, і рекурсія закінчується.',
    tsql: 'WITH org AS (\n  SELECT id, name, 1 AS level\n  FROM operators\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT e.id, e.name, o.level + 1\n  FROM operators e\n  JOIN org o ON e.boss_id = o.id\n)\nSELECT id, name, level\nFROM org;',
    then: {
      kind: 'line', quote: 'WHERE boss_id IS NULL', ask: 'Кого покаже запит, якщо тут написати WHERE id = 3?',
      options: ['Ira, Jonas та Anna', 'Тільки Ira', 'Усіх, крім Olena'], explain: 'Обхід починається з Ira і йде вниз до її підлеглих. Так беруть одну гілку ієрархії.',
      proof: "WITH RECURSIVE org AS (SELECT id, name FROM operators WHERE id = 3 UNION ALL SELECT e.id, e.name FROM operators e JOIN org o ON e.boss_id = o.id) SELECT string_agg(name, ',' ORDER BY id) = 'Ira,Jonas,Anna' FROM org",
    },
  },
  {
    id: 'sql-12-15', kind: 'bug', text: 'Потрібні всі працівники від керівника вниз. AI-запит працює, але показує лише Olena. У якому рядку помилка?',
    code: 'WITH RECURSIVE org AS (\n  SELECT id, name, boss_id\n  FROM operators\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT e.id, e.name, e.boss_id\n  FROM operators e\n  JOIN org o ON e.id = o.boss_id\n)\nSELECT id, name\nFROM org;', lines: [8],
    explain: 'Ця умова йде вгору: шукає керівника для Olena, а його немає. Униз веде e.boss_id = o.id.',
  },
  {
    id: 'sql-12-16', kind: 'code', title: 'Деталі на 20 дверей', tables: ['parts'],
    text: 'Таблиця parts описує склад виробу Door: qty це кількість деталі на одну штуку того, у що вона входить (parent_id). Порахуй, скільки чого потрібно на 20 Door. Виведи name і total_qty. Однакові назви склади разом, сам Door не показуй.',
    right: [`${NEED}\nSELECT name, SUM(total_qty) AS total_qty\nFROM need\nWHERE name <> 'Door'\nGROUP BY name;`, "WITH RECURSIVE need AS (\n  SELECT id, name, qty * 20 AS total_qty\n  FROM parts\n  WHERE parent_id = 1\n  UNION ALL\n  SELECT p.id, p.name, n.total_qty * p.qty\n  FROM parts p\n  JOIN need n ON p.parent_id = n.id\n)\nSELECT name, SUM(total_qty) AS total_qty\nFROM need\nGROUP BY name;"],
    wrong: ["SELECT name, SUM(qty) AS total_qty FROM parts WHERE name <> 'Door' GROUP BY name;", `${NEED.replace('n.total_qty * p.qty', 'n.total_qty + p.qty')} SELECT name, SUM(total_qty) AS total_qty FROM need WHERE name <> 'Door' GROUP BY name;`, `${NEED} SELECT name, total_qty FROM need WHERE name <> 'Door';`, `${NEED} SELECT name, SUM(total_qty) AS total_qty FROM need GROUP BY name;`],
    hints: ['Почни з Door і кількості 20. На кожному рівні множ кількість батьківської деталі на qty.', 'У рекурсивній частині: n.total_qty * p.qty. Після рекурсії згрупуй за name.'],
    explain: 'Bolt M8 входить і в Panel (8 штук), і в Lock (4 штуки). На 20 дверей це 160 + 80 = 240.',
    tsql: "WITH need AS (\n  SELECT id, name, 20 AS total_qty\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, n.total_qty * p.qty\n  FROM parts p\n  JOIN need n ON p.parent_id = n.id\n)\nSELECT name, SUM(total_qty) AS total_qty\nFROM need\nWHERE name <> 'Door'\nGROUP BY name;",
    then: {
      kind: 'change', title: 'Лише те, що купуємо', text: 'Зміни запит: залиш тільки деталі, які самі ні з чого не складаються, тобто жодна інша деталь не має їхній id у parent_id.',
      explain: 'Panel і Lock складаються з інших деталей, тому їх у списку немає. NOT EXISTS шукає деталі без складників.',
      right: [`${NEED}\nSELECT n.name, SUM(n.total_qty) AS total_qty\nFROM need n\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM parts c\n  WHERE c.parent_id = n.id\n)\nGROUP BY n.name;`, `${NEED}\nSELECT name, SUM(total_qty) AS total_qty\nFROM need\nWHERE id NOT IN (\n  SELECT parent_id\n  FROM parts\n  WHERE parent_id IS NOT NULL\n)\nGROUP BY name;`],
      wrong: [`${NEED} SELECT name, SUM(total_qty) AS total_qty FROM need WHERE id NOT IN (SELECT parent_id FROM parts) GROUP BY name;`, `${NEED} SELECT n.name, SUM(n.total_qty) AS total_qty FROM need n WHERE EXISTS (SELECT 1 FROM parts c WHERE c.parent_id = n.id) GROUP BY n.name;`],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-12-a1', kind: 'code', title: 'Дорогі матеріали', tables: ['materials'],
    text: 'Виведи id, name і price матеріалів, ціна яких вища за середню ціну всіх матеріалів.',
    right: ['SELECT id, name, price\nFROM materials\nWHERE price > (\n  SELECT AVG(price)\n  FROM materials\n);', 'SELECT id, name, price FROM (SELECT id, name, price, AVG(price) OVER () AS avg_price FROM materials) t WHERE price > avg_price;'],
    wrong: ['SELECT id, name, price FROM materials WHERE price > AVG(price);', 'SELECT id, name, price FROM materials WHERE price < (SELECT AVG(price) FROM materials);', 'SELECT id, name, price FROM materials m WHERE price > (SELECT AVG(price) FROM materials x WHERE x.supplier = m.supplier);', 'SELECT id, name, price FROM materials WHERE price = (SELECT MAX(price) FROM materials);'],
    explain: 'Середня ціна 3.3. Її рахує підзапит, бо агрегат прямо у WHERE заборонено.', tsql: 'same',
  },
  {
    id: 'sql-12-a2', kind: 'code', title: 'Без підлеглих', tables: ['operators'],
    text: 'Стовпець boss_id містить id керівника, у найвищого керівника він порожній. Виведи id і name операторів, які нікому не є керівником.',
    right: ['SELECT o.id, o.name\nFROM operators o\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM operators x\n  WHERE x.boss_id = o.id\n);', 'SELECT id, name\nFROM operators\nWHERE id NOT IN (\n  SELECT boss_id\n  FROM operators\n  WHERE boss_id IS NOT NULL\n);', 'SELECT o.id, o.name\nFROM operators o\nLEFT JOIN operators x ON x.boss_id = o.id\nWHERE x.id IS NULL;'],
    wrong: ['SELECT id, name FROM operators WHERE id NOT IN (SELECT boss_id FROM operators);', 'SELECT id, name FROM operators WHERE boss_id IS NOT NULL;', 'SELECT o.id, o.name FROM operators o WHERE EXISTS (SELECT 1 FROM operators x WHERE x.boss_id = o.id);', 'SELECT o.id, o.name FROM operators o WHERE NOT EXISTS (SELECT 1 FROM operators x WHERE x.id = o.boss_id);'],
    explain: 'У списку boss_id є NULL від Olena, тому простий NOT IN дав би порожній результат. NOT EXISTS цього не боїться.', tsql: 'same',
  },
  {
    id: 'sql-12-a3', kind: 'code', title: 'Ремонти і простої верстата', tables: ['machines', 'repairs', 'stops'],
    text: 'Для кожного з п’яти верстатів у machines виведи machine, repairs_cnt (кількість записів repairs) і stop_min (сума minutes зі stops). Якщо записів немає або minutes порожні, покажи 0.',
    right: ['WITH r AS (\n  SELECT machine, COUNT(*) AS repairs_cnt\n  FROM repairs\n  GROUP BY machine\n), s AS (\n  SELECT machine, SUM(minutes) AS stop_min\n  FROM stops\n  GROUP BY machine\n)\nSELECT m.machine,\n       COALESCE(r.repairs_cnt, 0) AS repairs_cnt,\n       COALESCE(s.stop_min, 0) AS stop_min\nFROM machines m\nLEFT JOIN r ON r.machine = m.machine\nLEFT JOIN s ON s.machine = m.machine;', 'SELECT m.machine,\n       (SELECT COUNT(*) FROM repairs r WHERE r.machine = m.machine) AS repairs_cnt,\n       COALESCE((SELECT SUM(minutes) FROM stops s WHERE s.machine = m.machine), 0) AS stop_min\nFROM machines m;'],
    wrong: ['SELECT m.machine, COUNT(r.id) AS repairs_cnt, COALESCE(SUM(s.minutes), 0) AS stop_min FROM machines m LEFT JOIN repairs r ON r.machine = m.machine LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.machine;', 'SELECT m.machine, COUNT(DISTINCT r.id) AS repairs_cnt, COALESCE(SUM(s.minutes), 0) AS stop_min FROM machines m LEFT JOIN repairs r ON r.machine = m.machine LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.machine;', 'WITH r AS (SELECT machine, COUNT(*) AS repairs_cnt FROM repairs GROUP BY machine), s AS (SELECT machine, SUM(minutes) AS stop_min FROM stops GROUP BY machine) SELECT r.machine, r.repairs_cnt, COALESCE(s.stop_min, 0) AS stop_min FROM r JOIN s ON s.machine = r.machine;'],
    explain: 'Кожну таблицю спершу згорнуто до рядка на верстат. Пряме з’єднання дало б M1 6 ремонтів замість 2.', tsql: 'same',
  },
  {
    id: 'sql-12-a4', kind: 'code', title: 'Рівні складу виробу', tables: ['parts'],
    text: 'У parts стовпець parent_id вказує, у що входить деталь. Виведи id, name і level: Door без parent_id має level 1, те, що входить прямо в нього, 2, а складники тих деталей 3.',
    right: ['WITH RECURSIVE tree AS (\n  SELECT id, name, 1 AS level\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, t.level + 1\n  FROM parts p\n  JOIN tree t ON p.parent_id = t.id\n)\nSELECT id, name, level\nFROM tree;'],
    wrong: ['WITH RECURSIVE tree AS (SELECT id, name, parent_id, 1 AS level FROM parts WHERE parent_id IS NULL UNION ALL SELECT p.id, p.name, p.parent_id, t.level + 1 FROM parts p JOIN tree t ON p.id = t.parent_id) SELECT id, name, level FROM tree;', 'WITH RECURSIVE tree AS (SELECT id, name, 1 AS level FROM parts WHERE parent_id IS NULL UNION ALL SELECT p.id, p.name, t.level FROM parts p JOIN tree t ON p.parent_id = t.id) SELECT id, name, level FROM tree;', 'SELECT id, name, COALESCE(parent_id, 0) + 1 AS level FROM parts;'],
    explain: 'Рекурсивна частина приєднує деталі до вже знайдених і додає 1 до рівня.', tsql: 'WITH tree AS (\n  SELECT id, name, 1 AS level\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, t.level + 1\n  FROM parts p\n  JOIN tree t ON p.parent_id = t.id\n)\nSELECT id, name, level\nFROM tree;',
  },
  {
    id: 'sql-12-a5', kind: 'choice', title: 'На що дивиться EXISTS', text: 'Підзапит повертає один рядок, і в ньому лише NULL. Що поверне вираз?', code: 'SELECT EXISTS (SELECT NULL);',
    options: ['true', 'false', 'NULL', 'Помилку'], proof: { code: "SELECT CASE WHEN EXISTS (SELECT NULL) THEN 'true' ELSE 'false' END" },
    explain: 'EXISTS питає лише, чи є хоча б один рядок. Значення в ньому неважливі, тому в підзапиті зазвичай пишуть SELECT 1.',
  },
  {
    id: 'sql-12-a6', kind: 'bug', title: 'Два кроки поспіль', text: 'Запит має знайти верстат із найбільшим випуском. База відповіла: syntax error at or near "best". Який рядок треба виправити?',
    code: 'WITH made AS (\n  SELECT machine, SUM(qty) AS total_qty\n  FROM production\n  GROUP BY machine\n)\nbest AS (\n  SELECT MAX(total_qty) AS top_qty\n  FROM made\n)\nSELECT made.machine, made.total_qty\nFROM made\nJOIN best ON best.top_qty = made.total_qty;', lines: [5, 6], proof: { tables: ['production'], code: '' },
    explain: 'Між двома CTE потрібна кома: ), best AS (. Слово WITH пишуть лише один раз.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-12-b1', kind: 'code', title: 'Великі замовлення', tables: ['work_orders'],
    text: 'Виведи id, product і qty замовлень, у яких qty більший за середній qty усіх замовлень у work_orders.',
    right: ['SELECT id, product, qty\nFROM work_orders\nWHERE qty > (\n  SELECT AVG(qty)\n  FROM work_orders\n);', 'SELECT id, product, qty FROM (SELECT id, product, qty, AVG(qty) OVER () AS avg_qty FROM work_orders) t WHERE qty > avg_qty;'],
    wrong: ['SELECT id, product, qty FROM work_orders WHERE qty > AVG(qty);', 'SELECT id, product, qty FROM work_orders WHERE qty < (SELECT AVG(qty) FROM work_orders);', 'SELECT id, product, qty FROM work_orders w WHERE qty > (SELECT AVG(qty) FROM work_orders x WHERE x.product = w.product);', 'SELECT id, product, qty FROM work_orders WHERE qty = (SELECT MAX(qty) FROM work_orders);'],
    explain: 'Середнє семи замовлень приблизно 42.86. Підзапит рахує його один раз, і з ним порівнюється кожне замовлення.', tsql: 'SELECT id, product, qty\nFROM work_orders\nWHERE qty > (\n  SELECT AVG(qty * 1.0)\n  FROM work_orders\n);',
  },
  {
    id: 'sql-12-b2', kind: 'code', title: 'Деталі без складників', tables: ['parts'],
    text: 'У parts стовпець parent_id вказує, у що входить деталь, у Door він порожній. Виведи id і name деталей, у які нічого не входить, тобто їхнього id немає в жодному parent_id.',
    right: ['SELECT p.id, p.name\nFROM parts p\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM parts c\n  WHERE c.parent_id = p.id\n);', 'SELECT id, name\nFROM parts\nWHERE id NOT IN (\n  SELECT parent_id\n  FROM parts\n  WHERE parent_id IS NOT NULL\n);', 'SELECT p.id, p.name\nFROM parts p\nLEFT JOIN parts c ON c.parent_id = p.id\nWHERE c.id IS NULL;'],
    wrong: ['SELECT id, name FROM parts WHERE id NOT IN (SELECT parent_id FROM parts);', 'SELECT id, name FROM parts WHERE parent_id IS NOT NULL;', 'SELECT p.id, p.name FROM parts p WHERE EXISTS (SELECT 1 FROM parts c WHERE c.parent_id = p.id);', 'SELECT p.id, p.name FROM parts p WHERE NOT EXISTS (SELECT 1 FROM parts c WHERE c.id = p.parent_id);'],
    explain: 'Порожній parent_id у Door робить простий NOT IN марним: він не поверне нічого. NOT EXISTS перевіряє лише, чи є складники.', tsql: 'same',
  },
  {
    id: 'sql-12-b3', kind: 'code', title: 'Години і ціна ремонтів', tables: ['machines', 'shifts', 'repairs'],
    text: 'Для кожного з п’яти верстатів у machines виведи machine, total_hours (сума hours зі shifts) і repair_cost (сума cost з repairs). Якщо записів немає, покажи 0.',
    right: ['WITH h AS (\n  SELECT machine, SUM(hours) AS total_hours\n  FROM shifts\n  GROUP BY machine\n), r AS (\n  SELECT machine, SUM(cost) AS repair_cost\n  FROM repairs\n  GROUP BY machine\n)\nSELECT m.machine,\n       COALESCE(h.total_hours, 0) AS total_hours,\n       COALESCE(r.repair_cost, 0) AS repair_cost\nFROM machines m\nLEFT JOIN h ON h.machine = m.machine\nLEFT JOIN r ON r.machine = m.machine;', 'SELECT m.machine,\n       COALESCE((SELECT SUM(hours) FROM shifts s WHERE s.machine = m.machine), 0) AS total_hours,\n       COALESCE((SELECT SUM(cost) FROM repairs r WHERE r.machine = m.machine), 0) AS repair_cost\nFROM machines m;'],
    wrong: ['SELECT m.machine, COALESCE(SUM(s.hours), 0) AS total_hours, COALESCE(SUM(r.cost), 0) AS repair_cost FROM machines m LEFT JOIN shifts s ON s.machine = m.machine LEFT JOIN repairs r ON r.machine = m.machine GROUP BY m.machine;', 'SELECT m.machine, COALESCE(SUM(DISTINCT s.hours), 0) AS total_hours, COALESCE(SUM(DISTINCT r.cost), 0) AS repair_cost FROM machines m LEFT JOIN shifts s ON s.machine = m.machine LEFT JOIN repairs r ON r.machine = m.machine GROUP BY m.machine;', 'WITH h AS (SELECT machine, SUM(hours) AS total_hours FROM shifts GROUP BY machine), r AS (SELECT machine, SUM(cost) AS repair_cost FROM repairs GROUP BY machine) SELECT h.machine, h.total_hours, COALESCE(r.repair_cost, 0) AS repair_cost FROM h LEFT JOIN r ON r.machine = h.machine;'],
    explain: 'M1 має 3 зміни і 2 ремонти. Пряме з’єднання дало б 6 рядків, тож години подвоїлися б, а ціна потроїлася. Окремі суми цього уникають.', tsql: 'same',
  },
  {
    id: 'sql-12-b4', kind: 'code', title: 'Склад трьох дверей', tables: ['parts'],
    text: 'У parts стовпець qty це кількість деталі на одну штуку того, у що вона входить (parent_id). Порахуй потребу на 3 Door. Виведи id, name і total_qty для кожного рядка parts окремо, разом із самим Door (для нього 3).',
    right: ['WITH RECURSIVE need AS (\n  SELECT id, name, 3 AS total_qty\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, n.total_qty * p.qty\n  FROM parts p\n  JOIN need n ON p.parent_id = n.id\n)\nSELECT id, name, total_qty\nFROM need;'],
    wrong: ['SELECT id, name, qty AS total_qty FROM parts;', 'WITH RECURSIVE need AS (SELECT id, name, 3 AS total_qty FROM parts WHERE parent_id IS NULL UNION ALL SELECT p.id, p.name, n.total_qty + p.qty FROM parts p JOIN need n ON p.parent_id = n.id) SELECT id, name, total_qty FROM need;', 'WITH RECURSIVE need AS (SELECT id, name, 3 AS total_qty FROM parts WHERE parent_id IS NULL UNION ALL SELECT p.id, p.name, p.qty FROM parts p JOIN need n ON p.parent_id = n.id) SELECT id, name, total_qty FROM need;', 'WITH RECURSIVE need AS (SELECT id, name, qty AS total_qty FROM parts WHERE parent_id IS NULL UNION ALL SELECT p.id, p.name, n.total_qty * p.qty FROM parts p JOIN need n ON p.parent_id = n.id) SELECT id, name, total_qty FROM need;'],
    explain: 'Кількість передається вниз множенням: 3 двері, 3 Panel, 3 × 8 = 24 болти в них.', tsql: 'WITH need AS (\n  SELECT id, name, 3 AS total_qty\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, n.total_qty * p.qty\n  FROM parts p\n  JOIN need n ON p.parent_id = n.id\n)\nSELECT id, name, total_qty\nFROM need;',
  },
  {
    id: 'sql-12-b5', kind: 'choice', title: 'Який рядок лишиться', text: 'У work_orders на Panel є замовлення 104 з qty 35 і 107 з qty 40. Яке id запит покаже для Panel?',
    code: 'SELECT DISTINCT ON (product) product, id\nFROM work_orders\nORDER BY product, qty DESC;', options: ['107', '104', 'Обидва', 'Випадкове з двох'],
    proof: { tables: ['work_orders'], code: "SELECT id FROM (SELECT DISTINCT ON (product) product, id FROM work_orders ORDER BY product, qty DESC) t WHERE product = 'Panel'" },
    explain: 'DISTINCT ON лишає перший рядок групи, а qty DESC ставить першим найбільше замовлення.',
  },
  {
    id: 'sql-12-b6', kind: 'bug', title: 'Середнє не того верстата', text: 'Потрібні записи, де qty більший за середній qty того самого верстата. Запит працює, але порівнює із середнім усієї таблиці. Де помилка?',
    code: 'SELECT p.id, p.machine, p.qty\nFROM production p\nWHERE p.qty > (\n  SELECT AVG(x.qty)\n  FROM production x\n  WHERE x.machine = x.machine\n);', lines: [6],
    explain: 'Умова порівнює рядок x із самим собою і нічого не відсіює. Потрібен зв’язок із зовнішнім рядком: x.machine = p.machine.',
  },
]

export const gaps: Record<string, string[][]> = {
  s004: [['RANK', 'GROUP BY', '<='], ['ROW_NUMBER', 'PARTITION BY', '>']],
  s120: [['IN', '1'], ['HAVING', '1']],
  s122: [['SELECT', 'AS', 'AVG'], ['WITH', 'AS', 'COUNT']],
  s018: [['LEAD', 'SUM'], ['LAG', 'MAX']],
  s005: [['DISTINCT', 'DESC'], ['DISTINCT ON', 'ASC']],
  s123: [['UNION ALL', 'nums', '>'], ['JOIN', 'n', '<']],
  s016: [['ORDERED', 'IS NULL', 'UNION ALL', 'manager_id'], ['RECURSIVE', '= NULL', 'UNION ALL', 'employee_id']],
}

export const topic: Topic = {
  id: 'sql-12', name: 'Підзапити та CTE', sub: 'Розкласти складне питання на прості кроки.', video: '12:40:34',
  can: ['порівняти рядок із середнім або найкращим', 'знайти те, чого немає в іншій таблиці', 'записати довгий запит кроками через WITH', 'обійти ієрархію і склад виробу'],
  atWork: 'Випуск, простої і ремонти лежать у різних таблицях. CTE рахують кожне окремо, а останній крок складає звіт. Рекурсія показує, скільки деталей потрібно на замовлення.',
  lessons: [
    {
      id: 'sql-12-1', title: 'Підзапит: одне значення або таблиця', file: '12_subqueries.sql', video: '12:58:04',
      tasks: ['s118', 'sql-12-01', 'sql-12-02', 'sql-12-03', 's126', 'sql-12-04', 's004'],
      theory: [
        {
          title: 'Одне значення у WHERE', text: 'Підзапит у дужках рахується першим і дає число. З ним порівнюється кожен рядок зовнішнього запиту.', tables: ['materials'],
          code: 'SELECT name, stock\nFROM materials\nWHERE stock > (\n  SELECT AVG(stock)\n  FROM materials\n);', tryIt: 'Запусти окремо лише запит у дужках і подивись на число.', mistake: 'Поставити після > підзапит, який повертає кілька рядків. База зупиниться з помилкою.',
        },
        {
          title: 'Одне значення у SELECT', text: 'Такий підзапит дописує те саме число до кожного рядка. Зручно для порівняння із загальним підсумком.', tables: ['work_orders'],
          code: 'SELECT id, product, qty,\n       (SELECT SUM(qty) FROM work_orders) AS all_qty\nFROM work_orders;', tryIt: 'Порахуй частку замовлення: qty * 100.0, поділений на цей підзапит.', mistake: 'Написати SUM(qty) без підзапиту: база вимагатиме GROUP BY.',
        },
        {
          title: 'Підзапит у FROM', text: 'Результат підзапиту можна читати як таблицю. Так рахують другий крок: середнє від сум або фільтр за готовим стовпцем.', tables: ['stops'],
          code: 'SELECT machine, stop_min\nFROM (\n  SELECT machine, SUM(minutes) AS stop_min\n  FROM stops\n  GROUP BY machine\n) t\nWHERE stop_min > 100;', tryIt: 'Заміни 100 на 50.', mistake: 'Не дати імені виразу всередині. Зовнішній запит звертається до стовпця лише за назвою.',
        },
      ],
    },
    {
      id: 'sql-12-2', title: 'IN, EXISTS і зв’язок із рядком', file: '12_exists.sql', video: '12:58:04',
      tasks: ['sql-12-05', 's027', 'sql-12-06', 's121', 's120', 'sql-12-07', 's119', 'sql-12-08'],
      theory: [
        {
          title: 'IN бере список із підзапиту', text: 'Підзапит дає один стовпець, а IN перевіряє, чи є там значення. NOT IN із хоча б одним NULL у списку не поверне нічого.', tables: ['operators', 'shifts'],
          code: 'SELECT id, name\nFROM operators\nWHERE id NOT IN (\n  SELECT operator_id\n  FROM shifts\n  WHERE operator_id IS NOT NULL\n);', tryIt: 'Прибери умову IS NOT NULL: Anna зникне.', mistake: 'Повірити порожньому результату NOT IN. Спершу перевір, чи немає NULL у підзапиті.',
        },
        {
          title: 'EXISTS питає, чи є рядок', text: 'EXISTS істинний, щойно підзапит знайшов хоча б один рядок. NOT EXISTS шукає тих, для кого нічого не знайшлося, і NULL йому не заважає.', tables: ['machines', 'repairs'],
          code: 'SELECT m.machine, m.name\nFROM machines m\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM repairs r\n  WHERE r.machine = m.machine\n);', tryIt: 'Прибери NOT і порівняй два списки.', mistake: 'Забути умову зв’язку. Тоді відповідь однакова для всіх рядків.',
        },
        {
          title: 'Корельований підзапит', text: 'Він бере значення з рядка зовнішнього запиту, тому рахується ніби окремо для кожного рядка. На великих таблицях це буває повільно.', tables: ['machines', 'stops'],
          code: 'SELECT m.machine,\n       (SELECT COUNT(*)\n        FROM stops s\n        WHERE s.machine = m.machine) AS stops_cnt\nFROM machines m;', tryIt: 'Заміни COUNT(*) на SUM(s.minutes) і знайди, де вийшов NULL.', mistake: 'Не дати таблицям псевдонімів. Назва machine без нього означатиме стовпець внутрішньої таблиці.',
        },
      ],
    },
    {
      id: 'sql-12-3', title: 'WITH: запит кроками', file: '12_cte.sql', video: '14:18:08',
      tasks: ['s124', 's122', 's127', 'sql-12-09', 'sql-12-10', 'sql-12-11', 's018', 's005', 'sql-12-12'],
      theory: [
        {
          title: 'CTE дає ім’я проміжному результату', text: 'Крок описують після WITH, а далі читають як таблицю. До нього можна звернутися кілька разів, але лише в цьому самому запиті.', tables: ['work_orders'],
          code: 'WITH totals AS (\n  SELECT product, SUM(qty) AS total_qty\n  FROM work_orders\n  GROUP BY product\n)\nSELECT product, total_qty\nFROM totals\nWHERE total_qty = (SELECT MAX(total_qty) FROM totals);', tryIt: 'Заміни MAX на MIN і порівняй вироби.', mistake: 'Шукати CTE в наступному запиті: після крапки з комою його вже немає.',
        },
        {
          title: 'Кілька кроків через кому', text: 'WITH пишуть один раз, кроки розділяють комою. Кожен крок бачить попередні, тому довгий розрахунок читається згори вниз.', tables: ['production', 'shifts'],
          code: 'WITH made AS (\n  SELECT machine, SUM(qty) AS qty\n  FROM production\n  GROUP BY machine\n), worked AS (\n  SELECT machine, SUM(hours) AS hours\n  FROM shifts\n  GROUP BY machine\n), report AS (\n  SELECT made.machine, made.qty, worked.hours\n  FROM made\n  JOIN worked ON worked.machine = made.machine\n)\nSELECT machine, ROUND(qty / hours, 2) AS per_hour\nFROM report;', tryIt: 'Заміни останній запит на SELECT * FROM worked: так перевіряють окремий крок.', mistake: 'З’єднати дві детальні таблиці до сум. Рядки помножаться, і суми будуть завеликі.',
        },
        {
          title: 'DISTINCT ON: один рядок на групу', text: 'PostgreSQL лишає перший рядок для кожного значення в дужках. ORDER BY починається з того самого стовпця, а далі вирішує, хто перший.', tables: ['production'],
          code: 'SELECT DISTINCT ON (machine) machine, work_date, qty\nFROM production\nORDER BY machine, work_date DESC;', tryIt: 'Прибери DESC: замість останнього дня буде перший.', mistake: 'Покладатися на нього в іншій базі. У SQL Server те саме роблять через ROW_NUMBER.',
        },
      ],
    },
    {
      id: 'sql-12-4', title: 'Рекурсія: дні, люди, деталі', file: '12_recursive.sql', video: '14:18:08',
      tasks: ['s123', 'sql-12-13', 's016', 'sql-12-14', 'sql-12-15', 's125', 'sql-12-16'],
      theory: [
        {
          title: 'Початок, крок і зупинка', text: 'Перший SELECT дає початкові рядки, другий бере щойно знайдені й додає наступні. Коли нових рядків немає, рекурсія закінчується.', tables: [],
          code: 'WITH RECURSIVE nums AS (\n  SELECT 1 AS n\n  UNION ALL\n  SELECT n + 1\n  FROM nums\n  WHERE n < 5\n)\nSELECT n\nFROM nums;', tryIt: 'Заміни n + 1 на n * 2 і передбач результат до запуску.', mistake: 'Забути умову зупинки. Запит працюватиме, доки його не перервуть.',
        },
        {
          title: 'Ієрархія людей', text: 'Почни з того, у кого немає керівника. Кожен крок приєднує тих, чий boss_id уже знайдено.', tables: ['operators'],
          code: 'WITH RECURSIVE org AS (\n  SELECT id, name AS path\n  FROM operators\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT e.id, o.path || \' > \' || e.name\n  FROM operators e\n  JOIN org o ON e.boss_id = o.id\n)\nSELECT id, path\nFROM org;', tryIt: 'Заміни умову початку на id = 3: лишиться одна гілка.', mistake: 'Переплутати боки в JOIN: e.id = o.boss_id веде вгору, до керівників.',
        },
        {
          title: 'Склад виробу', text: 'Кількість на кожному рівні множать на кількість рівнем вище. Та сама деталь може входити в різні вузли, тому наприкінці суми групують.', tables: ['parts'],
          code: "WITH RECURSIVE need AS (\n  SELECT id, name, 1 AS total_qty\n  FROM parts\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT p.id, p.name, n.total_qty * p.qty\n  FROM parts p\n  JOIN need n ON p.parent_id = n.id\n)\nSELECT name, SUM(total_qty) AS total_qty\nFROM need\nGROUP BY name;", tryIt: 'Заміни 1 на 10: це потреба на десять дверей.', mistake: 'Додавати кількості замість множення або забути GROUP BY для деталі, що трапляється двічі.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-12-${s}${n}`)),
  weak: {
    'sql-12-a1': 1, 'sql-12-a2': 2, 'sql-12-a3': 3, 'sql-12-a4': 4, 'sql-12-a5': 2, 'sql-12-a6': 3,
    'sql-12-b1': 1, 'sql-12-b2': 2, 'sql-12-b3': 3, 'sql-12-b4': 4, 'sql-12-b5': 3, 'sql-12-b6': 2,
  },
}
