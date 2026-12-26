import type { Task, Topic } from './types'

const ORDERS = 'SELECT * FROM work_orders ORDER BY id'
const PRICES = 'SELECT id, name, supplier, price FROM materials ORDER BY id'
const MACHINES = 'SELECT * FROM machines ORDER BY machine'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-09-01', kind: 'code', title: 'Розмір партії', tables: ['work_orders'],
    text: 'Для кожного замовлення виведи id, qty і size. У size має бути: велика, якщо qty від 60; середня, якщо qty від 35 до 59; мала, якщо менше.',
    right: ["SELECT id,\n       qty,\n       CASE\n         WHEN qty >= 60 THEN 'велика'\n         WHEN qty >= 35 THEN 'середня'\n         ELSE 'мала'\n       END AS size\nFROM work_orders;", "SELECT id, qty, CASE WHEN qty < 35 THEN 'мала' WHEN qty < 60 THEN 'середня' ELSE 'велика' END AS size FROM work_orders;"],
    wrong: ["SELECT id, qty, CASE WHEN qty >= 35 THEN 'середня' WHEN qty >= 60 THEN 'велика' ELSE 'мала' END AS size FROM work_orders;", "SELECT id, qty, CASE WHEN qty > 60 THEN 'велика' WHEN qty > 35 THEN 'середня' ELSE 'мала' END AS size FROM work_orders;", "SELECT id, qty, CASE WHEN qty >= 60 THEN 'велика' WHEN qty >= 35 THEN 'середня' END AS size FROM work_orders;"],
    hints: ['Кожна категорія це окрема гілка WHEN … THEN …. Почни з найбільшої межі.', "CASE WHEN qty >= 60 THEN 'велика' …, решту забирає ELSE, наприкінці END AS size."],
    explain: 'База перевіряє гілки зверху вниз і бере першу істинну. Знак >= включає рівно 60 і рівно 35.', tsql: 'same',
    then: {
      kind: 'line', quote: 'qty >= 35', ask: 'Чому тут не треба дописувати AND qty < 60?',
      options: ['Партії від 60 забрала гілка вище', 'CASE сам обирає найближчу межу', 'Верхню межу задає ELSE'], explain: 'До другої гілки доходять лише рядки, для яких перша умова не виконалася.',
      proof: `SELECT bool_and(CASE WHEN qty >= 60 THEN 1 WHEN qty >= 35 THEN 2 ELSE 3 END = CASE WHEN qty >= 60 THEN 1 WHEN qty >= 35 AND qty < 60 THEN 2 ELSE 3 END) FROM work_orders`,
    },
  },
  {
    id: 'sql-09-02', kind: 'code', title: 'Зрозумілі назви статусів', tables: ['machines'],
    text: 'Для кожного верстата виведи machine і state. Якщо status дорівнює active, у state має бути «працює», якщо repair, то «у ремонті». Для будь-якого іншого статусу «не працює».',
    right: ["SELECT machine,\n       CASE status\n         WHEN 'active' THEN 'працює'\n         WHEN 'repair' THEN 'у ремонті'\n         ELSE 'не працює'\n       END AS state\nFROM machines;", "SELECT machine, CASE WHEN status = 'active' THEN 'працює' WHEN status = 'repair' THEN 'у ремонті' ELSE 'не працює' END AS state FROM machines;"],
    wrong: ["SELECT machine, CASE status WHEN 'active' THEN 'працює' WHEN 'repair' THEN 'у ремонті' END AS state FROM machines;", "SELECT machine, CASE status WHEN 'Active' THEN 'працює' WHEN 'Repair' THEN 'у ремонті' ELSE 'не працює' END AS state FROM machines;", "SELECT machine, CASE status WHEN 'active' THEN 'працює' ELSE 'не працює' END AS state FROM machines;"],
    hints: ['Тут один стовпець порівнюється з кількома значеннями, тому вистачить короткої форми.', "CASE status WHEN 'active' THEN … WHEN 'repair' THEN … ELSE … END AS state."],
    explain: 'Коротка форма порівнює status з кожним значенням через рівність. ELSE забирає off і все, що з’явиться пізніше.', tsql: 'same',
    then: {
      kind: 'change', title: 'Вік замість статусу', text: 'Зміни запит: у state покажи вік верстата. Якщо built невідомий, «рік невідомий», якщо built раніше за 2020, «старий», інакше «новий».',
      explain: 'NULL перевіряють через WHEN built IS NULL. Без цієї гілки M4 потрапив би в ELSE і став «новим».',
      right: ["SELECT machine,\n       CASE\n         WHEN built IS NULL THEN 'рік невідомий'\n         WHEN built < 2020 THEN 'старий'\n         ELSE 'новий'\n       END AS state\nFROM machines;"],
      wrong: ["SELECT machine, CASE WHEN built < 2020 THEN 'старий' ELSE 'новий' END AS state FROM machines;", "SELECT machine, CASE WHEN built = NULL THEN 'рік невідомий' WHEN built < 2020 THEN 'старий' ELSE 'новий' END AS state FROM machines;"],
    },
  },
  {
    id: 'sql-09-03', kind: 'code', title: 'Спершу відкриті', tables: ['work_orders'], ordered: true,
    text: 'Виведи id і status усіх замовлень у такому порядку: спершу open, потім paused, наприкінці done. Замовлення з однаковим статусом відсортуй за id від меншого до більшого.',
    right: ["SELECT id, status\nFROM work_orders\nORDER BY\n  CASE status\n    WHEN 'open' THEN 1\n    WHEN 'paused' THEN 2\n    WHEN 'done' THEN 3\n  END,\n  id;", "SELECT id, status FROM work_orders ORDER BY CASE WHEN status = 'open' THEN 1 WHEN status = 'paused' THEN 2 ELSE 3 END, id;"],
    wrong: ['SELECT id, status FROM work_orders ORDER BY status, id;', 'SELECT id, status FROM work_orders ORDER BY status DESC, id;', "SELECT id, status FROM work_orders ORDER BY id, CASE status WHEN 'open' THEN 1 WHEN 'paused' THEN 2 ELSE 3 END;"],
    hints: ['Кожному статусу дай номер і сортуй за ним.', 'CASE можна писати прямо в ORDER BY. Після END постав кому й id.'],
    explain: 'За абеткою першим був би done. CASE замінює назву на номер, а в результаті цього номера не видно.', tsql: 'same',
    then: {
      kind: 'line', quote: "WHEN 'done' THEN 3", ask: 'Куди в PostgreSQL потрапить новий статус cancelled, якого в цьому CASE немає?',
      options: ['У самий кінець', 'На самий початок', 'Запит зупиниться з помилкою'], explain: 'Без ELSE для нього вийде NULL, а PostgreSQL за зростанням ставить NULL останнім. У SQL Server він став би першим.',
      proof: `SELECT (array_agg(s ORDER BY CASE s WHEN 'open' THEN 1 WHEN 'paused' THEN 2 WHEN 'done' THEN 3 END))[4] = 'cancelled' FROM (VALUES ('cancelled'), ('done'), ('open'), ('paused')) t(s)`,
    },
  },
  {
    id: 'sql-09-04', kind: 'choice', text: "Що поверне CASE WHEN qty >= 60 THEN 'велика' WHEN qty >= 35 THEN 'середня' END, якщо qty дорівнює 20?",
    options: ['NULL', 'середня', 'Порожній текст', 'Помилку'], proof: { code: `SELECT 'NULL' FROM (VALUES (20)) t(qty) WHERE CASE WHEN qty >= 60 THEN 'велика' WHEN qty >= 35 THEN 'середня' END IS NULL` },
    explain: 'Жодна умова не виконалася, а ELSE немає. У такому разі CASE повертає NULL без попередження.',
  },
  {
    id: 'sql-09-05', kind: 'choice', text: "У записі scrap дорівнює NULL. Що поверне CASE scrap WHEN NULL THEN 'не вписано' ELSE 'вписано' END?",
    options: ['вписано', 'не вписано', 'NULL', 'Помилку'], proof: { tables: ['production'], code: `SELECT CASE scrap WHEN NULL THEN 'не вписано' ELSE 'вписано' END FROM production WHERE id = 2` },
    explain: 'Коротка форма перевіряє scrap = NULL, а це ніколи не «так». Потрібно CASE WHEN scrap IS NULL THEN ….',
  },
  {
    id: 'sql-09-06', kind: 'bug', text: 'База відповіла: syntax error at or near "AS". У якому рядку помилка?',
    code: "SELECT id,\n       CASE WHEN qty >= 60 THEN 'велика'\n            ELSE 'мала' AS size\nFROM work_orders\nORDER BY id;", lines: [3], proof: { tables: ['work_orders'], code: '' },
    explain: 'Перед AS бракує END. Кожен CASE треба закрити, а вже потім давати назву стовпцю.',
  },
  {
    id: 'sql-09-07', kind: 'choice', text: "qty має тип int. Що станеться із запитом, де є CASE WHEN qty >= 50 THEN qty ELSE 'мало' END?",
    options: ['Запит зупиниться з помилкою', 'Числа стануть текстом', 'Замість «мало» буде NULL', 'Замість «мало» буде 0'],
    explain: 'Усі гілки одного CASE мають давати один тип. Щоб змішати їх, зроби число текстом: qty::text.',
  },
  // ---- заняття 2
  {
    id: 'sql-09-08', kind: 'code', title: 'Відкриті й готові в стовпцях', tables: ['work_orders'],
    text: 'Для кожного product виведи product, open_qty (сума qty замовлень зі status open) і done_qty (сума qty замовлень зі status done). Якщо таких замовлень немає, покажи 0.',
    right: ["SELECT product,\n       SUM(CASE WHEN status = 'open' THEN qty ELSE 0 END) AS open_qty,\n       SUM(CASE WHEN status = 'done' THEN qty ELSE 0 END) AS done_qty\nFROM work_orders\nGROUP BY product;", "SELECT product, COALESCE(SUM(qty) FILTER (WHERE status = 'open'), 0) AS open_qty, COALESCE(SUM(qty) FILTER (WHERE status = 'done'), 0) AS done_qty FROM work_orders GROUP BY product;"],
    wrong: ["SELECT product, SUM(CASE WHEN status = 'open' THEN qty END) AS open_qty, SUM(CASE WHEN status = 'done' THEN qty END) AS done_qty FROM work_orders GROUP BY product;", "SELECT product, SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_qty, SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_qty FROM work_orders GROUP BY product;", "SELECT product, SUM(CASE WHEN status = 'open' THEN qty ELSE 0 END) AS open_qty, SUM(CASE WHEN status <> 'open' THEN qty ELSE 0 END) AS done_qty FROM work_orders GROUP BY product;", "SELECT product, SUM(CASE WHEN status = 'open' THEN qty ELSE 0 END) AS open_qty, SUM(CASE WHEN status = 'done' THEN qty ELSE 0 END) AS done_qty FROM work_orders WHERE status = 'done' GROUP BY product;"],
    hints: ['Для кожного стовпця потрібна своя сума, а умова стоїть усередині неї.', "SUM(CASE WHEN status = 'open' THEN qty ELSE 0 END). Для done так само."],
    explain: 'Кожна сума бере qty лише зі свого статусу, а для решти рядків додає 0. Замовлення зі status paused не потрапило в жоден стовпець.', tsql: 'same',
    then: {
      kind: 'change', title: 'Кількість замовлень', text: 'Зміни запит: замість суми qty порахуй кількість замовлень. Назви стовпці open_cnt і done_cnt.',
      explain: 'SUM додає 1 за кожен потрібний рядок. З COUNT гілка ELSE 0 не підходить, бо COUNT рахує й нулі.',
      right: ["SELECT product,\n       SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_cnt,\n       SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_cnt\nFROM work_orders\nGROUP BY product;", "SELECT product, COUNT(CASE WHEN status = 'open' THEN 1 END) AS open_cnt, COUNT(CASE WHEN status = 'done' THEN 1 END) AS done_cnt FROM work_orders GROUP BY product;", "SELECT product, COUNT(*) FILTER (WHERE status = 'open') AS open_cnt, COUNT(*) FILTER (WHERE status = 'done') AS done_cnt FROM work_orders GROUP BY product;"],
      wrong: ["SELECT product, COUNT(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_cnt, COUNT(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_cnt FROM work_orders GROUP BY product;"],
    },
  },
  {
    id: 'sql-09-09', kind: 'code', title: 'Скільки записів неповні', tables: ['production'],
    text: 'Для кожного верстата з production виведи machine, records (кількість усіх записів) і no_scrap (кількість записів, де scrap не вписано). Верстат без таких пропусків теж покажи, з числом 0.',
    right: ['SELECT machine,\n       COUNT(*) AS records,\n       COUNT(*) FILTER (WHERE scrap IS NULL) AS no_scrap\nFROM production\nGROUP BY machine;', 'SELECT machine, COUNT(*) AS records, SUM(CASE WHEN scrap IS NULL THEN 1 ELSE 0 END) AS no_scrap FROM production GROUP BY machine;', 'SELECT machine, COUNT(*) AS records, COUNT(*) - COUNT(scrap) AS no_scrap FROM production GROUP BY machine;'],
    wrong: ['SELECT machine, COUNT(*) AS records, COUNT(*) AS no_scrap FROM production WHERE scrap IS NULL GROUP BY machine;', 'SELECT machine, COUNT(*) AS records, COUNT(scrap) AS no_scrap FROM production GROUP BY machine;', 'SELECT machine, COUNT(*) AS records, COUNT(scrap) FILTER (WHERE scrap IS NULL) AS no_scrap FROM production GROUP BY machine;', 'SELECT machine, COUNT(*) AS records, COUNT(*) FILTER (WHERE scrap = NULL) AS no_scrap FROM production GROUP BY machine;'],
    hints: ['Умова стосується лише другого числа, тому їй не місце у WHERE.', 'COUNT(*) FILTER (WHERE умова). Або SUM із CASE.'],
    explain: 'FILTER діє тільки на свій агрегат, тому records рахує всі рядки. У M3 пропусків немає, і COUNT дає 0.', tsql: 'SELECT machine,\n       COUNT(*) AS records,\n       SUM(CASE WHEN scrap IS NULL THEN 1 ELSE 0 END) AS no_scrap\nFROM production\nGROUP BY machine;',
    then: {
      kind: 'line', quote: 'FILTER', ask: 'Що буде, якщо замість FILTER написати WHERE scrap IS NULL після FROM?',
      options: ['Верстат M3 зникне', 'Результат буде той самий', 'Зміниться лише no_scrap'], explain: 'WHERE прибирає рядки ще до групування. У M3 не лишиться жодного запису, а records покаже тільки неповні.',
      proof: `SELECT string_agg(DISTINCT machine, ',') = 'M1,M2' FROM production WHERE scrap IS NULL`,
    },
  },
  {
    id: 'sql-09-10', kind: 'code', title: 'Різні зміни однією командою', tables: ['work_orders'], probe: ORDERS,
    text: 'Одним UPDATE зміни priority в work_orders: для status open постав 1, для paused постав 2. В інших замовленнях priority не змінюй.',
    right: ["UPDATE work_orders\nSET priority = CASE status\n    WHEN 'open' THEN 1\n    WHEN 'paused' THEN 2\n    ELSE priority\n  END;", "UPDATE work_orders SET priority = CASE WHEN status = 'open' THEN 1 ELSE 2 END WHERE status IN ('open', 'paused');"],
    wrong: ["UPDATE work_orders SET priority = CASE status WHEN 'open' THEN 1 WHEN 'paused' THEN 2 END;", "UPDATE work_orders SET priority = CASE WHEN status = 'open' THEN 1 ELSE 2 END;", "UPDATE work_orders SET priority = 1 WHERE status = 'open';", "SELECT id, CASE status WHEN 'open' THEN 1 WHEN 'paused' THEN 2 ELSE priority END AS priority FROM work_orders;"],
    hints: ['Після SET priority = може стояти цілий CASE.', 'Щоб решта не змінилася, в ELSE поверни сам стовпець priority.'],
    explain: 'Без WHERE команда зачіпає всі рядки. ELSE priority записує туди старе значення, а без ELSE там опинився б NULL.', tsql: 'same',
    then: {
      kind: 'change', title: 'Великі відкриті спершу', text: 'Зміни запит: відкриті замовлення з qty від 60 отримують priority 1, решта відкритих 2. Усі інші замовлення, разом із paused, не змінюй.',
      explain: 'Вужча умова стоїть першою. Якби перша гілка перевіряла лише status = open, друга ніколи б не спрацювала.',
      right: ["UPDATE work_orders\nSET priority = CASE\n    WHEN status = 'open' AND qty >= 60 THEN 1\n    WHEN status = 'open' THEN 2\n    ELSE priority\n  END;", "UPDATE work_orders SET priority = CASE WHEN qty >= 60 THEN 1 ELSE 2 END WHERE status = 'open';"],
      wrong: ["UPDATE work_orders SET priority = CASE WHEN status = 'open' THEN 2 WHEN status = 'open' AND qty >= 60 THEN 1 ELSE priority END;", "UPDATE work_orders SET priority = CASE WHEN status = 'open' AND qty > 60 THEN 1 WHEN status = 'open' THEN 2 ELSE priority END;", "UPDATE work_orders SET priority = CASE WHEN status = 'open' AND qty >= 60 THEN 1 WHEN status = 'open' THEN 2 END;"],
    },
  },
  {
    id: 'sql-09-11', kind: 'choice', text: "У work_orders 7 замовлень, 4 з них зі status open. Що поверне COUNT(CASE WHEN status = 'open' THEN 1 ELSE 0 END)?",
    options: ['7', '4', '3', '1'], proof: { tables: ['work_orders'], code: `SELECT COUNT(CASE WHEN status = 'open' THEN 1 ELSE 0 END) FROM work_orders` },
    explain: 'COUNT рахує все, що не NULL, а 0 це теж значення. Прибери ELSE 0 або заміни COUNT на SUM.',
  },
  {
    id: 'sql-09-12', kind: 'choice', text: 'Потрібна середня qty лише відкритих замовлень. Який вираз правильний?',
    options: ["AVG(CASE WHEN status = 'open' THEN qty END)", "AVG(CASE WHEN status = 'open' THEN qty ELSE 0 END)", "AVG(CASE WHEN status = 'open' THEN 1 ELSE 0 END)", "COUNT(CASE WHEN status = 'open' THEN qty END)"],
    explain: 'Без ELSE решта замовлень дає NULL, і AVG їх пропускає. З ELSE 0 вони входять у середнє як нулі й занижують його.',
  },
  {
    id: 'sql-09-13', kind: 'bug', text: 'Запит написав AI. Половина замовлень на Frame готова, але done_share для Frame дорівнює 0. Який рядок рахує неправильно?',
    code: "SELECT product,\n       COUNT(*) AS orders_cnt,\n       SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) / COUNT(*) AS done_share\nFROM work_orders\nGROUP BY product;", lines: [3],
    explain: 'Обидва числа цілі, тому 1 / 2 дає 0. Досить написати THEN 1.0, і частка буде 0.5.',
  },
  {
    id: 'sql-09-14', kind: 'order', text: 'Склади UPDATE: у матеріалів Fixo, які рахують штуками, min_stock стає 2000, а решта Fixo лишається без змін.',
    items: ['UPDATE materials', 'SET min_stock = CASE', "WHEN unit = 'pcs' THEN 2000", 'ELSE min_stock', 'END', "WHERE supplier = 'Fixo';"], proof: { tables: ['materials'], code: '' },
    explain: 'CASE стоїть там, де зазвичай пишуть нове значення. WHERE іде після END, бо належить до UPDATE, а не до CASE.',
  },
  // ---- перевірка, набір А
  {
    id: 'sql-09-a1', kind: 'code', title: 'Довгі й короткі простої', tables: ['stops'],
    text: 'Для кожного простою виведи id, minutes і level. У level має бути: не записано, якщо minutes порожнє; довгий, якщо minutes від 60; середній, якщо від 30 до 59; короткий, якщо менше.',
    right: ["SELECT id,\n       minutes,\n       CASE\n         WHEN minutes IS NULL THEN 'не записано'\n         WHEN minutes >= 60 THEN 'довгий'\n         WHEN minutes >= 30 THEN 'середній'\n         ELSE 'короткий'\n       END AS level\nFROM stops;", "SELECT id, minutes, CASE WHEN minutes >= 60 THEN 'довгий' WHEN minutes >= 30 THEN 'середній' WHEN minutes < 30 THEN 'короткий' ELSE 'не записано' END AS level FROM stops;"],
    wrong: ["SELECT id, minutes, CASE WHEN minutes >= 60 THEN 'довгий' WHEN minutes >= 30 THEN 'середній' ELSE 'короткий' END AS level FROM stops;", "SELECT id, minutes, CASE WHEN minutes IS NULL THEN 'не записано' WHEN minutes >= 30 THEN 'середній' WHEN minutes >= 60 THEN 'довгий' ELSE 'короткий' END AS level FROM stops;", "SELECT id, minutes, CASE WHEN minutes = NULL THEN 'не записано' WHEN minutes >= 60 THEN 'довгий' WHEN minutes >= 30 THEN 'середній' ELSE 'короткий' END AS level FROM stops;", "SELECT id, minutes, CASE WHEN minutes IS NULL THEN 'не записано' WHEN minutes > 60 THEN 'довгий' WHEN minutes > 30 THEN 'середній' ELSE 'короткий' END AS level FROM stops;"],
    explain: 'Порівняння з NULL не дає «так» у жодній гілці. Без окремої умови простій 4 став би коротким.', tsql: 'same',
  },
  {
    id: 'sql-09-a2', kind: 'code', title: 'Простої верстатів у двох стовпцях', tables: ['stops'],
    text: 'Для кожного верстата зі stops виведи machine, long_cnt (кількість простоїв від 45 хвилин) і short_cnt (кількість простоїв, коротших за 45 хвилин). Простій без записаних minutes не рахуй ніде. Верстат покажи навіть тоді, коли в нього два нулі.',
    right: ['SELECT machine,\n       SUM(CASE WHEN minutes >= 45 THEN 1 ELSE 0 END) AS long_cnt,\n       SUM(CASE WHEN minutes < 45 THEN 1 ELSE 0 END) AS short_cnt\nFROM stops\nGROUP BY machine;', 'SELECT machine, COUNT(*) FILTER (WHERE minutes >= 45) AS long_cnt, COUNT(*) FILTER (WHERE minutes < 45) AS short_cnt FROM stops GROUP BY machine;', 'SELECT machine, COUNT(CASE WHEN minutes >= 45 THEN 1 END) AS long_cnt, COUNT(CASE WHEN minutes < 45 THEN 1 END) AS short_cnt FROM stops GROUP BY machine;'],
    wrong: ['SELECT machine, COUNT(CASE WHEN minutes >= 45 THEN 1 ELSE 0 END) AS long_cnt, COUNT(CASE WHEN minutes < 45 THEN 1 ELSE 0 END) AS short_cnt FROM stops GROUP BY machine;', 'SELECT machine, SUM(CASE WHEN minutes >= 45 THEN 1 ELSE 0 END) AS long_cnt, SUM(CASE WHEN minutes >= 45 THEN 0 ELSE 1 END) AS short_cnt FROM stops GROUP BY machine;', 'SELECT machine, SUM(CASE WHEN minutes > 45 THEN 1 ELSE 0 END) AS long_cnt, SUM(CASE WHEN minutes <= 45 THEN 1 ELSE 0 END) AS short_cnt FROM stops GROUP BY machine;', 'SELECT machine, COUNT(*) FILTER (WHERE minutes >= 45) AS long_cnt, COUNT(*) FILTER (WHERE minutes < 45) AS short_cnt FROM stops WHERE minutes IS NOT NULL GROUP BY machine;'],
    explain: 'Кожен стовпець має власну умову. NULL не підходить до жодної, тому M3 отримує два нулі.', tsql: 'same',
  },
  {
    id: 'sql-09-a3', kind: 'code', title: 'Спершу верстати в ремонті', tables: ['machines'], ordered: true,
    text: 'Виведи machine і status усіх верстатів у такому порядку: спершу repair, потім active, наприкінці off. Верстати з однаковим статусом відсортуй за machine за абеткою.',
    right: ["SELECT machine, status\nFROM machines\nORDER BY\n  CASE status\n    WHEN 'repair' THEN 1\n    WHEN 'active' THEN 2\n    ELSE 3\n  END,\n  machine;"],
    wrong: ['SELECT machine, status FROM machines ORDER BY status, machine;', 'SELECT machine, status FROM machines ORDER BY status DESC, machine;', "SELECT machine, status FROM machines ORDER BY CASE status WHEN 'repair' THEN 1 WHEN 'active' THEN 2 ELSE 3 END DESC, machine;"],
    explain: 'Потрібний порядок не збігається з абеткою ні в прямому, ні у зворотному напрямку, тому номери задає CASE.', tsql: 'same',
  },
  {
    id: 'sql-09-a4', kind: 'choice', title: 'Жодного збігу для COUNT', text: "У work_orders немає замовлень зі status cancelled. Що поверне COUNT(CASE WHEN status = 'cancelled' THEN 1 END) для всієї таблиці?",
    options: ['0', 'NULL', '7', '1'], proof: { tables: ['work_orders'], code: `SELECT COUNT(CASE WHEN status = 'cancelled' THEN 1 END) FROM work_orders` },
    explain: 'CASE дав NULL для кожного рядка, а COUNT рахує лише не NULL. Коли рахувати нічого, він повертає 0.',
  },
  {
    id: 'sql-09-a5', kind: 'code', title: 'Нові ціни двох постачальників', tables: ['materials'], probe: PRICES,
    text: 'Одним UPDATE зміни price у materials: для постачальника Nord на 10% більше, для Fixo на 10% менше. Нові ціни округли до двох знаків. Ціни інших матеріалів, зокрема без постачальника, не змінюй.',
    right: ["UPDATE materials\nSET price = CASE supplier\n    WHEN 'Nord' THEN ROUND(price * 1.1, 2)\n    WHEN 'Fixo' THEN ROUND(price * 0.9, 2)\n    ELSE price\n  END;", "UPDATE materials SET price = ROUND(price * CASE WHEN supplier = 'Nord' THEN 1.1 ELSE 0.9 END, 2) WHERE supplier IN ('Nord', 'Fixo');"],
    wrong: ["UPDATE materials SET price = CASE supplier WHEN 'Nord' THEN ROUND(price * 1.1, 2) WHEN 'Fixo' THEN ROUND(price * 0.9, 2) END;", "UPDATE materials SET price = CASE WHEN supplier = 'Nord' THEN ROUND(price * 1.1, 2) ELSE ROUND(price * 0.9, 2) END;", "UPDATE materials SET price = CASE supplier WHEN 'Nord' THEN price * 1.1 WHEN 'Fixo' THEN price * 0.9 ELSE price END;"],
    explain: 'ELSE price зберігає старі ціни Paint і Grease. Без нього вони стали б NULL.', tsql: 'same',
  },
  {
    id: 'sql-09-a6', kind: 'bug', title: 'Пропуски не знайдено', text: 'У двох записах scrap порожній, але note скрізь «вписано». Який рядок не спрацьовує?',
    code: "SELECT id,\n       CASE scrap\n         WHEN NULL THEN 'не вписано'\n         ELSE 'вписано'\n       END AS note\nFROM production;", lines: [2, 3],
    explain: 'Коротка форма порівнює scrap = NULL і ніколи не отримує «так». Правильно: CASE WHEN scrap IS NULL THEN ….',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-09-b1', kind: 'code', title: 'Стан складу', tables: ['materials'],
    text: 'Для кожного матеріалу виведи name і state. Перевіряй умови саме в такому порядку: якщо stock дорівнює 0, «немає»; якщо min_stock невідомий, «без межі»; якщо stock менший за min_stock, «мало»; інакше «досить».',
    right: ["SELECT name,\n       CASE\n         WHEN stock = 0 THEN 'немає'\n         WHEN min_stock IS NULL THEN 'без межі'\n         WHEN stock < min_stock THEN 'мало'\n         ELSE 'досить'\n       END AS state\nFROM materials;"],
    wrong: ["SELECT name, CASE WHEN stock < min_stock THEN 'мало' WHEN stock = 0 THEN 'немає' WHEN min_stock IS NULL THEN 'без межі' ELSE 'досить' END AS state FROM materials;", "SELECT name, CASE WHEN stock = 0 THEN 'немає' WHEN stock < min_stock THEN 'мало' ELSE 'досить' END AS state FROM materials;", "SELECT name, CASE WHEN stock = 0 THEN 'немає' WHEN min_stock = NULL THEN 'без межі' WHEN stock < min_stock THEN 'мало' ELSE 'досить' END AS state FROM materials;", "SELECT name, CASE WHEN stock = 0 THEN 'немає' WHEN min_stock IS NULL THEN 'без межі' WHEN stock < min_stock THEN 'мало' END AS state FROM materials;"],
    explain: 'Copper wire підходить і під «немає», і під «мало». Результат вирішує гілка, яка стоїть вище.', tsql: 'same',
  },
  {
    id: 'sql-09-b2', kind: 'code', title: 'Випуск до і після', tables: ['production'],
    text: 'Для кожного верстата з production виведи machine, early_qty (сума qty за дні до 2026-03-03 включно) і late_qty (сума qty за пізніші дні). Дату бери з work_date.',
    right: ["SELECT machine,\n       SUM(CASE WHEN work_date <= '2026-03-03' THEN qty ELSE 0 END) AS early_qty,\n       SUM(CASE WHEN work_date > '2026-03-03' THEN qty ELSE 0 END) AS late_qty\nFROM production\nGROUP BY machine;", "SELECT machine, SUM(qty) FILTER (WHERE work_date <= '2026-03-03') AS early_qty, SUM(qty) FILTER (WHERE work_date > '2026-03-03') AS late_qty FROM production GROUP BY machine;"],
    wrong: ["SELECT machine, SUM(CASE WHEN work_date < '2026-03-03' THEN qty ELSE 0 END) AS early_qty, SUM(CASE WHEN work_date >= '2026-03-03' THEN qty ELSE 0 END) AS late_qty FROM production GROUP BY machine;", "SELECT machine, SUM(CASE WHEN work_date <= '2026-03-03' THEN 1 ELSE 0 END) AS early_qty, SUM(CASE WHEN work_date > '2026-03-03' THEN 1 ELSE 0 END) AS late_qty FROM production GROUP BY machine;", "SELECT machine, SUM(qty) AS early_qty, SUM(CASE WHEN work_date > '2026-03-03' THEN qty ELSE 0 END) AS late_qty FROM production GROUP BY machine;", "SELECT machine, SUM(CASE WHEN work_date <= '2026-03-03' THEN qty ELSE 0 END) AS early_qty, SUM(CASE WHEN work_date > '2026-03-03' THEN qty ELSE 0 END) AS late_qty FROM production WHERE work_date <= '2026-03-03' GROUP BY machine;"],
    explain: 'Кожен рядок потрапляє рівно в одну із сум. День 3 березня належить до першої, бо межу включено.', tsql: 'same',
  },
  {
    id: 'sql-09-b3', kind: 'code', title: 'Спершу штуки', tables: ['materials'], ordered: true,
    text: 'Виведи name і unit усіх матеріалів у такому порядку: спершу pcs, потім kg, далі всі інші одиниці разом. У кожній із цих трьох частин відсортуй за name за абеткою.',
    right: ["SELECT name, unit\nFROM materials\nORDER BY\n  CASE unit\n    WHEN 'pcs' THEN 1\n    WHEN 'kg' THEN 2\n    ELSE 3\n  END,\n  name;"],
    wrong: ['SELECT name, unit FROM materials ORDER BY unit, name;', 'SELECT name, unit FROM materials ORDER BY unit DESC, name;', "SELECT name, unit FROM materials ORDER BY CASE unit WHEN 'kg' THEN 1 WHEN 'pcs' THEN 2 ELSE 3 END, name;", "SELECT name, unit FROM materials ORDER BY CASE WHEN unit = 'pcs' THEN 1 ELSE 2 END, name;"],
    explain: 'Одиниці l і m отримують однаковий номер 3, тому їхній порядок вирішує вже name.', tsql: 'same',
  },
  {
    id: 'sql-09-b4', kind: 'choice', title: 'Жодного збігу для SUM', text: "У work_orders немає замовлень зі status cancelled. Що поверне SUM(CASE WHEN status = 'cancelled' THEN qty END) для всієї таблиці?",
    options: ['NULL', '0', '300', 'Помилку'], proof: { tables: ['work_orders'], code: `SELECT 'NULL' FROM work_orders HAVING SUM(CASE WHEN status = 'cancelled' THEN qty END) IS NULL` },
    explain: 'Без ELSE кожен рядок дає NULL, а SUM лише з NULL теж NULL. З ELSE 0 вийшов би 0.',
  },
  {
    id: 'sql-09-b5', kind: 'code', title: 'Перевірка після ремонту', tables: ['machines'], probe: MACHINES,
    text: 'Зміни status у machines: верстати, які зараз active, отримують check, а ті, що зараз repair, отримують active. Інші статуси не змінюй.',
    right: ["UPDATE machines\nSET status = CASE status\n    WHEN 'active' THEN 'check'\n    WHEN 'repair' THEN 'active'\n    ELSE status\n  END;", "UPDATE machines SET status = CASE WHEN status = 'active' THEN 'check' ELSE 'active' END WHERE status IN ('active', 'repair');", "UPDATE machines SET status = 'check' WHERE status = 'active'; UPDATE machines SET status = 'active' WHERE status = 'repair';"],
    wrong: ["UPDATE machines SET status = 'active' WHERE status = 'repair'; UPDATE machines SET status = 'check' WHERE status = 'active';", "UPDATE machines SET status = CASE status WHEN 'active' THEN 'check' WHEN 'repair' THEN 'active' END;", "UPDATE machines SET status = CASE WHEN status = 'active' THEN 'check' ELSE 'active' END;"],
    explain: 'CASE дивиться на старе значення кожного рядка один раз, тому M3 не стане спершу active, а потім check.', tsql: 'same',
  },
  {
    id: 'sql-09-b6', kind: 'bug', title: 'Великих партій немає', text: 'Є замовлення на 80 виробів, але «велика» у звіті не з’являється. Який рядок забирає великі партії собі?',
    code: "SELECT id,\n       CASE\n         WHEN qty >= 20 THEN 'середня'\n         WHEN qty >= 60 THEN 'велика'\n         ELSE 'мала'\n       END AS size\nFROM work_orders;", lines: [3],
    explain: 'Число 80 вже підходить під qty >= 20, і далі CASE не йде. Гілку з 60 треба поставити вище.',
  },
]

