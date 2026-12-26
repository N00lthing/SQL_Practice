import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-07-01', kind: 'code', title: 'Вироби двох місяців', tables: ['plan_march', 'plan_april'],
    text: 'Виведи один стовпець product: усі вироби, які є в плані березня або квітня. Кожен виріб один раз.',
    right: ['SELECT product\nFROM plan_march\nUNION\nSELECT product\nFROM plan_april;'],
    wrong: ['SELECT product FROM plan_march UNION ALL SELECT product FROM plan_april;', 'SELECT DISTINCT product FROM plan_march;', 'SELECT product FROM plan_march INTERSECT SELECT product FROM plan_april;', 'SELECT product, qty FROM plan_march UNION SELECT product, qty FROM plan_april;'],
    hints: ['Напиши два окремі SELECT і постав між ними оператор.', 'Щоб повтори зникли, потрібен UNION без ALL.'],
    explain: 'UNION поставив рядки другого запиту під рядками першого і прибрав повтори.', tsql: 'same',
    then: {
      kind: 'line', quote: 'UNION', ask: 'У березні 5 рядків, у квітні 4. Скільки рядків дасть UNION ALL?',
      options: ['9', '5', '8'], explain: 'UNION ALL нічого не порівнює, а просто складає рядки: 5 + 4.',
      proof: 'SELECT count(*) = 9 FROM (SELECT product FROM plan_march UNION ALL SELECT product FROM plan_april) t',
    },
  },
  {
    id: 'sql-07-02', kind: 'choice', text: 'У plan_march 5 рядків, рядок Door 35 записано двічі. Скільки рядків поверне цей запит?',
    code: 'SELECT product, qty FROM plan_march\nUNION\nSELECT product, qty FROM plan_march;',
    options: ['4', '5', '10', '8'], proof: { tables: ['plan_march'], code: 'SELECT count(*) FROM (SELECT product, qty FROM plan_march UNION SELECT product, qty FROM plan_march) t' },
    explain: 'UNION прибирає всі повтори результату, навіть ті, що були всередині однієї таблиці.',
  },
  {
    id: 'sql-07-03', kind: 'code', title: 'Один план із позначкою місяця', tables: ['plan_march', 'plan_april'],
    text: 'Склади обидва плани в один список. Стовпці: source (текст march або april), product, qty. Збережи всі рядки обох таблиць, навіть однакові.',
    right: ["SELECT 'march' AS source, product, qty\nFROM plan_march\nUNION ALL\nSELECT 'april', product, qty\nFROM plan_april;"],
    wrong: ["SELECT 'march' AS source, product, qty FROM plan_march UNION SELECT 'april', product, qty FROM plan_april;", 'SELECT product, qty FROM plan_march UNION ALL SELECT product, qty FROM plan_april;', "SELECT 'march' AS source, product, qty FROM plan_march UNION ALL SELECT 'march', product, qty FROM plan_april;", "SELECT 'april' AS source, product, qty FROM plan_march UNION ALL SELECT 'march', product, qty FROM plan_april;"],
    hints: ['Позначка це звичайний текст у SELECT, свій у кожному запиті.', 'Назву source досить дати в першому SELECT. Повтори збереже UNION ALL.'],
    explain: 'Без позначки після об’єднання вже не видно, з якої таблиці рядок.', tsql: 'same',
    then: {
      kind: 'line', quote: 'UNION ALL', ask: 'Який рядок загубить UNION без ALL?',
      options: ['Один із двох рядків Door 35 за березень', 'Рядок Cover, бо в ньому qty порожній', 'Рядок Frame 130, бо він є в обох місяцях'], explain: 'Рядки Frame і Cover відрізняються позначкою, тому не є повторами. А Door 35 двічі записано в самому березні.',
      proof: "SELECT count(*) = 8 AND count(*) FILTER (WHERE source = 'march' AND product = 'Door') = 1 AND count(*) FILTER (WHERE product IN ('Frame', 'Cover')) = 4 FROM (SELECT 'march' AS source, product, qty FROM plan_march UNION SELECT 'april', product, qty FROM plan_april) t",
    },
  },
  {
    id: 'sql-07-04', kind: 'choice', text: 'Як називатиметься стовпець результату?',
    code: 'SELECT product AS item FROM plan_march\nUNION ALL\nSELECT product AS goods FROM plan_april;',
    options: ['item', 'goods', 'product', 'item_goods'], proof: { tables: ['plan_march', 'plan_april'], code: "SELECT (SELECT string_agg(k, ',') FROM jsonb_object_keys(to_jsonb(t)) k) FROM (SELECT product AS item FROM plan_march UNION ALL SELECT product AS goods FROM plan_april) t LIMIT 1" },
    explain: 'Назви стовпців завжди бере перший SELECT. Псевдоніми в наступних нічого не змінюють.',
  },
  {
    id: 'sql-07-05', kind: 'bug', text: 'База відповіла: column "goods" does not exist. У якому рядку помилка?',
    code: 'SELECT product AS item\nFROM plan_march\nUNION ALL\nSELECT product AS goods\nFROM plan_april\nORDER BY goods;', lines: [6], proof: { tables: ['plan_march', 'plan_april'], code: '' },
    explain: 'ORDER BY сортує весь результат, а там стовпець називається item, як у першому SELECT.',
  },
  {
    id: 'sql-07-06', kind: 'choice', text: 'Що вийде, якщо в другому SELECT переставити стовпці?',
    code: 'SELECT product, status FROM work_orders\nUNION ALL\nSELECT status, product FROM archive_orders;',
    options: ['Для архіву done потрапить у стовпець product', 'Помилка: назви стовпців не збігаються', 'База сама зіставить стовпці за назвами', 'Рядок архіву не потрапить у результат'],
    explain: 'Стовпці зіставляються за місцем, а не за назвою. Обидва текстові, тож помилки немає, а дані хибні.',
  },
  {
    id: 'sql-07-07', kind: 'code', title: 'Поточні й архівні замовлення', tables: ['work_orders', 'archive_orders'], ordered: true,
    text: 'Виведи id, product і status усіх замовлень із work_orders та archive_orders в одному списку. Порядок за id від найменшого.',
    right: ['SELECT id, product, status\nFROM work_orders\nUNION ALL\nSELECT id, product, status\nFROM archive_orders\nORDER BY id;', 'SELECT id, product, status FROM work_orders\nUNION\nSELECT id, product, status FROM archive_orders\nORDER BY id;'],
    wrong: ['SELECT id, product, status FROM work_orders UNION ALL SELECT id, product, status FROM archive_orders;', 'SELECT id, product, status FROM work_orders ORDER BY id UNION ALL SELECT id, product, status FROM archive_orders;', 'SELECT id, product, status FROM work_orders UNION ALL SELECT id, product, status FROM archive_orders ORDER BY id DESC;', 'SELECT id, status, product FROM work_orders UNION ALL SELECT id, status, product FROM archive_orders ORDER BY id;'],
    hints: ['Замовлення не повторюються, тому вистачить UNION ALL.', 'ORDER BY один на весь запит, в останньому рядку.'],
    explain: 'ORDER BY у кінці сортує вже складений список, тому архівне замовлення 98 стало першим.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише виконані', text: 'Зміни запит: покажи тільки замовлення зі status done з обох таблиць. Порядок той самий.',
      explain: 'WHERE належить лише своєму SELECT. Умову треба писати в кожному.',
      right: ["SELECT id, product, status\nFROM work_orders\nWHERE status = 'done'\nUNION ALL\nSELECT id, product, status\nFROM archive_orders\nWHERE status = 'done'\nORDER BY id;"], wrong: ["SELECT id, product, status FROM work_orders UNION ALL SELECT id, product, status FROM archive_orders WHERE status = 'done' ORDER BY id;", "SELECT id, product, status FROM work_orders WHERE status = 'done' ORDER BY id;"],
    },
  },
  // ---- заняття 2
  {
    id: 'sql-07-08', kind: 'code', title: 'Що не змінилося в плані', tables: ['plan_march', 'plan_april'],
    text: 'Виведи product і qty рядків, які однакові в обох планах: і виріб, і кількість. Порожній qty в обох планах теж вважай однаковим. Кожен рядок один раз.',
    right: ['SELECT product, qty\nFROM plan_march\nINTERSECT\nSELECT product, qty\nFROM plan_april;', 'SELECT DISTINCT m.product, m.qty FROM plan_march m JOIN plan_april a ON a.product = m.product AND a.qty IS NOT DISTINCT FROM m.qty;'],
    wrong: ['SELECT m.product, m.qty FROM plan_march m JOIN plan_april a ON a.product = m.product AND a.qty = m.qty;', 'SELECT product, qty FROM plan_march UNION SELECT product, qty FROM plan_april;', 'SELECT m.product, m.qty FROM plan_march m JOIN plan_april a ON a.product = m.product;', 'SELECT product, qty FROM plan_march EXCEPT SELECT product, qty FROM plan_april;'],
    hints: ['Потрібна спільна частина двох результатів.', 'Обидва SELECT мають по два стовпці, між ними INTERSECT.'],
    explain: 'INTERSECT порівнює рядок цілком. Door є в обох планах, але з різним qty, тому не потрапив.', tsql: 'same',
    then: {
      kind: 'line', quote: 'INTERSECT', ask: 'Чому в результаті є Cover, хоч qty там порожній?',
      options: ['INTERSECT вважає два NULL однаковими', 'INTERSECT порівнює лише перший стовпець', 'INTERSECT замінює NULL на 0'], explain: 'В умові = два NULL не рівні, а UNION, INTERSECT та EXCEPT вважають їх однаковими. Тому ними зручно звіряти таблиці.',
      proof: 'SELECT count(*) = 1 AND count(x) = 0 FROM (SELECT NULL::int AS x INTERSECT SELECT NULL::int) t',
    },
  },
  {
    id: 'sql-07-09', kind: 'code', title: 'Нові або змінені замовлення', tables: ['new_orders', 'work_orders'],
    text: 'Виведи id, product, qty і due тих рядків new_orders, для яких у work_orders немає точно такого самого рядка за цими чотирма стовпцями.',
    right: ['SELECT id, product, qty, due\nFROM new_orders\nEXCEPT\nSELECT id, product, qty, due\nFROM work_orders;'],
    wrong: ['SELECT id, product, qty, due FROM work_orders EXCEPT SELECT id, product, qty, due FROM new_orders;', 'SELECT n.id, n.product, n.qty, n.due FROM new_orders n LEFT JOIN work_orders w ON w.id = n.id WHERE w.id IS NULL;', 'SELECT id, product, qty, due FROM new_orders INTERSECT SELECT id, product, qty, due FROM work_orders;', 'SELECT id, product FROM new_orders EXCEPT SELECT id, product FROM work_orders;'],
    hints: ['Потрібні рядки першого запиту, яких немає в другому.', 'Першим стоїть SELECT із new_orders, потім EXCEPT, потім ті самі стовпці з work_orders.'],
    explain: 'Замовлення 108 і 109 нові, а 103 має інші qty та due. EXCEPT порівнює весь рядок, тому показав і його.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише нові номери', text: 'Зміни запит: виведи один стовпець id, тільки ті номери з new_orders, яких немає в work_orders.',
      explain: 'Тепер порівнюється лише id. Номер 103 уже є в work_orders, тому зник.',
      right: ['SELECT id\nFROM new_orders\nEXCEPT\nSELECT id\nFROM work_orders;', 'SELECT n.id FROM new_orders n LEFT JOIN work_orders w ON w.id = n.id WHERE w.id IS NULL;'], wrong: ['SELECT id FROM work_orders EXCEPT SELECT id FROM new_orders;', 'SELECT id FROM new_orders INTERSECT SELECT id FROM work_orders;'],
    },
  },
  {
    id: 'sql-07-10', kind: 'bug', text: 'База відповіла: EXCEPT types text and date cannot be matched. У якому рядку стовпці стоять не на своїх місцях, якщо порядок у першому SELECT правильний?',
    code: 'SELECT id, product, due\nFROM new_orders\nEXCEPT\nSELECT id, due, product\nFROM work_orders;', lines: [4], proof: { tables: ['new_orders', 'work_orders'], code: '' },
    explain: 'Другий стовпець першого запиту це текст, а другого дата. Порядок має бути однаковий: id, product, due.',
  },
  {
    id: 'sql-07-11', kind: 'choice', text: 'Дані копіюють із source у target. Запит source EXCEPT target нічого не повернув. Що це доводить?',
    options: ['Кожен рядок source є в target', 'Таблиці повністю однакові', 'У target немає зайвих рядків', 'Кількість рядків однакова'],
    explain: 'Зайві рядки target покаже лише запит навпаки: target EXCEPT source. Кількість рядків перевіряють окремо через COUNT(*).',
  },
  {
    id: 'sql-07-12', kind: 'choice', text: 'У plan_march рядок Door 35 є двічі, а в копії лише один раз. Решта рядків однакова. Що поверне plan_march EXCEPT копія?',
    options: ['Порожній результат', 'Один рядок Door 35', 'Два рядки Door 35', 'Помилку'], proof: { tables: ['plan_march'], code: "SELECT CASE WHEN count(*) = 0 THEN 'Порожній результат' END FROM (SELECT product, qty FROM plan_march EXCEPT SELECT DISTINCT product, qty FROM plan_march) t" },
    explain: 'EXCEPT не зважає на те, скільки разів рядок повторюється. Тому подвійне завантаження він не помітить, для цього порівнюють COUNT(*).',
  },
  {
    id: 'sql-07-13', kind: 'code', title: 'Усі відмінності двох планів', tables: ['plan_march', 'plan_april'],
    text: 'Виведи product і qty всіх рядків, які є лише в одному з планів: або тільки в березні, або тільки у квітні. Кожен рядок один раз.',
    right: ['(SELECT product, qty FROM plan_march\n EXCEPT\n SELECT product, qty FROM plan_april)\nUNION ALL\n(SELECT product, qty FROM plan_april\n EXCEPT\n SELECT product, qty FROM plan_march);', '(SELECT product, qty FROM plan_march EXCEPT SELECT product, qty FROM plan_april)\nUNION\n(SELECT product, qty FROM plan_april EXCEPT SELECT product, qty FROM plan_march);', '(SELECT product, qty FROM plan_march UNION SELECT product, qty FROM plan_april)\nEXCEPT\n(SELECT product, qty FROM plan_march INTERSECT SELECT product, qty FROM plan_april);'],
    wrong: ['SELECT product, qty FROM plan_march EXCEPT SELECT product, qty FROM plan_april;', 'SELECT product, qty FROM plan_march EXCEPT SELECT product, qty FROM plan_april UNION ALL SELECT product, qty FROM plan_april EXCEPT SELECT product, qty FROM plan_march;', 'SELECT product, qty FROM plan_march UNION SELECT product, qty FROM plan_april;', '(SELECT product FROM plan_march EXCEPT SELECT product FROM plan_april) UNION ALL (SELECT product FROM plan_april EXCEPT SELECT product FROM plan_march);'],
    hints: ['Зроби EXCEPT двічі, у різному порядку, і склади результати.', 'Кожну пару SELECT … EXCEPT … SELECT візьми в дужки, між ними UNION ALL.'],
    explain: 'Перші дужки дають Door 35 і Panel 75, другі Door 50 і Shelf 40. Порожній результат означав би, що набори рядків збігаються.', tsql: 'same',
    then: {
      kind: 'line', quote: 'UNION ALL', ask: 'Що лишиться, якщо прибрати всі дужки?',
      options: ['Лише Door 50 і Shelf 40', 'Ті самі чотири рядки', 'Лише Door 35 і Panel 75'], explain: 'Без дужок UNION і EXCEPT виконуються зверху вниз, і останній EXCEPT прибирає з результату всі рядки березня.',
      proof: "SELECT string_agg(product || qty, ',' ORDER BY product) = 'Door50,Shelf40' FROM (SELECT product, qty FROM plan_march EXCEPT SELECT product, qty FROM plan_april UNION ALL SELECT product, qty FROM plan_april EXCEPT SELECT product, qty FROM plan_march) t",
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-07-a1', kind: 'code', title: 'Усі згадані верстати', tables: ['machines', 'shifts'],
    text: 'Виведи один стовпець machine: усі коди верстатів, які є в machines або в shifts. Кожен код один раз.',
    right: ['SELECT machine\nFROM machines\nUNION\nSELECT machine\nFROM shifts;'],
    wrong: ['SELECT machine FROM machines UNION ALL SELECT machine FROM shifts;', 'SELECT machine FROM machines INTERSECT SELECT machine FROM shifts;', 'SELECT machine FROM machines;', 'SELECT DISTINCT machine FROM shifts;'],
    explain: 'UNION прибрав повтори й зберіг коди з обох боків: M4 і M5 є лише в machines, M7 лише в shifts.', tsql: 'same',
  },
  {
    id: 'sql-07-a2', kind: 'code', title: 'Журнал верстата M1', tables: ['production', 'stops'], ordered: true,
    text: 'Склади один журнал для M1. Стовпці: day (work_date з production або stopped_on зі stops) і kind (текст production або stop). Порядок за day, у межах дня за kind за абеткою.',
    right: ["SELECT work_date AS day, 'production' AS kind\nFROM production\nWHERE machine = 'M1'\nUNION ALL\nSELECT stopped_on, 'stop'\nFROM stops\nWHERE machine = 'M1'\nORDER BY day, kind;", "SELECT work_date AS day, 'production' AS kind FROM production WHERE machine = 'M1' UNION SELECT stopped_on, 'stop' FROM stops WHERE machine = 'M1' ORDER BY 1, 2;"],
    wrong: ["SELECT work_date AS day, 'production' AS kind FROM production UNION ALL SELECT stopped_on, 'stop' FROM stops WHERE machine = 'M1' ORDER BY day, kind;", "SELECT work_date AS day, 'production' AS kind FROM production WHERE machine = 'M1' UNION ALL SELECT stopped_on, 'stop' FROM stops WHERE machine = 'M1';", "SELECT work_date AS day, 'production' AS kind FROM production WHERE machine = 'M1' UNION ALL SELECT stopped_on, 'stop' FROM stops WHERE machine = 'M1' ORDER BY kind, day;"],
    explain: 'WHERE потрібен у кожному SELECT, а ORDER BY один у кінці. Назви стовпців дав перший SELECT.', tsql: 'same',
  },
  {
    id: 'sql-07-a3', kind: 'code', title: 'Вироби в обох планах', tables: ['plan_march', 'plan_april'],
    text: 'Виведи один стовпець product: вироби, які є і в plan_march, і в plan_april. Кількість не важлива, кожен виріб один раз.',
    right: ['SELECT product\nFROM plan_march\nINTERSECT\nSELECT product\nFROM plan_april;', 'SELECT DISTINCT m.product FROM plan_march m JOIN plan_april a ON a.product = m.product;'],
    wrong: ['SELECT m.product FROM plan_march m JOIN plan_april a ON a.product = m.product;', 'SELECT product FROM plan_march UNION SELECT product FROM plan_april;', 'SELECT product, qty FROM plan_march INTERSECT SELECT product, qty FROM plan_april;', 'SELECT product FROM plan_march EXCEPT SELECT product FROM plan_april;'],
    explain: 'INTERSECT сам прибирає повтори. Звичайний JOIN показав би Door двічі.', tsql: 'same',
  },
  {
    id: 'sql-07-a4', kind: 'code', title: 'Верстати без випуску', tables: ['machines', 'production'],
    text: 'Виведи один стовпець machine: коди з machines, для яких немає жодного запису в production.',
    right: ['SELECT machine\nFROM machines\nEXCEPT\nSELECT machine\nFROM production;', 'SELECT m.machine FROM machines m LEFT JOIN production p ON p.machine = m.machine WHERE p.id IS NULL;', 'SELECT machine FROM machines WHERE machine NOT IN (SELECT machine FROM production);'],
    wrong: ['SELECT machine FROM production EXCEPT SELECT machine FROM machines;', 'SELECT machine FROM machines INTERSECT SELECT machine FROM production;', 'SELECT m.machine FROM machines m LEFT JOIN production p ON p.machine = m.machine WHERE p.scrap IS NULL;'],
    explain: 'EXCEPT бере рядки першого запиту, яких немає в другому. Якщо поміняти запити місцями, результат порожній.', tsql: 'same',
  },
  {
    id: 'sql-07-a5', kind: 'choice', title: 'Місце для ORDER BY', text: 'Два SELECT з’єднано через UNION ALL. Як відсортувати весь результат?',
    options: ['Один ORDER BY після останнього SELECT', 'По одному ORDER BY в кожному SELECT', 'Один ORDER BY перед словом UNION ALL', 'Ніяк, спершу треба створити таблицю'],
    explain: 'ORDER BY у кінці діє на весь складений список, а не лише на другий запит.',
  },
  {
    id: 'sql-07-a6', kind: 'bug', title: 'Різна кількість стовпців', text: 'База відповіла: each UNION query must have the same number of columns. У якому рядку бракує стовпця?',
    code: 'SELECT id, product, qty\nFROM work_orders\nUNION ALL\nSELECT id, product\nFROM archive_orders;', lines: [4], proof: { tables: ['work_orders', 'archive_orders'], code: '' },
    explain: 'Обидва SELECT мусять мати однакову кількість стовпців. Тут у другому бракує qty.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-07-b1', kind: 'code', title: 'Спільний список назв', tables: ['materials', 'parts'],
    text: 'Виведи один стовпець name: усі назви, які є в materials або в parts. Кожна назва один раз.',
    right: ['SELECT name\nFROM materials\nUNION\nSELECT name\nFROM parts;'],
    wrong: ['SELECT name FROM materials UNION ALL SELECT name FROM parts;', 'SELECT name FROM materials INTERSECT SELECT name FROM parts;', 'SELECT name FROM materials;', 'SELECT id, name FROM materials UNION SELECT id, name FROM parts;'],
    explain: 'Steel sheet і Bolt M8 є в обох таблицях, але UNION показує їх один раз.', tsql: 'same',
  },
  {
    id: 'sql-07-b2', kind: 'code', title: 'Робочі й нові замовлення поруч', tables: ['work_orders', 'new_orders'], ordered: true,
    text: 'Склади в один список усі рядки work_orders і new_orders. Стовпці: source (текст work або new), id, qty. Порядок за id, а для однакового id спершу new, потім work.',
    right: ["SELECT 'work' AS source, id, qty\nFROM work_orders\nUNION ALL\nSELECT 'new', id, qty\nFROM new_orders\nORDER BY id, source;", "SELECT 'new' AS source, id, qty FROM new_orders UNION SELECT 'work', id, qty FROM work_orders ORDER BY id, source;"],
    wrong: ["SELECT 'work' AS source, id, qty FROM work_orders UNION ALL SELECT 'new', id, qty FROM new_orders;", "SELECT 'work' AS source, id, qty FROM work_orders UNION ALL SELECT 'new', id, qty FROM new_orders ORDER BY source, id;", "SELECT 'new' AS source, id, qty FROM work_orders UNION ALL SELECT 'work', id, qty FROM new_orders ORDER BY id, source;", "SELECT 'work' AS source, id, qty FROM work_orders UNION ALL SELECT 'new', id, qty FROM new_orders ORDER BY id, source DESC;"],
    explain: 'Позначка розрізняє два рядки замовлення 103, і видно, що qty зміниться з 80 на 90.', tsql: 'same',
  },
  {
    id: 'sql-07-b3', kind: 'code', title: 'Матеріали, що входять у виріб', tables: ['materials', 'parts'],
    text: 'Виведи один стовпець name: назви, які є і в materials, і в parts. Кожна назва один раз.',
    right: ['SELECT name\nFROM materials\nINTERSECT\nSELECT name\nFROM parts;', 'SELECT DISTINCT m.name FROM materials m JOIN parts p ON p.name = m.name;', 'SELECT name FROM materials WHERE name IN (SELECT name FROM parts);'],
    wrong: ['SELECT m.name FROM materials m JOIN parts p ON p.name = m.name;', 'SELECT name FROM materials EXCEPT SELECT name FROM parts;', 'SELECT id, name FROM materials INTERSECT SELECT id, name FROM parts;', 'SELECT m.name FROM materials m JOIN parts p ON p.id = m.id;'],
    explain: 'Bolt M8 є в parts двічі, але INTERSECT повертає кожну спільну назву один раз.', tsql: 'same',
  },
  {
    id: 'sql-07-b4', kind: 'code', title: 'Оператори без змін', tables: ['operators', 'shifts'],
    text: 'Виведи один стовпець id: номери операторів з operators, яких немає серед operator_id у shifts.',
    right: ['SELECT id\nFROM operators\nEXCEPT\nSELECT operator_id\nFROM shifts;', 'SELECT o.id FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id WHERE s.id IS NULL;'],
    wrong: ['SELECT operator_id AS id FROM shifts EXCEPT SELECT id FROM operators;', 'SELECT id FROM operators WHERE id NOT IN (SELECT operator_id FROM shifts);', 'SELECT id FROM operators EXCEPT SELECT id FROM shifts;', 'SELECT id FROM operators INTERSECT SELECT operator_id FROM shifts;'],
    explain: 'Назви стовпців можуть бути різні, важливі місце і тип. Порожній operator_id в одній зі змін не заважає.', tsql: 'same',
  },
  {
    id: 'sql-07-b5', kind: 'choice', title: 'Два порожні значення', text: 'У кожному з двох планів є один рядок Cover із порожнім qty. Скільки разів він буде в результаті UNION за product і qty?',
    options: ['Один раз', 'Двічі', 'Жодного разу', 'База зупиниться з помилкою'], proof: { tables: ['plan_march', 'plan_april'], code: "SELECT CASE count(*) WHEN 1 THEN 'Один раз' END FROM (SELECT product, qty FROM plan_march UNION SELECT product, qty FROM plan_april) t WHERE product = 'Cover'" },
    explain: 'Під час пошуку повторів UNION вважає два NULL однаковими, тому рядки Cover збігаються.',
  },
  {
    id: 'sql-07-b6', kind: 'bug', title: 'Різні типи', text: 'Потрібні назви виробів і їхня кількість з обох таблиць. База відповіла: UNION types text and integer cannot be matched. Який рядок містить не той стовпець?',
    code: 'SELECT product, qty\nFROM plan_march\nUNION ALL\nSELECT id, qty\nFROM work_orders;', lines: [4], proof: { tables: ['plan_march', 'work_orders'], code: '' },
    explain: 'На першому місці має стояти назва виробу, тобто текст. У другому SELECT замість product написано id.',
  },
]

