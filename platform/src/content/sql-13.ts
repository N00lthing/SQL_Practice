import { tries } from './probes'
import type { Task, Topic } from './types'

const STOCK = 'SELECT id, name, stock FROM materials ORDER BY id'
const STOPS = 'SELECT id, machine, minutes FROM stops ORDER BY id'
/** Що роль може робити з кожною таблицею. */
const rights = (role: string, ...tables: string[]) => `SELECT t AS "таблиця", ${[['SELECT', 'читає'], ['INSERT', 'додає'], ['UPDATE', 'змінює'], ['DELETE', 'видаляє']]
  .map(([p, name]) => `CASE WHEN has_table_privilege('${role}', t, '${p}') THEN 'так' ELSE 'ні' END AS "${name}"`).join(', ')} FROM (VALUES ${tables.map((t) => `('${t}')`).join(', ')}) x(t) ORDER BY t`

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-13-01', kind: 'code', title: 'Відкриті замовлення', tables: ['work_orders'],
    probe: "INSERT INTO work_orders VALUES (120, 'Door', 10, 'open', '2026-04-01', 2), (121, 'Door', 5, 'done', '2026-04-01', 2); SELECT * FROM v_open_orders ORDER BY id",
    text: 'Створи view v_open_orders зі стовпцями id, product, due. У ньому мають бути лише замовлення з work_orders зі статусом open. Перевірка додасть у work_orders нові рядки й подивиться, чи view їх бачить.',
    right: ["CREATE VIEW v_open_orders AS\nSELECT id, product, due\nFROM work_orders\nWHERE status = 'open';", "CREATE OR REPLACE VIEW v_open_orders AS SELECT id, product, due FROM work_orders WHERE status = 'open';"],
    wrong: ["CREATE TABLE v_open_orders AS SELECT id, product, due FROM work_orders WHERE status = 'open';", 'CREATE VIEW v_open_orders AS SELECT id, product, due FROM work_orders;', "SELECT id, product, due FROM work_orders WHERE status = 'open';", "CREATE VIEW v_open_orders AS SELECT * FROM work_orders WHERE status = 'open';"],
    hints: ['Спершу напиши звичайний SELECT і перевір його. Потім дай йому назву.', 'Перед SELECT додай рядок CREATE VIEW назва AS.'],
    explain: 'View виконує свій запит щоразу, коли його читають. Тому нове відкрите замовлення 120 з’явилося саме, а закрите 121 ні.', tsql: 'same',
    then: {
      kind: 'line', quote: 'CREATE VIEW', ask: 'Що база збереже після цієї команди?',
      options: ['Текст запиту', 'Копію рядків work_orders', 'Лише id відкритих замовлень'],
      explain: 'Власних рядків у view немає. Дані щоразу беруться з work_orders.',
      proof: "CREATE VIEW v_open_orders AS SELECT id, product, due FROM work_orders WHERE status = 'open'; DELETE FROM work_orders; SELECT count(*) = 0 AND (SELECT relkind = 'v' FROM pg_class WHERE relname = 'v_open_orders') FROM v_open_orders",
    },
  },
  {
    id: 'sql-13-02', kind: 'choice', title: 'Прибрати стовпець', text: 'У PostgreSQL є view зі стовпцями id, product, due. Стовпець due більше не потрібен. CREATE OR REPLACE VIEW без due дає помилку. Що зробити?',
    options: ['DROP VIEW, потім CREATE VIEW без due', 'REFRESH VIEW без due', 'DELETE due FROM view', 'UPDATE view SET due = NULL'],
    explain: 'OR REPLACE може змінити умову або додати стовпець у кінець. Прибрати стовпець так не можна, тому view створюють заново. Дані при цьому не зникають: вони лежать у таблиці.',
  },
  {
    id: 'sql-13-03', kind: 'bug', title: 'Чужий view не створюється', text: 'База відповіла: column "machine" specified more than once. У якому рядку зайвий стовпець?',
    code: 'CREATE VIEW v_stop_names AS\nSELECT s.id,\n       s.machine,\n       s.minutes,\n       m.machine,\n       m.name\nFROM stops s\nJOIN machines m ON m.machine = s.machine;', lines: [5],
    explain: 'У звичайному SELECT дві однакові назви дозволені, а у view кожен стовпець має бути з унікальною назвою. Другий machine не потрібен, бо JOIN зрівняв обидва.',
  },
  {
    id: 'sql-13-04', kind: 'code', title: 'Простої всіх машин', tables: ['machines', 'stops'],
    probe: "INSERT INTO stops VALUES (7, 'M4', '2026-03-06', 30); SELECT * FROM v_downtime ORDER BY machine",
    text: 'Створи view v_downtime для всіх машин із machines. Стовпці: machine, name і minutes, сума хвилин простою зі stops. Якщо простоїв немає або тривалість не вписали, покажи 0. Перевірка додасть один простій для M4.',
    right: ['CREATE VIEW v_downtime AS\nSELECT m.machine,\n       m.name,\n       COALESCE(SUM(s.minutes), 0) AS minutes\nFROM machines m\nLEFT JOIN stops s ON s.machine = m.machine\nGROUP BY m.machine, m.name;', 'CREATE VIEW v_downtime AS SELECT machine, name, COALESCE((SELECT SUM(minutes) FROM stops s WHERE s.machine = m.machine), 0) AS minutes FROM machines m;'],
    wrong: ['CREATE VIEW v_downtime AS SELECT m.machine, m.name, COALESCE(SUM(s.minutes), 0) AS minutes FROM machines m JOIN stops s ON s.machine = m.machine GROUP BY m.machine, m.name;', 'CREATE VIEW v_downtime AS SELECT m.machine, m.name, SUM(s.minutes) AS minutes FROM machines m LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.machine, m.name;', 'CREATE VIEW v_downtime AS SELECT m.machine, m.name, COALESCE(SUM(s.minutes), 0) FROM machines m LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.machine, m.name;'],
    hints: ['Щоб лишилися машини без простоїв, з’єднай таблиці через LEFT JOIN.', 'COALESCE(SUM(…), 0) AS minutes, а в GROUP BY стоять machine і name.'],
    explain: 'JOIN і COALESCE тепер сховані у view. Хто робить звіт, пише простий SELECT і не повторює цю логіку.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише довгі простої', text: 'Зміни view: лиши тільки машини, у яких сума minutes більша за 30.',
      explain: 'Умова стосується суми групи, тому потрібен HAVING. Рівно 30 хвилин у M4 не підходить.',
      right: ['CREATE VIEW v_downtime AS\nSELECT m.machine,\n       m.name,\n       COALESCE(SUM(s.minutes), 0) AS minutes\nFROM machines m\nLEFT JOIN stops s ON s.machine = m.machine\nGROUP BY m.machine, m.name\nHAVING SUM(s.minutes) > 30;', 'CREATE VIEW v_downtime AS SELECT m.machine, m.name, SUM(s.minutes) AS minutes FROM machines m JOIN stops s ON s.machine = m.machine GROUP BY m.machine, m.name HAVING SUM(s.minutes) > 30;'],
      wrong: ['CREATE VIEW v_downtime AS SELECT m.machine, m.name, SUM(s.minutes) AS minutes FROM machines m JOIN stops s ON s.machine = m.machine WHERE s.minutes > 30 GROUP BY m.machine, m.name;', 'CREATE VIEW v_downtime AS SELECT m.machine, m.name, SUM(s.minutes) AS minutes FROM machines m JOIN stops s ON s.machine = m.machine GROUP BY m.machine, m.name HAVING SUM(s.minutes) >= 30;'],
    },
  },
  {
    id: 'sql-13-05', kind: 'choice', title: 'Два view, різні числа', text: 'Спочатку активні три машини: M1, M2 і M4. Що поверне останній запит?',
    code: "CREATE VIEW v AS\nSELECT * FROM machines WHERE status = 'active';\nCREATE MATERIALIZED VIEW mv AS\nSELECT * FROM machines WHERE status = 'active';\n\nUPDATE machines SET status = 'active' WHERE machine = 'M3';\n\nSELECT (SELECT COUNT(*) FROM v) AS v,\n       (SELECT COUNT(*) FROM mv) AS mv;",
    options: ['v = 4, mv = 3', 'v = 3, mv = 4', 'v = 4, mv = 4', 'v = 3, mv = 3'],
    explain: 'Звичайний view читає таблицю зараз. Materialized view показує рядки, збережені під час створення, доки не буде REFRESH.',
    proof: { tables: ['machines'], code: "CREATE VIEW v AS SELECT * FROM machines WHERE status = 'active'; CREATE MATERIALIZED VIEW mv AS SELECT * FROM machines WHERE status = 'active'; UPDATE machines SET status = 'active' WHERE machine = 'M3'; SELECT format('v = %s, mv = %s', (SELECT COUNT(*) FROM v), (SELECT COUNT(*) FROM mv))" },
  },
  {
    id: 'sql-13-06', kind: 'code', title: 'Збережений підсумок', tables: ['production'],
    probe: "INSERT INTO production VALUES (9, 'M1', '2026-03-07', 1000, 0); SELECT machine, total FROM mv_output ORDER BY machine",
    text: 'Створи MATERIALIZED VIEW mv_output зі стовпцями machine і total, де total це сума qty з production для кожної машини. Потім додай у production рядок: id 8, machine M3, work_date 2026-03-06, qty 100, scrap 0. Онови mv_output, щоб він врахував цей рядок.',
    right: ["CREATE MATERIALIZED VIEW mv_output AS\nSELECT machine, SUM(qty) AS total\nFROM production\nGROUP BY machine;\n\nINSERT INTO production\nVALUES (8, 'M3', '2026-03-06', 100, 0);\n\nREFRESH MATERIALIZED VIEW mv_output;"],
    wrong: ["CREATE MATERIALIZED VIEW mv_output AS SELECT machine, SUM(qty) AS total FROM production GROUP BY machine; INSERT INTO production VALUES (8, 'M3', '2026-03-06', 100, 0);", "CREATE VIEW mv_output AS SELECT machine, SUM(qty) AS total FROM production GROUP BY machine; INSERT INTO production VALUES (8, 'M3', '2026-03-06', 100, 0);", 'CREATE MATERIALIZED VIEW mv_output AS SELECT machine, SUM(qty) AS total FROM production GROUP BY machine; REFRESH MATERIALIZED VIEW mv_output;'],
    hints: ['Потрібні три команди: створити, додати рядок, оновити.', 'Остання команда починається з REFRESH MATERIALIZED VIEW.'],
    explain: 'Після REFRESH рядок M3 враховано. Перевірка потім додала для M1 ще 1000 штук, і їх у підсумку немає: без нового REFRESH збережений результат не змінюється.',
    tsql: "CREATE VIEW dbo.v_output WITH SCHEMABINDING AS\nSELECT machine, SUM(ISNULL(qty, 0)) AS total, COUNT_BIG(*) AS cnt\nFROM dbo.production\nGROUP BY machine;\nGO\nCREATE UNIQUE CLUSTERED INDEX ix_output ON dbo.v_output (machine);\n-- такий indexed view SQL Server оновлює сам, REFRESH немає",
    then: {
      kind: 'line', quote: 'REFRESH', ask: 'Яке total матиме M3, якщо забути цей рядок?',
      options: ['620, як до нового рядка', '720, бо рядок уже в таблиці', 'NULL, бо дані застаріли'],
      explain: 'Materialized view віддає збережене число й не попереджає, що воно застаріло.',
      proof: "CREATE MATERIALIZED VIEW mv_output AS SELECT machine, SUM(qty) AS total FROM production GROUP BY machine; INSERT INTO production VALUES (8, 'M3', '2026-03-06', 100, 0); SELECT total = 620 FROM mv_output WHERE machine = 'M3'",
    },
  },
  // ---- заняття 2
  {
    id: 'sql-13-07', kind: 'code', title: 'Знімок випуску', tables: ['production'],
    probe: "INSERT INTO production VALUES (9, 'M1', '2026-03-07', 1000, 0); SELECT CASE (SELECT relkind FROM pg_class WHERE oid = 'output_snapshot'::regclass) WHEN 'r' THEN 'таблиця' ELSE 'не таблиця' END AS \"що це\", s.* FROM output_snapshot s ORDER BY machine",
    text: 'Створи запитом звичайну таблицю output_snapshot за даними production. Один рядок на машину, стовпці: machine, days (кількість різних work_date) і total (сума qty). Перевірка потім додасть рядок у production: знімок не має змінитися.',
    right: ['CREATE TABLE output_snapshot AS\nSELECT machine,\n       COUNT(DISTINCT work_date) AS days,\n       SUM(qty) AS total\nFROM production\nGROUP BY machine;', 'SELECT machine, COUNT(DISTINCT work_date) AS days, SUM(qty) AS total INTO output_snapshot FROM production GROUP BY machine;'],
    wrong: ['CREATE VIEW output_snapshot AS SELECT machine, COUNT(DISTINCT work_date) AS days, SUM(qty) AS total FROM production GROUP BY machine;', 'CREATE TABLE output_snapshot AS SELECT machine, COUNT(DISTINCT work_date), SUM(qty) FROM production GROUP BY machine;', 'CREATE TABLE output_snapshot AS SELECT machine, work_date AS days, SUM(qty) AS total FROM production GROUP BY machine, work_date;'],
    hints: ['CTAS це CREATE TABLE і запит в одній команді.', 'CREATE TABLE output_snapshot AS, а далі SELECT із GROUP BY machine.'],
    explain: 'Таблиця отримала готові рядки й більше не пов’язана з production. Тому 1000 штук, доданих перевіркою, у ній немає.',
    tsql: 'SELECT machine,\n       COUNT(DISTINCT work_date) AS days,\n       SUM(qty) AS total\nINTO output_snapshot\nFROM production\nGROUP BY machine;',
    then: {
      kind: 'change', title: 'Дата знімка', text: 'Додай у таблицю четвертий стовпець taken_on: у кожному рядку дата 2026-03-05.',
      explain: 'Сталу дату можна написати просто в SELECT. За нею потім видно, на який день зроблено знімок.',
      right: ["CREATE TABLE output_snapshot AS\nSELECT machine,\n       COUNT(DISTINCT work_date) AS days,\n       SUM(qty) AS total,\n       DATE '2026-03-05' AS taken_on\nFROM production\nGROUP BY machine;"],
      wrong: ["CREATE TABLE output_snapshot AS SELECT machine, COUNT(DISTINCT work_date) AS days, SUM(qty) AS total, 2026-03-05 AS taken_on FROM production GROUP BY machine;", "CREATE TABLE output_snapshot AS SELECT machine, COUNT(DISTINCT work_date) AS days, SUM(qty) AS total, MAX(work_date) AS taken_on FROM production GROUP BY machine;"],
    },
  },
  {
    id: 'sql-13-08', kind: 'choice', title: 'Джерело очистили', text: 'У stops шість рядків, три з них про M1. Що поверне останній запит?',
    code: "CREATE TABLE m1_stops AS\nSELECT * FROM stops WHERE machine = 'M1';\n\nDELETE FROM stops;\n\nSELECT COUNT(*) FROM m1_stops;", options: ['3', '0', '6'],
    explain: 'CTAS скопіював три рядки. Після цього зміни в stops копію не зачіпають.',
    proof: { tables: ['stops'], code: "CREATE TABLE m1_stops AS SELECT * FROM stops WHERE machine = 'M1'; DELETE FROM stops; SELECT COUNT(*) FROM m1_stops" },
  },
  {
    id: 'sql-13-09', kind: 'code', title: 'Копія з ключем', tables: ['work_orders'],
    probe: tries(['замовлення 107 є в копії', 'SELECT 1 / COUNT(*) FROM orders_copy WHERE id = 107'], ['нове замовлення 120', 'INSERT INTO orders_copy (id) VALUES (120)'], ['ще одне замовлення 101', 'INSERT INTO orders_copy (id) VALUES (101)'], ['замовлення без id', 'INSERT INTO orders_copy (id) VALUES (NULL)']),
    text: 'Створи таблицю orders_copy з усіма стовпцями й рядками work_orders. Потім зроби стовпець id у копії первинним ключем.',
    right: ['CREATE TABLE orders_copy AS\nSELECT * FROM work_orders;\n\nALTER TABLE orders_copy\nADD PRIMARY KEY (id);', 'CREATE TABLE orders_copy (LIKE work_orders INCLUDING ALL); INSERT INTO orders_copy SELECT * FROM work_orders;'],
    wrong: ['CREATE TABLE orders_copy AS SELECT * FROM work_orders;', 'CREATE TABLE orders_copy (LIKE work_orders INCLUDING ALL);', 'CREATE TABLE orders_copy AS SELECT * FROM work_orders; ALTER TABLE orders_copy ADD UNIQUE (id);'],
    hints: ['Перша команда копіює дані, друга змінює структуру копії.', 'Ключ додає ALTER TABLE таблиця ADD PRIMARY KEY (стовпець).'],
    explain: 'CTAS переносить стовпці, типи й рядки. Ключі та інші обмеження треба додати окремо.',
    tsql: 'SELECT * INTO orders_copy FROM work_orders;\n\nALTER TABLE orders_copy ALTER COLUMN id INT NOT NULL;\nGO\nALTER TABLE orders_copy ADD PRIMARY KEY (id);',
    then: {
      kind: 'line', quote: 'ADD PRIMARY KEY', ask: 'Прибери цю команду. Що станеться, якщо додати в копію ще одне замовлення 101?',
      options: ['Рядок додасться, буде два замовлення 101', 'Помилка: ключ скопійовано разом із даними', 'Старе замовлення 101 буде замінено'],
      explain: 'У work_orders ключ є, але CTAS його не переніс. Без ключа копія приймає повтори.',
      proof: 'CREATE TABLE orders_copy AS SELECT * FROM work_orders; INSERT INTO orders_copy (id) VALUES (101); SELECT COUNT(*) = 2 FROM orders_copy WHERE id = 101',
    },
  },
  {
    id: 'sql-13-10', kind: 'code', title: 'Чернетка на одну сесію', tables: ['work_orders'],
    probe: "SELECT CASE (SELECT relpersistence FROM pg_class WHERE oid = 'tmp_open'::regclass) WHEN 't' THEN 'тимчасова' ELSE 'постійна' END AS \"таблиця\", id, product, qty, (SELECT COUNT(*) FROM work_orders) AS \"рядків у work_orders\" FROM tmp_open ORDER BY id",
    text: 'Створи тимчасову таблицю tmp_open зі стовпцями id, product, qty. Поклади туди замовлення з work_orders зі статусом open. Потім видали з tmp_open рядки, де qty менше за 50. У work_orders нічого не змінюй.',
    right: ["CREATE TEMP TABLE tmp_open AS\nSELECT id, product, qty\nFROM work_orders\nWHERE status = 'open';\n\nDELETE FROM tmp_open\nWHERE qty < 50;", "CREATE TEMPORARY TABLE tmp_open AS SELECT id, product, qty FROM work_orders WHERE status = 'open' AND qty >= 50;"],
    wrong: ["CREATE TABLE tmp_open AS SELECT id, product, qty FROM work_orders WHERE status = 'open'; DELETE FROM tmp_open WHERE qty < 50;", "CREATE TEMP TABLE tmp_open AS SELECT id, product, qty FROM work_orders WHERE status = 'open'; DELETE FROM work_orders WHERE qty < 50;", "CREATE TEMP TABLE tmp_open AS SELECT id, product, qty FROM work_orders WHERE status = 'open';", 'CREATE TEMP TABLE tmp_open AS SELECT id, product, qty FROM work_orders; DELETE FROM tmp_open WHERE qty < 50;'],
    hints: ['Команда та сама, що й для CTAS, з одним додатковим словом.', 'CREATE TEMP TABLE … AS SELECT …, а далі DELETE FROM tmp_open WHERE …'],
    explain: 'З тимчасовою таблицею можна робити все те саме, що й зі звичайною. Оригінал лишається цілим, а після сесії вона зникне.',
    tsql: "SELECT id, product, qty\nINTO #tmp_open\nFROM work_orders\nWHERE status = 'open';\n\nDELETE FROM #tmp_open\nWHERE qty < 50;",
    then: {
      kind: 'change', title: 'Запас на брак', text: 'Додай третю команду: у рядках, що лишилися в tmp_open, збільш qty на 5.',
      explain: 'Проміжні кроки можна виконувати один за одним, доки сесія відкрита.',
      right: ["CREATE TEMP TABLE tmp_open AS\nSELECT id, product, qty\nFROM work_orders\nWHERE status = 'open';\n\nDELETE FROM tmp_open\nWHERE qty < 50;\n\nUPDATE tmp_open\nSET qty = qty + 5;"],
      wrong: ["CREATE TEMP TABLE tmp_open AS SELECT id, product, qty FROM work_orders WHERE status = 'open'; DELETE FROM tmp_open WHERE qty < 50; UPDATE work_orders SET qty = qty + 5;", "CREATE TEMP TABLE tmp_open AS SELECT id, product, qty FROM work_orders WHERE status = 'open'; DELETE FROM tmp_open WHERE qty < 50; UPDATE tmp_open SET qty = 5;"],
    },
  },
  {
    id: 'sql-13-11', kind: 'choice', title: 'Що вибрати', text: 'Для разового аналізу потрібно п’ять запитів підряд. Усі беруть той самий проміжний результат, який довго рахується. Завтра він не потрібен. Де його тримати?',
    options: ['У TEMP TABLE', 'У CTE на початку кожного запиту', 'У звичайному view', 'У новій колонці робочої таблиці'],
    explain: 'TEMP TABLE рахується один раз і зникає після сесії. CTE живе один запит, а view рахувався б щоразу заново.',
  },
  {
    id: 'sql-13-12', kind: 'order', title: 'Перебудувати звіт', text: 'Таблиця output_report уже може існувати. Замінити її треба так, щоб через помилку посередині стара не зникла. Розстав команди.',
    items: ['BEGIN;', 'DROP TABLE IF EXISTS output_report;', 'CREATE TABLE output_report AS SELECT machine, SUM(qty) AS total FROM production GROUP BY machine;', 'COMMIT;'],
    explain: 'У PostgreSQL навіть DROP TABLE можна скасувати, доки немає COMMIT. Якщо CREATE не спрацює, повернеться стара таблиця.',
    proof: { tables: ['production'], code: '' },
  },
  // ---- заняття 3
  {
    id: 'sql-13-13', kind: 'fill', title: 'Своя функція', text: 'Функція PostgreSQL рахує придатні деталі: qty мінус scrap. Якщо scrap порожній, вважай його нулем.',
    code: 'CREATE FUNCTION good_qty(qty INT, scrap INT)\n[[RETURNS]] INT\nLANGUAGE sql\nAS $$\n  SELECT qty - [[COALESCE]](scrap, 0);\n$$;\n\nSELECT id, good_qty(qty, scrap) AS good\nFROM production;',
    explain: 'RETURNS називає тип результату. Функція повертає значення, тому її викликають просто в SELECT.',
  },
  {
    id: 'sql-13-14', kind: 'code', title: 'Процедура з параметром', tables: ['work_orders'],
    probe: 'CALL close_order(102); SELECT id, status FROM work_orders ORDER BY id',
    text: 'Створи процедуру close_order з одним параметром p_id типу INT. Вона ставить status done замовленню з таким id у work_orders. Одразу виклич її для замовлення 103. Перевірка сама викличе її ще для 102.',
    right: ["CREATE PROCEDURE close_order(p_id INT)\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  UPDATE work_orders\n  SET status = 'done'\n  WHERE id = p_id;\nEND;\n$$;\n\nCALL close_order(103);", "CREATE OR REPLACE PROCEDURE close_order(p_id INT) LANGUAGE sql AS $$ UPDATE work_orders SET status = 'done' WHERE id = p_id; $$; CALL close_order(103);"],
    wrong: ["CREATE PROCEDURE close_order(p_id INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE work_orders SET status = 'done' WHERE id = p_id; END; $$;", "CREATE PROCEDURE close_order(p_id INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE work_orders SET status = 'done' WHERE id = 103; END; $$; CALL close_order(103);", "CREATE PROCEDURE close_order(p_id INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE work_orders SET status = 'done'; END; $$; CALL close_order(103);", "CREATE PROCEDURE close_order(id INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE work_orders SET status = 'done' WHERE id = id; END; $$; CALL close_order(103);"],
    hints: ['Усередині процедури лежить звичайний UPDATE. Замість числа в WHERE стоїть параметр.', 'CREATE PROCEDURE назва(p_id INT) LANGUAGE plpgsql AS $$ BEGIN …; END; $$; і окремо CALL назва(число);'],
    explain: 'Одна процедура закрила і 103, і 102, бо номер приходить у параметрі. Префікс p_ не дає сплутати параметр зі стовпцем id.',
    tsql: "CREATE PROCEDURE close_order @p_id INT\nAS\nBEGIN\n  UPDATE work_orders\n  SET status = 'done'\n  WHERE id = @p_id;\nEND;\nGO\n\nEXEC close_order @p_id = 103;",
    then: {
      kind: 'line', quote: 'CALL close_order', ask: 'Що буде із замовленням 103, якщо прибрати цей рядок?',
      options: ['Статус не зміниться', 'Статус зміниться ще під час створення', 'Статус стане NULL'],
      explain: 'CREATE PROCEDURE лише зберігає код. Виконує його CALL.',
      proof: "CREATE PROCEDURE close_order(p_id INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE work_orders SET status = 'done' WHERE id = p_id; END; $$; SELECT status = 'open' FROM work_orders WHERE id = 103",
    },
  },
  {
    id: 'sql-13-15', kind: 'code', title: 'Журнал змін кількості', tables: ['work_orders'],
    probe: "UPDATE work_orders SET qty = qty + 5 WHERE id = 102; UPDATE work_orders SET qty = qty - 10 WHERE id = 107; UPDATE work_orders SET status = 'done' WHERE id = 104; UPDATE work_orders SET qty = qty WHERE id = 103; SELECT l.order_id, l.old_qty, l.new_qty, w.qty AS \"qty у work_orders\" FROM qty_log l LEFT JOIN work_orders w ON w.id = l.order_id ORDER BY 1, 2, 3",
    text: 'Створи таблицю qty_log зі стовпцями order_id, old_qty, new_qty типу INT. Додай на work_orders тригер: коли UPDATE змінює qty, у qty_log потрапляє id замовлення, стара і нова кількість. Якщо qty лишилася такою самою, запису не має бути. Перевірка сама змінить кілька замовлень.',
    right: ['CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT);\n\nCREATE FUNCTION log_qty() RETURNS TRIGGER\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty);\n  RETURN NEW;\nEND;\n$$;\n\nCREATE TRIGGER trg_qty\nAFTER UPDATE ON work_orders\nFOR EACH ROW\nWHEN (OLD.qty IS DISTINCT FROM NEW.qty)\nEXECUTE FUNCTION log_qty();', 'CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN IF OLD.qty <> NEW.qty THEN INSERT INTO qty_log VALUES (NEW.id, OLD.qty, NEW.qty); END IF; RETURN NEW; END; $$; CREATE TRIGGER trg_qty BEFORE UPDATE ON work_orders FOR EACH ROW EXECUTE FUNCTION log_qty();'],
    wrong: ['CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty); RETURN NEW; END; $$; CREATE TRIGGER trg_qty AFTER UPDATE ON work_orders FOR EACH ROW EXECUTE FUNCTION log_qty();', 'CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO qty_log VALUES (OLD.id, NEW.qty, OLD.qty); RETURN NEW; END; $$; CREATE TRIGGER trg_qty AFTER UPDATE ON work_orders FOR EACH ROW WHEN (OLD.qty <> NEW.qty) EXECUTE FUNCTION log_qty();', 'CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty); RETURN NEW; END; $$;', 'CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty); END; $$; CREATE TRIGGER trg_qty AFTER UPDATE ON work_orders FOR EACH ROW WHEN (OLD.qty <> NEW.qty) EXECUTE FUNCTION log_qty();'],
    hints: ['Три кроки: таблиця, функція RETURNS TRIGGER з одним INSERT, сам тригер. Старий рядок лежить в OLD, новий у NEW.', 'CREATE FUNCTION назва() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN …; RETURN NEW; END; $$; потім CREATE TRIGGER … AFTER UPDATE ON … FOR EACH ROW WHEN (OLD.… IS DISTINCT FROM NEW.…) EXECUTE FUNCTION назва();'],
    explain: 'Замовлення 104 змінило лише статус, а в 103 кількість та сама. WHEN відсіяв обидва, і в журналі тільки справжні зміни.',
    tsql: 'CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT);\nGO\nCREATE TRIGGER trg_qty ON work_orders\nAFTER UPDATE\nAS\nBEGIN\n  INSERT INTO qty_log (order_id, old_qty, new_qty)\n  SELECT d.id, d.qty, i.qty\n  FROM deleted d\n  JOIN inserted i ON i.id = d.id\n  WHERE d.qty <> i.qty;\nEND;',
    then: {
      kind: 'change', title: 'Лише зменшення', text: 'Зміни тригер: записуй тільки ті зміни, після яких qty стала меншою.',
      explain: 'Достатньо змінити умову у WHEN. Функція й таблиця лишаються ті самі.',
      right: ['CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT);\n\nCREATE FUNCTION log_qty() RETURNS TRIGGER\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty);\n  RETURN NEW;\nEND;\n$$;\n\nCREATE TRIGGER trg_qty\nAFTER UPDATE ON work_orders\nFOR EACH ROW\nWHEN (NEW.qty < OLD.qty)\nEXECUTE FUNCTION log_qty();'],
      wrong: ['CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty); RETURN NEW; END; $$; CREATE TRIGGER trg_qty AFTER UPDATE ON work_orders FOR EACH ROW WHEN (NEW.qty > OLD.qty) EXECUTE FUNCTION log_qty();', 'CREATE TABLE qty_log (order_id INT, old_qty INT, new_qty INT); CREATE FUNCTION log_qty() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO qty_log VALUES (OLD.id, OLD.qty, NEW.qty); RETURN NEW; END; $$; CREATE TRIGGER trg_qty AFTER UPDATE ON work_orders FOR EACH ROW WHEN (NEW.qty <= OLD.qty) EXECUTE FUNCTION log_qty();'],
    },
  },
  {
    id: 'sql-13-16', kind: 'code', title: 'Роль для звіту', tables: ['production', 'stops', 'materials'], probe: rights('line_report', 'production', 'stops', 'materials'),
    text: 'Створи роль line_report. Дай їй право читати таблиці production і stops. Змінювати дані вона не може, а до materials доступу не має.',
    right: ['CREATE ROLE line_report;\n\nGRANT SELECT\nON production, stops\nTO line_report;', 'CREATE ROLE line_report; GRANT SELECT ON production TO line_report; GRANT SELECT ON stops TO line_report;'],
    wrong: ['CREATE ROLE line_report; GRANT ALL ON production, stops TO line_report;', 'CREATE ROLE line_report; GRANT SELECT ON ALL TABLES IN SCHEMA public TO line_report;', 'CREATE ROLE line_report; GRANT SELECT ON production TO line_report;', 'CREATE ROLE line_report;'],
    hints: ['Нова роль не має прав на твої таблиці. Дай лише потрібне.', 'GRANT право ON таблиця, таблиця TO роль;'],
    explain: 'Це least privilege: роль отримала рівно те, що потрібно звіту. GRANT ALL дозволив би ще й видаляти рядки.',
    tsql: 'CREATE ROLE line_report;\n\nGRANT SELECT ON production TO line_report;\nGRANT SELECT ON stops TO line_report;',
    then: {
      kind: 'line', quote: 'GRANT SELECT', ask: 'Чи зможе line_report видалити рядок зі stops?',
      options: ['Ні, права DELETE їй не давали', 'Так, SELECT дозволяє і DELETE', 'Так, але лише один рядок'],
      explain: 'Кожне право видають окремо. Забороняти DELETE не потрібно: його просто немає.',
      proof: "CREATE ROLE line_report; GRANT SELECT ON production, stops TO line_report; SELECT NOT has_table_privilege('line_report', 'stops', 'DELETE') AND has_table_privilege('line_report', 'stops', 'SELECT')",
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-13-a1', kind: 'code', title: 'Що треба докупити', tables: ['materials'], probe: 'UPDATE materials SET stock = 10 WHERE id = 3; SELECT * FROM v_low_stock ORDER BY id',
    text: 'Створи view v_low_stock зі стовпцями id, name і missing. У ньому лише матеріали з materials, у яких stock менший за min_stock, а missing це min_stock мінус stock. Матеріали без min_stock не показуй. Перевірка змінить один запас і подивиться, чи view це бачить.',
    right: ['CREATE VIEW v_low_stock AS\nSELECT id, name, min_stock - stock AS missing\nFROM materials\nWHERE stock < min_stock;'],
    wrong: ['CREATE TABLE v_low_stock AS SELECT id, name, min_stock - stock AS missing FROM materials WHERE stock < min_stock;', 'CREATE VIEW v_low_stock AS SELECT id, name, stock - min_stock AS missing FROM materials WHERE stock < min_stock;', 'CREATE VIEW v_low_stock AS SELECT id, name, min_stock - stock AS missing FROM materials;', 'CREATE VIEW v_low_stock AS SELECT id, name, min_stock - stock AS missing FROM materials WHERE stock < min_stock OR min_stock IS NULL;'],
    explain: 'Paint потрапив у список одразу після зміни запасу, бо view читає таблицю щоразу. Порівняння з NULL не дає true, тому Grease не з’являється.', tsql: 'same',
  },
  {
    id: 'sql-13-a2', kind: 'code', title: 'Лічильник подій', tables: ['events'], probe: "DELETE FROM events WHERE machine = 'M2'; SELECT machine, n FROM mv_events ORDER BY machine",
    text: 'Створи MATERIALIZED VIEW mv_events зі стовпцями machine і n, де n це кількість подій машини в events. Потім видали з events подію з id 6 і онови mv_events. Перевірка після цього ще раз змінить events: збережені числа мають лишитися.',
    right: ['CREATE MATERIALIZED VIEW mv_events AS\nSELECT machine, COUNT(*) AS n\nFROM events\nGROUP BY machine;\n\nDELETE FROM events WHERE id = 6;\n\nREFRESH MATERIALIZED VIEW mv_events;'],
    wrong: ['CREATE MATERIALIZED VIEW mv_events AS SELECT machine, COUNT(*) AS n FROM events GROUP BY machine; DELETE FROM events WHERE id = 6;', 'CREATE VIEW mv_events AS SELECT machine, COUNT(*) AS n FROM events GROUP BY machine; DELETE FROM events WHERE id = 6;', 'CREATE MATERIALIZED VIEW mv_events AS SELECT machine, COUNT(*) AS n FROM events GROUP BY machine; REFRESH MATERIALIZED VIEW mv_events; DELETE FROM events WHERE id = 6;'],
    explain: 'REFRESH має стояти після зміни. Події M2 перевірка видалила пізніше, тому у збереженому результаті M2 ще є.',
    tsql: 'SELECT machine, COUNT(*) AS n\nINTO events_total\nFROM events\nGROUP BY machine;\n\nDELETE FROM events WHERE id = 6;\n\n-- REFRESH немає: таблицю заповнюють знову\nTRUNCATE TABLE events_total;\nINSERT INTO events_total (machine, n)\nSELECT machine, COUNT(*) FROM events GROUP BY machine;',
  },
  {
    id: 'sql-13-a3', kind: 'choice', title: 'Копія без сліду', text: 'Перед складним UPDATE треба спробувати його на копії materials. Копія потрібна лише до кінця цієї сесії. Що підійде?',
    options: ['CREATE TEMP TABLE … AS SELECT * FROM materials', 'CREATE VIEW … AS SELECT * FROM materials', 'CREATE MATERIALIZED VIEW … AS SELECT * FROM materials', 'CREATE TABLE … (LIKE materials)'],
    explain: 'UPDATE через такий простий view змінив би саму materials. Materialized view змінити не можна, а LIKE створює порожню таблицю.',
  },
  {
    id: 'sql-13-a4', kind: 'code', title: 'Прихід на склад', tables: ['materials'], probe: `CALL add_stock(6, 5); ${STOCK}`,
    text: 'Створи процедуру add_stock з параметрами p_id INT і p_qty INT, саме в такому порядку. Вона додає p_qty до stock матеріалу з таким id у materials. Виклич її: матеріал 4, 100 одиниць. Перевірка викличе її ще раз для іншого матеріалу.',
    right: ['CREATE PROCEDURE add_stock(p_id INT, p_qty INT)\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  UPDATE materials\n  SET stock = stock + p_qty\n  WHERE id = p_id;\nEND;\n$$;\n\nCALL add_stock(4, 100);', 'CREATE PROCEDURE add_stock(p_id INT, p_qty INT) LANGUAGE sql AS $$ UPDATE materials SET stock = stock + p_qty WHERE id = p_id; $$; CALL add_stock(4, 100);'],
    wrong: ['CREATE PROCEDURE add_stock(p_id INT, p_qty INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE materials SET stock = p_qty WHERE id = p_id; END; $$; CALL add_stock(4, 100);', 'CREATE PROCEDURE add_stock(p_id INT, p_qty INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE materials SET stock = stock + p_qty WHERE id = p_id; END; $$;', 'CREATE PROCEDURE add_stock(p_id INT, p_qty INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE materials SET stock = stock + 100 WHERE id = 4; END; $$; CALL add_stock(4, 100);', 'CREATE PROCEDURE add_stock(p_qty INT, p_id INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE materials SET stock = stock + p_qty WHERE id = p_id; END; $$; CALL add_stock(100, 4);'],
    explain: 'Числа приходять у параметрах, тому та сама процедура підходить для будь-якого матеріалу. Без CALL вона б лише збереглася.',
    tsql: 'CREATE PROCEDURE add_stock @p_id INT, @p_qty INT\nAS\nBEGIN\n  UPDATE materials\n  SET stock = stock + @p_qty\n  WHERE id = @p_id;\nEND;\nGO\n\nEXEC add_stock @p_id = 4, @p_qty = 100;',
  },
  {
    id: 'sql-13-a5', kind: 'code', title: 'Права закупівель', tables: ['materials', 'new_orders', 'stops'], probe: rights('buyer', 'materials', 'new_orders', 'stops'),
    text: 'Створи роль buyer. Вона має читати materials і new_orders, а додавати рядки може лише в new_orders. Інших прав не давай.',
    right: ['CREATE ROLE buyer;\n\nGRANT SELECT ON materials TO buyer;\nGRANT SELECT, INSERT ON new_orders TO buyer;', 'CREATE ROLE buyer; GRANT SELECT ON materials, new_orders TO buyer; GRANT INSERT ON new_orders TO buyer;'],
    wrong: ['CREATE ROLE buyer; GRANT SELECT, INSERT ON materials, new_orders TO buyer;', 'CREATE ROLE buyer; GRANT SELECT ON materials TO buyer; GRANT INSERT ON new_orders TO buyer;', 'CREATE ROLE buyer; GRANT SELECT ON materials TO buyer; GRANT ALL ON new_orders TO buyer;'],
    explain: 'INSERT не дає права читати, тому для new_orders потрібні обидва права. На materials вистачає SELECT.', tsql: 'same',
  },
  {
    id: 'sql-13-a6', kind: 'bug', title: 'Журнал без старої ціни', text: 'Тригер на materials викликає цю функцію після UPDATE. У price_log обидві ціни завжди однакові, а перша мала б бути старою. Який рядок виправити?',
    code: 'CREATE FUNCTION log_price() RETURNS TRIGGER\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO price_log (material_id, old_price, new_price)\n  VALUES (NEW.id, NEW.price, NEW.price);\n  RETURN NEW;\nEND;\n$$;', lines: [5],
    explain: 'NEW містить рядок після зміни. Стара ціна лежить в OLD.price.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-13-b1', kind: 'code', title: 'Години операторів', tables: ['operators', 'shifts'], probe: "INSERT INTO shifts VALUES (9, 5, 'M4', '2026-03-06', 4); SELECT * FROM v_hours ORDER BY id",
    text: 'Створи view v_hours для всіх операторів з operators. Стовпці: id, name і hours, сума годин зі shifts. Хто не має змін, у того hours 0. Перевірка додасть зміну оператору 5 і подивиться, чи view це бачить.',
    right: ['CREATE VIEW v_hours AS\nSELECT o.id, o.name, COALESCE(SUM(s.hours), 0) AS hours\nFROM operators o\nLEFT JOIN shifts s ON s.operator_id = o.id\nGROUP BY o.id, o.name;', 'CREATE VIEW v_hours AS SELECT id, name, COALESCE((SELECT SUM(hours) FROM shifts s WHERE s.operator_id = o.id), 0) AS hours FROM operators o;'],
    wrong: ['CREATE TABLE v_hours AS SELECT o.id, o.name, COALESCE(SUM(s.hours), 0) AS hours FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id GROUP BY o.id, o.name;', 'CREATE VIEW v_hours AS SELECT o.id, o.name, COALESCE(SUM(s.hours), 0) AS hours FROM operators o LEFT JOIN shifts s ON s.id = o.id GROUP BY o.id, o.name;', 'CREATE VIEW v_hours AS SELECT o.id, o.name, COUNT(s.hours) AS hours FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id GROUP BY o.id, o.name;', 'CREATE VIEW v_hours AS SELECT s.operator_id AS id, o.name, SUM(s.hours) AS hours FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id GROUP BY s.operator_id, o.name;'],
    explain: 'До перевірки Anna мала 0 годин, після нового рядка 4. У таблиці, створеній через CTAS, лишився б 0.', tsql: 'same',
  },
  {
    id: 'sql-13-b2', kind: 'code', title: 'Вартість ремонтів', tables: ['repairs'], probe: "INSERT INTO repairs VALUES (7, 'M1', '2026-04-01 08:00', '2026-04-01 09:00', 999); SELECT machine, total_cost FROM mv_repairs ORDER BY machine",
    text: 'Створи MATERIALIZED VIEW mv_repairs зі стовпцями machine і total_cost, де total_cost це сума cost із repairs для машини. Потім постав ремонту з id 5 cost 500 і онови mv_repairs. Перевірка після цього додасть ще один ремонт: збережені суми мають лишитися.',
    right: ['CREATE MATERIALIZED VIEW mv_repairs AS\nSELECT machine, SUM(cost) AS total_cost\nFROM repairs\nGROUP BY machine;\n\nUPDATE repairs SET cost = 500 WHERE id = 5;\n\nREFRESH MATERIALIZED VIEW mv_repairs;'],
    wrong: ['CREATE MATERIALIZED VIEW mv_repairs AS SELECT machine, SUM(cost) AS total_cost FROM repairs GROUP BY machine; UPDATE repairs SET cost = 500 WHERE id = 5;', 'CREATE VIEW mv_repairs AS SELECT machine, SUM(cost) AS total_cost FROM repairs GROUP BY machine; UPDATE repairs SET cost = 500 WHERE id = 5;', 'CREATE MATERIALIZED VIEW mv_repairs AS SELECT machine, SUM(cost) AS total_cost FROM repairs GROUP BY machine; UPDATE repairs SET cost = 500; REFRESH MATERIALIZED VIEW mv_repairs;'],
    explain: 'REFRESH врахував 500 для M3. Ремонт, доданий пізніше, з’явиться лише після наступного REFRESH.',
    tsql: 'SELECT machine, SUM(cost) AS total_cost\nINTO repairs_total\nFROM repairs\nGROUP BY machine;\n\nUPDATE repairs SET cost = 500 WHERE id = 5;\n\n-- REFRESH немає: таблицю заповнюють знову\nTRUNCATE TABLE repairs_total;\nINSERT INTO repairs_total (machine, total_cost)\nSELECT machine, SUM(cost) FROM repairs GROUP BY machine;',
  },
  {
    id: 'sql-13-b3', kind: 'choice', title: 'Залишки на кінець місяця', text: 'Треба зберегти залишки складу на 31 березня. Через рік звіт має показати ті самі числа. Що підійде?',
    options: ['Звичайна таблиця через CREATE TABLE … AS', 'View із SELECT * FROM materials', 'TEMP TABLE у сесії бухгалтера', 'CTE на початку звіту'],
    explain: 'CTAS зберігає копію рядків, доки таблицю не видалять. View і CTE показали б нові залишки, а TEMP TABLE зникла б після сесії.',
  },
  {
    id: 'sql-13-b4', kind: 'code', title: 'Дописати тривалість', tables: ['stops'], probe: `CALL set_minutes(2, 50); ${STOPS}`,
    text: 'Створи процедуру set_minutes з параметрами p_id INT і p_minutes INT, саме в такому порядку. Вона записує p_minutes у стовпець minutes простою з таким id у stops. Виклич її: простій 4, 35 хвилин. Перевірка викличе її ще раз для іншого простою.',
    right: ['CREATE PROCEDURE set_minutes(p_id INT, p_minutes INT)\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  UPDATE stops\n  SET minutes = p_minutes\n  WHERE id = p_id;\nEND;\n$$;\n\nCALL set_minutes(4, 35);', 'CREATE PROCEDURE set_minutes(p_id INT, p_minutes INT) LANGUAGE sql AS $$ UPDATE stops SET minutes = p_minutes WHERE id = p_id; $$; CALL set_minutes(4, 35);'],
    wrong: ['CREATE PROCEDURE set_minutes(p_id INT, p_minutes INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE stops SET minutes = p_minutes; END; $$; CALL set_minutes(4, 35);', 'CREATE PROCEDURE set_minutes(p_id INT, p_minutes INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE stops SET minutes = minutes + p_minutes WHERE id = p_id; END; $$; CALL set_minutes(4, 35);', 'CREATE PROCEDURE set_minutes(p_id INT, p_minutes INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE stops SET minutes = p_minutes WHERE id = p_id; END; $$;', 'CREATE PROCEDURE set_minutes(p_id INT, p_minutes INT) LANGUAGE plpgsql AS $$ BEGIN UPDATE stops SET minutes = p_minutes WHERE id = p_id; END; $$; SELECT set_minutes(4, 35);'],
    explain: 'Процедуру виконує CALL. Запис minutes + p_minutes дав би NULL, бо тривалість простою 4 була порожня.',
    tsql: 'CREATE PROCEDURE set_minutes @p_id INT, @p_minutes INT\nAS\nBEGIN\n  UPDATE stops\n  SET minutes = @p_minutes\n  WHERE id = @p_id;\nEND;\nGO\n\nEXEC set_minutes @p_id = 4, @p_minutes = 35;',
  },
  {
    id: 'sql-13-b5', kind: 'code', title: 'Гість бачить не все', tables: ['work_orders'], probe: `CREATE TEMP TABLE seen AS SELECT string_agg(column_name, ', ' ORDER BY ordinal_position) AS cols FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'v_orders_short'; SELECT r.*, seen.cols AS "стовпці v_orders_short" FROM (${rights('guest', 'work_orders', 'v_orders_short')}) r, seen`,
    text: 'Гість має бачити замовлення без кількості та пріоритету. Створи view v_orders_short зі стовпцями id, product, due з work_orders. Створи роль guest і дай їй читати цей view. Прав на саму work_orders не давай.',
    right: ['CREATE VIEW v_orders_short AS\nSELECT id, product, due\nFROM work_orders;\n\nCREATE ROLE guest;\nGRANT SELECT ON v_orders_short TO guest;'],
    wrong: ['CREATE VIEW v_orders_short AS SELECT id, product, due FROM work_orders; CREATE ROLE guest; GRANT SELECT ON work_orders, v_orders_short TO guest;', 'CREATE VIEW v_orders_short AS SELECT * FROM work_orders; CREATE ROLE guest; GRANT SELECT ON v_orders_short TO guest;', 'CREATE VIEW v_orders_short AS SELECT id, product, due FROM work_orders; CREATE ROLE guest; GRANT ALL ON v_orders_short TO guest;', 'CREATE VIEW v_orders_short AS SELECT id, product, due FROM work_orders; CREATE ROLE guest;'],
    explain: 'View звертається до таблиці з правами свого власника. Тому гостю вистачає SELECT на view, а решта стовпців лишається закритою.',
    tsql: 'CREATE VIEW v_orders_short AS\nSELECT id, product, due\nFROM work_orders;\nGO\nCREATE ROLE guest_reader;\nGRANT SELECT ON v_orders_short TO guest_reader;\n-- ім’я guest у SQL Server вже зайняте',
  },
  {
    id: 'sql-13-b6', kind: 'bug', title: 'Порожній журнал', text: 'AI написав тригер, який має записувати кожну зміну статусу наявної машини. Статуси змінюють, а журнал порожній. Функція log_status правильна. Який рядок виправити?',
    code: 'CREATE TRIGGER trg_status\nAFTER INSERT ON machines\nFOR EACH ROW\nEXECUTE FUNCTION log_status();', lines: [2],
    explain: 'Зміна наявного рядка це UPDATE. Тригер AFTER INSERT на неї не реагує, потрібен AFTER UPDATE.',
  },
]

