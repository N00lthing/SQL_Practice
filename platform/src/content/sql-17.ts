import type { Task, Topic } from './types'

const LAST_STOP = 'SELECT stopped_on, minutes\n  FROM stops\n  WHERE stops.machine = m.machine\n  ORDER BY stopped_on DESC\n  LIMIT 1'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-17-01', kind: 'choice', text: 'У скрипті SQL Server стоїть: FROM dbo.[work_orders]. Що означають dbo і квадратні дужки?',
    options: ['dbo це схема, а дужки беруть назву в лапки', 'dbo це база даних, а дужки позначають масив', 'dbo це власник сервера, а дужки роблять назву тимчасовою', 'dbo це псевдонім таблиці, а дужки обов’язкові'],
    explain: 'dbo є звичайною схемою в SQL Server, як public у PostgreSQL. Замість [назва] PostgreSQL пише "назва", а прості назви лапок не потребують.',
  },
  {
    id: 'sql-17-02', kind: 'code', title: 'TOP, дужки й ISNULL', tables: ['materials'], ordered: true, translate: true,
    text: 'У редакторі запит для SQL Server: три найдорожчі матеріали. Перепиши його для PostgreSQL. Стовпці name і supplier, порядок від найдорожчого.',
    right: ["SELECT name, COALESCE(supplier, 'unknown') AS supplier\nFROM materials\nORDER BY price DESC\nLIMIT 3;", "SELECT name, COALESCE(supplier, 'unknown') AS supplier\nFROM materials\nORDER BY price DESC\nFETCH FIRST 3 ROWS ONLY;"],
    wrong: ["SELECT name, ISNULL(supplier, 'unknown') AS supplier FROM materials ORDER BY price DESC LIMIT 3;", 'SELECT name, supplier FROM materials ORDER BY price DESC LIMIT 3;', "SELECT name, COALESCE(supplier, 'unknown') AS supplier FROM dbo.materials ORDER BY price DESC LIMIT 3;", "SELECT name, COALESCE(supplier, 'unknown') AS supplier FROM materials ORDER BY price LIMIT 3;"],
    hints: ['Чотири речі тут лише з SQL Server: TOP, квадратні дужки, ISNULL і dbo.', 'ISNULL стає COALESCE, а TOP 3 стає LIMIT 3 наприкінці запиту.'],
    explain: 'COALESCE працює в обох базах, тому його варто писати завжди. LIMIT є лише в PostgreSQL, TOP лише в SQL Server.',
    tsql: "SELECT TOP 3 [name], ISNULL(supplier, 'unknown') AS supplier\nFROM dbo.materials\nORDER BY price DESC;",
    then: {
      kind: 'change', title: 'Тепер два найдешевші', text: 'Зміни запит: два найдешевші матеріали, від найдешевшого. Стовпці ті самі.', explain: 'Змінилися напрям сортування і число в LIMIT.',
      right: ["SELECT name, COALESCE(supplier, 'unknown') AS supplier\nFROM materials\nORDER BY price\nLIMIT 2;"], wrong: ["SELECT name, COALESCE(supplier, 'unknown') AS supplier FROM materials ORDER BY price DESC LIMIT 2;"],
    },
  },
  {
    id: 'sql-17-03', kind: 'fill', text: 'У SQL Server було: SELECT name, LEN(name) AS chars, CAST(GETDATE() AS date) AS today. Допиши те саме для PostgreSQL.',
    code: 'SELECT name,\n       [[LENGTH|CHAR_LENGTH|CHARACTER_LENGTH]](name) AS chars,\n       [[CURRENT_DATE]] AS today\nFROM materials;',
    explain: 'LEN не рахує пробілів наприкінці, а LENGTH рахує. Тому числа можуть не збігтися, якщо в тексті є зайві пробіли.',
  },
  {
    id: 'sql-17-04', kind: 'code', title: 'Де стоять порожні значення', tables: ['work_orders'], ordered: true, translate: true,
    text: 'Цей запит працює в обох базах, але порядок різний: SQL Server ставить порожні due першими. Зміни запит так, щоб PostgreSQL дав порядок SQL Server.',
    right: ['SELECT id, product, due\nFROM work_orders\nORDER BY due NULLS FIRST, id;', 'SELECT id, product, due\nFROM work_orders\nORDER BY due IS NOT NULL, due, id;'],
    wrong: ['SELECT id, product, due FROM work_orders ORDER BY due NULLS LAST, id;', 'SELECT id, product, due FROM work_orders ORDER BY due DESC, id;'],
    hints: ['PostgreSQL вважає NULL найбільшим значенням, SQL Server найменшим.', 'Після назви стовпця в ORDER BY можна дописати NULLS FIRST.'],
    explain: 'Помилки не було, відрізнявся лише порядок. Разом із LIMIT або TOP це вже інші рядки у звіті.',
    tsql: 'SELECT id, product, due\nFROM work_orders\nORDER BY due, id;',
    then: {
      kind: 'line', quote: 'ORDER BY due', ask: 'А якщо сортувати за due DESC? Що дописати в PostgreSQL, щоб порядок був як у SQL Server?',
      options: ['NULLS LAST', 'NULLS FIRST', 'Нічого, порядок уже однаковий'], explain: 'За DESC PostgreSQL ставить NULL першим, а SQL Server останнім. NULLS LAST це вирівнює.',
      proof: 'SELECT (SELECT due FROM work_orders ORDER BY due DESC LIMIT 1) IS NULL AND (SELECT due FROM work_orders ORDER BY due DESC NULLS LAST LIMIT 1) IS NOT NULL',
    },
  },
  {
    id: 'sql-17-05', kind: 'choice', text: 'scrap має тип int, у M3 два значення: 9 і 8. PostgreSQL для AVG(scrap) показує 8.5. Що покаже SQL Server?',
    options: ['8', '8.5', '9', 'Помилку типу'],
    explain: 'AVG від цілих чисел у SQL Server теж ціле, дробова частина відкидається. Пиши AVG(scrap * 1.0) або CAST(scrap AS DECIMAL(10, 2)).',
  },
  {
    id: 'sql-17-06', kind: 'code', title: 'Тривалість і німецька дата', tables: ['repairs'], translate: true,
    text: 'Перепиши для PostgreSQL. Стовпці: id, minutes (уся тривалість ремонту у хвилинах) і day у вигляді 12.01.2026. Незавершений ремонт не показуй.',
    right: ["SELECT id,\n       EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes,\n       TO_CHAR(started_at, 'DD.MM.YYYY') AS day\nFROM repairs\nWHERE ended_at IS NOT NULL;"],
    wrong: ["SELECT id, EXTRACT(MINUTE FROM ended_at - started_at) AS minutes, TO_CHAR(started_at, 'DD.MM.YYYY') AS day FROM repairs WHERE ended_at IS NOT NULL;", 'SELECT id, EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes, started_at::date AS day FROM repairs WHERE ended_at IS NOT NULL;', "SELECT id, EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes, TO_CHAR(started_at, 'DD.MM.YYYY') AS day FROM repairs;"],
    hints: ['Різниця двох timestamp у PostgreSQL є інтервалом. EPOCH перетворює його на секунди.', 'Секунди поділи на 60. Стиль 104 у CONVERT це формат DD.MM.YYYY для TO_CHAR.'],
    explain: 'EXTRACT(MINUTE ...) бере лише залишок хвилин: для 3 год 30 хв це 30, а не 210. EPOCH дає всю тривалість.',
    tsql: 'SELECT id,\n       DATEDIFF(minute, started_at, ended_at) AS minutes,\n       CONVERT(varchar(10), started_at, 104) AS day\nFROM dbo.repairs\nWHERE ended_at IS NOT NULL;',
    then: {
      kind: 'change', title: 'Години замість хвилин', text: 'Зміни запит: замість minutes стовпець hours, округлений до одного знака. Решта та сама.',
      explain: 'У годині 3600 секунд. DATEDIFF(hour, ...) у SQL Server дав би цілі числа, бо рахує переходи через початок години.',
      right: ["SELECT id,\n       ROUND(EXTRACT(EPOCH FROM ended_at - started_at) / 3600, 1) AS hours,\n       TO_CHAR(started_at, 'DD.MM.YYYY') AS day\nFROM repairs\nWHERE ended_at IS NOT NULL;"],
      wrong: ["SELECT id, EXTRACT(HOUR FROM ended_at - started_at) AS hours, TO_CHAR(started_at, 'DD.MM.YYYY') AS day FROM repairs WHERE ended_at IS NOT NULL;"],
    },
  },
  {
    id: 'sql-17-07', kind: 'bug', text: 'Запит перенесли з SQL Server, і PostgreSQL його не виконує. У якому рядку помилка?',
    code: "SELECT id,\n       product + ' ' + status AS label\nFROM work_orders\nORDER BY id;", lines: [2], proof: { tables: ['work_orders'], code: '' },
    explain: 'У PostgreSQL + лише для чисел і дат, а текст з’єднує ||. Функція CONCAT працює в обох базах.',
  },
  {
    id: 'sql-17-08', kind: 'code', title: 'Великі й малі літери', tables: ['events'], translate: true,
    text: 'У SQL Server за звичайних налаштувань цей запит знаходить і E101, і e101. PostgreSQL розрізняє регістр. Зроби так, щоб він теж знайшов усі коди на E1 у будь-якому регістрі.',
    right: ["SELECT id, machine, code\nFROM events\nWHERE code ILIKE 'E1%';", "SELECT id, machine, code\nFROM events\nWHERE UPPER(code) LIKE 'E1%';"],
    wrong: ["SELECT id, machine, code FROM events WHERE code LIKE 'e1%';", "SELECT id, machine, code FROM events WHERE LOWER(code) LIKE 'E1%';", "SELECT id, machine, code FROM events WHERE code ILIKE 'E%';"],
    hints: ['Код записано по-різному: E101 і e101.', 'У PostgreSQL є ILIKE. Інший шлях: спершу зробити код великими літерами через UPPER.'],
    explain: 'Чи важить регістр, у SQL Server вирішує collation, тобто правило порівняння тексту. Зазвичай воно регістру не розрізняє.',
    tsql: "SELECT id, machine, code\nFROM dbo.events\nWHERE code LIKE 'E1%';",
    then: {
      kind: 'change', title: 'Лише код E101', text: 'Зміни запит: тільки події з кодом E101, у будь-якому регістрі.', explain: 'E117 більше не підходить. UPPER з обох боків порівняння однаково працює в обох базах.',
      right: ["SELECT id, machine, code\nFROM events\nWHERE UPPER(code) = 'E101';", "SELECT id, machine, code FROM events WHERE code ILIKE 'E101';"], wrong: ["SELECT id, machine, code FROM events WHERE code = 'E101';"],
    },
  },
  // ---- заняття 2
  {
    id: 'sql-17-09', kind: 'choice', text: 'У SQL Server стовпець описано так: id INT IDENTITY(1, 1). Як записати це в PostgreSQL?',
    options: ['id INT GENERATED ALWAYS AS IDENTITY', 'id INT AUTO_INCREMENT', 'id INT DEFAULT 1', 'id INT UNIQUE'],
    proof: { code: "CREATE TABLE t (id INT GENERATED ALWAYS AS IDENTITY, x INT); INSERT INTO t (x) VALUES (7), (8); SELECT CASE WHEN MAX(id) = 2 THEN 'id INT GENERATED ALWAYS AS IDENTITY' END FROM t;" },
    explain: 'Обидва записи самі дають номери 1, 2, 3. AUTO_INCREMENT належить MySQL.',
  },
  {
    id: 'sql-17-10', kind: 'code', title: 'BIT і boolean', tables: ['dim_machine'], translate: true,
    text: 'Перепиши для PostgreSQL. Тут is_current має тип boolean, а в SQL Server це був BIT зі значеннями 0 і 1.',
    right: ["SELECT machine,\n       CASE WHEN is_current THEN 'now' ELSE 'before' END AS state\nFROM dim_machine\nWHERE line = 'L1';"],
    wrong: ["SELECT machine, CASE WHEN is_current = 1 THEN 'now' ELSE 'before' END AS state FROM dim_machine WHERE line = 'L1';", "SELECT machine, CASE WHEN is_current THEN 'before' ELSE 'now' END AS state FROM dim_machine WHERE line = 'L1';", "SELECT machine, CASE WHEN is_current THEN 'now' ELSE 'before' END AS state FROM dim_machine;"],
    hints: ['Стовпець boolean уже є умовою, порівнювати його з 1 не треба.', 'IIF(умова, a, b) стає CASE WHEN умова THEN a ELSE b END.'],
    explain: 'CASE працює в обох базах. Відрізняється лише умова: is_current = 1 для BIT, просто is_current для boolean.',
    tsql: "SELECT machine,\n       IIF(is_current = 1, 'now', 'before') AS state\nFROM dbo.dim_machine\nWHERE line = 'L1';",
    then: {
      kind: 'change', title: 'Лише чинні записи', text: 'Зміни запит: machine і line для всіх рядків, де is_current істинне.', explain: 'M3 тепер на лінії L2. Умова WHERE is_current читається як звичайне речення.',
      right: ['SELECT machine, line\nFROM dim_machine\nWHERE is_current;'], wrong: ['SELECT machine, line FROM dim_machine;', 'SELECT machine, line FROM dim_machine WHERE NOT is_current;'],
    },
  },
  {
    id: 'sql-17-11', kind: 'code', title: 'UPDATE разом із JOIN', tables: ['work_orders', 'new_orders'], translate: true, probe: 'SELECT id, qty, due FROM work_orders ORDER BY id',
    text: 'Перепиши для PostgreSQL: замовлення, які є в new_orders, отримують звідти qty і due. Інші рядки не змінюються.',
    right: ['UPDATE work_orders AS w\nSET qty = n.qty,\n    due = n.due\nFROM new_orders AS n\nWHERE n.id = w.id;'],
    wrong: ['UPDATE work_orders SET qty = n.qty, due = n.due FROM work_orders AS w JOIN new_orders AS n ON n.id = w.id;', 'UPDATE work_orders AS w SET qty = n.qty, due = n.due FROM new_orders AS n;', 'UPDATE work_orders AS w SET qty = n.qty FROM new_orders AS n WHERE n.id = w.id;'],
    hints: ['У PostgreSQL після UPDATE стоїть сама таблиця, а у FROM лише друга.', 'Умову з ON перенеси у WHERE: n.id = w.id.'],
    explain: 'Якщо лишити work_orders ще й у FROM, PostgreSQL вважає її другою копією і змінює всі рядки. Помилки при цьому не буде.',
    tsql: 'UPDATE w\nSET qty = n.qty,\n    due = n.due\nFROM dbo.work_orders AS w\nJOIN dbo.new_orders AS n ON n.id = w.id;',
    then: {
      kind: 'line', quote: 'WHERE n.id = w.id', ask: 'Що станеться без цього рядка?',
      options: ['Зміняться всі замовлення', 'Не зміниться жодне замовлення', 'База покаже помилку'], explain: 'Кожне замовлення з’єднається з якимось рядком new_orders і візьме звідти чуже число.',
      proof: 'UPDATE work_orders AS w SET qty = n.qty FROM new_orders AS n; SELECT COUNT(*) FILTER (WHERE qty IN (90, 30) OR qty IS NULL) = COUNT(*) FROM work_orders',
    },
  },
  {
    id: 'sql-17-12', kind: 'fill', text: 'У SQL Server новий номер повертав OUTPUT inserted.id. Допиши те саме для PostgreSQL.',
    code: "INSERT INTO archive_orders (id, product, qty)\nVALUES (97, 'Door', 10)\n[[RETURNING]] id;",
    explain: 'OUTPUT стоїть перед VALUES, а RETURNING наприкінці. Обидва працюють і з UPDATE та DELETE.',
  },
  {
    id: 'sql-17-13', kind: 'code', title: 'Тимчасова таблиця', tables: ['stops'], translate: true,
    text: 'Перепиши обидва запити для PostgreSQL. Останній має повернути machine і minutes, де сума простою більша за 50.',
    right: ['CREATE TEMP TABLE stops_sum AS\nSELECT machine, SUM(minutes) AS minutes\nFROM stops\nGROUP BY machine;\n\nSELECT machine, minutes\nFROM stops_sum\nWHERE minutes > 50;', 'WITH stops_sum AS (\n  SELECT machine, SUM(minutes) AS minutes\n  FROM stops\n  GROUP BY machine\n)\nSELECT machine, minutes\nFROM stops_sum\nWHERE minutes > 50;'],
    wrong: ['CREATE TEMP TABLE stops_sum AS SELECT machine, minutes FROM stops; SELECT machine, minutes FROM stops_sum WHERE minutes > 50;', 'CREATE TEMP TABLE stops_sum AS SELECT machine, SUM(minutes) AS minutes FROM stops GROUP BY machine; SELECT machine, minutes FROM stops_sum;'],
    hints: ['Знак # на початку назви означає тимчасову таблицю. PostgreSQL каже це словом TEMP.', 'CREATE TEMP TABLE stops_sum AS, далі звичайний SELECT із GROUP BY, потім другий запит.'],
    explain: 'Обидві таблиці зникають, коли закрити з’єднання. Якщо результат потрібен лише раз, простіше взяти CTE.',
    tsql: 'SELECT machine, SUM(minutes) AS minutes\nINTO #stops_sum\nFROM dbo.stops\nGROUP BY machine;\n\nSELECT machine, minutes\nFROM #stops_sum\nWHERE minutes > 50;',
    then: {
      kind: 'change', title: 'Усі верстати', text: 'Зміни код: покажи всі верстати зі stops, а порожню суму заміни на 0.', explain: 'У M3 хвилини не вписано, тому SUM дає NULL. COALESCE зробив із нього 0.',
      right: ['CREATE TEMP TABLE stops_sum AS\nSELECT machine, COALESCE(SUM(minutes), 0) AS minutes\nFROM stops\nGROUP BY machine;\n\nSELECT machine, minutes\nFROM stops_sum;'],
      wrong: ['CREATE TEMP TABLE stops_sum AS SELECT machine, SUM(minutes) AS minutes FROM stops GROUP BY machine; SELECT machine, minutes FROM stops_sum;'],
    },
  },
  {
    id: 'sql-17-14', kind: 'choice', text: 'У скрипті SQL Server між командами стоїть рядок GO. Що він робить?',
    options: ['Ділить скрипт на порції, це команда програми, а не SQL', 'Зберігає транзакцію', 'Запускає останню процедуру', 'Перемикає на іншу базу'],
    explain: 'GO розуміють SSMS і sqlcmd, а сам сервер його не бачить. У PostgreSQL такий рядок просто прибирають і лишають крапки з комою.',
  },
  {
    id: 'sql-17-15', kind: 'code', title: 'OUTER APPLY', tables: ['machines', 'stops'], translate: true,
    text: 'Перепиши для PostgreSQL: кожен верстат і його останній простій. Верстати без простоїв теж мають лишитися. Стовпці machine, stopped_on, minutes.',
    right: [`SELECT m.machine, s.stopped_on, s.minutes\nFROM machines AS m\nLEFT JOIN LATERAL (\n  ${LAST_STOP}\n) AS s ON true;`, 'SELECT m.machine, s.stopped_on, s.minutes\nFROM machines AS m\nLEFT JOIN (\n  SELECT DISTINCT ON (machine) machine, stopped_on, minutes\n  FROM stops\n  ORDER BY machine, stopped_on DESC\n) AS s ON s.machine = m.machine;'],
    wrong: [`SELECT m.machine, s.stopped_on, s.minutes FROM machines AS m CROSS JOIN LATERAL (${LAST_STOP}) AS s;`, 'SELECT m.machine, s.stopped_on, s.minutes FROM machines AS m LEFT JOIN stops AS s ON s.machine = m.machine;'],
    hints: ['APPLY виконує підзапит окремо для кожного рядка. У PostgreSQL це робить LATERAL.', 'OUTER APPLY (...) AS s стає LEFT JOIN LATERAL (...) AS s ON true. TOP 1 стає LIMIT 1.'],
    explain: 'M4 і M5 не мають простоїв, але LEFT JOIN їх лишає. Умова ON true потрібна, бо справжня умова вже є всередині підзапиту.',
    tsql: 'SELECT m.machine, s.stopped_on, s.minutes\nFROM dbo.machines AS m\nOUTER APPLY (\n  SELECT TOP 1 stopped_on, minutes\n  FROM dbo.stops\n  WHERE stops.machine = m.machine\n  ORDER BY stopped_on DESC\n) AS s;',
    then: {
      kind: 'line', quote: 'LEFT JOIN', ask: 'У SQL Server є ще CROSS APPLY. Чим відрізнявся б його результат?',
      options: ['Верстатів без простоїв не було б', 'Кожен верстат повторився б для всіх простоїв', 'Нічим, це лише коротший запис'], explain: 'CROSS APPLY відкидає рядки, для яких підзапит порожній. У PostgreSQL це CROSS JOIN LATERAL.',
      proof: `SELECT (SELECT COUNT(*) FROM machines AS m CROSS JOIN LATERAL (${LAST_STOP}) AS s) = 3 AND (SELECT COUNT(*) FROM machines) = 5`,
    },
  },
  {
    id: 'sql-17-16', kind: 'bug', text: 'Запит перенесли з SQL Server. PostgreSQL відповів: column "day" does not exist. У якому рядку причина?',
    code: "SELECT machine, SUM(qty) AS qty\nFROM production\nWHERE work_date >= DATEADD(day, -1, '2026-03-05')\nGROUP BY machine;", lines: [3], proof: { tables: ['production'], code: '' },
    explain: "DATEADD є лише в SQL Server. У PostgreSQL: DATE '2026-03-05' - INTERVAL '1 day'.",
  },
  // ---- перевірка, набір a
  {
    id: 'sql-17-a1', kind: 'code', title: 'TOP WITH TIES', tables: ['work_orders'], translate: true,
    text: 'Перепиши для PostgreSQL: три найважливіші замовлення й усі, що мають такий самий priority, як третє.',
    right: ['SELECT id, product, priority\nFROM work_orders\nORDER BY priority\nFETCH FIRST 3 ROWS WITH TIES;', 'SELECT id, product, priority FROM (SELECT id, product, priority, RANK() OVER (ORDER BY priority) AS r FROM work_orders) t WHERE r <= 3;'],
    wrong: ['SELECT id, product, priority FROM work_orders ORDER BY priority LIMIT 3;', 'SELECT id, product, priority FROM work_orders ORDER BY priority FETCH FIRST 3 ROWS ONLY;', 'SELECT id, product, priority FROM work_orders WHERE priority <= 3;'],
    explain: 'Третє й четверте замовлення мають однаковий priority, тому рядків чотири. LIMIT такого не вміє, а FETCH FIRST вміє.',
    tsql: 'SELECT TOP 3 WITH TIES id, product, priority\nFROM dbo.work_orders\nORDER BY priority;',
  },
  {
    id: 'sql-17-a2', kind: 'code', title: 'Список в одній клітинці', tables: ['machines'], translate: true,
    text: 'Перепиши для PostgreSQL: лінія і всі її верстати через кому, від більшого номера до меншого.',
    right: ["SELECT line,\n       STRING_AGG(machine, ', ' ORDER BY machine DESC) AS machines\nFROM machines\nGROUP BY line;"],
    wrong: ["SELECT line, STRING_AGG(machine, ', ') AS machines FROM machines GROUP BY line;", "SELECT line, STRING_AGG(machine, ', ' ORDER BY machine) AS machines FROM machines GROUP BY line;", "SELECT line, STRING_AGG(machine, ',' ORDER BY machine DESC) AS machines FROM machines GROUP BY line;"],
    explain: 'Функція та сама, але порядок SQL Server пише в WITHIN GROUP, а PostgreSQL усередині дужок.',
    tsql: "SELECT line,\n       STRING_AGG(machine, ', ') WITHIN GROUP (ORDER BY machine DESC) AS machines\nFROM dbo.machines\nGROUP BY line;",
  },
  {
    id: 'sql-17-a3', kind: 'code', title: 'DELETE разом із JOIN', tables: ['shifts', 'machines'], translate: true, probe: 'SELECT id, machine FROM shifts ORDER BY id',
    text: 'Перепиши для PostgreSQL: прибери зміни, у яких верстата немає в довіднику machines.',
    right: ['DELETE FROM shifts AS s\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM machines AS m\n  WHERE m.machine = s.machine\n);', 'DELETE FROM shifts WHERE machine NOT IN (SELECT machine FROM machines);'],
    wrong: ['DELETE FROM shifts;', 'DELETE FROM shifts AS s USING machines AS m WHERE m.machine = s.machine;', 'DELETE FROM shifts AS s USING machines AS m WHERE m.machine <> s.machine;'],
    explain: 'DELETE у PostgreSQL не має LEFT JOIN, тому «немає пари» записують через NOT EXISTS. Такий запит працює й у SQL Server.',
    tsql: 'DELETE s\nFROM dbo.shifts AS s\nLEFT JOIN dbo.machines AS m ON m.machine = s.machine\nWHERE m.machine IS NULL;',
  },
  {
    id: 'sql-17-a4', kind: 'code', title: 'Останній день місяця', tables: ['repairs'], translate: true,
    text: 'Перепиши для PostgreSQL. Стовпець month_end має бути датою без часу.',
    right: ["SELECT id,\n       (DATE_TRUNC('month', started_at) + INTERVAL '1 month - 1 day')::date AS month_end\nFROM repairs;", "SELECT id, CAST(DATE_TRUNC('month', started_at) + INTERVAL '1 month' - INTERVAL '1 day' AS date) AS month_end FROM repairs;"],
    wrong: ["SELECT id, DATE_TRUNC('month', started_at)::date AS month_end FROM repairs;", "SELECT id, (DATE_TRUNC('month', started_at) + INTERVAL '30 days')::date AS month_end FROM repairs;", "SELECT id, (DATE_TRUNC('month', started_at) + INTERVAL '1 month')::date AS month_end FROM repairs;"],
    explain: 'Перший день місяця плюс місяць мінус день. Так лютий сам отримує 28 або 29.',
    tsql: 'SELECT id,\n       EOMONTH(started_at) AS month_end\nFROM dbo.repairs;',
  },
  {
    id: 'sql-17-a5', kind: 'choice', text: 'Звіт на SQL Server: SELECT TOP 5 ... ORDER BY due DESC. Частина due порожня. Де опиняться порожні?',
    options: ['Наприкінці, бо NULL там найменше значення', 'На початку, як у PostgreSQL', 'Їх не буде в результаті', 'Кожного разу в іншому місці'],
    explain: 'У SQL Server NULL менше за будь-яке значення. PostgreSQL за DESC ставить NULL першим, тож там потрібне NULLS LAST.',
  },
  {
    id: 'sql-17-a6', kind: 'bug', title: 'Довжина назви', text: 'Запит працював у SQL Server, а PostgreSQL його не виконує. У якому рядку помилка?',
    code: 'SELECT machine,\n       LEN(name) AS chars\nFROM machines\nORDER BY machine;', lines: [2], proof: { tables: ['machines'], code: '' },
    explain: 'У PostgreSQL функція зветься LENGTH.',
  },
  // ---- перевірка, набір b
  {
    id: 'sql-17-b1', kind: 'code', title: 'TOP і DATEADD', tables: ['repairs'], translate: true,
    text: 'Перепиши для PostgreSQL: два останні ремонти й час перевірки через дві години після початку.',
    right: ["SELECT id, machine, started_at + INTERVAL '2 hours' AS check_at\nFROM repairs\nORDER BY started_at DESC\nLIMIT 2;"],
    wrong: ["SELECT id, machine, started_at + INTERVAL '2 days' AS check_at FROM repairs ORDER BY started_at DESC LIMIT 2;", "SELECT id, machine, started_at + INTERVAL '2 hours' AS check_at FROM repairs ORDER BY started_at LIMIT 2;", "SELECT id, machine, started_at + INTERVAL '2 hours' AS check_at FROM repairs;"],
    explain: 'DATEADD(hour, 2, x) стає x + INTERVAL \'2 hours\', TOP 2 стає LIMIT 2.',
    tsql: 'SELECT TOP 2 id, machine, DATEADD(hour, 2, started_at) AS check_at\nFROM dbo.repairs\nORDER BY started_at DESC;',
  },
  {
    id: 'sql-17-b2', kind: 'code', title: 'Текст із порожніми значеннями', tables: ['materials'], translate: true,
    text: 'Перепиши для PostgreSQL. Стовпець label не може бути порожнім.',
    right: ["SELECT name || ' / ' || COALESCE(supplier, '-') AS label\nFROM materials\nWHERE stock >= COALESCE(min_stock, 0);", "SELECT CONCAT(name, ' / ', COALESCE(supplier, '-')) AS label FROM materials WHERE stock >= COALESCE(min_stock, 0);"],
    wrong: ["SELECT name || ' / ' || supplier AS label FROM materials WHERE stock >= COALESCE(min_stock, 0);", "SELECT name || ' / ' || COALESCE(supplier, '-') AS label FROM materials WHERE stock >= min_stock;", "SELECT CONCAT(name, ' / ', supplier) AS label FROM materials WHERE stock >= COALESCE(min_stock, 0);"],
    explain: '+ стає ||, ISNULL стає COALESCE. Без COALESCE увесь label для Paint був би NULL.',
    tsql: "SELECT name + ' / ' + ISNULL(supplier, '-') AS label\nFROM dbo.materials\nWHERE stock >= ISNULL(min_stock, 0);",
  },
  {
    id: 'sql-17-b3', kind: 'code', title: 'Було і стало', tables: ['materials'], translate: true,
    text: 'Перепиши для PostgreSQL. Команда має змінити stock і одразу повернути id, old_stock і new_stock.',
    right: ["UPDATE materials\nSET stock = stock + 100\nWHERE supplier = 'Fixo'\nRETURNING id, old.stock AS old_stock, new.stock AS new_stock;", "UPDATE materials SET stock = stock + 100 WHERE supplier = 'Fixo' RETURNING id, stock - 100 AS old_stock, stock AS new_stock;"],
    wrong: ["UPDATE materials SET stock = stock + 100 WHERE supplier = 'Fixo' RETURNING id, stock AS old_stock, stock + 100 AS new_stock;", 'UPDATE materials SET stock = stock + 100 RETURNING id, old.stock AS old_stock, new.stock AS new_stock;', "UPDATE materials SET stock = stock + 100 WHERE supplier = 'Fixo';"],
    explain: 'deleted і inserted у PostgreSQL звуться old і new, вони є з версії 18. Без них RETURNING показує вже нове значення.',
    tsql: "UPDATE dbo.materials\nSET stock = stock + 100\nOUTPUT inserted.id, deleted.stock AS old_stock, inserted.stock AS new_stock\nWHERE supplier = 'Fixo';",
  },
  {
    id: 'sql-17-b4', kind: 'code', title: 'Безпечне перетворення', tables: ['raw_lines'], translate: true,
    text: 'Перепиши для PostgreSQL: qty як ціле число, а де в тексті не число, там NULL.',
    right: ["SELECT line_no,\n       CASE WHEN qty ~ '^[0-9]+$' THEN qty::int END AS qty\nFROM raw_lines;", "SELECT line_no, CASE WHEN pg_input_is_valid(qty, 'integer') THEN qty::int END AS qty FROM raw_lines;"],
    wrong: ['SELECT line_no, qty::int AS qty FROM raw_lines;', "SELECT line_no, CASE WHEN qty ~ '^[0-9]+$' THEN qty::int ELSE 0 END AS qty FROM raw_lines;", "SELECT line_no, qty::int AS qty FROM raw_lines WHERE qty ~ '^[0-9]+$';"],
    explain: 'CASE спершу перевіряє текст, тож до перетворення «n/a» не доходить. ELSE не потрібен: без нього буде NULL.',
    tsql: 'SELECT line_no,\n       TRY_CAST(qty AS int) AS qty\nFROM dbo.raw_lines;',
  },
  {
    id: 'sql-17-b5', kind: 'choice', text: "WHERE code = 'e101' у SQL Server знайшло E101 і e101, а в PostgreSQL лише e101. Чому?",
    options: ['Правило порівняння в тій базі SQL Server не розрізняє регістру', 'У PostgreSQL = для тексту не працює', 'SQL Server сам робить весь текст малими літерами', 'У PostgreSQL бракує індексу'],
    explain: 'Це властивість collation. Її можна змінити, тому перед перенесенням дізнайся, яка вона в конкретній базі.',
  },
  {
    id: 'sql-17-b6', kind: 'bug', title: 'Чинні верстати', text: 'Запит із SQL Server не працює в PostgreSQL, де is_current має тип boolean. У якому рядку помилка?',
    code: 'SELECT machine, line\nFROM dim_machine\nWHERE is_current = 1\nORDER BY machine;', lines: [3], proof: { tables: ['dim_machine'], code: '' },
    explain: 'boolean не порівнюють із числом. Досить WHERE is_current.',
  },
]