export const gaps: Record<string, string[][]> = {
  s113: [['UNION'], ['INTERSECT']],
}

export const topic: Topic = {
  id: 'sql-07', name: 'Set Operators', sub: 'Скласти результати запитів один під одним і звірити дві таблиці.', video: '4:02:09',
  can: ['об’єднати кілька таблиць в один список', 'вибрати між UNION і UNION ALL', 'знайти відмінності між джерелом і копією'],
  atWork: 'Після завантаження даних треба довести, що в цільову таблицю потрапило все і без змін. Для цього запускають EXCEPT в обидва боки й порівнюють COUNT(*).',
  lessons: [
    {
      id: 'sql-07-1', title: 'UNION і UNION ALL', file: '07_union.sql', video: '4:02:09',
      tasks: ['s114', 'sql-07-01', 'sql-07-02', 's116', 'sql-07-03', 'sql-07-04', 'sql-07-05', 'sql-07-06', 'sql-07-07'],
      theory: [
        {
          title: 'JOIN додає стовпці, UNION додає рядки', text: 'UNION ALL ставить рядки другого запиту під рядками першого і нічого не прибирає.', tables: ['work_orders', 'new_orders'],
          code: 'SELECT id, product, qty\nFROM work_orders\nUNION ALL\nSELECT id, product, qty\nFROM new_orders;', tryIt: 'Знайди номер 103: він є двічі, з різним qty.', mistake: 'Брати UNION ALL там, де потрібен список без повторів.',
        },
        {
          title: 'UNION прибирає однакові рядки', text: 'Порівнюється весь рядок, і два NULL вважаються однаковими. На це потрібна додаткова робота, тож без потреби краще UNION ALL.', tables: ['plan_march', 'plan_april'],
          code: 'SELECT product, qty\nFROM plan_march\nUNION\nSELECT product, qty\nFROM plan_april;', tryIt: 'Допиши ALL і знайди рядки, які повернулися.', mistake: 'UNION мовчки прибирає і справжні повтори, наприклад дві однакові поставки за день.',
        },
        {
          title: 'Правила для стовпців', text: 'Кількість стовпців однакова, типи сумісні, порядок той самий. Назви дає перший SELECT, а ORDER BY стоїть один раз у кінці.', tables: ['work_orders', 'archive_orders'],
          code: "SELECT 'work' AS source, id, product\nFROM work_orders\nUNION ALL\nSELECT 'archive', id, product\nFROM archive_orders\nORDER BY id;", tryIt: 'Прибери product з другого SELECT і прочитай помилку.', mistake: 'Переставлені стовпці одного типу не дають помилки, але змішують дані.',
        },
      ],
    },
    {
      id: 'sql-07-2', title: 'INTERSECT, EXCEPT і звірка таблиць', file: '07_except.sql', video: '4:02:09',
      tasks: ['s115', 'sql-07-08', 's113', 'sql-07-09', 'sql-07-10', 'sql-07-11', 'sql-07-12', 'sql-07-13'],
      theory: [
        {
          title: 'INTERSECT лишає спільне', text: 'У результаті тільки рядки, які є в обох запитах. Кожен показано один раз.', tables: ['machines', 'shifts'],
          code: 'SELECT machine\nFROM machines\nINTERSECT\nSELECT machine\nFROM shifts;', tryIt: 'Заміни INTERSECT на UNION і порівняй списки.', mistake: 'Додати зайвий стовпець: тоді рядки мають збігтися і в ньому.',
        },
        {
          title: 'EXCEPT: є в першому, немає в другому', text: 'Порядок запитів важливий. Якщо поміняти їх місцями, відповідь буде на інше питання.', tables: ['machines', 'shifts'],
          code: 'SELECT machine\nFROM shifts\nEXCEPT\nSELECT machine\nFROM machines;', tryIt: 'Поміняй таблиці місцями: замість хибного коду побачиш верстати без змін.', mistake: 'Перевірити лише один бік і вирішити, що таблиці однакові.',
        },
        {
          title: 'Звірка джерела й копії', text: 'EXCEPT порівнює всі вказані стовпці одразу, і NULL йому не заважає. Кількість рядків перевіряють окремо, бо повторів EXCEPT не бачить.', tables: ['work_orders', 'new_orders'],
          code: 'SELECT id, product, qty\nFROM new_orders\nEXCEPT\nSELECT id, product, qty\nFROM work_orders;', tryIt: 'Прибери qty з обох SELECT: змінене замовлення 103 зникне зі списку.', mistake: 'Звіряти лише id: зміни в інших стовпцях лишаться непоміченими.',
        },
      ],
    },
  ],
  checks: [
    ['sql-07-a1', 'sql-07-a2', 'sql-07-a3', 'sql-07-a4', 'sql-07-a5', 'sql-07-a6'],
    ['sql-07-b1', 'sql-07-b2', 'sql-07-b3', 'sql-07-b4', 'sql-07-b5', 'sql-07-b6'],
  ],
  weak: { 'sql-07-a1': 1, 'sql-07-a2': 1, 'sql-07-a3': 2, 'sql-07-a4': 2, 'sql-07-a5': 1, 'sql-07-a6': 1, 'sql-07-b1': 1, 'sql-07-b2': 1, 'sql-07-b3': 2, 'sql-07-b4': 2, 'sql-07-b5': 1, 'sql-07-b6': 1 },
}