export const gaps: Record<string, string[][]> = {
  s166: [['SET'], ['CREATE']],
  s167: [['BEFORE INSERT', 'DELETED'], ['AFTER INSERT', 'NEW_ROWS']],
  s058: [['AS'], ['FROM']],
  s162: [['CREATE TABLE', 'AS'], ['CREATE VIEW', 'FROM']],
  s163: [['INTO', '@Orders'], ['FROM', '#Orders']],
  s165: [['FUNCTION', '@Country', 'EXEC'], ['PROCEDURE', 'Country', 'CALL']],
  s169: [['GRANT', 'FROM', 'REVOKE', 'TO'], ['ALLOW', 'TO', 'DELETE', 'FROM']],
  'sql-13-13': [['RETURN', 'COALESCE'], ['RETURNS', 'NULLIF']],
}

export const topic: Topic = {
  id: 'sql-13', name: 'Views, CTAS, процедури, тригери', sub: 'Зберегти запит, результат або дію в самій базі.', video: '15:35:02',
  can: ['сховати складний запит у view', 'зробити знімок даних або тимчасову таблицю', 'написати коротку процедуру й тригер із журналом', 'дати ролі лише потрібні права'],
  atWork: 'Звіт читає готовий view, нічний знімок лежить в окремій таблиці, зміни кількості записує тригер, а аналітик не може нічого видалити.',
  lessons: [
    {
      id: 'sql-13-1', title: 'VIEW і MATERIALIZED VIEW', file: '13_views.sql', video: '15:35:02',
      tasks: ['s162', 'sql-13-01', 'sql-13-02', 'sql-13-03', 'sql-13-04', 's160', 's161', 'sql-13-05', 'sql-13-06'],
      theory: [
        {
          title: 'View це запит із назвою', text: 'База зберігає текст запиту, а не рядки. Щоразу, коли читаєш view, запит виконується заново.', tables: ['machines'],
          code: "CREATE VIEW v_active AS\nSELECT machine, name, line\nFROM machines\nWHERE status = 'active';\n\nUPDATE machines SET status = 'active' WHERE machine = 'M3';\n\nSELECT * FROM v_active ORDER BY machine;", tryIt: 'Прибери UPDATE і порівняй кількість рядків.', mistake: 'View сам не пришвидшує запит: повільний SELECT у ньому лишається повільним.',
        },
        {
          title: 'View ховає складну частину', text: 'JOIN і групування пишуть один раз. Далі view використовують у SELECT як таблицю.', tables: ['machines', 'production'],
          code: 'CREATE VIEW v_line_output AS\nSELECT m.line, SUM(p.qty) AS total\nFROM machines m\nJOIN production p ON p.machine = m.machine\nGROUP BY m.line;\n\nSELECT * FROM v_line_output\nWHERE total > 1000;', tryIt: 'Зміни 1000 на 500. Сам view чіпати не треба.', mistake: 'Обчислений стовпець без AS отримує випадкову назву, наприклад sum. У view давай назву кожному.',
        },
        {
          title: 'Materialized view зберігає результат', text: 'Він віддає вже пораховані рядки, тому важкий звіт читається швидко. Нові дані з’являться лише після REFRESH.', tables: ['stops'],
          code: "CREATE MATERIALIZED VIEW mv_stops AS\nSELECT COUNT(*) AS n FROM stops;\n\nINSERT INTO stops VALUES (7, 'M4', '2026-03-06', 30);\nREFRESH MATERIALIZED VIEW mv_stops;\n\nSELECT n FROM mv_stops;", tryIt: 'Прибери рядок із REFRESH: буде 6 замість 7.', mistake: 'Забути REFRESH. Помилки не буде, звіт просто покаже старі числа.',
        },
      ],
    },
    {
      id: 'sql-13-2', title: 'CTAS і тимчасові таблиці', file: '13_ctas_temp.sql', video: '16:36:40',
      tasks: ['sql-13-07', 'sql-13-08', 's058', 'sql-13-09', 's163', 's164', 'sql-13-10', 'sql-13-11', 'sql-13-12', 's172'],
      theory: [
        {
          title: 'CTAS: таблиця з результату запиту', text: 'CREATE TABLE … AS створює таблицю й одразу кладе в неї рядки. Це знімок: зміни в джерелі до неї не доходять.', tables: ['materials'],
          code: "CREATE TABLE nord_stock AS\nSELECT id, name, stock\nFROM materials\nWHERE supplier = 'Nord';\n\nUPDATE materials SET stock = 0;\n\nSELECT * FROM nord_stock ORDER BY id;", tryIt: 'Заміни TABLE на VIEW: запаси стануть нульовими.', mistake: 'CTAS не копіює PRIMARY KEY, DEFAULT та інші обмеження. Їх додають окремо.',
        },
        {
          title: 'TEMP TABLE живе одну сесію', text: 'Її бачить лише твоє з’єднання, а після нього вона зникає. Підходить для проміжних кроків.', tables: ['stops'],
          code: 'CREATE TEMP TABLE long_stops AS\nSELECT id, machine, minutes\nFROM stops\nWHERE minutes >= 20;\n\nDELETE FROM long_stops WHERE machine = \'M2\';\n\nSELECT * FROM long_stops ORDER BY id;', tryIt: 'Додай ще один SELECT COUNT(*) FROM stops: оригінал цілий.', mistake: 'Колега в іншій сесії твою тимчасову таблицю не побачить.',
        },
        {
          title: 'Що коли вибрати', text: 'CTE живе один запит, TEMP TABLE одну сесію, CTAS до DROP. View теж живе до DROP, але завжди показує свіжі дані.', tables: ['production'],
          code: 'CREATE VIEW v_total AS\nSELECT SUM(qty) AS total FROM production;\nCREATE TABLE t_total AS\nSELECT SUM(qty) AS total FROM production;\n\nDELETE FROM production WHERE machine = \'M3\';\n\nSELECT v.total AS view_total, t.total AS table_total\nFROM v_total v\nCROSS JOIN t_total t;', tryIt: 'Прибери DELETE: обидва числа стануть однаковими.', mistake: 'Робити CTAS для звіту, який має бути завжди свіжим. Таблицю доведеться перебудовувати.',
        },
      ],
    },
    {
      id: 'sql-13-3', title: 'Процедури, тригери, права', file: '13_procedures_triggers.sql', video: '17:27:04',
      tasks: ['sql-13-13', 's165', 's166', 'sql-13-14', 's173', 's168', 's167', 'sql-13-15', 's169', 's170', 'sql-13-16', 's171'],
      theory: [
        {
          title: 'Функція повертає значення', text: 'Її пишуть один раз і викликають у SELECT, як ROUND. Між знаками $$ стоїть код функції.', tables: ['production'],
          code: 'CREATE FUNCTION scrap_pct(qty INT, scrap INT)\nRETURNS NUMERIC\nLANGUAGE sql\nAS $$\n  SELECT ROUND(100.0 * scrap / qty, 1);\n$$;\n\nSELECT id, scrap_pct(qty, scrap) AS pct\nFROM production\nORDER BY id;', tryIt: 'Округли до двох знаків.', mistake: 'Якщо scrap порожній, функція теж поверне NULL, а не 0.',
        },
        {
          title: 'Процедура виконує дію', text: 'У ній лежать команди, які змінюють дані. Запускає її CALL, а в SQL Server EXEC.', tables: ['machines'],
          code: "CREATE PROCEDURE set_status(p_machine TEXT, p_status TEXT)\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  UPDATE machines\n  SET status = p_status\n  WHERE machine = p_machine;\nEND;\n$$;\n\nCALL set_status('M3', 'active');\n\nSELECT machine, status FROM machines ORDER BY machine;", tryIt: 'Додай ще один CALL для M5.', mistake: 'Назвати параметр так само, як стовпець. База не зрозуміє, що саме порівнювати.',
        },
        {
          title: 'Тригер спрацьовує сам', text: 'Він викликає функцію після INSERT, UPDATE або DELETE. OLD це рядок до зміни, NEW після неї.', tables: ['machines'],
          code: "CREATE TABLE status_log (machine TEXT, old_status TEXT, new_status TEXT);\n\nCREATE FUNCTION log_status() RETURNS TRIGGER\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO status_log VALUES (OLD.machine, OLD.status, NEW.status);\n  RETURN NEW;\nEND;\n$$;\n\nCREATE TRIGGER trg_status\nAFTER UPDATE ON machines\nFOR EACH ROW\nWHEN (OLD.status IS DISTINCT FROM NEW.status)\nEXECUTE FUNCTION log_status();\n\nUPDATE machines SET status = 'active' WHERE line = 'L2';\n\nSELECT * FROM status_log;", tryIt: 'Прибери рядок WHEN: у журналі з’явиться і M4, хоча її статус не змінився.', mistake: 'Функція тригера без RETURN створиться, але перший же UPDATE зупиниться з помилкою.',
        },
        {
          title: 'GRANT дає право, REVOKE забирає', text: 'Нова роль не може читати чужі таблиці. Їй дають лише потрібне: цей принцип називають least privilege.', tables: ['stops', 'materials'],
          code: "CREATE ROLE viewer;\nGRANT SELECT, INSERT ON stops TO viewer;\nREVOKE INSERT ON stops FROM viewer;\n\nSELECT has_table_privilege('viewer', 'stops', 'SELECT') AS can_read,\n       has_table_privilege('viewer', 'stops', 'INSERT') AS can_add,\n       has_table_privilege('viewer', 'materials', 'SELECT') AS can_read_materials;", tryIt: 'Прибери рядок із REVOKE і подивись на can_add.', mistake: 'GRANT ALL «щоб працювало». Разом із читанням роль отримує DELETE і TRUNCATE.',
        },
      ],
    },
  ],
  checks: [
    ['sql-13-a1', 'sql-13-a2', 'sql-13-a3', 'sql-13-a4', 'sql-13-a5', 'sql-13-a6'],
    ['sql-13-b1', 'sql-13-b2', 'sql-13-b3', 'sql-13-b4', 'sql-13-b5', 'sql-13-b6'],
  ],
  weak: { 'sql-13-a1': 1, 'sql-13-a2': 1, 'sql-13-a3': 2, 'sql-13-a4': 3, 'sql-13-a5': 3, 'sql-13-a6': 3, 'sql-13-b1': 1, 'sql-13-b2': 1, 'sql-13-b3': 2, 'sql-13-b4': 3, 'sql-13-b5': 3, 'sql-13-b6': 3 },
}