export const gaps: Record<string, string[][]> = {
  'sql-17-03': [['LEN', 'CURRENT_DATE'], ['LENGTH', 'GETDATE()']],
  'sql-17-12': [['OUTPUT'], ['SELECT']],
}

export const topic: Topic = {
  id: 'sql-17', name: 'Відмінності T-SQL', sub: 'Прочитати запит SQL Server і написати такий самий для PostgreSQL.',
  can: ['прочитати запит для SQL Server і сказати, що він робить', 'замінити TOP, ISNULL, DATEADD, APPLY та OUTPUT', 'помітити, де запит працює в обох базах, але результат різний'],
  atWork: 'На виробництві й у компаніях на Microsoft часто стоїть саме SQL Server.',
  lessons: [
    {
      id: 'sql-17-1', title: 'Вибірка, текст і дати', file: '17_tsql_select.sql',
      tasks: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `sql-17-0${n}`),
      theory: [
        {
          title: 'Ті самі дії, інші слова', text: 'TOP 3 стає LIMIT 3, ISNULL стає COALESCE, + для тексту стає ||, а [name] і dbo можна прибрати. COALESCE і CONCAT працюють в обох базах. TOP 3 WITH TIES стає FETCH FIRST 3 ROWS WITH TIES.', tables: ['materials'],
          code: "-- SQL Server:\n-- SELECT TOP 3 [name] + ' (' + unit + ')' AS label, ISNULL(min_stock, 0) AS min_stock\n-- FROM dbo.materials ORDER BY stock DESC;\nSELECT name || ' (' || unit || ')' AS label,\n       COALESCE(min_stock, 0) AS min_stock\nFROM materials\nORDER BY stock DESC\nLIMIT 3;",
          tryIt: 'Заміни LIMIT 3 на FETCH FIRST 3 ROWS ONLY: результат той самий.', mistake: 'LIMIT стоїть наприкінці запиту, а TOP одразу після SELECT. Переставити саме слово недостатньо.',
        },
        {
          title: 'Список у клітинці', text: 'STRING_AGG є в обох базах. SQL Server пише порядок у WITHIN GROUP після дужок, PostgreSQL усередині дужок.', tables: ['materials'],
          code: "-- SQL Server: STRING_AGG(name, '; ') WITHIN GROUP (ORDER BY name)\nSELECT unit,\n       STRING_AGG(name, '; ' ORDER BY name) AS names\nFROM materials\nGROUP BY unit;",
          tryIt: 'Додай DESC після ORDER BY name.', mistake: 'Без ORDER BY порядок у списку не гарантований ні в одній базі.',
        },
        {
          title: 'Дати', text: 'GETDATE() стає now(), DATEADD стає додаванням INTERVAL. DATEDIFF у днях стає відніманням дат, а хвилини рахують через EPOCH. EOMONTH: початок місяця плюс місяць мінус день.', tables: ['repairs'],
          code: "-- SQL Server: DATEADD(day, 7, started_at), DATEDIFF(minute, started_at, ended_at)\nSELECT id,\n       started_at + INTERVAL '7 days' AS next_check,\n       EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes,\n       TO_CHAR(started_at, 'DD.MM.YYYY') AS day,\n       (DATE_TRUNC('month', started_at) + INTERVAL '1 month - 1 day')::date AS month_end\nFROM repairs;",
          tryIt: 'Заміни EPOCH на MINUTE і подивись на ремонт 1.', mistake: 'DATEDIFF рахує переходи через межу: між 23:59 і 00:01 різниця в днях дорівнює 1, хоча минуло дві хвилини.',
        },
        {
          title: 'Де помилки немає, а результат інший', text: 'SQL Server ставить NULL на початок, зазвичай не розрізняє регістру, а AVG від цілих дає ціле. PostgreSQL робить навпаки.', tables: ['work_orders', 'events'],
          code: "SELECT id, due\nFROM work_orders\nORDER BY due NULLS FIRST, id;\n\nSELECT id, code\nFROM events\nWHERE code ILIKE 'e101';",
          tryIt: 'Заміни ILIKE на LIKE: лишиться один рядок.', mistake: 'Після перенесення порівнюй не лише чи працює запит, а й кількість рядків і суми.',
        },
      ],
    },
    {
      id: 'sql-17-2', title: 'Таблиці, зміни даних і скрипти', file: '17_tsql_changes.sql',
      tasks: ['sql-17-09', ...[10, 11, 12, 13, 14, 15, 16].map((n) => `sql-17-${n}`)],
      theory: [
        {
          title: 'Типи й тимчасові таблиці', text: 'IDENTITY стає GENERATED ALWAYS AS IDENTITY, NVARCHAR стає text, BIT стає boolean, #назва стає TEMP TABLE. Рядок GO прибирають.', tables: [],
          code: "-- SQL Server: CREATE TABLE #checks (id INT IDENTITY(1, 1), name NVARCHAR(50), ok BIT);\nCREATE TEMP TABLE checks (\n  id INT GENERATED ALWAYS AS IDENTITY,\n  name text,\n  ok boolean\n);\nINSERT INTO checks (name, ok) VALUES ('Press', true), ('Mill', false);\nSELECT id, name FROM checks WHERE ok;",
          tryIt: 'Заміни WHERE ok на WHERE NOT ok.', mistake: 'WHERE ok = 1 правильне для BIT, але для boolean дає помилку.',
        },
        {
          title: 'UPDATE з іншої таблиці', text: 'У PostgreSQL змінювана таблиця стоїть лише після UPDATE, друга у FROM, а умова з’єднання у WHERE. OUTPUT стає RETURNING. DELETE з LEFT JOIN переписують через NOT EXISTS.', tables: ['work_orders', 'new_orders'],
          code: '-- SQL Server: UPDATE w SET qty = n.qty OUTPUT inserted.id, inserted.qty\n--             FROM work_orders AS w JOIN new_orders AS n ON n.id = w.id;\nUPDATE work_orders AS w\nSET qty = n.qty\nFROM new_orders AS n\nWHERE n.id = w.id\nRETURNING w.id, old.qty AS old_qty, new.qty AS new_qty;',
          tryIt: 'Прибери рядок WHERE і порахуй, скільки замовлень змінилося.', mistake: 'Не повторюй work_orders у FROM: PostgreSQL змінить усі рядки й не попередить.',
        },
        {
          title: 'APPLY і TRY_CAST', text: 'OUTER APPLY стає LEFT JOIN LATERAL ... ON true, CROSS APPLY стає CROSS JOIN LATERAL. TRY_CAST замінює CASE, який спершу перевіряє текст.', tables: ['machines', 'stops', 'raw_lines'],
          code: `SELECT line_no, CASE WHEN qty ~ '^[0-9]+$' THEN qty::int END AS qty\nFROM raw_lines;\n\nSELECT m.machine, s.stopped_on, s.minutes\nFROM machines AS m\nLEFT JOIN LATERAL (\n  ${LAST_STOP}\n) AS s ON true;`,
          tryIt: 'Заміни LEFT JOIN LATERAL на CROSS JOIN LATERAL і прибери ON true: два верстати зникнуть.', mistake: 'Звичайний JOIN не бачить m усередині підзапиту. Для цього й потрібне слово LATERAL.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-17-${s}${n}`)),
  weak: {
    'sql-17-a1': 1, 'sql-17-a2': 1, 'sql-17-a3': 2, 'sql-17-a4': 1, 'sql-17-a5': 1, 'sql-17-a6': 1,
    'sql-17-b1': 1, 'sql-17-b2': 1, 'sql-17-b3': 2, 'sql-17-b4': 2, 'sql-17-b5': 1, 'sql-17-b6': 2,
  },
}
