import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-05-01', kind: 'code', title: 'Великі замовлення', tables: ['work_orders'],
    text: 'Виведи id, product і qty замовлень, у яких qty не менший за 40.',
    right: ['SELECT id, product, qty\nFROM work_orders\nWHERE qty >= 40;'],
    wrong: ['SELECT id, product, qty FROM work_orders WHERE qty > 40;', 'SELECT id, product, qty FROM work_orders;', 'SELECT id, product, qty FROM work_orders WHERE qty < 40;'],
    hints: ['Умову на рядки пишуть у WHERE після FROM.', '«Не менший за 40» включає саме 40: >=.'],
    explain: 'WHERE лишає тільки рядки, де умова істинна. Знак >= включає межу.', tsql: 'same',
    then: {
      kind: 'line', quote: 'qty >=', ask: 'Яке замовлення зникне, якщо замість >= написати >?',
      options: ['107, бо там рівно 40', '104, бо там 35', 'Жодне'], explain: 'Різниця між >= і > це лише рядки з точним значенням межі.',
      proof: `SELECT string_agg(id::text, ',') = '107' FROM work_orders WHERE qty >= 40 AND NOT qty > 40`,
    },
  },
  {
    id: 'sql-05-02', kind: 'code', title: 'Відкриті й термінові', tables: ['work_orders'],
    text: 'Виведи id і product замовлень зі status open і priority 1 або 2.',
    right: ["SELECT id, product\nFROM work_orders\nWHERE status = 'open'\n  AND (priority = 1 OR priority = 2);", "SELECT id, product\nFROM work_orders\nWHERE status = 'open'\n  AND priority IN (1, 2);"],
    wrong: ["SELECT id, product FROM work_orders WHERE status = 'open' AND priority = 1 OR priority = 2;", "SELECT id, product FROM work_orders WHERE status = 'open' OR priority = 1 OR priority = 2;", "SELECT id, product FROM work_orders WHERE status = 'open' AND priority = 1 AND priority = 2;"],
    hints: ['Обидві частини мають виконуватися разом: AND.', 'Умови з OR візьми в дужки, інакше AND спрацює першим.'],
    explain: 'AND виконується раніше за OR. Дужки збирають обидва пріоритети в одну умову.', tsql: 'same',
    then: {
      kind: 'change', title: 'Усі, крім відкритих', text: 'Зміни запит: покажи замовлення з тими самими пріоритетами, але зі status не open.',
      explain: 'Знак <> означає «не дорівнює». Дужки навколо пріоритетів потрібні так само.',
      right: ["SELECT id, product\nFROM work_orders\nWHERE status <> 'open'\n  AND (priority = 1 OR priority = 2);"], wrong: ["SELECT id, product FROM work_orders WHERE status <> 'open';", "SELECT id, product FROM work_orders WHERE status <> 'open' AND priority = 1 OR priority = 2;"],
    },
  },
  {
    id: 'sql-05-03', kind: 'choice', text: 'У work_orders 7 рядків, в одного priority порожній, у двох дорівнює 1. Скільки рядків поверне WHERE priority <> 1?',
    options: ['4', '5', '6', '7'], proof: { tables: ['work_orders'], code: 'SELECT count(*) FROM work_orders WHERE priority <> 1' },
    explain: 'Порівняння NULL <> 1 дає «невідомо», а WHERE бере лише «так». Рядок із NULL зникає.',
  },
  {
    id: 'sql-05-04', kind: 'code', title: 'Матеріал закінчується', tables: ['materials'],
    text: 'Виведи name, stock і min_stock матеріалів, у яких stock менший за min_stock.',
    right: ['SELECT name, stock, min_stock\nFROM materials\nWHERE stock < min_stock;'],
    wrong: ['SELECT name, stock, min_stock FROM materials WHERE stock > min_stock;', 'SELECT name, stock, min_stock FROM materials WHERE stock < 1000;', "SELECT name, stock, min_stock FROM materials WHERE 'stock' < 'min_stock';"],
    hints: ['В умові можна порівняти два стовпці.', 'Назви стовпців пишуть без лапок з обох боків знака.'],
    explain: 'Порівняння виконується для кожного рядка окремо. Grease не потрапив, бо його межа невідома.', tsql: 'same',
    then: {
      kind: 'change', title: 'З запасом 50%', text: 'Попереджай раніше: покажи матеріали, у яких stock менший за півтора min_stock.',
      explain: 'У WHERE можна рахувати так само, як у SELECT.',
      right: ['SELECT name, stock, min_stock\nFROM materials\nWHERE stock < min_stock * 1.5;'], wrong: ['SELECT name, stock, min_stock FROM materials WHERE stock * 1.5 < min_stock;'],
    },
  },
  {
    id: 'sql-05-11', kind: 'bug', text: 'Потрібні замовлення на Frame або Door. База відповіла: invalid input syntax for type boolean. У якому рядку помилка?',
    code: "SELECT id, product\nFROM work_orders\nWHERE product = 'Frame'\n   OR 'Door';", lines: [4], proof: { tables: ['work_orders'], code: '' },
    explain: 'Після OR має стояти повне порівняння: product = \'Door\'. Сам текст не є умовою.',
  },
  {
    id: 'sql-05-12', kind: 'choice', text: 'Яка умова означає «status не open і priority не 1»?',
    options: ["NOT (status = 'open' OR priority = 1)", "NOT (status = 'open' AND priority = 1)", "status <> 'open' OR priority <> 1", "NOT status = 'open' OR priority = 1"],
    explain: 'NOT перед дужками з OR заперечує обидві частини. Те саме: status <> open AND priority <> 1.',
  },
  // ---- заняття 2
  {
    id: 'sql-05-05', kind: 'code', title: 'Три вироби зі списку', tables: ['work_orders'],
    text: 'Виведи id, product і status замовлень на Frame, Panel або Cover.',
    right: ["SELECT id, product, status\nFROM work_orders\nWHERE product IN ('Frame', 'Panel', 'Cover');", "SELECT id, product, status\nFROM work_orders\nWHERE product = 'Frame' OR product = 'Panel' OR product = 'Cover';"],
    wrong: ["SELECT id, product, status FROM work_orders WHERE product = 'Frame' OR 'Panel' OR 'Cover';", "SELECT id, product, status FROM work_orders WHERE product IN ('frame', 'panel', 'cover');", "SELECT id, product, status FROM work_orders WHERE product IN ('Frame', 'Panel');"],
    hints: ['Кілька дозволених значень перевіряє IN.', 'IN (…) зі списком через кому. Текст у лапках, регістр важливий.'],
    explain: 'IN замінює кілька порівнянь через OR. У тексті frame і Frame це різні значення.', tsql: 'same',
    then: {
      kind: 'line', quote: 'product IN', ask: 'Що покаже запит, якщо замість IN написати NOT IN?',
      options: ['Лише замовлення на Door', 'Порожній результат', 'Усі замовлення'], explain: 'NOT IN лишає рядки, значення яких немає у списку.',
      proof: `SELECT count(*) = 2 AND min(product) = 'Door' AND max(product) = 'Door' FROM work_orders WHERE product NOT IN ('Frame', 'Panel', 'Cover')`,
    },
  },
  {
    id: 'sql-05-06', kind: 'code', title: 'Випуск у межах норми', tables: ['production'],
    text: 'Виведи id, machine і qty записів, де qty від 460 до 500, межі включено.',
    right: ['SELECT id, machine, qty\nFROM production\nWHERE qty BETWEEN 460 AND 500;', 'SELECT id, machine, qty\nFROM production\nWHERE qty >= 460 AND qty <= 500;'],
    wrong: ['SELECT id, machine, qty FROM production WHERE qty > 460 AND qty < 500;', 'SELECT id, machine, qty FROM production WHERE qty BETWEEN 500 AND 460;', 'SELECT id, machine, qty FROM production WHERE qty >= 460;'],
    hints: ['Проміжок із включеними межами задає BETWEEN.', 'BETWEEN менше AND більше.'],
    explain: 'BETWEEN включає обидві межі. Якщо переставити їх місцями, результат буде порожній.', tsql: 'same',
    then: {
      kind: 'line', quote: '460', ask: 'Що поверне BETWEEN 500 AND 460?',
      options: ['Жодного рядка', 'Те саме, база переставить межі', 'Помилку'], explain: 'Умова читається як qty >= 500 AND qty <= 460. Такого числа не існує.',
      proof: 'SELECT count(*) = 0 FROM production WHERE qty BETWEEN 500 AND 460',
    },
  },
  {
    id: 'sql-05-07', kind: 'code', title: 'Події січня', tables: ['events'],
    text: 'Виведи id, logged_at і code всіх подій за січень 2026. Подія 31 січня о 18:20 теж січнева.',
    right: ["SELECT id, logged_at, code\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at < '2026-02-01';"],
    wrong: ["SELECT id, logged_at, code FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-01-31';", "SELECT id, logged_at, code FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-02-01';", "SELECT id, logged_at, code FROM events WHERE logged_at > '2026-01-01' AND logged_at < '2026-02-01';"],
    hints: ['Дата без часу означає північ, тобто 00:00.', 'Початок включай (>=), а наступний місяць не включай (<).'],
    explain: 'Проміжок від початку місяця до початку наступного не губить останній день і не бере зайвого.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер лютий', text: 'Зміни запит: покажи події лютого 2026.',
      explain: 'Подія 1 лютого о 00:00 тепер входить, бо початок включено. Рахувати, скільки днів у місяці, не треба.',
      right: ["SELECT id, logged_at, code\nFROM events\nWHERE logged_at >= '2026-02-01'\n  AND logged_at < '2026-03-01';"], wrong: ["SELECT id, logged_at, code FROM events WHERE logged_at > '2026-02-01' AND logged_at < '2026-03-01';"],
    },
  },
  // ---- заняття 3
  {
    id: 'sql-05-08', kind: 'code', title: 'Сталеві матеріали', tables: ['materials'],
    text: 'Виведи id і name матеріалів, назва яких починається зі слова Steel.',
    right: ["SELECT id, name\nFROM materials\nWHERE name LIKE 'Steel%';"],
    wrong: ["SELECT id, name FROM materials WHERE name = 'Steel';", "SELECT id, name FROM materials WHERE name = 'Steel%';", "SELECT id, name FROM materials WHERE name LIKE '%Steel';", "SELECT id, name FROM materials WHERE name LIKE 'steel%';"],
    hints: ['Частину тексту шукає LIKE, а не знак рівності.', 'Знак % означає будь-які символи: Steel%.'],
    explain: 'Після Steel може стояти що завгодно. LIKE розрізняє великі й малі літери.', tsql: 'same',
    then: {
      kind: 'line', quote: 'LIKE', ask: 'Що знайде шаблон %rod%?',
      options: ['Назви, де rod є будь-де', 'Лише назви, що починаються з rod', 'Лише слово rod'], explain: 'Знаки % з обох боків дозволяють будь-які символи до і після.',
      proof: `SELECT string_agg(name, ',') = 'Steel rod' FROM materials WHERE name LIKE '%rod%'`,
    },
  },
  {
    id: 'sql-05-09', kind: 'code', title: 'Коди помилок', tables: ['events'],
    text: 'Виведи id і code подій, код яких починається з E. Один датчик пише літеру малою, такі події теж потрібні.',
    right: ["SELECT id, code\nFROM events\nWHERE code ILIKE 'E%';", "SELECT id, code\nFROM events\nWHERE UPPER(code) LIKE 'E%';"],
    wrong: ["SELECT id, code FROM events WHERE code LIKE 'E%';", "SELECT id, code FROM events WHERE code ILIKE '%E';", "SELECT id, code FROM events WHERE code = 'E%';"],
    hints: ['LIKE розрізняє e та E.', 'У PostgreSQL є ILIKE, якому регістр не важливий.'],
    explain: 'ILIKE знаходить E101 і e101. Це розширення PostgreSQL, в інших базах пишуть UPPER(code) LIKE.', tsql: "SELECT id, code\nFROM events\nWHERE UPPER(code) LIKE 'E%';",
    then: {
      kind: 'change', title: 'Лише коди від E100 до E199', text: 'Зміни запит: покажи коди, де після літери E або e стоїть 1 і рівно дві цифри чи літери.',
      explain: 'Підкреслення _ означає рівно один символ, тому E1__ підходить до E101 і E117, але не до E200.',
      right: ["SELECT id, code\nFROM events\nWHERE code ILIKE 'E1__';"], wrong: ["SELECT id, code FROM events WHERE code LIKE 'E1__';", "SELECT id, code FROM events WHERE code ILIKE 'E1_';"],
    },
  },
  {
    id: 'sql-05-10', kind: 'code', title: 'Матеріали без постачальника', tables: ['materials'],
    text: 'Виведи id і name матеріалів, у яких supplier не заповнено.',
    right: ['SELECT id, name\nFROM materials\nWHERE supplier IS NULL;'],
    wrong: ['SELECT id, name FROM materials WHERE supplier = NULL;', "SELECT id, name FROM materials WHERE supplier = '';", 'SELECT id, name FROM materials WHERE supplier IS NOT NULL;'],
    hints: ['З NULL не працює знак рівності.', 'Порожнє значення перевіряє IS NULL.'],
    explain: 'supplier = NULL завжди дає «невідомо», тому результат був би порожнім без жодної помилки.', tsql: 'same',
    then: {
      kind: 'change', title: 'Усі, крім Nord', text: 'Зміни запит: покажи всі матеріали, які постачає не Nord, разом із тими, де постачальник невідомий.',
      explain: 'Умова supplier <> Nord сама губить рядки з NULL. Їх треба додати через OR. У PostgreSQL те саме робить IS DISTINCT FROM.',
      right: ["SELECT id, name\nFROM materials\nWHERE supplier <> 'Nord'\n   OR supplier IS NULL;", "SELECT id, name\nFROM materials\nWHERE supplier IS DISTINCT FROM 'Nord';"], wrong: ["SELECT id, name FROM materials WHERE supplier <> 'Nord';", "SELECT id, name FROM materials WHERE supplier <> 'Nord' AND supplier IS NULL;"],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-05-a1', kind: 'code', title: 'Верстати, на яких можна працювати', tables: ['machines'],
    text: 'Виведи machine і name верстатів лінії L1 або L2 зі status active.',
    right: ["SELECT machine, name\nFROM machines\nWHERE status = 'active'\n  AND line IN ('L1', 'L2');", "SELECT machine, name FROM machines WHERE status = 'active' AND (line = 'L1' OR line = 'L2');"],
    wrong: ["SELECT machine, name FROM machines WHERE line = 'L1' OR line = 'L2' AND status = 'active' OR status = 'repair';", "SELECT machine, name FROM machines WHERE line IN ('L1', 'L2');", "SELECT machine, name FROM machines WHERE status = 'active' AND line = 'L1';"],
    explain: 'Верстат M3 стоїть на L2, але ремонтується. Обидві умови мусять виконуватися разом.', tsql: 'same',
  },
  {
    id: 'sql-05-a2', kind: 'code', title: 'Події нового року', tables: ['events'],
    text: 'Виведи id і logged_at усіх подій за 1 січня 2026, від півночі до півночі.',
    right: ["SELECT id, logged_at\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at < '2026-01-02';", "SELECT id, logged_at FROM events WHERE logged_at::date = '2026-01-01';"],
    wrong: ["SELECT id, logged_at FROM events WHERE logged_at > '2026-01-01' AND logged_at < '2026-01-02';", "SELECT id, logged_at FROM events WHERE logged_at <= '2026-01-01';", "SELECT id, logged_at FROM events WHERE logged_at >= '2026-01-01';"],
    explain: 'Подія рівно опівночі належить цьому дню, тому початок включено.', tsql: 'same',
  },
  {
    id: 'sql-05-a3', kind: 'code', title: 'Записи без браку в журналі', tables: ['production'],
    text: 'Виведи id і machine записів, де scrap не вписано, або де він менший за 10.',
    right: ['SELECT id, machine\nFROM production\nWHERE scrap IS NULL\n   OR scrap < 10;'], wrong: ['SELECT id, machine FROM production WHERE scrap < 10;', 'SELECT id, machine FROM production WHERE scrap = NULL OR scrap < 10;', 'SELECT id, machine FROM production WHERE scrap IS NULL OR scrap <= 10;', 'SELECT id, machine FROM production WHERE scrap IS NULL AND scrap < 10;'],
    explain: 'Порожні значення перевіряє окрема умова IS NULL.', tsql: 'same',
  },
  {
    id: 'sql-05-a4', kind: 'choice', title: 'AND чи OR першим', text: 'Як база прочитає умову a OR b AND c?', options: ['a OR (b AND c)', '(a OR b) AND c', 'Зліва направо', 'Помилка: бракує дужок'],
    proof: { code: `SELECT CASE WHEN (true OR false AND false) = (true OR (false AND false)) AND (true OR false AND false) <> ((true OR false) AND false) THEN 'a OR (b AND c)' END` },
    explain: 'AND сильніший за OR, як множення сильніше за додавання.',
  },
  {
    id: 'sql-05-a5', kind: 'code', title: 'Болти', tables: ['materials'],
    text: 'Виведи name і stock матеріалів, назва яких починається з Bolt, а stock більший за 1000.',
    right: ["SELECT name, stock\nFROM materials\nWHERE name LIKE 'Bolt%'\n  AND stock > 1000;"], wrong: ["SELECT name, stock FROM materials WHERE name LIKE 'Bolt%';", 'SELECT name, stock FROM materials WHERE stock > 1000;', "SELECT name, stock FROM materials WHERE name = 'Bolt' AND stock > 1000;"],
    explain: 'Шаблон і числова умова поєднані через AND.', tsql: 'same',
  },
  {
    id: 'sql-05-a6', kind: 'bug', title: 'Порожній звіт', text: 'Потрібні замовлення без дати due. Запит працює, але нічого не повертає. Де помилка?',
    code: 'SELECT id, product\nFROM work_orders\nWHERE due = NULL\nORDER BY id;', lines: [3],
    explain: 'Порівняння з NULL ніколи не дає «так». Потрібно due IS NULL.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-05-b1', kind: 'code', title: 'Що не відкрите й не готове', tables: ['work_orders'],
    text: 'Виведи id і status замовлень, status яких не open і не done.',
    right: ["SELECT id, status\nFROM work_orders\nWHERE status NOT IN ('open', 'done');", "SELECT id, status FROM work_orders WHERE status <> 'open' AND status <> 'done';"], wrong: ["SELECT id, status FROM work_orders WHERE status <> 'open' OR status <> 'done';", "SELECT id, status FROM work_orders WHERE status IN ('open', 'done');", "SELECT id, status FROM work_orders WHERE status <> 'open';"],
    explain: 'З OR умова істинна завжди: кожен статус не дорівнює хоча б одному з двох.', tsql: 'same',
  },
  {
    id: 'sql-05-b2', kind: 'code', title: 'Замовлення на другий тиждень', tables: ['work_orders'],
    text: 'Виведи id і due замовлень, де due від 2026-03-09 до 2026-03-12, обидва дні включено.',
    right: ["SELECT id, due\nFROM work_orders\nWHERE due BETWEEN '2026-03-09' AND '2026-03-12';", "SELECT id, due FROM work_orders WHERE due >= '2026-03-09' AND due <= '2026-03-12';"], wrong: ["SELECT id, due FROM work_orders WHERE due > '2026-03-09' AND due < '2026-03-12';", "SELECT id, due FROM work_orders WHERE due >= '2026-03-09' AND due < '2026-03-12';", 'SELECT id, due FROM work_orders WHERE due BETWEEN 2026-03-09 AND 2026-03-12;'],
    explain: 'Для типу DATE BETWEEN безпечний, бо часу там немає. Для TIMESTAMP останній день загубився б.', tsql: 'same',
  },
  {
    id: 'sql-05-b3', kind: 'code', title: 'Верстати не з 2019 року', tables: ['machines'],
    text: 'Виведи machine і built усіх верстатів, крім збудованих у 2019. Верстат, рік якого невідомий, теж покажи.',
    right: ['SELECT machine, built\nFROM machines\nWHERE built <> 2019\n   OR built IS NULL;', 'SELECT machine, built FROM machines WHERE built IS DISTINCT FROM 2019;'], wrong: ['SELECT machine, built FROM machines WHERE built <> 2019;', 'SELECT machine, built FROM machines WHERE built <> 2019 AND built IS NULL;', 'SELECT machine, built FROM machines WHERE NOT built = 2019;'],
    explain: 'NULL <> 2019 дає «невідомо», тому M4 зник би без IS NULL.', tsql: 'same',
  },
  {
    id: 'sql-05-b4', kind: 'choice', title: 'Один символ', text: 'Який код підходить до шаблону E_0%?', options: ['E200', 'E117', 'W205', 'E0'],
    proof: { code: `SELECT string_agg(c, ',') FROM (VALUES ('E200'), ('E117'), ('W205'), ('E0')) t(c) WHERE c LIKE 'E_0%'` },
    explain: 'Після E стоїть рівно один символ, далі 0, а потім будь-що.',
  },
  {
    id: 'sql-05-b5', kind: 'code', title: 'Дешеві матеріали двох постачальників', tables: ['materials'],
    text: 'Виведи id і name матеріалів від постачальника Fixo або Nord, ціна яких менша за 2.',
    right: ["SELECT id, name\nFROM materials\nWHERE supplier IN ('Fixo', 'Nord')\n  AND price < 2;", "SELECT id, name FROM materials WHERE (supplier = 'Fixo' OR supplier = 'Nord') AND price < 2;"], wrong: ["SELECT id, name FROM materials WHERE supplier = 'Nord' OR supplier = 'Fixo' AND price < 2;", "SELECT id, name FROM materials WHERE supplier IN ('Fixo', 'Nord');", "SELECT id, name FROM materials WHERE supplier = 'Fixo' AND price < 2;"],
    explain: 'Без дужок або IN умова на ціну стосувалася б лише одного постачальника.', tsql: 'same',
  },
  {
    id: 'sql-05-b6', kind: 'bug', title: 'Загублений день', text: 'Потрібні всі події січня, logged_at має тип TIMESTAMP. Який рядок губить події 31 січня?',
    code: "SELECT id, code\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at <= '2026-01-31'\nORDER BY logged_at;", lines: [4],
    explain: '2026-01-31 без часу означає північ, тож решта дня не входить. Правильно: logged_at < 2026-02-01.',
  },
]

