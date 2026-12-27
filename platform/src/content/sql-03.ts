import { columns, tries } from './probes'
import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-03-01', kind: 'code', title: 'Таблиця змін', tables: [], probe: columns('shifts'),
    text: 'Створи порожню таблицю shifts із трьома стовпцями: id типу INT, name типу TEXT, starts типу TIME.',
    right: ['CREATE TABLE shifts (\n  id     INT,\n  name   TEXT,\n  starts TIME\n);'],
    wrong: ['CREATE TABLE shifts (id INT, name TEXT);', 'CREATE TABLE shifts (id TEXT, name TEXT, starts TIME);', 'CREATE TABLE shift (id INT, name TEXT, starts TIME);', 'CREATE TABLE shifts (id INT, name TEXT, starts TIME,);'],
    hints: ['CREATE TABLE назва ( … ); у дужках стовпці через кому.', 'Для кожного стовпця спершу назва, потім тип: id INT.'],
    explain: 'CREATE TABLE описує лише структуру. Рядків у новій таблиці ще немає.', tsql: 'CREATE TABLE shifts (\n  id     INT,\n  name   NVARCHAR(50),\n  starts TIME\n);',
    then: {
      kind: 'change', title: 'Кінець зміни', text: 'Додай четвертим стовпцем ends типу TIME.',
      explain: 'Стовпців може бути скільки завгодно. Для години без дати вистачає TIME.',
      right: ['CREATE TABLE shifts (\n  id     INT,\n  name   TEXT,\n  starts TIME,\n  ends   TIME\n);'], wrong: ['CREATE TABLE shifts (id INT, name TEXT, starts TIME, ends TEXT);'],
    },
  },
  {
    id: 'sql-03-02', kind: 'code', title: 'Ціна без похибки', tables: [],
    probe: `INSERT INTO spare_parts VALUES (1, 19.99, true), (2, 0.1, false); SELECT id, price, in_stock FROM spare_parts ORDER BY id`,
    text: 'Створи таблицю spare_parts: id цілим числом, price для грошей із двома знаками після коми, in_stock зі значеннями так або ні. Порядок стовпців саме такий.',
    right: ['CREATE TABLE spare_parts (\n  id       INT,\n  price    NUMERIC(10, 2),\n  in_stock BOOLEAN\n);'],
    wrong: ['CREATE TABLE spare_parts (id INT, price INT, in_stock BOOLEAN);', 'CREATE TABLE spare_parts (id INT, in_stock BOOLEAN, price NUMERIC(10, 2));', 'CREATE TABLE spare_parts (id INT, price NUMERIC(10, 2), in_stock INT);'],
    hints: ['Для грошей беруть точний тип NUMERIC(усього цифр, після коми).', 'Так або ні зберігає BOOLEAN.'],
    explain: 'INT відкинув би копійки, а REAL зберігав би їх приблизно. NUMERIC точний.', tsql: 'CREATE TABLE spare_parts (\n  id       INT,\n  price    DECIMAL(10, 2),\n  in_stock BIT\n);',
    then: {
      kind: 'line', quote: 'price', ask: 'Що збереже стовпець NUMERIC(10, 2), якщо вставити 19.999?',
      options: ['20.00', '19.99', 'Нічого, буде помилка'], explain: 'База округлює до двох знаків. Помилка була б лише тоді, коли бракує місця для цілої частини.',
      proof: 'SELECT 19.999::numeric(10, 2) = 20.00',
    },
  },
  {
    id: 'sql-03-03', kind: 'bug', text: 'База показує помилку біля закритої дужки. Який рядок треба виправити?',
    code: 'CREATE TABLE defects (\n  id    INT,\n  code  TEXT,\n  found DATE,\n);', lines: [4],
    explain: 'Після останнього стовпця коми бути не може. База помічає це лише на наступному рядку.',
  },
  {
    id: 'sql-03-04', kind: 'code', title: 'Таблиця, яка себе захищає', tables: [],
    probe: tries(['звичайний рядок', "INSERT INTO operators (id, name) VALUES (1, 'Olena')"], ['той самий id', "INSERT INTO operators (id, name) VALUES (1, 'Max')"], ['без id', "INSERT INTO operators (id, name) VALUES (NULL, 'Max')"], ['без name', 'INSERT INTO operators (id, name) VALUES (2, NULL)']),
    text: 'Створи таблицю operators: id типу INT як первинний ключ і name типу TEXT, який не може бути порожнім.',
    right: ['CREATE TABLE operators (\n  id   INT PRIMARY KEY,\n  name TEXT NOT NULL\n);'],
    wrong: ['CREATE TABLE operators (id INT, name TEXT);', 'CREATE TABLE operators (id INT PRIMARY KEY, name TEXT);', 'CREATE TABLE operators (id INT NOT NULL, name TEXT NOT NULL);', 'CREATE TABLE operators (id INT UNIQUE, name TEXT NOT NULL);'],
    hints: ['Правила пишуть після типу стовпця.', 'Первинний ключ це PRIMARY KEY, заборона порожнього значення це NOT NULL.'],
    explain: 'PRIMARY KEY забороняє і повтори, і NULL. Для name вистачає NOT NULL. У таблиці нижче видно, які рядки база прийняла.', tsql: 'CREATE TABLE operators (\n  id   INT PRIMARY KEY,\n  name NVARCHAR(100) NOT NULL\n);',
    then: {
      kind: 'line', quote: 'NOT NULL', ask: 'Чи прийме NOT NULL порожній текст, тобто дві лапки без нічого всередині?',
      options: ['Так, бо порожній текст це не NULL', 'Ні, це те саме, що NULL', 'Так, але база замінить його на NULL'],
      explain: 'У PostgreSQL порожній текст це відоме значення без символів. Щоб заборонити й його, потрібна перевірка CHECK.', proof: `SELECT '' IS NOT NULL`,
    },
  },
  // ---- заняття 2
  {
    id: 'sql-03-05', kind: 'code', title: 'Новий стовпець', tables: ['machines'], probe: columns('machines'),
    text: 'У таблицю machines додай стовпець serial_no типу TEXT. Наявні рядки мають лишитися.',
    right: ['ALTER TABLE machines\nADD COLUMN serial_no TEXT;'],
    wrong: ['ALTER TABLE machines ADD COLUMN serial_no INT;', 'ALTER TABLE machines ADD COLUMN serial TEXT;', 'CREATE TABLE machines (serial_no TEXT);', 'UPDATE machines SET serial_no = NULL;'],
    hints: ['Структуру наявної таблиці змінює ALTER TABLE.', 'ALTER TABLE machines ADD COLUMN назва тип;'],
    explain: 'ALTER TABLE змінює структуру, а рядки лишаються. У новому стовпці для них стоїть NULL.', tsql: 'ALTER TABLE machines\nADD serial_no NVARCHAR(50);',
    then: {
      kind: 'line', quote: 'ADD COLUMN', ask: 'Що буде в serial_no для п’яти верстатів, які вже є?',
      options: ['NULL', 'Порожній текст', 'Їх доведеться вставити заново'], explain: 'База не знає серійних номерів, тому ставить NULL. Інше значення можна задати через DEFAULT.',
      proof: 'ALTER TABLE machines ADD COLUMN serial_no TEXT; SELECT count(*) = 5 FROM machines WHERE serial_no IS NULL',
    },
  },
  {
    id: 'sql-03-06', kind: 'code', title: 'Перевірка кількості', tables: [],
    probe: tries(['qty 10, scrap не вказано', "INSERT INTO batches (id, qty) VALUES (1, 10)"], ['qty 0', 'INSERT INTO batches (id, qty) VALUES (2, 0)'], ['qty від’ємне', 'INSERT INTO batches (id, qty) VALUES (3, -5)'], ['scrap мінус 1', 'INSERT INTO batches (id, qty, scrap) VALUES (4, 10, -1)'], ['scrap першого рядка дорівнює 0', 'SELECT 1 / (CASE WHEN scrap = 0 THEN 1 ELSE 0 END) FROM batches WHERE id = 1']),
    text: 'Створи таблицю batches: id типу INT, qty типу INT, який мусить бути більшим за 0, і scrap типу INT, у якому без вказаного значення стоїть 0.',
    right: ['CREATE TABLE batches (\n  id    INT,\n  qty   INT CHECK (qty > 0),\n  scrap INT DEFAULT 0\n);'],
    wrong: ['CREATE TABLE batches (id INT, qty INT, scrap INT DEFAULT 0);', 'CREATE TABLE batches (id INT, qty INT CHECK (qty >= 0), scrap INT DEFAULT 0);', 'CREATE TABLE batches (id INT, qty INT CHECK (qty > 0), scrap INT);'],
    hints: ['Умову на значення задає CHECK (…).', 'Значення за замовчуванням задає DEFAULT 0.'],
    explain: 'CHECK відхиляє неправильні числа ще під час вставлення, DEFAULT підставляє значення, якого не вказали.', tsql: 'same',
    then: {
      kind: 'change', title: 'Брак не від’ємний', text: 'Додай до scrap правило: scrap не може бути від’ємним. Решта лишається.',
      explain: 'Кожен стовпець може мати власний CHECK поруч із DEFAULT.',
      right: ['CREATE TABLE batches (\n  id    INT,\n  qty   INT CHECK (qty > 0),\n  scrap INT DEFAULT 0 CHECK (scrap >= 0)\n);'], wrong: ['CREATE TABLE batches (id INT, qty INT CHECK (qty > 0), scrap INT DEFAULT 0 CHECK (scrap > 0));'],
    },
  },
  {
    id: 'sql-03-07', kind: 'code', title: 'Простій лише для справжнього замовлення', tables: ['work_orders'],
    probe: tries(['замовлення 101 існує', 'INSERT INTO order_stops (id, order_id) VALUES (1, 101)'], ['замовлення 999 немає', 'INSERT INTO order_stops (id, order_id) VALUES (2, 999)'], ['видалити замовлення 101 із простоєм', 'DELETE FROM work_orders WHERE id = 101']),
    text: 'Створи таблицю order_stops: id типу INT і order_id типу INT, який посилається на id таблиці work_orders.',
    right: ['CREATE TABLE order_stops (\n  id       INT,\n  order_id INT REFERENCES work_orders(id)\n);', 'CREATE TABLE order_stops (\n  id INT,\n  order_id INT,\n  FOREIGN KEY (order_id) REFERENCES work_orders(id)\n);'],
    wrong: ['CREATE TABLE order_stops (id INT, order_id INT);', 'CREATE TABLE order_stops (id INT REFERENCES work_orders(id), order_id INT);', 'CREATE TABLE order_stops (id INT, order_id INT REFERENCES work_orders(id) ON DELETE CASCADE);'],
    hints: ['Зв’язок між таблицями задає зовнішній ключ.', 'Після типу стовпця: REFERENCES таблиця(стовпець).'],
    explain: 'Зовнішній ключ не дає вказати замовлення, якого немає, і не дає видалити замовлення, на яке хтось посилається.', tsql: 'same',
    then: {
      kind: 'change', title: 'Видаляти разом', text: 'Зміни таблицю так, щоб після видалення замовлення його простої видалялися самі.',
      explain: 'ON DELETE CASCADE видаляє залежні рядки разом із головним. Зручно, але небезпечно: зникає більше, ніж написано в DELETE.',
      right: ['CREATE TABLE order_stops (\n  id       INT,\n  order_id INT REFERENCES work_orders(id) ON DELETE CASCADE\n);'], wrong: ['CREATE TABLE order_stops (id INT, order_id INT);'],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-03-a1', kind: 'code', title: 'Таблиця датчиків', tables: [], probe: columns('sensors'),
    text: 'Створи таблицю sensors: id типу INT, який є первинним ключем, machine типу TEXT без порожніх значень і installed типу DATE.',
    right: ['CREATE TABLE sensors (\n  id        INT PRIMARY KEY,\n  machine   TEXT NOT NULL,\n  installed DATE\n);'],
    wrong: ['CREATE TABLE sensors (id INT, machine TEXT, installed DATE);', 'CREATE TABLE sensors (id INT PRIMARY KEY, machine TEXT, installed DATE);', 'CREATE TABLE sensors (id INT PRIMARY KEY, machine TEXT NOT NULL, installed TEXT);'],
    explain: 'У стовпці is_nullable видно: id і machine не можуть бути порожніми, installed може.', tsql: 'CREATE TABLE sensors (\n  id        INT PRIMARY KEY,\n  machine   NVARCHAR(50) NOT NULL,\n  installed DATE\n);',
  },
  {
    id: 'sql-03-a2', kind: 'code', title: 'Температура в межах', tables: [],
    probe: tries(['25 градусів', 'INSERT INTO readings (id, temp) VALUES (1, 25)'], ['0 градусів', 'INSERT INTO readings (id, temp) VALUES (2, 0)'], ['300 градусів', 'INSERT INTO readings (id, temp) VALUES (3, 300)'], ['301 градус', 'INSERT INTO readings (id, temp) VALUES (4, 301)'], ['мінус 1', 'INSERT INTO readings (id, temp) VALUES (5, -1)']),
    text: 'Створи таблицю readings: id типу INT і temp типу INT. Температура може бути лише від 0 до 300, межі включено.',
    right: ['CREATE TABLE readings (\n  id   INT,\n  temp INT CHECK (temp BETWEEN 0 AND 300)\n);', 'CREATE TABLE readings (id INT, temp INT CHECK (temp >= 0 AND temp <= 300));'],
    wrong: ['CREATE TABLE readings (id INT, temp INT);', 'CREATE TABLE readings (id INT, temp INT CHECK (temp > 0 AND temp < 300));', 'CREATE TABLE readings (id INT, temp INT CHECK (temp >= 0));'],
    explain: 'BETWEEN включає обидві межі. База відхиляє неправильне вимірювання одразу, а не під час звіту.', tsql: 'same',
  },
  {
    id: 'sql-03-a3', kind: 'code', title: 'Прибрати зайвий стовпець', tables: ['materials'], probe: columns('materials'),
    text: 'Із таблиці materials прибери стовпець supplier. Решта стовпців і рядки лишаються.',
    right: ['ALTER TABLE materials\nDROP COLUMN supplier;'], wrong: ['DROP TABLE materials;', 'ALTER TABLE materials DROP COLUMN unit;', 'DELETE FROM materials WHERE supplier IS NOT NULL;', 'UPDATE materials SET supplier = NULL;'],
    explain: 'DROP COLUMN видаляє стовпець разом із його даними. DELETE і UPDATE структуру не змінюють.', tsql: 'same',
  },
  {
    id: 'sql-03-a4', kind: 'choice', title: 'DROP, TRUNCATE чи DELETE', text: 'Треба спорожнити таблицю raw_production перед новим завантаженням, але залишити саму таблицю. Що найшвидше?',
    options: ['TRUNCATE TABLE raw_production', 'DROP TABLE raw_production', 'ALTER TABLE raw_production', 'DELETE TABLE raw_production'],
    explain: 'TRUNCATE прибирає всі рядки й лишає структуру. DROP прибрав би й таблицю.',
  },
  {
    id: 'sql-03-a5', kind: 'code', title: 'Унікальний номер', tables: [],
    probe: tries(['перший номер', "INSERT INTO tools (id, serial_no) VALUES (1, 'A-1')"], ['такий самий номер', "INSERT INTO tools (id, serial_no) VALUES (2, 'A-1')"], ['інший номер', "INSERT INTO tools (id, serial_no) VALUES (3, 'B-7')"], ['такий самий id', "INSERT INTO tools (id, serial_no) VALUES (3, 'C-2')"], ['без номера', 'INSERT INTO tools (id, serial_no) VALUES (4, NULL)']),
    text: 'Створи таблицю tools: id типу INT як первинний ключ і serial_no типу TEXT. Номер не може повторюватися, але може бути порожнім.',
    right: ['CREATE TABLE tools (\n  id        INT PRIMARY KEY,\n  serial_no TEXT UNIQUE\n);'],
    wrong: ['CREATE TABLE tools (id INT PRIMARY KEY, serial_no TEXT);', 'CREATE TABLE tools (id INT PRIMARY KEY, serial_no TEXT UNIQUE NOT NULL);', 'CREATE TABLE tools (id INT, serial_no TEXT UNIQUE);'],
    explain: 'UNIQUE забороняє повтори, але дозволяє NULL. Разом із NOT NULL він поводився б майже як первинний ключ.',
    tsql: 'CREATE TABLE tools (\n  id        INT PRIMARY KEY,\n  serial_no NVARCHAR(50) UNIQUE -- у SQL Server дозволено лише один NULL\n);',
  },
  {
    id: 'sql-03-a6', kind: 'bug', title: 'Зв’язок не створюється', text: 'Таблиця work_orders має ключ id. У якому рядку помилка?',
    code: 'CREATE TABLE inspections (\n  id       INT PRIMARY KEY,\n  order_id INT REFERENCES work_orders(order_id),\n  passed   BOOLEAN\n);', lines: [3],
    explain: 'У work_orders немає стовпця order_id, ключ називається id: REFERENCES work_orders(id).',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-03-b1', kind: 'code', title: 'Журнал обслуговування', tables: [], probe: columns('service_log'),
    text: 'Створи таблицю service_log: id типу BIGINT як первинний ключ, done_at типу TIMESTAMP без порожніх значень і cost типу NUMERIC(8, 2).',
    right: ['CREATE TABLE service_log (\n  id      BIGINT PRIMARY KEY,\n  done_at TIMESTAMP NOT NULL,\n  cost    NUMERIC(8, 2)\n);'],
    wrong: ['CREATE TABLE service_log (id INT PRIMARY KEY, done_at TIMESTAMP NOT NULL, cost NUMERIC(8, 2));', 'CREATE TABLE service_log (id BIGINT PRIMARY KEY, done_at DATE NOT NULL, cost NUMERIC(8, 2));', 'CREATE TABLE service_log (id BIGINT PRIMARY KEY, done_at TIMESTAMP, cost NUMERIC(8, 2));'],
    explain: 'TIMESTAMP зберігає дату й час, DATE лише дату. BIGINT беруть для довгих журналів.', tsql: 'CREATE TABLE service_log (\n  id      BIGINT PRIMARY KEY,\n  done_at DATETIME2 NOT NULL,\n  cost    DECIMAL(8, 2)\n);',
  },
  {
    id: 'sql-03-b2', kind: 'code', title: 'Лише три статуси', tables: [],
    probe: tries(['open', "INSERT INTO tickets (id, status) VALUES (1, 'open')"], ['done', "INSERT INTO tickets (id, status) VALUES (2, 'done')"], ['paused', "INSERT INTO tickets (id, status) VALUES (3, 'paused')"], ['Open з великої літери', "INSERT INTO tickets (id, status) VALUES (4, 'Open')"], ['без статусу', 'INSERT INTO tickets (id, status) VALUES (5, NULL)']),
    text: 'Створи таблицю tickets: id типу INT і status типу TEXT. Дозволено лише open, paused і done, порожній статус заборонено.',
    right: ["CREATE TABLE tickets (\n  id     INT,\n  status TEXT NOT NULL CHECK (status IN ('open', 'paused', 'done'))\n);"],
    wrong: ["CREATE TABLE tickets (id INT, status TEXT CHECK (status IN ('open', 'paused', 'done')));", 'CREATE TABLE tickets (id INT, status TEXT NOT NULL);', "CREATE TABLE tickets (id INT, status TEXT NOT NULL CHECK (status IN ('open', 'done')));"],
    explain: 'CHECK пропускає NULL, бо не може його оцінити. Тому потрібен ще й NOT NULL.', tsql: "CREATE TABLE tickets (\n  id     INT,\n  status NVARCHAR(10) NOT NULL CHECK (status IN ('open', 'paused', 'done'))\n);",
  },
  {
    id: 'sql-03-b3', kind: 'code', title: 'Точніша назва', tables: ['stops'], probe: columns('stops'),
    text: 'У таблиці stops перейменуй стовпець minutes на duration_min. Дані мають лишитися.',
    right: ['ALTER TABLE stops\nRENAME COLUMN minutes TO duration_min;'], wrong: ['SELECT minutes AS duration_min FROM stops;', 'ALTER TABLE stops ADD COLUMN duration_min INT;', 'ALTER TABLE stops DROP COLUMN minutes; ALTER TABLE stops ADD COLUMN duration_min TEXT;'],
    explain: 'RENAME COLUMN змінює назву в самій таблиці. AS дає назву лише в результаті одного запиту.', tsql: "EXEC sp_rename 'stops.minutes', 'duration_min', 'COLUMN';",
  },
  {
    id: 'sql-03-b4', kind: 'choice', title: 'Що приймає UNIQUE', text: 'Стовпець serial_no має правило UNIQUE без NOT NULL. Скільки рядків із NULL прийме PostgreSQL?',
    options: ['Скільки завгодно', 'Лише один', 'Жодного', 'Два'], explain: 'Два невідомі значення база не вважає однаковими, тому UNIQUE їх не зупиняє.',
    proof: { code: `CREATE TABLE u (a INT UNIQUE); INSERT INTO u VALUES (NULL), (NULL), (NULL); SELECT CASE WHEN count(*) = 3 THEN 'Скільки завгодно' END FROM u` },
  },
  {
    id: 'sql-03-b5', kind: 'code', title: 'Перевірка якості замовлення', tables: ['work_orders'],
    probe: tries(['перевірка замовлення 102', 'INSERT INTO checks_log (id, order_id) VALUES (1, 102)'], ['друга з тим самим id', 'INSERT INTO checks_log (id, order_id) VALUES (1, 103)'], ['замовлення 500 немає', 'INSERT INTO checks_log (id, order_id) VALUES (2, 500)'], ['без замовлення', 'INSERT INTO checks_log (id, order_id) VALUES (3, NULL)']),
    text: 'Створи таблицю checks_log: id типу INT як первинний ключ і order_id типу INT. Він обов’язковий і посилається на id таблиці work_orders.',
    right: ['CREATE TABLE checks_log (\n  id       INT PRIMARY KEY,\n  order_id INT NOT NULL REFERENCES work_orders(id)\n);'],
    wrong: ['CREATE TABLE checks_log (id INT PRIMARY KEY, order_id INT REFERENCES work_orders(id));', 'CREATE TABLE checks_log (id INT PRIMARY KEY, order_id INT NOT NULL);', 'CREATE TABLE checks_log (id INT, order_id INT NOT NULL REFERENCES work_orders(id));'],
    explain: 'Зовнішній ключ сам дозволяє NULL. Щоб кожна перевірка мала замовлення, потрібен NOT NULL.', tsql: 'same',
  },
  {
    id: 'sql-03-b6', kind: 'choice', title: 'Тип для грошей', text: 'Чому для ціни не беруть DOUBLE PRECISION?',
    options: ['Він зберігає десяткові дроби приблизно, і суми розходяться', 'Він не приймає чисел із крапкою', 'Він займає більше місця, ніж TEXT', 'Він приймає лише додатні числа'],
    explain: '0.1 + 0.2 у ньому не дорівнює рівно 0.3. NUMERIC рахує точно.',
  },
]