export const gaps: Record<string, string[][]> = {
  s086: [['IF', 'THEN', 'ELSE', 'END'], ['CASE', 'AS', 'DEFAULT', 'END']],
  s022: [['HAVING', 'CASE', 'END'], ['FILTER', 'IF', 'THEN']],
}

export const topic: Topic = {
  id: 'sql-09', name: 'CASE', sub: 'Різні значення за різних умов в одному запиті.', video: '8:07:50',
  can: ['розкласти рядки за категоріями', 'порахувати кілька умов в одному рядку звіту', 'задати власний порядок сортування'],
  atWork: 'У звіті коди стають зрозумілими назвами, а відкриті й готові замовлення стоять поруч в окремих стовпцях.',
  lessons: [
    {
      id: 'sql-09-1', title: 'Категорії, назви, порядок', file: '09_case.sql', video: '8:07:50',
      tasks: ['s086', 'sql-09-01', 'sql-09-04', 's087', 'sql-09-06', 'sql-09-02', 'sql-09-05', 'sql-09-07', 'sql-09-03'],
      theory: [
        {
          title: 'CASE бере першу істинну гілку', text: 'Умови перевіряються зверху вниз. Щойно одна виконалася, решту база не дивиться.', tables: ['production'],
          code: "SELECT id,\n       qty,\n       CASE\n         WHEN qty >= 500 THEN 'високий'\n         WHEN qty >= 400 THEN 'звичайний'\n         ELSE 'низький'\n       END AS level\nFROM production\nORDER BY id;", tryIt: 'Перестав перші дві гілки місцями: «високий» зникне.', mistake: 'Ширша умова над вужчою. Тоді вужча ніколи не спрацює.',
        },
        {
          title: 'Коротка форма, ELSE і NULL', text: 'CASE стовпець WHEN значення порівнює лише на рівність. Якщо нічого не підійшло й ELSE немає, результат NULL.', tables: ['materials'],
          code: "SELECT name,\n       unit,\n       CASE unit\n         WHEN 'pcs' THEN 'штуки'\n         WHEN 'kg' THEN 'кілограми'\n         ELSE 'інше'\n       END AS unit_name\nFROM materials\nORDER BY id;", tryIt: 'Прибери рядок з ELSE і подивись на Paint.', mistake: 'WHEN NULL ніколи не спрацьовує. Порожнє перевіряє повна форма: WHEN стовпець IS NULL.',
        },
        {
          title: 'Власний порядок в ORDER BY', text: 'CASE перетворює назви на номери, і база сортує за ними. У результаті номерів не видно.', tables: ['machines'],
          code: "SELECT machine, status\nFROM machines\nORDER BY\n  CASE status\n    WHEN 'off' THEN 1\n    WHEN 'repair' THEN 2\n    ELSE 3\n  END,\n  machine;", tryIt: 'Перенеси active на перше місце.', mistake: 'Забути другий стовпець сортування. Тоді порядок усередині однієї групи випадковий.',
        },
      ],
    },
    {
      id: 'sql-09-2', title: 'CASE в агрегатах та UPDATE', file: '09_conditional_aggregation.sql', video: '8:07:50',
      tasks: ['s022', 'sql-09-11', 'sql-09-08', 'sql-09-12', 'sql-09-13', 'sql-09-09', 'sql-09-14', 'sql-09-10'],
      theory: [
        {
          title: 'Умова всередині SUM', text: 'CASE дає число лише для потрібних рядків, а SUM його додає. Так кілька умов стають стовпцями одного звіту.', tables: ['work_orders'],
          code: "SELECT product,\n       COUNT(*) AS all_orders,\n       SUM(CASE WHEN priority = 1 THEN 1 ELSE 0 END) AS urgent,\n       SUM(CASE WHEN priority = 1 THEN qty ELSE 0 END) AS urgent_qty\nFROM work_orders\nGROUP BY product;", tryIt: 'Заміни SUM у рядку urgent на COUNT.', mistake: 'COUNT разом з ELSE 0 рахує всі рядки, бо 0 це теж значення.',
        },
        {
          title: 'FILTER: те саме коротше', text: 'FILTER (WHERE …) обмежує один агрегат і не чіпає сусідніх. Це PostgreSQL, у SQL Server пишуть CASE.', tables: ['stops'],
          code: 'SELECT machine,\n       COUNT(*) AS all_stops,\n       COUNT(*) FILTER (WHERE minutes >= 45) AS long_stops,\n       SUM(minutes) FILTER (WHERE minutes >= 45) AS long_minutes\nFROM stops\nGROUP BY machine\nORDER BY machine;', tryIt: 'Перенеси умову у WHERE після FROM і порівняй all_stops.', mistake: 'SUM із FILTER дає NULL, якщо не підійшов жоден рядок. Для нуля додай COALESCE.',
        },
        {
          title: 'CASE в UPDATE', text: 'Нове значення може залежати від старого. ELSE зі старим стовпцем лишає решту рядків без змін.', tables: ['materials'],
          code: "UPDATE materials\nSET min_stock = CASE unit\n    WHEN 'pcs' THEN 2000\n    WHEN 'kg' THEN 600\n    ELSE min_stock\n  END;\n\nSELECT id, name, unit, min_stock\nFROM materials\nORDER BY id;", tryIt: 'Прибери рядок з ELSE і подивись на Paint.', mistake: 'Без ELSE усі рядки, які не підійшли, отримують NULL.',
        },
      ],
    },
  ],
  checks: [
    ['sql-09-a1', 'sql-09-a2', 'sql-09-a3', 'sql-09-a4', 'sql-09-a5', 'sql-09-a6'],
    ['sql-09-b1', 'sql-09-b2', 'sql-09-b3', 'sql-09-b4', 'sql-09-b5', 'sql-09-b6'],
  ],
  weak: { 'sql-09-a1': 1, 'sql-09-a2': 2, 'sql-09-a3': 1, 'sql-09-a4': 2, 'sql-09-a5': 2, 'sql-09-a6': 1, 'sql-09-b1': 1, 'sql-09-b2': 2, 'sql-09-b3': 1, 'sql-09-b4': 2, 'sql-09-b5': 2, 'sql-09-b6': 1 },
}
