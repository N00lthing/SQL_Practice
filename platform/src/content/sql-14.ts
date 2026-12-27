import { tries } from './probes'
import type { Task, Topic } from './types'

/** Індекси всіх таблиць, крім первинних ключів. */
const INDEXES = `SELECT c.relname AS "таблиця", (SELECT string_agg(pg_get_indexdef(i.indexrelid, k, true), ', ' ORDER BY k) FROM generate_series(1, i.indnkeyatts) k) AS "стовпці індексу",
  CASE WHEN i.indisunique THEN 'так' ELSE 'ні' END AS "унікальний", COALESCE(pg_get_expr(i.indpred, i.indrelid), 'усі') AS "для яких рядків"
  FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid WHERE c.relnamespace = 'public'::regnamespace AND NOT i.indisprimary ORDER BY 1, 2, 4`
const PLAN = `CREATE FUNCTION pg_temp.plan(q text) RETURNS text LANGUAGE plpgsql AS $f$ DECLARE r text; o text := ''; BEGIN FOR r IN EXECUTE 'EXPLAIN (COSTS OFF) ' || q LOOP o := o || r || E'\\n'; END LOOP; RETURN o; END $f$;`
/** Рядки view і чи може його умова шукати в індексі. Повне читання вимкнено, тож відповідь не залежить від розміру таблиці. */
const sargable = (view: string, table: string, column: string, more: string) => `INSERT INTO ${table} ${more}; CREATE INDEX probe_idx ON ${table} (${column}); SET enable_seqscan = off; ${PLAN}
SELECT v.*, CASE WHEN p.plan LIKE '%Index Cond%' AND p.plan !~ 'Filter:.*${column}' THEN 'так' ELSE 'ні' END AS "шукає в індексі" FROM ${view} v, (SELECT pg_temp.plan('SELECT * FROM ${view}') AS plan) p ORDER BY id`
/** Усі партиції таблиці, навіть порожні, і рядки в них. */
const parts = (table: string) => `SELECT i.inhrelid::regclass::text AS "партиція", t.id FROM pg_inherits i LEFT JOIN ${table} t ON t.tableoid = i.inhrelid WHERE i.inhparent = '${table}'::regclass ORDER BY 1, 2`

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-14-01', kind: 'code', title: 'Машина без повторів', tables: ['machines'],
    probe: tries(['ще одна машина M1', "INSERT INTO machines (machine) VALUES ('M1')"], ['нова машина M6', "INSERT INTO machines (machine) VALUES ('M6')"], ['машина M7 з тією самою назвою Press', "INSERT INTO machines (machine, name) VALUES ('M7', 'Press')"]),
    text: 'У machines кожен код машини має траплятися один раз. Створи унікальний індекс на стовпець machine. Перевірка спробує додати кілька рядків.',
    right: ['CREATE UNIQUE INDEX idx_machines_machine\nON machines (machine);', 'ALTER TABLE machines ADD UNIQUE (machine);'],
    wrong: ['CREATE INDEX idx_machines_machine ON machines (machine);', 'CREATE UNIQUE INDEX idx_machines ON machines (machine, name);', 'CREATE UNIQUE INDEX idx_machines_name ON machines (name);'],
    hints: ['Звичайний індекс повтори дозволяє. Потрібне ще одне слово перед INDEX.', 'CREATE UNIQUE INDEX назва ON таблиця (стовпець);'],
    explain: 'Унікальний індекс робить дві справи: пришвидшує пошук за machine і відхиляє повтори.', tsql: 'same',
    then: {
      kind: 'line', quote: 'UNIQUE INDEX', ask: 'Що станеться, якщо в таблиці вже є два рядки з machine M1?',
      options: ['Помилка, індекс не створиться', 'База видалить один із них', 'Індекс створиться, але без M1'],
      explain: 'Спершу треба знайти й прибрати дублікати. База не вирішує за тебе, який рядок зайвий.',
      proof: "CREATE TEMP TABLE result (v BOOLEAN); INSERT INTO machines (machine) VALUES ('M1'); DO $$ BEGIN CREATE UNIQUE INDEX idx_machines_machine ON machines (machine); INSERT INTO result VALUES (false); EXCEPTION WHEN unique_violation THEN INSERT INTO result VALUES (true); END $$; SELECT v AND (SELECT COUNT(*) = 2 FROM machines WHERE machine = 'M1') FROM result",
    },
  },
  {
    id: 'sql-14-02', kind: 'code', title: 'Індекс під звіт', tables: ['events'], probe: INDEXES,
    text: "Звіт шукає події однієї машини за період: WHERE machine = 'M1' AND logged_at >= '2026-01-01' AND logged_at < '2026-02-01'. Створи для events один індекс на обидва стовпці. Порядок стовпців вибери так, щоб він найкраще підходив цьому запиту. Назва індексу довільна.",
    right: ['CREATE INDEX idx_events_machine_time\nON events (machine, logged_at);'],
    wrong: ['CREATE INDEX idx_events_time_machine ON events (logged_at, machine);', 'CREATE INDEX idx_events_machine ON events (machine);', 'CREATE INDEX idx_a ON events (machine); CREATE INDEX idx_b ON events (logged_at);', 'CREATE UNIQUE INDEX idx_events ON events (machine, logged_at);'],
    hints: ['Подивись, де в умові рівність, а де діапазон.', 'Спершу стовпець із =, потім стовпець із >= і <. Обидва в одних дужках через кому.'],
    explain: 'Усі події M1 лежать в індексі поруч і вже впорядковані за часом. База переходить до початку періоду й читає підряд. Якби першим був час, вона пройшла б через події всіх машин за місяць.', tsql: 'same',
    then: {
      kind: 'change', title: 'Інший звіт', text: "Тепер звіт шукає так: WHERE code = 'E101' AND logged_at >= '2026-01-01'. Зміни індекс під нього.",
      explain: 'Правило те саме: рівність за code перша, діапазон за часом другий.',
      right: ['CREATE INDEX idx_events_code_time\nON events (code, logged_at);'], wrong: ['CREATE INDEX idx_events_time_code ON events (logged_at, code);', 'CREATE INDEX idx_events_all ON events (machine, code, logged_at);'],
    },
  },
  {
    id: 'sql-14-03', kind: 'code', title: 'Лише відкриті', tables: ['work_orders'], probe: INDEXES,
    text: "Майстер щодня шукає відкриті замовлення за строком: WHERE status = 'open' AND due < '2026-03-15'. Створи на work_orders індекс за стовпцем due, у який потраплять лише рядки зі статусом open. Назва індексу довільна.",
    right: ["CREATE INDEX idx_open_due\nON work_orders (due)\nWHERE status = 'open';"],
    wrong: ['CREATE INDEX idx_open_due ON work_orders (due);', 'CREATE INDEX idx_open_due ON work_orders (status, due);', "CREATE INDEX idx_open_due ON work_orders (due) WHERE status <> 'open';", "CREATE INDEX idx_open_due ON work_orders (due) WHERE status = 'open' AND due < '2026-03-15';"],
    hints: ['Індекс може мати власну умову, як запит.', 'Після дужок зі стовпцем додай WHERE з потрібним статусом.'],
    explain: 'Це partial index. Готові замовлення накопичуються роками, але в індекс не потрапляють, тому він лишається малим.', tsql: 'same',
    then: {
      kind: 'line', quote: 'WHERE status', ask: 'Якій умові цей індекс не допоможе?',
      options: ["status = 'done' AND due < '2026-03-10'", "status = 'open' AND due < '2026-03-10'", "status = 'open' AND due = '2026-03-12'"],
      explain: 'Готових замовлень в індексі немає, тож шукати їх там марно.',
      proof: `CREATE INDEX idx_open_due ON work_orders (due) WHERE status = 'open'; SET enable_seqscan = off; ${PLAN} SELECT pg_temp.plan($$SELECT * FROM work_orders WHERE status = 'done' AND due < '2026-03-10'$$) NOT LIKE '%idx_open_due%' AND pg_temp.plan($$SELECT * FROM work_orders WHERE status = 'open' AND due < '2026-03-10'$$) LIKE '%idx_open_due%' AND pg_temp.plan($$SELECT * FROM work_orders WHERE status = 'open' AND due = '2026-03-12'$$) LIKE '%idx_open_due%'`,
    },
  },
  // ---- заняття 2
  {
    id: 'sql-14-04', kind: 'code', title: 'Перший план', tables: ['work_orders'],
    text: 'Подивись, як база шукає замовлення: виведи план запиту, який бере з work_orders усі стовпці замовлення з id 103. Числа вартості сховай опцією COSTS OFF.',
    right: ['EXPLAIN (COSTS OFF)\nSELECT *\nFROM work_orders\nWHERE id = 103;'],
    wrong: ['EXPLAIN SELECT * FROM work_orders WHERE id = 103;', 'SELECT * FROM work_orders WHERE id = 103;', 'EXPLAIN (COSTS OFF) SELECT * FROM work_orders;'],
    hints: ['План показує EXPLAIN, якщо поставити його перед запитом.', 'Опцію пишуть у дужках одразу після слова EXPLAIN.'],
    explain: 'Index Scan using work_orders_pkey: база знайшла рядок через індекс первинного ключа. Такий індекс створюється сам разом із PRIMARY KEY.',
    tsql: 'SET SHOWPLAN_TEXT ON;\nGO\nSELECT *\nFROM work_orders\nWHERE id = 103;\nGO\nSET SHOWPLAN_TEXT OFF;',
    then: {
      kind: 'change', title: 'Стовпець без індексу', text: 'Тепер виведи план для інших рядків: product дорівнює Frame. Порівняй перше слово плану.',
      explain: 'На product індексу немає, тому база читає всю таблицю: Seq Scan. Рядок Filter показує умову, за якою вона відкидає зайве.',
      right: ["EXPLAIN (COSTS OFF)\nSELECT *\nFROM work_orders\nWHERE product = 'Frame';"], wrong: ["EXPLAIN (COSTS OFF) SELECT * FROM work_orders WHERE id = 101;", "SELECT * FROM work_orders WHERE product = 'Frame';"],
    },
  },
  {
    id: 'sql-14-05', kind: 'choice', title: 'Два рядки під Index Scan', text: 'Ось план запиту до таблиці logs. Що означає рядок Filter?',
    code: "Index Scan using idx_logs_machine on logs\n  Index Cond: (machine = 'M7'::text)\n  Filter: (status = 'open'::text)",
    options: ['Серед рядків, знайдених через індекс, база відкидає зайві', 'За status база теж шукає в індексі', 'База спершу прочитала всю таблицю'],
    explain: 'Index Cond це пошук в індексі, Filter це перевірка вже після читання рядка. Якщо Filter відкидає багато, може допомогти індекс на обидва стовпці.',
  },
  {
    id: 'sql-14-06', kind: 'bug', title: 'Індекс є, а толку немає', text: 'На logged_at є індекс, але план показує Seq Scan. Через який рядок база не може шукати в цьому індексі?',
    code: 'SELECT id, code\nFROM events\nWHERE EXTRACT(YEAR FROM logged_at) = 2026\nORDER BY logged_at;', lines: [3],
    explain: 'Індекс зберігає час, а не рік. Щоб дізнатися рік, базі треба обчислити його для кожного рядка. Діапазон від 2026-01-01 до 2027-01-01 цю проблему знімає.',
  },
  {
    id: 'sql-14-07', kind: 'code', title: 'Січень без функції', tables: ['events'], probe: sargable('january_events', 'events', 'logged_at', "VALUES (7, 'M1', '2026-01-31 23:59:59', 'E300')"),
    text: "Запит бере події за січень 2026 року: SELECT id, machine, logged_at FROM events WHERE DATE_TRUNC('month', logged_at) = '2026-01-01'. Перепиши умову діапазоном, щоб індекс на logged_at міг допомогти, і збережи запит як view january_events. Стовпці й рядки мають лишитися ті самі.",
    right: ["CREATE VIEW january_events AS\nSELECT id, machine, logged_at\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at < '2026-02-01';"],
    wrong: ["CREATE VIEW january_events AS SELECT id, machine, logged_at FROM events WHERE DATE_TRUNC('month', logged_at) = '2026-01-01';", "CREATE VIEW january_events AS SELECT id, machine, logged_at FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-01-31';", "CREATE VIEW january_events AS SELECT id, machine, logged_at FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-02-01';", "CREATE VIEW january_events AS SELECT id, machine, logged_at FROM events WHERE CAST(logged_at AS DATE) >= '2026-01-01' AND CAST(logged_at AS DATE) < '2026-02-01';"],
    hints: ['Стовпець logged_at має стояти в умові сам, без функції.', 'Початок січня входить (>=), початок лютого вже ні (<).'],
    explain: 'База переходить в індексі до 1 січня й читає підряд до 1 лютого. Перевірка створила індекс, порівняла рядки й подивилася на план.', tsql: 'same',
    then: {
      kind: 'line', quote: 'logged_at <', ask: "Чому не logged_at <= '2026-01-31'?",
      options: ['Зникне подія 31 січня о 18:20', 'Додасться подія 1 лютого', 'Індекс перестане працювати'],
      explain: 'Дата без часу означає 00:00. Усе, що сталося 31 січня пізніше, у таку умову не потрапляє.',
      proof: "SELECT COUNT(*) FILTER (WHERE logged_at <= '2026-01-31') = 2 AND COUNT(*) FILTER (WHERE logged_at < '2026-02-01') = 3 FROM events WHERE logged_at >= '2026-01-01'",
    },
  },
  {
    id: 'sql-14-08', kind: 'choice', title: 'Перенеси обчислення', text: "Умова stopped_on + 7 > '2026-03-10' не дає шукати в індексі на stopped_on. Стовпець має тип DATE. Яка умова дасть ті самі рядки й зможе використати індекс?",
    options: ["stopped_on > '2026-03-03'", "stopped_on > '2026-03-17'", "stopped_on >= '2026-03-03'", "stopped_on - '2026-03-10' > -7"],
    explain: 'Сім днів віднімаємо від дати праворуч: 10 березня мінус 7 днів це 3 березня. Стовпець лишається сам, знак > не змінюється.',
  },
  {
    id: 'sql-14-09', kind: 'code', title: 'Регістр не важливий', tables: ['events'], probe: INDEXES,
    text: "Коди в events записані по-різному: E101 і e101. Програма шукає їх умовою LOWER(code) = 'e101', і змінити її не можна. Створи на events індекс, який допоможе саме цій умові. Назва індексу довільна.",
    right: ['CREATE INDEX idx_events_code_lower\nON events (LOWER(code));'],
    wrong: ['CREATE INDEX idx_events_code ON events (code);', 'CREATE INDEX idx_events_code_upper ON events (UPPER(code));', "CREATE INDEX idx_events_code ON events (code) WHERE LOWER(code) = 'e101';"],
    hints: ['В індексі може лежати не лише стовпець, а й результат функції.', 'У дужках після назви таблиці напиши той самий вираз, що й у WHERE.'],
    explain: 'Індекс зберігає вже готові LOWER(code), тому база шукає одразу потрібне значення. Вираз в умові має бути таким самим.',
    tsql: 'ALTER TABLE events ADD code_lower AS LOWER(code);\nGO\nCREATE INDEX idx_events_code_lower\nON events (code_lower);',
    then: {
      kind: 'change', title: 'Програму оновили', text: "Тепер умова така: UPPER(code) = 'E101'. Зміни індекс під неї.",
      explain: 'Індекс на LOWER(code) для UPPER(code) не підходить, хоча стовпець той самий.',
      right: ['CREATE INDEX idx_events_code_upper\nON events (UPPER(code));'], wrong: ['CREATE INDEX idx_events_code ON events (code);'],
    },
  },
  // ---- заняття 3
  {
    id: 'sql-14-10', kind: 'code', title: 'Вимірювання по місяцях', tables: [],
    probe: tries(['1 січня', "INSERT INTO measurements VALUES (1, '2026-01-01', 10)"], ['31 січня', "INSERT INTO measurements VALUES (2, '2026-01-31', 10)"], ['1 лютого', "INSERT INTO measurements VALUES (3, '2026-02-01', 10)"], ['28 лютого', "INSERT INTO measurements VALUES (4, '2026-02-28', 10)"], ['1 березня', "INSERT INTO measurements VALUES (5, '2026-03-01', 10)"], ['10 січня просто в measurements_2026_01', "INSERT INTO measurements_2026_01 VALUES (6, '2026-01-10', 10)"], ['10 січня просто в measurements_2026_02', "INSERT INTO measurements_2026_02 VALUES (7, '2026-01-10', 10)"]),
    text: 'Створи таблицю measurements зі стовпцями id INT, measured_on DATE, value INT, поділену на партиції за діапазоном measured_on. Додай дві партиції: measurements_2026_01 на весь січень 2026 року і measurements_2026_02 на весь лютий. Перевірка спробує вставити різні дати.',
    right: ["CREATE TABLE measurements (\n  id INT,\n  measured_on DATE,\n  value INT\n) PARTITION BY RANGE (measured_on);\n\nCREATE TABLE measurements_2026_01 PARTITION OF measurements\nFOR VALUES FROM ('2026-01-01') TO ('2026-02-01');\n\nCREATE TABLE measurements_2026_02 PARTITION OF measurements\nFOR VALUES FROM ('2026-02-01') TO ('2026-03-01');"],
    wrong: ["CREATE TABLE measurements (id INT, measured_on DATE, value INT) PARTITION BY RANGE (measured_on); CREATE TABLE measurements_2026_01 PARTITION OF measurements FOR VALUES FROM ('2026-01-01') TO ('2026-01-31'); CREATE TABLE measurements_2026_02 PARTITION OF measurements FOR VALUES FROM ('2026-02-01') TO ('2026-02-28');", "CREATE TABLE measurements (id INT, measured_on DATE, value INT); CREATE TABLE measurements_2026_01 (LIKE measurements); CREATE TABLE measurements_2026_02 (LIKE measurements);", "CREATE TABLE measurements (id INT, measured_on DATE, value INT) PARTITION BY RANGE (measured_on); CREATE TABLE measurements_2026_01 PARTITION OF measurements FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');"],
    hints: ['Головна таблиця закінчується на PARTITION BY RANGE (стовпець). Кожна партиція це окремий CREATE TABLE.', "CREATE TABLE назва PARTITION OF головна FOR VALUES FROM ('початок') TO ('початок наступного місяця');"],
    explain: 'Межа TO не входить у партицію, тому січень закінчується на 2026-02-01. Для 1 березня партиції немає, і база відхиляє рядок.',
    tsql: "CREATE PARTITION FUNCTION pf_month (DATE)\nAS RANGE RIGHT FOR VALUES ('2026-02-01', '2026-03-01');\n\nCREATE PARTITION SCHEME ps_month\nAS PARTITION pf_month ALL TO ([PRIMARY]);\n\nCREATE TABLE measurements (\n  id INT,\n  measured_on DATE,\n  value INT\n) ON ps_month (measured_on);",
    then: {
      kind: 'line', quote: "TO ('2026-02-01')", ask: 'Куди потрапить рядок із датою 2026-02-01?',
      options: ['У лютневу партицію', 'У січневу партицію', 'В обидві партиції'],
      explain: 'FROM входить у діапазон, TO ні. Тому сусідні партиції можуть мати спільну межу й не перетинатися.',
      proof: "CREATE TABLE measurements (id INT, measured_on DATE, value INT) PARTITION BY RANGE (measured_on); CREATE TABLE measurements_2026_01 PARTITION OF measurements FOR VALUES FROM ('2026-01-01') TO ('2026-02-01'); CREATE TABLE measurements_2026_02 PARTITION OF measurements FOR VALUES FROM ('2026-02-01') TO ('2026-03-01'); INSERT INTO measurements VALUES (1, '2026-02-01', 5); SELECT (SELECT COUNT(*) FROM measurements_2026_02) = 1 AND (SELECT COUNT(*) FROM measurements_2026_01) = 0",
    },
  },
  {
    id: 'sql-14-11', kind: 'choice', title: 'План із партиціями', text: 'Таблицю поділено на 12 партицій за measured_on, по одній на місяць. Який запит прочитає лише одну?',
    options: ["WHERE measured_on >= '2026-05-01' AND measured_on < '2026-06-01'", 'WHERE EXTRACT(MONTH FROM measured_on) = 5', 'WHERE value > 100', "WHERE TO_CHAR(measured_on, 'YYYY-MM') = '2026-05'"],
    explain: 'База порівнює умову з межами партицій. Для цього стовпець поділу має стояти без функції, як і в умові під індекс.',
  },
  {
    id: 'sql-14-12', kind: 'code', title: 'Журнал по роках', tables: ['events'], probe: parts('events_log'),
    text: 'Створи таблицю events_log з такими самими стовпцями, як у events (id INT, machine TEXT, logged_at TIMESTAMP, code TEXT), поділену за діапазоном logged_at. Партиція events_2025 на весь 2025 рік, events_2026 на весь 2026. Скопіюй в events_log усі рядки з events.',
    right: ["CREATE TABLE events_log (\n  id INT,\n  machine TEXT,\n  logged_at TIMESTAMP,\n  code TEXT\n) PARTITION BY RANGE (logged_at);\n\nCREATE TABLE events_2025 PARTITION OF events_log\nFOR VALUES FROM ('2025-01-01') TO ('2026-01-01');\n\nCREATE TABLE events_2026 PARTITION OF events_log\nFOR VALUES FROM ('2026-01-01') TO ('2027-01-01');\n\nINSERT INTO events_log\nSELECT * FROM events;", "CREATE TABLE events_log (LIKE events) PARTITION BY RANGE (logged_at); CREATE TABLE events_2025 PARTITION OF events_log FOR VALUES FROM ('2025-01-01') TO ('2026-01-01'); CREATE TABLE events_2026 PARTITION OF events_log FOR VALUES FROM ('2026-01-01') TO ('2027-01-01'); INSERT INTO events_log SELECT * FROM events;"],
    wrong: ["CREATE TABLE events_log (LIKE events) PARTITION BY RANGE (logged_at); CREATE TABLE events_2025 PARTITION OF events_log FOR VALUES FROM ('2025-01-01') TO ('2025-12-31'); CREATE TABLE events_2026 PARTITION OF events_log FOR VALUES FROM ('2026-01-01') TO ('2026-12-31'); INSERT INTO events_log SELECT * FROM events;", "CREATE TABLE events_log (LIKE events) PARTITION BY RANGE (logged_at); CREATE TABLE events_2026 PARTITION OF events_log FOR VALUES FROM ('2026-01-01') TO ('2027-01-01'); INSERT INTO events_log SELECT * FROM events;", "CREATE TABLE events_log (LIKE events) PARTITION BY RANGE (logged_at); CREATE TABLE events_2025 PARTITION OF events_log FOR VALUES FROM ('2025-01-01') TO ('2026-01-01'); CREATE TABLE events_2026 PARTITION OF events_log FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');"],
    hints: ['Чотири команди: головна таблиця, дві партиції, INSERT … SELECT. Рядки вставляй у головну таблицю.', "Рік триває FROM ('2025-01-01') TO ('2026-01-01')."],
    explain: 'База сама розклала рядки. Подія 31 грудня о 23:50 потрапила у 2025 рік, подія рівно опівночі 1 січня вже у 2026.',
    tsql: "CREATE PARTITION FUNCTION pf_year (DATETIME2)\nAS RANGE RIGHT FOR VALUES ('2026-01-01');\n\nCREATE PARTITION SCHEME ps_year\nAS PARTITION pf_year ALL TO ([PRIMARY]);\n\nCREATE TABLE events_log (\n  id INT,\n  machine VARCHAR(10),\n  logged_at DATETIME2,\n  code VARCHAR(10)\n) ON ps_year (logged_at);\n\nINSERT INTO events_log\nSELECT * FROM events;",
    then: {
      kind: 'change', title: 'Старий рік не потрібен', text: 'Додай наприкінці команду, яка прибирає з events_log увесь 2025 рік разом із його партицією.',
      explain: 'DROP TABLE партиції прибирає весь файл одразу. DELETE видаляв би рядки по одному й лишив би порожню партицію.',
      right: ["CREATE TABLE events_log (\n  id INT,\n  machine TEXT,\n  logged_at TIMESTAMP,\n  code TEXT\n) PARTITION BY RANGE (logged_at);\n\nCREATE TABLE events_2025 PARTITION OF events_log\nFOR VALUES FROM ('2025-01-01') TO ('2026-01-01');\n\nCREATE TABLE events_2026 PARTITION OF events_log\nFOR VALUES FROM ('2026-01-01') TO ('2027-01-01');\n\nINSERT INTO events_log\nSELECT * FROM events;\n\nDROP TABLE events_2025;"],
      wrong: ["CREATE TABLE events_log (LIKE events) PARTITION BY RANGE (logged_at); CREATE TABLE events_2025 PARTITION OF events_log FOR VALUES FROM ('2025-01-01') TO ('2026-01-01'); CREATE TABLE events_2026 PARTITION OF events_log FOR VALUES FROM ('2026-01-01') TO ('2027-01-01'); INSERT INTO events_log SELECT * FROM events; DELETE FROM events_log WHERE logged_at < '2026-01-01';", "CREATE TABLE events_log (LIKE events) PARTITION BY RANGE (logged_at); CREATE TABLE events_2025 PARTITION OF events_log FOR VALUES FROM ('2025-01-01') TO ('2026-01-01'); CREATE TABLE events_2026 PARTITION OF events_log FOR VALUES FROM ('2026-01-01') TO ('2027-01-01'); INSERT INTO events_log SELECT * FROM events; DROP TABLE events_log;"],
    },
  },
  {
    id: 'sql-14-13', kind: 'bug', title: 'Партиції перетинаються', text: 'База відповіла: partition "log_feb" would overlap partition "log_jan". У партиції log_feb межі правильні. У якому рядку помилкова межа?',
    code: "CREATE TABLE log (id INT, day DATE) PARTITION BY RANGE (day);\nCREATE TABLE log_jan PARTITION OF log\n  FOR VALUES FROM ('2026-01-01') TO ('2026-02-02');\nCREATE TABLE log_feb PARTITION OF log\n  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');", lines: [3],
    explain: 'Січнева партиція забирає ще й 1 лютого. Її межа TO має бути 2026-02-01: сама ця дата в січень не входить.',
  },
  {
    id: 'sql-14-14', kind: 'code', title: 'Місце для решти', tables: ['repairs'], probe: parts('repairs_log'),
    text: 'Створи таблицю repairs_log зі стовпцями id INT, machine TEXT, started_at TIMESTAMP, поділену за діапазоном started_at. Партиції: repairs_2026_01 на січень 2026 року, repairs_2026_02 на лютий і repairs_other для всіх інших дат. Скопіюй у repairs_log ці три стовпці з repairs.',
    right: ["CREATE TABLE repairs_log (\n  id INT,\n  machine TEXT,\n  started_at TIMESTAMP\n) PARTITION BY RANGE (started_at);\n\nCREATE TABLE repairs_2026_01 PARTITION OF repairs_log\nFOR VALUES FROM ('2026-01-01') TO ('2026-02-01');\n\nCREATE TABLE repairs_2026_02 PARTITION OF repairs_log\nFOR VALUES FROM ('2026-02-01') TO ('2026-03-01');\n\nCREATE TABLE repairs_other PARTITION OF repairs_log\nDEFAULT;\n\nINSERT INTO repairs_log\nSELECT id, machine, started_at\nFROM repairs;"],
    wrong: ["CREATE TABLE repairs_log (id INT, machine TEXT, started_at TIMESTAMP) PARTITION BY RANGE (started_at); CREATE TABLE repairs_2026_01 PARTITION OF repairs_log FOR VALUES FROM ('2026-01-01') TO ('2026-02-01'); CREATE TABLE repairs_2026_02 PARTITION OF repairs_log FOR VALUES FROM ('2026-02-01') TO ('2026-03-01'); INSERT INTO repairs_log SELECT id, machine, started_at FROM repairs;", "CREATE TABLE repairs_log (id INT, machine TEXT, started_at TIMESTAMP) PARTITION BY RANGE (started_at); CREATE TABLE repairs_2026_01 PARTITION OF repairs_log FOR VALUES FROM ('2026-01-01') TO ('2026-02-01'); CREATE TABLE repairs_other PARTITION OF repairs_log DEFAULT; INSERT INTO repairs_log SELECT id, machine, started_at FROM repairs;", "CREATE TABLE repairs_log (id INT, machine TEXT, started_at TIMESTAMP) PARTITION BY RANGE (started_at); CREATE TABLE repairs_2026_01 PARTITION OF repairs_log FOR VALUES FROM ('2026-01-01') TO ('2026-01-28'); CREATE TABLE repairs_2026_02 PARTITION OF repairs_log FOR VALUES FROM ('2026-02-01') TO ('2026-02-28'); CREATE TABLE repairs_other PARTITION OF repairs_log DEFAULT; INSERT INTO repairs_log SELECT id, machine, started_at FROM repairs;"],
    hints: ['Для решти дат є партиція без меж.', 'CREATE TABLE назва PARTITION OF головна DEFAULT; без FOR VALUES.'],
    explain: 'Ремонти 5 і 6 були в березні, тому потрапили в repairs_other. На роботі стеж, щоб така партиція не росла: для нового місяця створюють окрему.',
    tsql: "CREATE PARTITION FUNCTION pf_repairs (DATETIME2)\nAS RANGE RIGHT FOR VALUES ('2026-01-01', '2026-02-01', '2026-03-01');\n\nCREATE PARTITION SCHEME ps_repairs\nAS PARTITION pf_repairs ALL TO ([PRIMARY]);\n\nCREATE TABLE repairs_log (\n  id INT,\n  machine VARCHAR(10),\n  started_at DATETIME2\n) ON ps_repairs (started_at);\n\nINSERT INTO repairs_log\nSELECT id, machine, started_at FROM repairs;\n-- крайні партиції самі приймають усі інші дати",
    then: {
      kind: 'line', quote: 'DEFAULT', ask: 'Що станеться з копіюванням, якщо не створити цю партицію?',
      options: ['INSERT дасть помилку, і не скопіюється нічого', 'Скопіюються лише січень і лютий', 'Березень потрапить у лютневу партицію'],
      explain: 'Для березневих рядків немає партиції, тому весь INSERT скасовується, а не лише ці два рядки.',
      proof: "CREATE TABLE repairs_log (id INT, machine TEXT, started_at TIMESTAMP) PARTITION BY RANGE (started_at); CREATE TABLE repairs_2026_01 PARTITION OF repairs_log FOR VALUES FROM ('2026-01-01') TO ('2026-02-01'); CREATE TABLE repairs_2026_02 PARTITION OF repairs_log FOR VALUES FROM ('2026-02-01') TO ('2026-03-01'); CREATE TEMP TABLE result (v BOOLEAN); DO $$ BEGIN INSERT INTO repairs_log SELECT id, machine, started_at FROM repairs; INSERT INTO result VALUES (false); EXCEPTION WHEN check_violation THEN INSERT INTO result VALUES (true); END $$; SELECT v AND (SELECT COUNT(*) = 0 FROM repairs_log) FROM result",
    },
  },
  {
    id: 'sql-14-15', kind: 'choice', title: 'Два читання', text: 'PostgreSQL, рівень READ COMMITTED. У своїй транзакції ти двічі читаєш qty замовлення 103. Між читаннями інша сесія змінила 80 на 90 і зробила COMMIT. Що покаже друге читання?',
    options: ['90', '80', 'Помилку, бо рядок змінено'],
    explain: 'На READ COMMITTED кожен запит бачить усе, що підтверджено до його початку. Таке явище називають non-repeatable read.',
  },
  {
    id: 'sql-14-16', kind: 'choice', title: 'Звіт із трьох запитів', text: 'Три SELECT в одній транзакції PostgreSQL мають бачити ті самі дані, навіть якщо інші їх змінюють. Якого найнижчого рівня вистачить?',
    options: ['REPEATABLE READ', 'READ COMMITTED', 'READ UNCOMMITTED', 'SERIALIZABLE'],
    explain: 'REPEATABLE READ тримає один знімок даних на всю транзакцію. SERIALIZABLE теж підійде, але він суворіший, ніж потрібно.',
  },
  // ---- перевірка, набір А
  {
    id: 'sql-14-a1', kind: 'code', title: 'Зміни оператора', tables: ['shifts'], probe: INDEXES,
    text: "Табель шукає зміни одного оператора за період: WHERE worked_on >= '2026-03-01' AND worked_on < '2026-04-01' AND operator_id = 2. Створи для shifts один індекс на обидва стовпці в найкращому для цього запиту порядку. Назва індексу довільна.",
    right: ['CREATE INDEX idx_shifts_operator_day\nON shifts (operator_id, worked_on);'],
    wrong: ['CREATE INDEX idx_shifts ON shifts (worked_on, operator_id);', 'CREATE INDEX idx_shifts ON shifts (operator_id);', 'CREATE INDEX idx_a ON shifts (operator_id); CREATE INDEX idx_b ON shifts (worked_on);'],
    explain: 'Порядок умов у WHERE не важливий. В індексі першим стоїть стовпець із рівністю, другим із діапазоном.', tsql: 'same',
  },
  {
    id: 'sql-14-a2', kind: 'code', title: 'Лютневі ремонти', tables: ['repairs'], probe: sargable('feb_repairs', 'repairs', 'started_at', "VALUES (7, 'M1', '2026-02-28 15:00', NULL, NULL), (8, 'M2', '2026-03-01 00:00', NULL, NULL)"),
    text: "Запит бере ремонти, розпочаті в лютому 2026 року: SELECT id, machine, started_at FROM repairs WHERE TO_CHAR(started_at, 'YYYY-MM') = '2026-02'. Перепиши умову так, щоб індекс на started_at міг допомогти, і збережи запит як view feb_repairs. Стовпці й рядки мають лишитися ті самі.",
    right: ["CREATE VIEW feb_repairs AS\nSELECT id, machine, started_at\nFROM repairs\nWHERE started_at >= '2026-02-01'\n  AND started_at < '2026-03-01';"],
    wrong: ["CREATE VIEW feb_repairs AS SELECT id, machine, started_at FROM repairs WHERE TO_CHAR(started_at, 'YYYY-MM') = '2026-02';", "CREATE VIEW feb_repairs AS SELECT id, machine, started_at FROM repairs WHERE started_at BETWEEN '2026-02-01' AND '2026-02-28';", "CREATE VIEW feb_repairs AS SELECT id, machine, started_at FROM repairs WHERE started_at BETWEEN '2026-02-01' AND '2026-03-01';", "CREATE VIEW feb_repairs AS SELECT id, machine, started_at FROM repairs WHERE EXTRACT(MONTH FROM started_at) = 2 AND EXTRACT(YEAR FROM started_at) = 2026;"],
    explain: 'Діапазон бере весь лютий до останньої секунди. Перевірка додала ремонти 28 лютого о 15:00 і рівно опівночі 1 березня, щоб перевірити обидві межі.', tsql: 'same',
  },
  {
    id: 'sql-14-a3', kind: 'choice', title: 'Прочитай план', text: 'Таблиця stops велика, а запит повертає кілька рядків. Що каже цей план?',
    code: "Seq Scan on stops\n  Filter: (machine = 'M2'::text)",
    options: ['Прочитано всю таблицю, індекс не використано', 'Рядки M2 знайдено через індекс', 'Прочитано лише рядки M2, решту пропущено', 'Таблиця stops не має рядків M2'],
    explain: 'Seq Scan читає кожен рядок, а Filter відкидає зайві вже після читання. Для рідкісного значення тут варто спробувати індекс на machine.',
  },
  {
    id: 'sql-14-a4', kind: 'code', title: 'Незакінчені ремонти', tables: ['repairs'], probe: INDEXES,
    text: 'Диспетчер постійно шукає за machine ремонти, які ще тривають: у них ended_at порожній. Створи на repairs індекс за стовпцем machine, у який потраплять лише такі рядки. Назва індексу довільна.',
    right: ['CREATE INDEX idx_repairs_running\nON repairs (machine)\nWHERE ended_at IS NULL;'],
    wrong: ['CREATE INDEX idx_repairs_running ON repairs (machine);', 'CREATE INDEX idx_repairs_running ON repairs (machine) WHERE ended_at IS NOT NULL;', 'CREATE INDEX idx_repairs_running ON repairs (machine, ended_at);', 'CREATE INDEX idx_repairs_running ON repairs (machine) WHERE ended_at = NULL;'],
    explain: 'Закінчених ремонтів з роками стає багато, а в цей індекс вони не потрапляють. Порожнє значення перевіряє IS NULL.', tsql: 'same',
  },
  {
    id: 'sql-14-a5', kind: 'code', title: 'Випуск по місяцях', tables: ['production'], probe: `INSERT INTO output_log VALUES (90, 'M1', '2026-03-31', 10), (91, 'M1', '2026-04-01', 10); ${parts('output_log')}`,
    text: 'Створи таблицю output_log зі стовпцями id INT, machine TEXT, work_date DATE, qty INT, поділену за діапазоном work_date. Партиція output_2026_03 на весь березень 2026 року, output_2026_04 на весь квітень. Скопіюй у output_log ці чотири стовпці з production. Перевірка додасть рядки за 31 березня і 1 квітня.',
    right: ["CREATE TABLE output_log (\n  id INT,\n  machine TEXT,\n  work_date DATE,\n  qty INT\n) PARTITION BY RANGE (work_date);\n\nCREATE TABLE output_2026_03 PARTITION OF output_log\nFOR VALUES FROM ('2026-03-01') TO ('2026-04-01');\n\nCREATE TABLE output_2026_04 PARTITION OF output_log\nFOR VALUES FROM ('2026-04-01') TO ('2026-05-01');\n\nINSERT INTO output_log\nSELECT id, machine, work_date, qty\nFROM production;"],
    wrong: ["CREATE TABLE output_log (id INT, machine TEXT, work_date DATE, qty INT) PARTITION BY RANGE (work_date); CREATE TABLE output_2026_03 PARTITION OF output_log FOR VALUES FROM ('2026-03-01') TO ('2026-03-31'); CREATE TABLE output_2026_04 PARTITION OF output_log FOR VALUES FROM ('2026-04-01') TO ('2026-04-30'); INSERT INTO output_log SELECT id, machine, work_date, qty FROM production;", "CREATE TABLE output_log (id INT, machine TEXT, work_date DATE, qty INT) PARTITION BY RANGE (work_date); CREATE TABLE output_2026_03 PARTITION OF output_log FOR VALUES FROM ('2026-03-01') TO ('2026-04-01'); CREATE TABLE output_2026_04 PARTITION OF output_log FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');", 'CREATE TABLE output_log AS SELECT id, machine, work_date, qty FROM production;'],
    explain: 'TO показує перший день, який уже не входить. Тому березень закінчується межею 2026-04-01.',
    tsql: "CREATE PARTITION FUNCTION pf_output (DATE)\nAS RANGE RIGHT FOR VALUES ('2026-04-01');\n\nCREATE PARTITION SCHEME ps_output\nAS PARTITION pf_output ALL TO ([PRIMARY]);\n\nCREATE TABLE output_log (\n  id INT,\n  machine VARCHAR(10),\n  work_date DATE,\n  qty INT\n) ON ps_output (work_date);\n\nINSERT INTO output_log\nSELECT id, machine, work_date, qty FROM production;",
  },
  {
    id: 'sql-14-a6', kind: 'bug', title: 'Запит від AI', text: 'У materials мільйони рядків, є індекси на supplier і на price. Який рядок не дає шукати в індексі на price?',
    code: "SELECT id, name\nFROM materials\nWHERE supplier = 'Nord'\n  AND price * 1.2 > 3\nORDER BY name;", lines: [4],
    explain: 'Індекс зберігає price, а не price * 1.2. Обчислення переносять праворуч: price > 3 / 1.2.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-14-b1', kind: 'code', title: 'Великі партії виробу', tables: ['work_orders'], probe: INDEXES,
    text: "Планувальник шукає великі замовлення одного виробу: WHERE qty > 40 AND product = 'Frame'. Створи для work_orders один індекс на обидва стовпці в найкращому для цього запиту порядку. Назва індексу довільна.",
    right: ['CREATE INDEX idx_orders_product_qty\nON work_orders (product, qty);'],
    wrong: ['CREATE INDEX idx_orders ON work_orders (qty, product);', 'CREATE INDEX idx_orders ON work_orders (product);', "CREATE INDEX idx_orders ON work_orders (qty) WHERE product = 'Frame';"],
    explain: 'Для product у запиті рівність, тому він перший. Усередині одного виробу рядки впорядковані за qty.', tsql: 'same',
  },
  {
    id: 'sql-14-b2', kind: 'code', title: 'Строк плюс два тижні', tables: ['work_orders'], probe: sargable('late_orders', 'work_orders', 'due', "VALUES (120, 'Door', 5, 'open', '2026-03-11', 2), (121, 'Door', 5, 'open', '2026-03-13', 2)"),
    text: "Запит шукає замовлення: SELECT id, product, due FROM work_orders WHERE due + 14 > '2026-03-25'. Стовпець due має тип DATE, 14 це дні. Перепиши умову так, щоб індекс на due міг допомогти, і збережи запит як view late_orders. Стовпці й рядки мають лишитися ті самі.",
    right: ["CREATE VIEW late_orders AS\nSELECT id, product, due\nFROM work_orders\nWHERE due > '2026-03-11';", "CREATE VIEW late_orders AS SELECT id, product, due FROM work_orders WHERE due >= '2026-03-12';", "CREATE VIEW late_orders AS SELECT id, product, due FROM work_orders WHERE due > DATE '2026-03-25' - 14;"],
    wrong: ["CREATE VIEW late_orders AS SELECT id, product, due FROM work_orders WHERE due + 14 > '2026-03-25';", "CREATE VIEW late_orders AS SELECT id, product, due FROM work_orders WHERE due >= '2026-03-11';", "CREATE VIEW late_orders AS SELECT id, product, due FROM work_orders WHERE due > '2026-04-08';", "CREATE VIEW late_orders AS SELECT id, product, due FROM work_orders WHERE due - DATE '2026-03-25' > -14;"],
    explain: 'Від 25 березня відняли 14 днів і отримали 11 березня. Стовпець стоїть сам, і база може шукати його в індексі.', tsql: 'same',
  },
  {
    id: 'sql-14-b3', kind: 'choice', title: 'Що зміниться в плані', text: 'Таблиця work_orders велика. Запит має WHERE id = 103, і план такий. Що буде, якщо написати WHERE id + 0 = 103?',
    code: 'Index Scan using work_orders_pkey on work_orders\n  Index Cond: (id = 103)',
    options: ['База прочитає всю таблицю', 'План лишиться таким самим', 'Запит поверне інший рядок', 'Запит зупиниться з помилкою'],
    explain: 'Рядок буде той самий, але обчислення над id не дає шукати в індексі. У плані з’явиться Seq Scan і Filter.',
  },
  {
    id: 'sql-14-b4', kind: 'code', title: 'Лише матеріали Nord', tables: ['materials'], probe: INDEXES,
    text: "Склад щогодини перевіряє запаси одного постачальника: WHERE supplier = 'Nord' AND stock < 100. Створи на materials індекс за стовпцем stock, у який потраплять лише матеріали Nord. Назва індексу довільна.",
    right: ["CREATE INDEX idx_nord_stock\nON materials (stock)\nWHERE supplier = 'Nord';"],
    wrong: ['CREATE INDEX idx_nord_stock ON materials (stock);', 'CREATE INDEX idx_nord_stock ON materials (supplier, stock);', "CREATE INDEX idx_nord_stock ON materials (stock) WHERE supplier <> 'Nord';", "CREATE UNIQUE INDEX idx_nord_stock ON materials (stock) WHERE supplier = 'Nord';"],
    explain: 'Умова WHERE в індексі лишає в ньому тільки потрібного постачальника. Для інших запитів цей індекс не підійде.', tsql: 'same',
  },
  {
    id: 'sql-14-b5', kind: 'code', title: 'Ремонти по кварталах', tables: ['repairs'], probe: `INSERT INTO repairs_by_quarter VALUES (90, 'M1', '2026-04-01 00:00'); ${parts('repairs_by_quarter')}`,
    text: 'Створи таблицю repairs_by_quarter зі стовпцями id INT, machine TEXT, started_at TIMESTAMP, поділену за діапазоном started_at. Партиція repairs_q1 на січень, лютий і березень 2026 року, repairs_q2 на квітень, травень і червень. Скопіюй у таблицю ці три стовпці з repairs. Перевірка додасть ремонт рівно опівночі 1 квітня.',
    right: ["CREATE TABLE repairs_by_quarter (\n  id INT,\n  machine TEXT,\n  started_at TIMESTAMP\n) PARTITION BY RANGE (started_at);\n\nCREATE TABLE repairs_q1 PARTITION OF repairs_by_quarter\nFOR VALUES FROM ('2026-01-01') TO ('2026-04-01');\n\nCREATE TABLE repairs_q2 PARTITION OF repairs_by_quarter\nFOR VALUES FROM ('2026-04-01') TO ('2026-07-01');\n\nINSERT INTO repairs_by_quarter\nSELECT id, machine, started_at\nFROM repairs;"],
    wrong: ["CREATE TABLE repairs_by_quarter (id INT, machine TEXT, started_at TIMESTAMP) PARTITION BY RANGE (started_at); CREATE TABLE repairs_q1 PARTITION OF repairs_by_quarter FOR VALUES FROM ('2026-01-01') TO ('2026-03-31'); CREATE TABLE repairs_q2 PARTITION OF repairs_by_quarter FOR VALUES FROM ('2026-04-01') TO ('2026-06-30'); INSERT INTO repairs_by_quarter SELECT id, machine, started_at FROM repairs;", "CREATE TABLE repairs_by_quarter (id INT, machine TEXT, started_at TIMESTAMP) PARTITION BY RANGE (started_at); CREATE TABLE repairs_q1 PARTITION OF repairs_by_quarter FOR VALUES FROM ('2026-01-01') TO ('2026-04-02'); CREATE TABLE repairs_q2 PARTITION OF repairs_by_quarter FOR VALUES FROM ('2026-04-02') TO ('2026-07-01'); INSERT INTO repairs_by_quarter SELECT id, machine, started_at FROM repairs;", 'CREATE TABLE repairs_by_quarter AS SELECT id, machine, started_at FROM repairs;'],
    explain: 'Ремонт 6 почався 31 березня о 10:00. З межею 2026-03-31 він не знайшов би партиції, і копіювання зупинилося б.',
    tsql: "CREATE PARTITION FUNCTION pf_quarter (DATETIME2)\nAS RANGE RIGHT FOR VALUES ('2026-04-01');\n\nCREATE PARTITION SCHEME ps_quarter\nAS PARTITION pf_quarter ALL TO ([PRIMARY]);\n\nCREATE TABLE repairs_by_quarter (\n  id INT,\n  machine VARCHAR(10),\n  started_at DATETIME2\n) ON ps_quarter (started_at);\n\nINSERT INTO repairs_by_quarter\nSELECT id, machine, started_at FROM repairs;",
  },
  {
    id: 'sql-14-b6', kind: 'bug', title: 'Пошук коду', text: 'На code є звичайний індекс, усі коди записані великими літерами. Запит усе одно читає всю таблицю events. Який рядок це спричиняє?',
    code: "SELECT id, machine, logged_at\nFROM events\nWHERE logged_at IS NOT NULL\n  AND LOWER(code) = 'e101'\nORDER BY id;", lines: [4],
    explain: "В індексі лежить code, а не LOWER(code). Якщо всі коди великими літерами, досить написати code = 'E101'.",
  },
]