export const gaps: Record<string, string[][]> = {
  s152: [['PRIMARY KEY', 'TEXT', 'NOT NULL'], ['CHECK', 'VARCHAR', 'REFERENCES']],
  s175: [['FOREIGN KEY'], ['UNIQUE KEY']],
  s177: [['PRIMARY KEY', 'FOREIGN KEY'], ['JOIN', 'UNIQUE KEY']],
  s046: [['REAL', 'CHAR', 'TEXT', 'BIGINT'], ['TEXT', 'INTERVAL', 'DATE', 'NUMERIC']],
  s142: [['UNIQUE', 'CHECK', 'DEFAULT', 'NOT NULL', 'CHECK'], ['FOREIGN KEY', 'DEFAULT', 'PRIMARY KEY', 'UNIQUE', 'NOT NULL']],
  s147: [['SET COLUMN', 'DELETE', 'COLUMN'], ['INSERT', 'TRUNCATE', 'KEY']],
  s144: [['JOIN', 'shop_id'], ['ON', 'name']],
  s150: [['WHERE EXISTS'], ['OR REPLACE']],
}

export const topic: Topic = {
  id: 'sql-03', name: 'DDL: CREATE, ALTER, DROP', sub: 'Створювати таблиці, які самі відхиляють погані дані.', video: '1:32:31',
  can: ['створити таблицю з правильними типами', 'заборонити повтори, пропуски й неможливі числа', 'змінити таблицю, не втративши рядків'],
  atWork: 'Таблиці staging і target у твоєму проєкті. Правила в базі ловлять помилку раніше, ніж вона потрапить у звіт.',
  lessons: [
    {
      id: 'sql-03-1', title: 'CREATE TABLE, типи, ключі', file: '03_create_table.sql', video: '1:32:31',
      tasks: ['s153', 'sql-03-01', 's041', 's046', 's044', 's042', 's043', 's045', 'sql-03-02', 's048', 'sql-03-03', 's143', 'sql-03-04'],
      theory: [
        {
          title: 'CREATE TABLE описує стовпці', text: 'У дужках стоять назви й типи через кому. Таблиця з’являється порожньою.', tables: [],
          code: "CREATE TABLE shifts (\n  id     INT,\n  name   TEXT,\n  starts TIME\n);\n\nINSERT INTO shifts VALUES (1, 'Early', '06:00');\nSELECT * FROM shifts;", tryIt: 'Додай у VALUES текст замість 1 і прочитай помилку.', mistake: 'Кома після останнього стовпця зупиняє весь запит.',
        },
        {
          title: 'Тип вирішує, що можна зберегти', text: 'INT для цілих, NUMERIC для грошей, TEXT для тексту, DATE і TIMESTAMP для часу, BOOLEAN для так або ні.', tables: [],
          code: "SELECT 0.1::double precision + 0.2 AS approx,\n       0.1::numeric + 0.2 AS exact,\n       '2026-03-02'::date + 1 AS next_day;", tryIt: 'Заміни 0.2 на 0.7 і порівняй обидва стовпці.', mistake: 'Дату зберігають як TEXT, і тоді сортування та обчислення не працюють.',
        },
        {
          title: 'Правила стоять поруч із типом', text: 'PRIMARY KEY забороняє повтори й порожні значення, NOT NULL лише порожні. Неправильний рядок база не прийме.', tables: [],
          code: "CREATE TABLE operators (\n  id   INT PRIMARY KEY,\n  name TEXT NOT NULL\n);\n\nINSERT INTO operators VALUES (1, 'Olena'), (2, 'Max');\nSELECT * FROM operators;", tryIt: 'Заміни 2 на 1 і подивись, що скаже база.', mistake: 'Без ключа той самий файл можна завантажити двічі, і ніхто цього не помітить.',
        },
      ],
    },
    {
      id: 'sql-03-2', title: 'ALTER, DROP, CHECK і зв’язки', file: '03_alter_constraints.sql', video: '1:32:31',
      tasks: ['s147', 'sql-03-05', 's149', 's148', 's150', 's151', 'sql-03-06', 's144', 's145', 'sql-03-07'],
      theory: [
        {
          title: 'ALTER TABLE змінює готову таблицю', text: 'Можна додати, перейменувати або прибрати стовпець. Рядки лишаються.', tables: ['machines'],
          code: "ALTER TABLE machines\nADD COLUMN plant TEXT DEFAULT 'North';\n\nSELECT machine, name, plant FROM machines;", tryIt: 'Прибери DEFAULT і подивись, що стане в новому стовпці.', mistake: 'DROP COLUMN видаляє і стовпець, і всі його дані.',
        },
        {
          title: 'CHECK і DEFAULT', text: 'CHECK перевіряє умову під час вставлення. DEFAULT підставляє значення, якщо його не вказали.', tables: [],
          code: 'CREATE TABLE batches (\n  id    INT,\n  qty   INT CHECK (qty > 0),\n  scrap INT DEFAULT 0\n);\n\nINSERT INTO batches (id, qty) VALUES (1, 40);\nSELECT * FROM batches;', tryIt: 'Заміни 40 на 0 і запусти.', mistake: 'CHECK пропускає NULL. Якщо значення обов’язкове, додай NOT NULL.',
        },
        {
          title: 'Зовнішній ключ зв’язує таблиці', text: 'REFERENCES дозволяє лише значення, які є в іншій таблиці. Так не з’являються записи без господаря.', tables: ['work_orders'],
          code: 'CREATE TABLE order_stops (\n  id       INT,\n  order_id INT REFERENCES work_orders(id)\n);\n\nINSERT INTO order_stops VALUES (1, 101);\nSELECT * FROM order_stops;', tryIt: 'Заміни 101 на 999 і прочитай повідомлення.', mistake: 'Посилатися можна лише на стовпець із PRIMARY KEY або UNIQUE.',
        },
      ],
    },
    {
      id: 'sql-03-3', title: 'Зв’язки між таблицями й нормальні форми', file: '03_relations.sql',
      tasks: ['s142', 's152', 's175', 's146', 's176', 's177', 's178', 's179', 's180'],
      theory: [
        {
          title: 'Що стане з рядками після видалення', text: 'ON DELETE вирішує долю залежних рядків. CASCADE видаляє їх, SET NULL лишає без посилання, RESTRICT забороняє видалення.', tables: [],
          code: "CREATE TABLE lines (id INT PRIMARY KEY);\nCREATE TABLE devices (\n  name    TEXT,\n  line_id INT REFERENCES lines(id) ON DELETE SET NULL\n);\nINSERT INTO lines VALUES (1), (2);\nINSERT INTO devices VALUES ('Press', 1), ('Mill', 2);\n\nDELETE FROM lines WHERE id = 1;\nSELECT * FROM devices;", tryIt: 'Заміни SET NULL на CASCADE і порівняй кількість рядків.', mistake: 'CASCADE видаляє залежні рядки без окремого попередження.',
        },
        {
          title: 'Багато до багатьох: проміжна таблиця', text: 'В одному замовленні багато деталей, і одна деталь буває в багатьох замовленнях. Такі пари зберігає окрема таблиця з двома зовнішніми ключами. Складений ключ не пускає ту саму пару двічі.', tables: [],
          code: "CREATE TABLE jobs (id INT PRIMARY KEY);\nCREATE TABLE parts (id INT PRIMARY KEY);\nCREATE TABLE job_parts (\n  job_id  INT REFERENCES jobs(id),\n  part_id INT REFERENCES parts(id),\n  qty     INT,\n  PRIMARY KEY (job_id, part_id)\n);\nINSERT INTO jobs VALUES (1), (2);\nINSERT INTO parts VALUES (10), (20);\nINSERT INTO job_parts VALUES (1, 10, 4), (1, 20, 2), (2, 10, 6);\nSELECT * FROM job_parts;", tryIt: 'Додай ще раз пару (1, 10, 5) і прочитай помилку.', mistake: 'Список номерів в одній клітинці, наприклад «10, 20», не дає перевірити посилання.',
        },
        {
          title: 'Три нормальні форми', text: '1NF: в одній клітинці одне значення. 2NF: стовпці залежать від усього складеного ключа. 3NF: неключовий стовпець не залежить від іншого неключового. Так кожен факт записано один раз.', tables: [],
          code: "CREATE TABLE clients (id INT PRIMARY KEY, city TEXT);\nCREATE TABLE sales (\n  id        INT PRIMARY KEY,\n  client_id INT REFERENCES clients(id)\n);\nINSERT INTO clients VALUES (1, 'Köln');\nINSERT INTO sales VALUES (501, 1), (502, 1);\n\nUPDATE clients SET city = 'Bonn' WHERE id = 1;\nSELECT s.id, c.city\nFROM sales s\nJOIN clients c ON c.id = s.client_id;", tryIt: 'Додай третій продаж клієнта 1: місто знову не треба вписувати.', mistake: 'Якщо тримати місто в кожному продажу, після переїзду частина рядків лишиться зі старим.',
        },
      ],
    },
  ],
  checks: [
    ['sql-03-a1', 'sql-03-a2', 'sql-03-a3', 'sql-03-a4', 'sql-03-a5', 'sql-03-a6'],
    ['sql-03-b1', 'sql-03-b2', 'sql-03-b3', 'sql-03-b4', 'sql-03-b5', 'sql-03-b6'],
  ],
  weak: { 'sql-03-a1': 1, 'sql-03-a2': 2, 'sql-03-a3': 2, 'sql-03-a4': 2, 'sql-03-a5': 1, 'sql-03-a6': 2, 'sql-03-b1': 1, 'sql-03-b2': 2, 'sql-03-b3': 2, 'sql-03-b4': 1, 'sql-03-b5': 2, 'sql-03-b6': 1 },
}