export const gaps: Record<string, string[][]> = {
  s066: [['_', '%'], ['*', '?']],
  s001: [['NOW', 'DAYS'], ['CURRENT_TIME', 'DATE']],
}

export const topic: Topic = {
  id: 'sql-05', name: 'Фільтрація', sub: 'Лишити тільки потрібні рядки й нічого не загубити.', video: '2:08:03',
  can: ['поєднати умови без помилок у дужках', 'вибрати місяць так, щоб не зник останній день', 'знайти порожні значення'],
  atWork: 'Будь-який звіт починається з відбору: потрібний місяць, потрібна лінія, записи з пропусками.',
  lessons: [
    {
      id: 'sql-05-1', title: 'Порівняння, AND, OR, NOT', file: '05_where.sql', video: '2:08:03',
      tasks: ['sql-05-01', 's065', 'sql-05-02', 'sql-05-03', 'sql-05-11', 'sql-05-04', 'sql-05-12'],
      theory: [
        {
          title: 'WHERE лишає рядки, де умова істинна', text: 'Знаки порівняння: =, <>, <, <=, >, >=. Умова перевіряється для кожного рядка.', tables: ['work_orders'],
          code: 'SELECT id, product, qty\nFROM work_orders\nWHERE qty >= 40;', tryIt: 'Заміни >= на > і знайди, який рядок зник.', mistake: 'Плутати «більше» і «не менше»: різниця саме в рядках на межі.',
        },
        {
          title: 'AND сильніший за OR', text: 'Спершу база рахує AND, потім OR. Дужки задають потрібний порядок.', tables: ['work_orders'],
          code: "SELECT id, status, priority\nFROM work_orders\nWHERE status = 'open'\n  AND (priority = 1 OR priority = 2);", tryIt: 'Прибери дужки й знайди зайвий рядок.', mistake: 'Без дужок до результату потрапляють рядки, для яких виконано лише останню умову.',
        },
        {
          title: 'NOT і NULL', text: 'NOT перевертає умову. Але порівняння з NULL дає «невідомо», і такий рядок не потрапляє ні туди, ні туди.', tables: ['work_orders'],
          code: 'SELECT id, priority\nFROM work_orders\nWHERE NOT priority = 1;', tryIt: 'Додай OR priority IS NULL.', mistake: 'Вважати, що умова і її заперечення разом дають усі рядки.',
        },
      ],
    },
    {
      id: 'sql-05-2', title: 'IN, BETWEEN і дати', file: '05_in_between.sql', video: '2:08:03',
      tasks: ['s199', 'sql-05-05', 's068', 'sql-05-06', 's003', 's091', 's001', 'sql-05-07'],
      theory: [
        {
          title: 'IN перевіряє список', text: 'Один IN замінює кілька порівнянь через OR. NOT IN бере все, крім списку.', tables: ['work_orders'],
          code: "SELECT id, product\nFROM work_orders\nWHERE product IN ('Frame', 'Door');", tryIt: 'Заміни IN на NOT IN.', mistake: 'Писати product = Frame OR Door: після OR потрібне повне порівняння.',
        },
        {
          title: 'BETWEEN включає обидві межі', text: 'Спершу менше значення, потім більше.', tables: ['production'],
          code: 'SELECT id, qty\nFROM production\nWHERE qty BETWEEN 460 AND 500;', tryIt: 'Перестав межі місцями й подивись на результат.', mistake: 'Межі у зворотному порядку дають порожній результат без помилки.',
        },
        {
          title: 'Місяць: від початку до початку наступного', text: 'Дата без часу означає північ. Тому кінець задають знаком < і першим днем наступного місяця.', tables: ['events'],
          code: "SELECT id, logged_at\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at < '2026-02-01'\nORDER BY logged_at;", tryIt: 'Заміни другу умову на <= 2026-01-31 і знайди, що зникло.', mistake: 'BETWEEN з останнім днем місяця губить усе, що сталося того дня після 00:00.',
        },
      ],
    },
    {
      id: 'sql-05-3', title: 'LIKE та IS NULL', file: '05_like_null.sql', video: '2:08:03',
      tasks: ['s066', 'sql-05-08', 's067', 'sql-05-09', 's064', 'sql-05-10'],
      theory: [
        {
          title: 'LIKE шукає за шаблоном', text: 'Знак % означає будь-яку кількість символів, _ рівно один.', tables: ['materials'],
          code: "SELECT id, name\nFROM materials\nWHERE name LIKE 'Bolt%';", tryIt: 'Спробуй шаблон Bolt M_ і порівняй.', mistake: 'Знак = із % шукає буквальний відсоток, а не шаблон.',
        },
        {
          title: 'Регістр має значення', text: 'LIKE розрізняє великі й малі літери. ILIKE у PostgreSQL ні.', tables: ['events'],
          code: "SELECT id, code\nFROM events\nWHERE code ILIKE 'e%';", tryIt: 'Заміни ILIKE на LIKE і порахуй рядки.', mistake: 'Не помітити, що датчики пишуть той самий код по-різному.',
        },
        {
          title: 'IS NULL замість = NULL', text: 'NULL не дорівнює нічому, навіть іншому NULL. Порожні значення знаходить лише IS NULL.', tables: ['materials'],
          code: 'SELECT id, name, supplier\nFROM materials\nWHERE supplier IS NULL;', tryIt: 'Заміни IS NULL на = NULL: помилки немає, але й рядків теж.', mistake: 'Умова supplier <> Nord мовчки губить рядки без постачальника.',
        },
      ],
    },
  ],
  checks: [
    ['sql-05-a1', 'sql-05-a2', 'sql-05-a3', 'sql-05-a4', 'sql-05-a5', 'sql-05-a6'],
    ['sql-05-b1', 'sql-05-b2', 'sql-05-b3', 'sql-05-b4', 'sql-05-b5', 'sql-05-b6'],
  ],
  weak: { 'sql-05-a1': 1, 'sql-05-a2': 2, 'sql-05-a3': 3, 'sql-05-a4': 1, 'sql-05-a5': 3, 'sql-05-a6': 3, 'sql-05-b1': 1, 'sql-05-b2': 2, 'sql-05-b3': 3, 'sql-05-b4': 3, 'sql-05-b5': 1, 'sql-05-b6': 2 },
}