export const gaps: Record<string, string[][]> = {
  s211: [['SCHEME', 'LEFT', 'FUNCTION'], ['FUNCTION', 'RIGHT', 'SCHEME']],
  s189: [['TABLE', 'ON', 'UNIQUE'], ['INDEX', 'FROM', 'DISTINCT']],
  s194: [['>', '<='], ['<=', '>']],
  s196: [['HAVING'], ['ON']],
  s197: [['sp_help_index'], ['SHOW INDEX']],
  s200: [['Score', 'Country'], ['Country', 'CustomerID']],
}

export const topic: Topic = {
  id: 'sql-14', name: 'Індекси та продуктивність', sub: 'Чому запит повільний і що з цим зробити.', video: '18:23:42',
  can: ['створити індекс під конкретний запит', 'прочитати простий план EXPLAIN', 'переписати умову, щоб індекс міг допомогти', 'поділити таблицю на партиції за датою'],
  atWork: 'Звіт по журналу подій став повільним: дивишся план, прибираєш функцію з умови, додаєш індекс, а старі місяці тримаєш в окремих партиціях.',
  lessons: [
    {
      id: 'sql-14-1', title: 'Індекси: які бувають і скільки коштують', file: '14_indexes.sql', video: '18:23:42',
      tasks: ['s189', 's187', 'sql-14-01', 's190', 's188', 's200', 'sql-14-02', 's196', 'sql-14-03', 's197', 's195'],
      theory: [
        {
          title: 'Індекс шукає без читання всієї таблиці', text: 'Це окрема впорядкована структура з посиланнями на рядки. Тут 10 000 рядків створює generate_series, а EXPLAIN показує, як база шукатиме.', tables: [],
          code: 'CREATE TABLE logs AS\nSELECT g AS id, g % 500 AS part_no\nFROM generate_series(1, 10000) AS g;\n\nCREATE INDEX idx_logs_id ON logs (id);\nANALYZE logs;\n\nEXPLAIN (COSTS OFF)\nSELECT * FROM logs WHERE id = 77;', tryIt: 'Прибери CREATE INDEX: замість Index Scan буде Seq Scan, тобто читання всієї таблиці.', mistake: 'Додати індекс на кожен стовпець. Кожен INSERT мусить оновити їх усі, і запис стає повільнішим.',
        },
        {
          title: 'У складеному індексі важливий порядок', text: 'Індекс (machine, day) впорядкований спершу за machine, а всередині за day. Першим став стовпець із рівністю, далі стовпець із діапазоном.', tables: [],
          code: "CREATE TABLE logs AS\nSELECT g AS id, g % 200 AS machine, DATE '2026-01-01' + g % 365 AS day\nFROM generate_series(1, 10000) AS g;\n\nCREATE INDEX idx_logs_machine_day ON logs (machine, day);\nANALYZE logs;\n\nEXPLAIN (COSTS OFF)\nSELECT * FROM logs\nWHERE machine = 7 AND day >= '2026-12-01';", tryIt: 'Прибери з умови machine: пошук лише за другим стовпцем у цьому індексі базі невигідний.', mistake: 'Очікувати, що індекс (A, B) так само добре допоможе запиту лише за B.',
        },
        {
          title: 'UNIQUE і partial index', text: 'UNIQUE відхиляє повтори. Індекс із WHERE містить лише частину рядків, тому він менший і дешевший для запису.', tables: ['repairs'],
          code: 'CREATE UNIQUE INDEX idx_repairs_id ON repairs (id);\n\nCREATE INDEX idx_repairs_costly\nON repairs (machine)\nWHERE cost > 300;\n\nSELECT indexname, indexdef\nFROM pg_indexes\nWHERE tablename = \'repairs\';', tryIt: 'Додай перед SELECT ще один INSERT з id 1 і прочитай помилку.', mistake: 'Partial index не допоможе запиту, у якому немає його умови.',
        },
      ],
    },
    {
      id: 'sql-14-2', title: 'EXPLAIN і умови під індекс', file: '14_explain_sargable.sql', video: '20:20:31',
      tasks: ['s191', 'sql-14-04', 's192', 's193', 'sql-14-05', 'sql-14-06', 's194', 's198', 'sql-14-07', 'sql-14-08', 'sql-14-09'],
      theory: [
        {
          title: 'EXPLAIN показує план', text: 'Seq Scan читає всю таблицю, Index Scan шукає через індекс. Bitmap Heap Scan теж використовує індекс, коли рядків більше.', tables: [],
          code: 'CREATE TABLE logs AS\nSELECT g AS id, g % 5 AS line\nFROM generate_series(1, 10000) AS g;\n\nCREATE INDEX idx_logs_line ON logs (line);\nCREATE INDEX idx_logs_id ON logs (id);\nANALYZE logs;\n\nEXPLAIN (COSTS OFF)\nSELECT * FROM logs WHERE id = 500;', tryIt: 'Заміни умову на id > 5: майже всі рядки підходять, і база вибере Seq Scan.', mistake: 'Вважати Seq Scan помилкою. Для малої таблиці або більшості рядків це найшвидший шлях.',
        },
        {
          title: 'Функція над стовпцем заважає індексу', text: 'Індекс зберігає сам стовпець, а не результат обчислення. Умову, яка може шукати в індексі, називають sargable.', tables: [],
          code: "CREATE TABLE logs AS\nSELECT g AS id, TIMESTAMP '2026-01-01' + g * INTERVAL '1 hour' AS logged_at\nFROM generate_series(1, 10000) AS g;\n\nCREATE INDEX idx_logs_time ON logs (logged_at);\nANALYZE logs;\n\nEXPLAIN (COSTS OFF)\nSELECT * FROM logs\nWHERE logged_at >= '2026-01-10'\n  AND logged_at < '2026-01-11';", tryIt: "Заміни обидві умови на CAST(logged_at AS DATE) = '2026-01-10' і порівняй план.", mistake: 'BETWEEN з останнім днем місяця. Для TIMESTAMP він губить усе після 00:00 цього дня.',
        },
        {
          title: 'Індекс на вираз', text: 'Якщо умову змінити не можна, в індекс кладуть сам вираз. Він має збігатися з тим, що стоїть у WHERE.', tables: [],
          code: "CREATE TABLE users AS\nSELECT g AS id, 'User' || g || '@example.com' AS email\nFROM generate_series(1, 5000) AS g;\n\nCREATE INDEX idx_users_email ON users (LOWER(email));\nANALYZE users;\n\nEXPLAIN (COSTS OFF)\nSELECT * FROM users\nWHERE LOWER(email) = 'user77@example.com';", tryIt: 'В індексі заміни LOWER(email) на email: у плані з’явиться Seq Scan.', mistake: 'Створити індекс на email і шукати за LOWER(email).',
        },
      ],
    },
    {
      id: 'sql-14-3', title: 'Партиції та ізоляція транзакцій', file: '14_partitions.sql', video: '21:11:03',
      tasks: ['sql-14-10', 's209', 's212', 's210', 's211', 'sql-14-11', 'sql-14-12', 'sql-14-13', 'sql-14-14', 's158', 's159', 'sql-14-15', 'sql-14-16'],
      theory: [
        {
          title: 'Одна таблиця, кілька частин', text: 'PARTITION BY RANGE ділить таблицю за діапазонами. Ти працюєш із головною таблицею, а база сама вибирає партицію.', tables: [],
          code: "CREATE TABLE sensor_log (id INT, day DATE) PARTITION BY RANGE (day);\n\nCREATE TABLE sensor_2025 PARTITION OF sensor_log\nFOR VALUES FROM ('2025-01-01') TO ('2026-01-01');\nCREATE TABLE sensor_2026 PARTITION OF sensor_log\nFOR VALUES FROM ('2026-01-01') TO ('2027-01-01');\n\nINSERT INTO sensor_log VALUES (1, '2025-12-31'), (2, '2026-01-01');\n\nSELECT tableoid::regclass AS part, id, day\nFROM sensor_log;", tryIt: 'Додай рядок із датою 2027-05-01 і прочитай помилку.', mistake: 'Писати в TO останній день. Межа TO не входить, тож цей день загубиться.',
        },
        {
          title: 'Читаються лише потрібні партиції', text: 'База порівнює умову з межами й пропускає зайве. Це partition pruning.', tables: [],
          code: "CREATE TABLE sensor_log (id INT, day DATE) PARTITION BY RANGE (day);\nCREATE TABLE sensor_2025 PARTITION OF sensor_log\nFOR VALUES FROM ('2025-01-01') TO ('2026-01-01');\nCREATE TABLE sensor_2026 PARTITION OF sensor_log\nFOR VALUES FROM ('2026-01-01') TO ('2027-01-01');\n\nEXPLAIN (COSTS OFF)\nSELECT * FROM sensor_log\nWHERE day >= '2026-03-01';", tryIt: 'Заміни умову на EXTRACT(YEAR FROM day) = 2026: у плані будуть обидві партиції.', mistake: 'Ділити за стовпцем, якого немає в умовах запитів. Тоді база читатиме всі партиції.',
        },
        {
          title: 'DEFAULT і видалення старого', text: 'Партиція DEFAULT приймає рядки, для яких немає діапазону. Старий період прибирає DROP TABLE його партиції, без повільного DELETE.', tables: [],
          code: "CREATE TABLE sensor_log (id INT, day DATE) PARTITION BY RANGE (day);\nCREATE TABLE sensor_2025 PARTITION OF sensor_log\nFOR VALUES FROM ('2025-01-01') TO ('2026-01-01');\nCREATE TABLE sensor_other PARTITION OF sensor_log DEFAULT;\n\nINSERT INTO sensor_log VALUES (1, '2025-06-01'), (2, '2030-01-01');\nDROP TABLE sensor_2025;\n\nSELECT tableoid::regclass AS part, id, day\nFROM sensor_log;", tryIt: 'Прибери DROP TABLE: повернеться рядок 1.', mistake: 'Забути створити партицію на новий місяць. Без DEFAULT вставка зупиниться, з DEFAULT усе складеться в одну купу.',
        },
        {
          title: 'Рівень ізоляції: чи видно чужі зміни', text: 'READ COMMITTED стоїть у PostgreSQL за замовчуванням: кожен запит бачить усе, що підтверджено до його початку. REPEATABLE READ тримає один знімок даних на всю транзакцію.', tables: [],
          code: 'BEGIN ISOLATION LEVEL REPEATABLE READ;\nSHOW transaction_isolation;\nCOMMIT;', tryIt: 'Прибери ISOLATION LEVEL REPEATABLE READ і подивись на рівень за замовчуванням.', mistake: 'Ставити SERIALIZABLE всюди. Частина транзакцій зупинятиметься з помилкою, і їх треба запускати знову.',
        },
      ],
    },
  ],
  checks: [
    ['sql-14-a1', 'sql-14-a2', 'sql-14-a3', 'sql-14-a4', 'sql-14-a5', 'sql-14-a6'],
    ['sql-14-b1', 'sql-14-b2', 'sql-14-b3', 'sql-14-b4', 'sql-14-b5', 'sql-14-b6'],
  ],
  weak: { 'sql-14-a1': 1, 'sql-14-a2': 2, 'sql-14-a3': 2, 'sql-14-a4': 1, 'sql-14-a5': 3, 'sql-14-a6': 2, 'sql-14-b1': 1, 'sql-14-b2': 2, 'sql-14-b3': 2, 'sql-14-b4': 1, 'sql-14-b5': 3, 'sql-14-b6': 2 },
}
