import type { Task, Topic } from './types'

const ORDERS = 'SELECT * FROM work_orders ORDER BY id'
const MATERIALS = 'SELECT id, name, stock, price, supplier FROM materials ORDER BY id'
const BOTH = `SELECT 'work_orders' AS "таблиця", id, product, qty FROM work_orders UNION ALL SELECT 'archive_orders', id, product, qty FROM archive_orders ORDER BY 1, 2`

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-04-01', kind: 'code', title: 'Нове замовлення', tables: ['work_orders'], probe: ORDERS,
    text: 'Додай у work_orders один рядок: id 108, product Frame, qty 30, status open, due 2026-03-25, priority 2.',
    right: ["INSERT INTO work_orders (id, product, qty, status, due, priority)\nVALUES (108, 'Frame', 30, 'open', '2026-03-25', 2);"],
    wrong: ["INSERT INTO work_orders (id, product, qty, status, due) VALUES (108, 'Frame', 30, 'open', '2026-03-25');", 'INSERT INTO work_orders VALUES (108, Frame, 30, open, 2026-03-25, 2);', "INSERT INTO work_orders VALUES (101, 'Frame', 30, 'open', '2026-03-25', 2);"],
    hints: ['INSERT INTO таблиця (стовпці) VALUES (значення);', 'Текст і дату пишуть в одинарних лапках, числа без них.'],
    explain: 'Значення йдуть у тому самому порядку, що й стовпці в дужках. INSERT нічого не повертає, тому нижче показано всю таблицю.', tsql: 'same',
    then: {
      kind: 'line', quote: '(id, product', ask: 'Навіщо називати стовпці, якщо значення й так стоять у порядку таблиці?',
      options: ['Запит працюватиме й тоді, коли в таблицю додадуть стовпець', 'Без назв база не приймає дати', 'Так база перевіряє, чи немає повторів'],
      explain: 'Без назв значення прив’язані до порядку стовпців. Щойно таблиця зміниться, вони опиняться не на своїх місцях.',
      proof: `ALTER TABLE work_orders ADD COLUMN note TEXT; INSERT INTO work_orders (id, product, qty, status, due, priority) VALUES (108, 'Frame', 30, 'open', '2026-03-25', 2); SELECT note IS NULL FROM work_orders WHERE id = 108`,
    },
  },
  {
    id: 'sql-04-02', kind: 'code', title: 'Два матеріали одним запитом', tables: ['materials'], probe: MATERIALS,
    text: 'Додай у materials два рядки. Перший: id 8, name Glue, stock 40. Другий: id 9, name Filter, stock 12. Інші стовпці не вказуй.',
    right: ["INSERT INTO materials (id, name, stock)\nVALUES (8, 'Glue', 40),\n       (9, 'Filter', 12);"],
    wrong: ["INSERT INTO materials (id, name, stock) VALUES (8, 'Glue', 40);", "INSERT INTO materials VALUES (8, 'Glue', 40), (9, 'Filter', 12);", "INSERT INTO materials (id, name, stock) VALUES (8, 'Glue', 40, 9, 'Filter', 12);"],
    hints: ['Після VALUES може бути кілька рядків, кожен у своїх дужках.', 'У дужках після назви таблиці перелічи лише id, name, stock.'],
    explain: 'Стовпці, яких немає в списку, отримують NULL або своє значення за замовчуванням.', tsql: 'same',
    then: {
      kind: 'change', title: 'Додай постачальника', text: 'Зміни запит: в обох нових матеріалів supplier має бути Fixo.',
      explain: 'Новий стовпець додається і в список, і в кожен рядок VALUES.',
      right: ["INSERT INTO materials (id, name, stock, supplier)\nVALUES (8, 'Glue', 40, 'Fixo'),\n       (9, 'Filter', 12, 'Fixo');"], wrong: ["INSERT INTO materials (id, name, stock, supplier) VALUES (8, 'Glue', 40, 'Fixo'), (9, 'Filter', 12, NULL);"],
    },
  },
  {
    id: 'sql-04-03', kind: 'code', title: 'Перенеси готові замовлення', tables: ['work_orders', 'archive_orders'], probe: BOTH,
    text: 'Скопіюй усі замовлення зі статусом done з work_orders у archive_orders. У work_orders нічого не змінюй.',
    right: ["INSERT INTO archive_orders (id, product, qty, status, due, priority)\nSELECT id, product, qty, status, due, priority\nFROM work_orders\nWHERE status = 'done';", "INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'done';"],
    wrong: ['INSERT INTO archive_orders SELECT * FROM work_orders;', "INSERT INTO work_orders SELECT * FROM archive_orders;", "SELECT * FROM work_orders WHERE status = 'done';", "INSERT INTO archive_orders SELECT * FROM work_orders WHERE status <> 'done';"],
    hints: ['Замість VALUES можна поставити SELECT.', 'INSERT INTO archive_orders (…) SELECT … FROM work_orders WHERE …'],
    explain: 'INSERT … SELECT копіює рядки всередині бази. Так дані переходять зі staging у наступний шар.', tsql: 'same',
    then: {
      kind: 'line', quote: 'INSERT INTO archive_orders', ask: 'Що станеться, якщо запустити цей запит удруге?',
      options: ['Помилка: такі id в архіві вже є', 'Рядки додадуться ще раз', 'Нічого, база сама пропустить повтори'],
      explain: 'Стовпець id є первинним ключем. Без ключа рядки мовчки подвоїлися б.',
      proof: `INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'done'; SELECT count(*) = 2 FROM archive_orders a JOIN work_orders w ON w.id = a.id`,
    },
  },
  // ---- заняття 2
  {
    id: 'sql-04-04', kind: 'code', title: 'Замовлення готове', tables: ['work_orders'], probe: ORDERS,
    text: 'Замовлення 103 виконано. Постав йому status done. Інші замовлення не змінюй.',
    right: ["UPDATE work_orders\nSET status = 'done'\nWHERE id = 103;"],
    wrong: ["UPDATE work_orders SET status = 'done';", "UPDATE work_orders SET status = 'done' WHERE product = 'Frame' AND qty = 50;", "UPDATE work_orders SET status = 'Done' WHERE id = 103;", "INSERT INTO work_orders (id, status) VALUES (103, 'done');"],
    hints: ['Наявний рядок змінює UPDATE … SET ….', 'Один рядок вибирає WHERE id = 103.'],
    explain: 'SET каже, що змінити, WHERE каже, у яких рядках.', tsql: 'same',
    then: {
      kind: 'line', quote: 'WHERE id', ask: 'Що станеться, якщо забути рядок WHERE?',
      options: ['Статус зміниться в усіх семи замовленнях', 'База попросить підтвердження', 'Не зміниться нічого'],
      explain: 'UPDATE без WHERE стосується всієї таблиці, і база не перепитує. Тому спершу запускай той самий WHERE разом із SELECT.',
      proof: `UPDATE work_orders SET status = 'done'; SELECT count(*) = 7 FROM work_orders WHERE status = 'done'`,
    },
  },
  {
    id: 'sql-04-05', kind: 'code', title: 'Подорожчання на 10%', tables: ['materials'], probe: MATERIALS,
    text: 'Постачальник Nord підняв ціни на 10%. Онови price його матеріалів і округли до двох знаків.',
    right: ["UPDATE materials\nSET price = ROUND(price * 1.1, 2)\nWHERE supplier = 'Nord';"],
    wrong: ['UPDATE materials SET price = ROUND(price * 1.1, 2);', "UPDATE materials SET price = ROUND(price + 0.1, 2) WHERE supplier = 'Nord';", "UPDATE materials SET price = ROUND(price * 0.1, 2) WHERE supplier = 'Nord';", "UPDATE materials SET price = price * 1.1 WHERE name LIKE 'Steel%';"],
    hints: ['У SET можна вжити старе значення стовпця.', 'На 10% більше це price * 1.1, а потім ROUND.'],
    explain: 'Праворуч від знака = стоїть старе значення, ліворуч нове. Кожен рядок рахується окремо.', tsql: 'same',
    then: {
      kind: 'change', title: 'Ще й запас', text: 'Приїхала поставка. Тим самим запитом збільш stock матеріалів Nord на 100.',
      explain: 'Кілька змін у SET розділяє кома. WHERE для них спільний.',
      right: ["UPDATE materials\nSET price = ROUND(price * 1.1, 2),\n    stock = stock + 100\nWHERE supplier = 'Nord';"], wrong: ["UPDATE materials SET price = ROUND(price * 1.1, 2), stock = 100 WHERE supplier = 'Nord';", "UPDATE materials SET stock = stock + 100 WHERE supplier = 'Nord';"],
    },
  },
  {
    id: 'sql-04-06', kind: 'code', title: 'Прибери зупинені', tables: ['work_orders'], probe: ORDERS,
    text: 'Видали з work_orders замовлення зі статусом paused.',
    right: ["DELETE FROM work_orders\nWHERE status = 'paused';"],
    wrong: ['DELETE FROM work_orders;', "DELETE FROM work_orders WHERE status <> 'paused';", "UPDATE work_orders SET status = NULL WHERE status = 'paused';", 'DROP TABLE work_orders;'],
    hints: ['Рядки видаляє DELETE FROM.', 'Без WHERE зникнуть усі рядки.'],
    explain: 'DELETE прибирає цілі рядки, які відповідають умові. Структура таблиці лишається.', tsql: 'same',
    then: {
      kind: 'line', quote: 'DELETE FROM', ask: 'Чим DELETE FROM work_orders без WHERE відрізняється від DROP TABLE work_orders?',
      options: ['Таблиця лишається, але порожня', 'Нічим', 'DELETE лишає один рядок'],
      explain: 'DELETE працює з рядками, DROP із самою таблицею.', proof: `DELETE FROM work_orders; SELECT to_regclass('work_orders') IS NOT NULL AND (SELECT count(*) FROM work_orders) = 0`,
    },
  },
  // ---- заняття 3
  {
    id: 'sql-04-07', kind: 'code', title: 'Перенести або нічого', tables: ['work_orders', 'archive_orders'], probe: BOTH,
    text: 'Однією транзакцією перенеси замовлення зі статусом done: скопіюй їх у archive_orders, видали з work_orders і підтвердь зміни.',
    right: ["BEGIN;\nINSERT INTO archive_orders\nSELECT * FROM work_orders WHERE status = 'done';\nDELETE FROM work_orders WHERE status = 'done';\nCOMMIT;"],
    wrong: ["BEGIN; INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'done'; DELETE FROM work_orders WHERE status = 'done';", "BEGIN; DELETE FROM work_orders WHERE status = 'done'; INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'done'; COMMIT;", "BEGIN; INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'done'; DELETE FROM work_orders WHERE status = 'done'; ROLLBACK;"],
    hints: ['Між BEGIN і COMMIT мають стояти дві команди.', 'Спершу INSERT … SELECT, потім DELETE з тією самою умовою.'],
    explain: 'Якщо щось зламається посередині, жодна зміна не збережеться. Без COMMIT база теж відкидає все.', tsql: "BEGIN TRANSACTION;\nINSERT INTO archive_orders\nSELECT * FROM work_orders WHERE status = 'done';\nDELETE FROM work_orders WHERE status = 'done';\nCOMMIT;",
    then: {
      kind: 'line', quote: 'COMMIT', ask: 'Що буде з таблицями, якщо замість COMMIT написати ROLLBACK?',
      options: ['Обидві лишаться такими, як до BEGIN', 'Рядки будуть в обох таблицях', 'Рядки зникнуть з обох таблиць'],
      explain: 'ROLLBACK скасовує все, що зроблено після BEGIN: і копіювання, і видалення.',
      proof: `BEGIN; INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'done'; DELETE FROM work_orders WHERE status = 'done'; ROLLBACK; SELECT (SELECT count(*) FROM work_orders) = 7 AND (SELECT count(*) FROM archive_orders) = 1`,
    },
  },
  {
    id: 'sql-04-08', kind: 'code', title: 'Онови або додай', tables: ['new_orders', 'work_orders'], probe: ORDERS,
    text: 'У new_orders прийшли свіжі дані. Завантаж їх у work_orders зі status open: якщо такий id уже є, онови qty і due, якщо немає, додай рядок. Стовпець priority не заповнюй.',
    right: ["INSERT INTO work_orders (id, product, qty, status, due)\nSELECT id, product, qty, 'open', due\nFROM new_orders\nON CONFLICT (id) DO UPDATE\nSET qty = EXCLUDED.qty,\n    due = EXCLUDED.due;"],
    wrong: ["INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders;", "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders ON CONFLICT (id) DO NOTHING;", "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders ON CONFLICT (id) DO UPDATE SET qty = EXCLUDED.qty;"],
    hints: ['Повтор ключа обробляє ON CONFLICT (id) DO UPDATE SET ….', 'Нове значення, яке не вдалося вставити, лежить у EXCLUDED.'],
    explain: 'Замовлення 103 оновилося, а 108 і 109 додалися. Такий запит можна запускати повторно: результат той самий.',
    tsql: "MERGE work_orders AS t\nUSING new_orders AS s ON t.id = s.id\nWHEN MATCHED THEN\n  UPDATE SET qty = s.qty, due = s.due\nWHEN NOT MATCHED THEN\n  INSERT (id, product, qty, status, due)\n  VALUES (s.id, s.product, s.qty, 'open', s.due);",
    then: {
      kind: 'change', title: 'Наявні не чіпай', text: 'Зміни запит: якщо такий id уже є, лиши старий рядок без змін.',
      explain: 'DO NOTHING пропускає повтори. Так завантажують події, які не змінюються після запису.',
      right: ["INSERT INTO work_orders (id, product, qty, status, due)\nSELECT id, product, qty, 'open', due\nFROM new_orders\nON CONFLICT (id) DO NOTHING;"], wrong: ["INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders;"],
    },
  },
  {
    id: 'sql-04-09', kind: 'code', title: 'Скасувати лише останній крок', tables: ['materials'], probe: MATERIALS,
    text: 'Однією транзакцією: постав stock 500 матеріалу 4, зроби SAVEPOINT, видали всі матеріали без supplier, поверни лише це видалення і підтвердь решту.',
    right: ['BEGIN;\nUPDATE materials SET stock = 500 WHERE id = 4;\nSAVEPOINT before_delete;\nDELETE FROM materials WHERE supplier IS NULL;\nROLLBACK TO SAVEPOINT before_delete;\nCOMMIT;'],
    wrong: ['BEGIN; UPDATE materials SET stock = 500 WHERE id = 4; SAVEPOINT a; DELETE FROM materials WHERE supplier IS NULL; ROLLBACK;', 'BEGIN; UPDATE materials SET stock = 500 WHERE id = 4; DELETE FROM materials WHERE supplier IS NULL; COMMIT;', 'BEGIN; SAVEPOINT a; UPDATE materials SET stock = 500 WHERE id = 4; DELETE FROM materials WHERE supplier IS NULL; ROLLBACK TO SAVEPOINT a; COMMIT;'],
    hints: ['Точку повернення ставлять після UPDATE, але до DELETE.', 'ROLLBACK TO SAVEPOINT назва скасовує лише те, що після точки.'],
    explain: 'Повернення до точки скасувало видалення, а UPDATE лишився й потрапив у COMMIT.', tsql: 'BEGIN TRANSACTION;\nUPDATE materials SET stock = 500 WHERE id = 4;\nSAVE TRANSACTION before_delete;\nDELETE FROM materials WHERE supplier IS NULL;\nROLLBACK TRANSACTION before_delete;\nCOMMIT;',
    then: {
      kind: 'line', quote: 'ROLLBACK TO', ask: 'Що залишиться, якщо тут написати просто ROLLBACK, без TO SAVEPOINT?',
      options: ['Нічого: скасується і UPDATE', 'Лише UPDATE, як і зараз', 'Лише DELETE'],
      explain: 'Звичайний ROLLBACK завершує всю транзакцію й повертає стан до BEGIN.',
      proof: 'BEGIN; UPDATE materials SET stock = 500 WHERE id = 4; SAVEPOINT a; ROLLBACK; SELECT stock = 0 FROM materials WHERE id = 4',
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-04-a1', kind: 'code', title: 'Новий верстат', tables: ['machines'], probe: 'SELECT * FROM machines ORDER BY machine',
    text: 'Додай у machines верстат M6: name Drill, line L3, status active. Рік built невідомий.',
    right: ["INSERT INTO machines (machine, name, line, status)\nVALUES ('M6', 'Drill', 'L3', 'active');", "INSERT INTO machines VALUES ('M6', 'Drill', 'L3', NULL, 'active');"],
    wrong: ["INSERT INTO machines VALUES ('M6', 'Drill', 'L3', 'active');", "INSERT INTO machines (machine, name, line, built, status) VALUES ('M6', 'Drill', 'L3', 0, 'active');"],
    explain: 'Невідоме значення це NULL, а не 0. Його можна не вказувати, якщо назвати решту стовпців.', tsql: 'same',
  },
  {
    id: 'sql-04-a2', kind: 'code', title: 'Верстат відремонтовано', tables: ['machines'], probe: 'SELECT * FROM machines ORDER BY machine',
    text: 'Усі верстати зі status repair знову працюють. Постав їм status active.',
    right: ["UPDATE machines\nSET status = 'active'\nWHERE status = 'repair';"], wrong: ["UPDATE machines SET status = 'active';", "UPDATE machines SET status = 'repair' WHERE status = 'active';", "UPDATE machines SET status = 'active' WHERE status <> 'active';"],
    explain: 'Вимкнений M5 має лишитися off, тому умова саме status = repair.', tsql: 'same',
  },
  {
    id: 'sql-04-a3', kind: 'code', title: 'Прибери старі простої', tables: ['stops'], probe: 'SELECT * FROM stops ORDER BY id',
    text: 'Видали зі stops записи, де stopped_on раніше за 2026-03-04. Запис за саме 2026-03-04 лишається.',
    right: ["DELETE FROM stops\nWHERE stopped_on < '2026-03-04';"], wrong: ["DELETE FROM stops WHERE stopped_on <= '2026-03-04';", "DELETE FROM stops WHERE stopped_on > '2026-03-04';", 'DELETE FROM stops;'],
    explain: 'Знак < не включає саму дату.', tsql: 'same',
  },
  {
    id: 'sql-04-a4', kind: 'choice', title: 'Перед UPDATE', text: 'Треба змінити 200 рядків у робочій таблиці. З чого почати?',
    options: ['Запустити SELECT з тим самим WHERE і звірити кількість', 'Запустити UPDATE без WHERE на копії рядка', 'Зробити DROP TABLE і завантажити все заново', 'Одразу написати COMMIT'],
    explain: 'SELECT покаже, які саме рядки зміняться. Після цього UPDATE виконують у транзакції.',
  },
  {
    id: 'sql-04-a5', kind: 'code', title: 'Нові замовлення без повторів', tables: ['new_orders', 'work_orders'], probe: ORDERS,
    text: 'Додай із new_orders у work_orders лише ті замовлення, id яких там ще немає. Стовпці id, product, qty і due візьми з new_orders, status постав new.',
    right: ["INSERT INTO work_orders (id, product, qty, due, status)\nSELECT id, product, qty, due, 'new'\nFROM new_orders\nON CONFLICT (id) DO NOTHING;", "INSERT INTO work_orders (id, product, qty, due, status) SELECT id, product, qty, due, 'new' FROM new_orders WHERE id NOT IN (SELECT id FROM work_orders);"],
    wrong: ["INSERT INTO work_orders (id, product, qty, due, status) SELECT id, product, qty, due, 'new' FROM new_orders;", "INSERT INTO work_orders (id, product, qty, due, status) SELECT id, product, qty, due, 'new' FROM new_orders ON CONFLICT (id) DO UPDATE SET qty = EXCLUDED.qty;", 'INSERT INTO work_orders (id, product, qty, due) SELECT id, product, qty, due FROM new_orders ON CONFLICT (id) DO NOTHING;'],
    explain: 'Замовлення 103 уже є, тому DO NOTHING його пропускає.', tsql: "INSERT INTO work_orders (id, product, qty, due, status)\nSELECT id, product, qty, due, 'new'\nFROM new_orders n\nWHERE NOT EXISTS (SELECT 1 FROM work_orders w WHERE w.id = n.id);",
  },
  {
    id: 'sql-04-a6', kind: 'bug', title: 'Небезпечний рядок', text: 'Треба поставити priority 1 лише замовленню 104. Який рядок змінить усю таблицю?',
    code: 'BEGIN;\nUPDATE work_orders\nSET priority = 1;\nSELECT * FROM work_orders WHERE id = 104;\nCOMMIT;', lines: [3],
    explain: 'UPDATE закінчується крапкою з комою без WHERE. Перевірка рядком нижче покаже лише 104 і не помітить проблеми.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-04-b1', kind: 'code', title: 'Дві події', tables: ['events'], probe: 'SELECT * FROM events ORDER BY id',
    text: 'Додай в events одним запитом два рядки. Перший: id 7, machine M4, logged_at 2026-02-11 08:00, code W300. Другий: id 8, machine M4, code E500, час невідомий.',
    right: ["INSERT INTO events (id, machine, logged_at, code)\nVALUES (7, 'M4', '2026-02-11 08:00', 'W300'),\n       (8, 'M4', NULL, 'E500');"],
    wrong: ["INSERT INTO events (id, machine, logged_at, code) VALUES (7, 'M4', '2026-02-11 08:00', 'W300');", "INSERT INTO events (id, machine, logged_at, code) VALUES (7, 'M4', '2026-02-11 08:00', 'W300'), (8, 'M4', '', 'E500');"],
    explain: 'Порожній текст не є датою, тому невідомий час записують як NULL.', tsql: 'same',
  },
  {
    id: 'sql-04-b2', kind: 'code', title: 'Списання зі складу', tables: ['materials'], probe: MATERIALS,
    text: 'На замовлення витратили 200 одиниць матеріалу Steel sheet. Зменш його stock.',
    right: ["UPDATE materials\nSET stock = stock - 200\nWHERE name = 'Steel sheet';", 'UPDATE materials SET stock = stock - 200 WHERE id = 1;'], wrong: ['UPDATE materials SET stock = stock - 200;', "UPDATE materials SET stock = 200 WHERE name = 'Steel sheet';", "UPDATE materials SET stock = stock - 200 WHERE name LIKE 'Steel%';"],
    explain: 'Нове значення рахується зі старого. Умова вибирає рівно один матеріал.', tsql: 'same',
  },
  {
    id: 'sql-04-b3', kind: 'code', title: 'Архів і очищення', tables: ['work_orders', 'archive_orders'], probe: BOTH,
    text: 'Однією транзакцією перенеси в archive_orders замовлення зі статусом paused, видали їх із work_orders і підтвердь зміни.',
    right: ["BEGIN;\nINSERT INTO archive_orders\nSELECT * FROM work_orders WHERE status = 'paused';\nDELETE FROM work_orders WHERE status = 'paused';\nCOMMIT;"],
    wrong: ["BEGIN; INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'paused'; COMMIT;", "BEGIN; DELETE FROM work_orders WHERE status = 'paused'; COMMIT;", "BEGIN; INSERT INTO archive_orders SELECT * FROM work_orders WHERE status = 'paused'; DELETE FROM work_orders WHERE status = 'paused';"],
    explain: 'Спершу копія, потім видалення, наприкінці COMMIT. Інакше дані можуть загубитися або подвоїтися.', tsql: "BEGIN TRANSACTION;\nINSERT INTO archive_orders\nSELECT * FROM work_orders WHERE status = 'paused';\nDELETE FROM work_orders WHERE status = 'paused';\nCOMMIT;",
  },
  {
    id: 'sql-04-b4', kind: 'choice', title: 'Запуск двічі', text: 'Нічне завантаження помилково запустили двічі. Яке з них дасть той самий результат, що й один запуск?',
    options: ['INSERT … ON CONFLICT (id) DO UPDATE', 'INSERT INTO … SELECT у таблицю без ключа', 'UPDATE … SET stock = stock + 10', 'INSERT … VALUES у таблицю без ключа'],
    explain: 'Повтор знайде ті самі ключі й запише ті самі значення. Решта подвоїть рядки або додасть 10 ще раз.',
  },
  {
    id: 'sql-04-b5', kind: 'code', title: 'Ціни від постачальника', tables: ['materials'], probe: MATERIALS,
    text: 'Fixo дає знижку 50% на свої матеріали, запас яких більший за 1000. Онови їхній price.',
    right: ["UPDATE materials\nSET price = price * 0.5\nWHERE supplier = 'Fixo' AND stock > 1000;", "UPDATE materials SET price = price / 2 WHERE supplier = 'Fixo' AND stock > 1000;"], wrong: ["UPDATE materials SET price = price * 0.5 WHERE supplier = 'Fixo';", 'UPDATE materials SET price = price * 0.5 WHERE stock > 1000;', "UPDATE materials SET price = 0.5 WHERE supplier = 'Fixo' AND stock > 1000;"],
    explain: 'Обидві умови мусять виконуватися разом, тому AND.', tsql: 'same',
  },
  {
    id: 'sql-04-b6', kind: 'bug', title: 'Не вистачає значення', text: 'База відповіла: VALUES lists must all be the same length. Який рядок неповний?',
    code: "INSERT INTO new_orders (id, product, qty, due)\nVALUES (110, 'Door', 12, '2026-04-01'),\n       (111, 'Panel', '2026-04-02'),\n       (112, 'Cover', 9, NULL);", lines: [3],
    explain: 'У другому наборі бракує qty. Якщо кількість невідома, на її місці пишуть NULL.',
  },
]

export const gaps: Record<string, string[][]> = {
  s049: [['INSERT', 'SELECT'], ['UPDATE', 'SET']],
  s050: [['VALUES'], ['COPY']],
  s052: [['ALTER TABLE', 'SET', 'HAVING'], ['UPDATE', 'VALUES', 'WHERE']],
  s053: [['DROP TABLE', 'CURRENT_DATE'], ['DELETE', 'INTERVAL']],
  s054: [['OUTPUT'], ['SELECT']],
  s154: [['COMMIT', 'BEGIN'], ['SAVEPOINT', 'ROLLBACK']],
  s055: [['value', 'EXCLUDED'], ['id', 'INSERTED']],
  s157: [['COMMIT', 'ROLLBACK TO'], ['SAVEPOINT', 'RELEASE']],
  s010: [['DUPLICATE', 'UPDATE', 'NEW'], ['CONFLICT', 'NOTHING', 'EXCLUDED']],
}

export const topic: Topic = {
  id: 'sql-04', name: 'DML: INSERT, UPDATE, DELETE', sub: 'Змінювати дані й не зіпсувати зайвого.', video: '1:43:44',
  can: ['додати рядки вручну й з іншої таблиці', 'змінити або видалити лише потрібні рядки', 'завантажити файл двічі без дублікатів'],
  atWork: 'Щоденне завантаження: нові замовлення додаються, змінені оновлюються, а помилка посередині нічого не ламає.',
  lessons: [
    {
      id: 'sql-04-1', title: 'INSERT: вручну й із таблиці', file: '04_insert.sql', video: '1:43:44',
      tasks: ['s034', 's049', 'sql-04-01', 's056', 's051', 'sql-04-02', 's050', 'sql-04-03'],
      theory: [
        {
          title: 'INSERT додає рядки', text: 'Спершу стовпці, потім значення в тому самому порядку. Кілька рядків розділяє кома.', tables: ['new_orders'],
          code: "INSERT INTO new_orders (id, product, qty)\nVALUES (110, 'Door', 12),\n       (111, 'Panel', 7);\n\nSELECT * FROM new_orders;", tryIt: 'Додай третій рядок і запусти ще раз.', mistake: 'Текст і дату без лапок база сприймає як назву стовпця або обчислення.',
        },
        {
          title: 'Чого не вказали, те NULL', text: 'Стовпець, якого немає в списку, отримує NULL або значення DEFAULT.', tables: ['materials'],
          code: "INSERT INTO materials (id, name)\nVALUES (8, 'Glue');\n\nSELECT id, name, stock, price\nFROM materials\nORDER BY id DESC\nLIMIT 3;", tryIt: 'Додай у список stock і його значення.', mistake: 'Замість невідомого числа пишуть 0, і середнє стає неправильним.',
        },
        {
          title: 'INSERT … SELECT копіює з таблиці', text: 'Замість VALUES стоїть запит. Усе, що він поверне, потрапить у таблицю.', tables: ['work_orders', 'archive_orders'],
          code: "INSERT INTO archive_orders\nSELECT * FROM work_orders\nWHERE status = 'done';\n\nSELECT id, product, status FROM archive_orders;", tryIt: 'Спершу запусти лише SELECT і подивись, що буде скопійовано.', mistake: 'Стовпці зіставляються за порядком, а не за назвою.',
        },
      ],
    },
    {
      id: 'sql-04-2', title: 'UPDATE і DELETE без аварій', file: '04_update_delete.sql', video: '1:43:44',
      tasks: ['s028', 's052', 'sql-04-04', 's025', 'sql-04-05', 's053', 's054', 'sql-04-06'],
      theory: [
        {
          title: 'UPDATE змінює наявні рядки', text: 'SET каже, що змінити, WHERE каже, у яких рядках. Спершу перевір умову через SELECT.', tables: ['work_orders'],
          code: "UPDATE work_orders\nSET status = 'done'\nWHERE id = 103;\n\nSELECT id, status FROM work_orders ORDER BY id;", tryIt: 'Прибери рядок WHERE і подивись, скільки статусів зміниться. Тут це безпечно.', mistake: 'UPDATE без WHERE змінює всю таблицю, і база не перепитує.',
        },
        {
          title: 'Нове значення можна порахувати зі старого', text: 'Праворуч від знака = стоїть старе значення рядка.', tables: ['materials'],
          code: "UPDATE materials\nSET stock = stock - 100\nWHERE name = 'Steel rod';\n\nSELECT name, stock FROM materials ORDER BY id;", tryIt: 'Додай до SET ще одну зміну через кому.', mistake: 'Такий запит не можна запускати двічі: запас зменшиться двічі.',
        },
        {
          title: 'DELETE прибирає рядки', text: 'Видаляються цілі рядки, які відповідають умові. RETURNING показує, що саме зникло.', tables: ['stops'],
          code: 'DELETE FROM stops\nWHERE minutes IS NULL\nRETURNING id, machine;', tryIt: 'Заміни умову на minutes < 30.', mistake: 'DELETE не прибирає один стовпець. Для цього є UPDATE … SET стовпець = NULL.',
        },
      ],
    },
    {
      id: 'sql-04-3', title: 'Транзакції та UPSERT', file: '04_transactions_upsert.sql', video: '1:43:44',
      tasks: ['s154', 's057', 'sql-04-07', 's155', 's156', 's157', 'sql-04-09', 's055', 's013', 's010', 'sql-04-08'],
      theory: [
        {
          title: 'Транзакція: усе або нічого', text: 'Зміни після BEGIN зберігає лише COMMIT. ROLLBACK скасовує їх усі.', tables: ['materials'],
          code: 'BEGIN;\nDELETE FROM materials;\nROLLBACK;\n\nSELECT COUNT(*) AS n FROM materials;', tryIt: 'Заміни ROLLBACK на COMMIT і порівняй число.', mistake: 'Забути COMMIT: після закриття з’єднання змін не буде.',
        },
        {
          title: 'SAVEPOINT ставить закладку', text: 'До неї можна повернутися й не втратити попередніх кроків.', tables: ['materials'],
          code: 'BEGIN;\nUPDATE materials SET stock = 0 WHERE id = 1;\nSAVEPOINT step1;\nDELETE FROM materials;\nROLLBACK TO SAVEPOINT step1;\nCOMMIT;\n\nSELECT id, stock FROM materials ORDER BY id;', tryIt: 'Прибери рядок із ROLLBACK TO і подивись, що лишиться.', mistake: 'Після ROLLBACK TO транзакція ще відкрита. Її треба завершити.',
        },
        {
          title: 'UPSERT: онови або додай', text: 'ON CONFLICT спрацьовує, коли ключ уже є. У EXCLUDED лежать нові значення.', tables: ['work_orders'],
          code: "INSERT INTO work_orders (id, product, qty, status)\nVALUES (103, 'Frame', 95, 'open')\nON CONFLICT (id) DO UPDATE\nSET qty = EXCLUDED.qty;\n\nSELECT id, product, qty FROM work_orders ORDER BY id;", tryIt: 'Заміни 103 на 120: рядок додасться.', mistake: 'ON CONFLICT працює лише зі стовпцем, який має PRIMARY KEY або UNIQUE.',
        },
      ],
    },
  ],
  checks: [
    ['sql-04-a1', 'sql-04-a2', 'sql-04-a3', 'sql-04-a4', 'sql-04-a5', 'sql-04-a6'],
    ['sql-04-b1', 'sql-04-b2', 'sql-04-b3', 'sql-04-b4', 'sql-04-b5', 'sql-04-b6'],
  ],
  weak: { 'sql-04-a1': 1, 'sql-04-a2': 2, 'sql-04-a3': 2, 'sql-04-a4': 2, 'sql-04-a5': 3, 'sql-04-a6': 2, 'sql-04-b1': 1, 'sql-04-b2': 2, 'sql-04-b3': 3, 'sql-04-b4': 3, 'sql-04-b5': 2, 'sql-04-b6': 1 },
}
