import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-02-01', kind: 'choice', text: 'Що поверне SELECT 7 / 2 у PostgreSQL?', options: ['3', '3.5', '4', 'Помилку'],
    proof: { code: 'SELECT 7 / 2' },
    explain: 'Ціле на ціле дає ціле, дробова частина зникає. Щоб отримати 3.5, пиши 7 / 2.0.',
  },
  {
    id: 'sql-02-02', kind: 'code', title: 'Скільки коштує запас', tables: ['materials'],
    text: 'Виведи name і value: вартість запасу, тобто stock помножений на price.',
    right: ['SELECT name, stock * price AS value\nFROM materials;'],
    wrong: ['SELECT name, stock * price FROM materials;', 'SELECT name, stock + price AS value FROM materials;', 'SELECT name, min_stock * price AS value FROM materials;'],
    hints: ['У SELECT можна рахувати: * множить.', 'Назву value дає AS після виразу.'],
    explain: 'Вираз рахується окремо для кожного рядка. AS дає новому стовпцю назву, таблиця при цьому не змінюється.', tsql: 'same',
    then: {
      kind: 'change', title: 'Додай податок', text: 'Зміни запит: value має бути вартістю запасу з податком 19%, округленою до двох знаків.',
      explain: 'Податок 19% це множник 1.19. ROUND із другим аргументом 2 лишає два знаки.',
      right: ['SELECT name, ROUND(stock * price * 1.19, 2) AS value\nFROM materials;'], wrong: ['SELECT name, ROUND(stock * price * 0.19, 2) AS value FROM materials;', 'SELECT name, ROUND(stock * price + 1.19, 2) AS value FROM materials;'],
    },
  },
  {
    id: 'sql-02-03', kind: 'code', title: 'Простої в годинах', tables: ['stops'],
    text: 'Виведи id і hours: minutes, переведені в години й округлені до двох знаків.',
    right: ['SELECT id,\n       ROUND(minutes / 60.0, 2) AS hours\nFROM stops;'],
    wrong: ['SELECT id, ROUND(minutes / 60, 2) AS hours FROM stops;', 'SELECT id, minutes / 60 AS hours FROM stops;', 'SELECT id, ROUND(minutes / 60.0) AS hours FROM stops;'],
    hints: ['У годині 60 хвилин, але 45 / 60 дасть 0. Подумай, чому.', 'Діли на 60.0 і загорни в ROUND(…, 2).'],
    explain: 'Дробове 60.0 робить дробовим увесь вираз. ROUND округлює вже готове число.', tsql: 'same',
    then: {
      kind: 'line', quote: '60.0', ask: 'Що буде в hours для простою на 45 хвилин, якщо написати 60 замість 60.0?',
      options: ['0', '0.75', '1'], explain: 'Обидва числа цілі, тому 45 / 60 дає 0 ще до округлення.', proof: 'SELECT ROUND(45 / 60, 2) = 0',
    },
  },
  {
    id: 'sql-02-04', kind: 'choice', text: 'У матеріалу Grease min_stock порожній. Що поверне stock - min_stock для цього рядка?',
    options: ['NULL', '25', '0', 'Помилку'], explain: 'Будь-яка арифметика з NULL дає NULL: невідомо, скільки відняти.',
    proof: { tables: ['materials'], code: `SELECT COALESCE((stock - min_stock)::text, 'NULL') FROM materials WHERE name = 'Grease'` },
  },
  {
    id: 'sql-02-05', kind: 'code', title: 'Чого бракує на складі', tables: ['materials'],
    text: 'Виведи name, unit і to_order: скільки треба докупити, щоб запас дорівнював min_stock. Для матеріалів із надлишком число буде від’ємним, це нормально.',
    right: ['SELECT name, unit, min_stock - stock AS to_order\nFROM materials;'],
    wrong: ['SELECT name, unit, stock - min_stock AS to_order FROM materials;', 'SELECT name, min_stock - stock AS to_order FROM materials;'],
    hints: ['Від потрібного відніми те, що є.', 'min_stock - stock, а не навпаки.'],
    explain: 'Порядок у відніманні важливий: потрібно мінус є. Для Grease межі немає, тому результат NULL.', tsql: 'same',
    then: {
      kind: 'line', quote: 'min_stock - stock', ask: 'Що означає від’ємне to_order?',
      options: ['На складі більше, ніж потрібно', 'Матеріалу бракує', 'Значення не вписали'],
      explain: 'Коли stock більший за min_stock, різниця від’ємна. Докуповувати нічого не треба.', proof: 'SELECT bool_and(stock > min_stock) FROM materials WHERE min_stock - stock < 0',
    },
  },
  // ---- заняття 2
  {
    id: 'sql-02-06', kind: 'code', title: 'Від найдорожчого', tables: ['materials'], ordered: true,
    text: 'Виведи name і price усіх матеріалів, від найдорожчого до найдешевшого.',
    right: ['SELECT name, price\nFROM materials\nORDER BY price DESC;'],
    wrong: ['SELECT name, price FROM materials ORDER BY price;', 'SELECT name, price FROM materials;', 'SELECT name, price FROM materials ORDER BY name DESC;'],
    hints: ['Порядок рядків задає ORDER BY наприкінці запиту.', 'Від більшого до меншого: DESC після назви стовпця.'],
    explain: 'ORDER BY без уточнення сортує від меншого. DESC перевертає порядок.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише три найдорожчі', text: 'Зміни запит, щоб лишилися тільки три найдорожчі матеріали.',
      explain: 'Спершу працює ORDER BY, а потім LIMIT бере перші три рядки. У SQL Server для цього є TOP 3.',
      right: ['SELECT name, price\nFROM materials\nORDER BY price DESC\nLIMIT 3;'], wrong: ['SELECT name, price FROM materials LIMIT 3;', 'SELECT name, price FROM materials ORDER BY price LIMIT 3;'],
    },
  },
  {
    id: 'sql-02-07', kind: 'code', title: 'Які вироби роблять', tables: ['work_orders'], ordered: true,
    text: 'Виведи product: кожен виріб один раз, за абеткою.',
    right: ['SELECT DISTINCT product\nFROM work_orders\nORDER BY product;', 'SELECT product FROM work_orders GROUP BY product ORDER BY product;'],
    wrong: ['SELECT product FROM work_orders ORDER BY product;', 'SELECT DISTINCT product FROM work_orders ORDER BY product DESC;', 'SELECT DISTINCT product, status FROM work_orders ORDER BY product;'],
    hints: ['Повтори прибирає одне слово одразу після SELECT.', 'SELECT DISTINCT product, а наприкінці ORDER BY product.'],
    explain: 'DISTINCT лишає по одному рядку для кожного різного значення.', tsql: 'same',
    then: {
      kind: 'line', quote: 'DISTINCT', ask: 'Що поверне SELECT DISTINCT product, status?',
      options: ['Кожну різну пару product і status', 'Кожен product рівно один раз', 'Помилку: DISTINCT працює з одним стовпцем'],
      explain: 'DISTINCT дивиться на весь рядок. Door має статуси open і done, тому з’явиться двічі.',
      proof: `SELECT count(*) = 2 FROM (SELECT DISTINCT product, status FROM work_orders) t WHERE product = 'Door'`,
    },
  },
  {
    id: 'sql-02-08', kind: 'code', title: 'Що виконувати першим', tables: ['work_orders'], ordered: true,
    text: 'Виведи id, priority і qty. Спершу найважливіші (priority 1), а за однакового priority більші qty. Замовлення без priority мають стояти останніми.',
    right: ['SELECT id, priority, qty\nFROM work_orders\nORDER BY priority, qty DESC;'],
    wrong: ['SELECT id, priority, qty FROM work_orders ORDER BY priority, qty;', 'SELECT id, priority, qty FROM work_orders ORDER BY priority DESC, qty DESC;', 'SELECT id, priority, qty FROM work_orders ORDER BY qty DESC, priority;'],
    hints: ['ORDER BY приймає кілька стовпців через кому.', 'DESC стосується лише того стовпця, після якого стоїть.'],
    explain: 'Другий стовпець сортує лише рядки з однаковим першим. PostgreSQL за зростання ставить NULL в кінець.',
    tsql: 'SELECT id, priority, qty\nFROM work_orders\nORDER BY CASE WHEN priority IS NULL THEN 1 ELSE 0 END, priority, qty DESC;',
    then: {
      kind: 'line', quote: 'ORDER BY priority', ask: 'Де опиниться замовлення без priority, якщо написати ORDER BY priority DESC?',
      options: ['На першому місці', 'На останньому місці', 'Його не буде в результаті'],
      explain: 'PostgreSQL вважає NULL найбільшим, тож із DESC він перший. У SQL Server навпаки: там NULL найменший.',
      proof: 'SELECT priority IS NULL FROM work_orders ORDER BY priority DESC LIMIT 1',
    },
  },
  // ---- заняття 3
  {
    id: 'sql-02-09', kind: 'code', title: 'Замовлення за статусом', tables: ['work_orders'],
    text: 'Виведи status і n: скільки замовлень має кожен статус.',
    right: ['SELECT status, COUNT(*) AS n\nFROM work_orders\nGROUP BY status;'],
    wrong: ['SELECT status, COUNT(due) AS n FROM work_orders GROUP BY status;', 'SELECT COUNT(*) AS n FROM work_orders;', 'SELECT status, COUNT(*) AS n FROM work_orders;'],
    hints: ['Рядки з однаковим статусом треба зібрати в групу.', 'GROUP BY status, а рахує COUNT(*).'],
    explain: 'GROUP BY лишає один рядок на кожен статус, COUNT(*) рахує рядки всередині групи.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер штуки, а не замовлення', text: 'Зміни запит: n має бути сумою qty для кожного статусу.',
      explain: 'Групи ті самі, змінилася лише функція: SUM додає значення, COUNT рахує рядки.',
      right: ['SELECT status, SUM(qty) AS n\nFROM work_orders\nGROUP BY status;'], wrong: ['SELECT status, COUNT(qty) AS n FROM work_orders GROUP BY status;'],
    },
  },
  {
    id: 'sql-02-10', kind: 'code', title: 'Верстати з великим випуском', tables: ['production'],
    text: 'Виведи machine і total: суму qty верстата. Покажи лише ті верстати, де total більший за 1000.',
    right: ['SELECT machine, SUM(qty) AS total\nFROM production\nGROUP BY machine\nHAVING SUM(qty) > 1000;'],
    wrong: ['SELECT machine, SUM(qty) AS total FROM production GROUP BY machine;', 'SELECT machine, SUM(qty) AS total FROM production WHERE SUM(qty) > 1000 GROUP BY machine;', 'SELECT machine, SUM(qty) AS total FROM production WHERE qty > 1000 GROUP BY machine;'],
    hints: ['Спершу порахуй суму для кожного machine.', 'Групи фільтрує HAVING, а не WHERE. Він стоїть після GROUP BY.'],
    explain: 'WHERE дивиться на окремі рядки ще до групування. HAVING бачить уже пораховану суму групи.', tsql: 'same',
    then: {
      kind: 'line', quote: 'HAVING', ask: 'Що станеться, якщо замість HAVING написати WHERE SUM(qty) > 1000 перед GROUP BY?',
      options: ['Помилка: у WHERE ще немає сум', 'Той самий результат, лише швидше', 'Порожній результат'],
      explain: 'WHERE виконується до групування. Суми в той момент ще не існує.', proof: 'SELECT SUM(qty) > 1000 FROM production',
    },
  },
  {
    id: 'sql-02-11', kind: 'code', title: 'Відкриті штуки за виробом', tables: ['work_orders'], ordered: true,
    text: 'Для замовлень зі статусом open виведи product і total: суму qty. Відсортуй від найбільшої суми.',
    right: ["SELECT product, SUM(qty) AS total\nFROM work_orders\nWHERE status = 'open'\nGROUP BY product\nORDER BY total DESC;"],
    wrong: ['SELECT product, SUM(qty) AS total FROM work_orders GROUP BY product ORDER BY total DESC;', "SELECT product, SUM(qty) AS total FROM work_orders WHERE status = 'open' GROUP BY product ORDER BY total;", "SELECT product, SUM(qty) AS total FROM work_orders GROUP BY product WHERE status = 'open' ORDER BY total DESC;"],
    hints: ['Спершу відбери рядки: WHERE status = …', 'Порядок запису: WHERE, GROUP BY, ORDER BY.'],
    explain: 'WHERE прибирає зайві рядки, GROUP BY збирає решту, ORDER BY уже бачить назву total.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише більші за 30', text: 'Додай умову: покажи тільки вироби, де total більший за 30.',
      explain: 'Умова на рядок стоїть у WHERE, умова на суму в HAVING. В одному запиті можуть бути обидві.',
      right: ["SELECT product, SUM(qty) AS total\nFROM work_orders\nWHERE status = 'open'\nGROUP BY product\nHAVING SUM(qty) > 30\nORDER BY total DESC;"],
      wrong: ["SELECT product, SUM(qty) AS total FROM work_orders WHERE status = 'open' GROUP BY product HAVING SUM(qty) > 60 ORDER BY total DESC;"],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-02-a1', kind: 'code', title: 'Відсоток браку', tables: ['production'],
    text: 'Виведи id і scrap_pct: який відсоток від qty становить scrap. Округли до одного знака.',
    right: ['SELECT id,\n       ROUND(scrap * 100.0 / qty, 1) AS scrap_pct\nFROM production;'],
    wrong: ['SELECT id, scrap * 100 / qty AS scrap_pct FROM production;', 'SELECT id, ROUND(scrap / qty * 100.0, 1) AS scrap_pct FROM production;', 'SELECT id, ROUND(qty * 100.0 / scrap, 1) AS scrap_pct FROM production;'],
    explain: 'Спершу множимо на 100.0, щоб ділення було дробовим. Де scrap невідомий, там і відсоток невідомий.', tsql: 'same',
  },
  {
    id: 'sql-02-a2', kind: 'code', title: 'Два найбільші записи', tables: ['production'], ordered: true,
    text: 'Виведи id і qty двох записів із найбільшим qty, від більшого. За однакового qty першим іде менший id.',
    right: ['SELECT id, qty\nFROM production\nORDER BY qty DESC, id\nLIMIT 2;'],
    wrong: ['SELECT id, qty FROM production ORDER BY qty DESC, id DESC LIMIT 2;', 'SELECT id, qty FROM production ORDER BY qty, id LIMIT 2;', 'SELECT id, qty FROM production ORDER BY qty DESC, id;'],
    explain: 'Два записи мають по 510. Без другого ключа їхній порядок був би випадковим.', tsql: 'SELECT TOP 2 id, qty\nFROM production\nORDER BY qty DESC, id;',
  },
  {
    id: 'sql-02-a3', kind: 'code', title: 'Верстати з простоями понад годину', tables: ['stops'],
    text: 'Виведи machine і total: суму minutes верстата. Лиши тільки ті, де сума більша за 60.',
    right: ['SELECT machine, SUM(minutes) AS total\nFROM stops\nGROUP BY machine\nHAVING SUM(minutes) > 60;'],
    wrong: ['SELECT machine, SUM(minutes) AS total FROM stops WHERE minutes > 60 GROUP BY machine;', 'SELECT machine, SUM(minutes) AS total FROM stops GROUP BY machine;', 'SELECT machine, SUM(minutes) AS total FROM stops GROUP BY machine HAVING SUM(minutes) >= 60;'],
    explain: 'У M2 рівно 60, тому умова > 60 його не бере. M3 має лише NULL, його сума теж NULL.', tsql: 'same',
  },
  {
    id: 'sql-02-a4', kind: 'choice', title: 'Порядок виконання', text: 'Що з цього база виконує останнім?', options: ['ORDER BY', 'WHERE', 'GROUP BY', 'HAVING'],
    explain: 'Порядок виконання: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.',
  },
  {
    id: 'sql-02-a5', kind: 'code', title: 'Лінії цеху', tables: ['machines'], ordered: true,
    text: 'Виведи line: кожну лінію один раз, за абеткою у зворотному порядку.',
    right: ['SELECT DISTINCT line\nFROM machines\nORDER BY line DESC;'], wrong: ['SELECT line FROM machines ORDER BY line DESC;', 'SELECT DISTINCT line FROM machines ORDER BY line;'],
    explain: 'DISTINCT прибирає повтори, DESC перевертає порядок.', tsql: 'same',
  },
  {
    id: 'sql-02-a6', kind: 'bug', title: 'Середній випуск', text: 'Потрібен середній qty кожного верстата, більший за 400. Де помилка?',
    code: 'SELECT machine, AVG(qty) AS avg_qty\nFROM production\nWHERE AVG(qty) > 400\nGROUP BY machine;', lines: [3], proof: { tables: ['production'], code: '' },
    explain: 'Середнє рахується після групування, тому умова мусить стояти в HAVING.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-02-b1', kind: 'code', title: 'Придатні деталі', tables: ['production'],
    text: 'Виведи id, machine і good_pct: який відсоток від qty становлять придатні деталі, тобто qty без scrap. Округли до одного знака.',
    right: ['SELECT id, machine,\n       ROUND((qty - scrap) * 100.0 / qty, 1) AS good_pct\nFROM production;'],
    wrong: ['SELECT id, machine, ROUND(qty - scrap * 100.0 / qty, 1) AS good_pct FROM production;', 'SELECT id, machine, (qty - scrap) * 100 / qty AS good_pct FROM production;', 'SELECT id, machine, ROUND(scrap * 100.0 / qty, 1) AS good_pct FROM production;'],
    explain: 'Дужки потрібні: без них множення виконається раніше за віднімання.', tsql: 'same',
  },
  {
    id: 'sql-02-b2', kind: 'code', title: 'Друга сторінка звіту', tables: ['materials'], ordered: true,
    text: 'Звіт показує по 3 матеріали на сторінці, за зростанням id. Виведи id і name другої сторінки.',
    right: ['SELECT id, name\nFROM materials\nORDER BY id\nLIMIT 3 OFFSET 3;'], wrong: ['SELECT id, name FROM materials ORDER BY id LIMIT 3;', 'SELECT id, name FROM materials ORDER BY id LIMIT 3 OFFSET 2;', 'SELECT id, name FROM materials ORDER BY id LIMIT 6;'],
    explain: 'OFFSET 3 пропускає першу сторінку, LIMIT 3 бере наступні три рядки.', tsql: 'SELECT id, name\nFROM materials\nORDER BY id\nOFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY;',
  },
  {
    id: 'sql-02-b3', kind: 'code', title: 'Постачальники з кількома матеріалами', tables: ['materials'],
    text: 'Виведи supplier і n: скільки матеріалів він постачає. Лиши лише рядки, де n більше за 2.',
    right: ['SELECT supplier, COUNT(*) AS n\nFROM materials\nGROUP BY supplier\nHAVING COUNT(*) > 2;'],
    wrong: ['SELECT supplier, COUNT(*) AS n FROM materials GROUP BY supplier;', 'SELECT supplier, COUNT(*) AS n FROM materials GROUP BY supplier HAVING COUNT(*) >= 2;'],
    explain: 'HAVING перевіряє кількість у кожній групі. Матеріали без постачальника теж утворюють групу, але їх лише два.', tsql: 'same',
  },
  {
    id: 'sql-02-b4', kind: 'choice', title: 'Де видно нову назву', text: 'У SELECT написано qty * 2 AS double_qty. Де в тому самому запиті можна вжити double_qty?',
    options: ['В ORDER BY', 'У WHERE', 'У HAVING', 'У FROM'], explain: 'SELECT виконується після WHERE та HAVING, але до ORDER BY. Тому назву бачить лише ORDER BY.',
  },
  {
    id: 'sql-02-b5', kind: 'code', title: 'Середній випуск верстата', tables: ['production'], ordered: true,
    text: 'Виведи machine і avg_qty: середній qty верстата, округлений до цілого. Відсортуй від найбільшого.',
    right: ['SELECT machine, ROUND(AVG(qty)) AS avg_qty\nFROM production\nGROUP BY machine\nORDER BY avg_qty DESC;'],
    wrong: ['SELECT machine, ROUND(AVG(qty)) AS avg_qty FROM production GROUP BY machine ORDER BY avg_qty;', 'SELECT machine, SUM(qty) AS avg_qty FROM production GROUP BY machine ORDER BY avg_qty DESC;', 'SELECT ROUND(AVG(qty)) AS avg_qty FROM production;'],
    explain: 'AVG рахує середнє в групі, ORDER BY бачить назву avg_qty.', tsql: 'SELECT machine, ROUND(AVG(qty * 1.0), 0) AS avg_qty\nFROM production\nGROUP BY machine\nORDER BY avg_qty DESC;',
  },
  {
    id: 'sql-02-b6', kind: 'bug', title: 'Стовпець поза групою', text: 'Потрібна сума qty за виробом. Який рядок треба виправити, щоб запит запрацював?',
    code: 'SELECT product, status, SUM(qty) AS total\nFROM work_orders\nGROUP BY product;', lines: [1], proof: { tables: ['work_orders'], code: '' },
    explain: 'У групі Door є два різні статуси, тож база не знає, який показати. Прибери status із SELECT.',
  },
]

export const gaps: Record<string, string[][]> = {
  s072: [['UNIQUE'], ['GROUP BY']],
  s070: [['LIMIT', 'ONLY'], ['FETCH', 'TOP']],
  s000: [['TOP', 'SKIP'], ['OFFSET', 'LIMIT']],
}

export const topic: Topic = {
  id: 'sql-02', name: 'SELECT', sub: 'Рахувати, сортувати й групувати.', video: '34:01',
  can: ['порахувати новий стовпець', 'знайти три найбільші значення', 'зібрати рядки в групи й відфільтрувати їх'],
  atWork: 'Щоденний звіт цеху: скільки зробив кожен верстат, який відсоток браку й що замовити на склад.',
  lessons: [
    {
      id: 'sql-02-1', title: 'Стовпці, обчислення, назви', file: '02_expressions.sql', video: '34:01',
      tasks: ['s074', 'sql-02-01', 'sql-02-02', 'sql-02-04', 'sql-02-03', 's062', 's063', 'sql-02-05'],
      theory: [
        {
          title: 'SELECT уміє рахувати', text: 'Вираз обчислюється для кожного рядка. AS дає новому стовпцю назву.', tables: ['materials'],
          code: 'SELECT name, stock, price,\n       stock * price AS value\nFROM materials;', tryIt: 'Додай стовпець stock * 2 AS double_stock.', mistake: 'Назву value не можна вжити у WHERE цього самого запиту: він виконується раніше.',
        },
        {
          title: 'Ціле на ціле дає ціле', text: 'Якщо обидва числа цілі, дробова частина зникає. Досить одного дробового числа, щоб цього не сталося.', tables: ['stops'],
          code: 'SELECT id, minutes,\n       minutes / 60 AS whole,\n       minutes / 60.0 AS hours\nFROM stops;', tryIt: 'Загорни останній вираз у ROUND(…, 2).', mistake: 'ROUND(minutes / 60, 2) не допоможе: дробову частину вже втрачено.',
        },
        {
          title: 'NULL поширюється', text: 'Якщо в обчисленні є NULL, результат теж NULL. Нуль база сама не підставляє.', tables: ['production'],
          code: 'SELECT id, qty, scrap,\n       qty - scrap AS good\nFROM production;', tryIt: 'Знайди рядки, де good порожній, і подивись на scrap.', mistake: 'Порожній результат приймають за нуль придатних деталей.',
        },
      ],
    },
    {
      id: 'sql-02-2', title: 'ORDER BY, DISTINCT, LIMIT', file: '02_order_by.sql', video: '34:01',
      tasks: ['s072', 's071', 'sql-02-06', 's069', 'sql-02-07', 's070', 's000', 'sql-02-08'],
      theory: [
        {
          title: 'Порядок задає лише ORDER BY', text: 'Без ORDER BY база повертає рядки, як їй зручно. DESC означає від більшого до меншого.', tables: ['materials'],
          code: 'SELECT name, price\nFROM materials\nORDER BY price DESC;', tryIt: 'Прибери DESC і порівняй.', mistake: 'Сподіватися, що рядки завжди йдуть у порядку вставлення.',
        },
        {
          title: 'Другий стовпець розв’язує нічиї', text: 'Спершу працює перший ключ. Другий упорядковує лише рядки з однаковим першим.', tables: ['work_orders'],
          code: 'SELECT id, priority, due\nFROM work_orders\nORDER BY priority, due DESC;', tryIt: 'Зміни місцями priority і due DESC.', mistake: 'DESC після останнього стовпця не поширюється на попередні.',
        },
        {
          title: 'DISTINCT прибирає повтори, LIMIT обрізає', text: 'DISTINCT порівнює весь рядок результату. LIMIT бере перші рядки після сортування.', tables: ['work_orders'],
          code: 'SELECT DISTINCT product\nFROM work_orders\nORDER BY product\nLIMIT 3;', tryIt: 'Додай status після product і подивись, чому рядки знову повторюються.', mistake: 'LIMIT без ORDER BY дає якісь три рядки, а не перші три.',
        },
      ],
    },
    {
      id: 'sql-02-3', title: 'GROUP BY, HAVING і порядок виконання', file: '02_group_by.sql', video: '34:01',
      tasks: ['s061', 'sql-02-09', 's073', 's098', 'sql-02-10', 's099', 's060', 'sql-02-11'],
      theory: [
        {
          title: 'GROUP BY збирає рядки', text: 'Рядки з однаковим значенням стають одним. Функції COUNT, SUM і AVG рахують усередині групи.', tables: ['production'],
          code: 'SELECT machine,\n       COUNT(*) AS n,\n       SUM(qty) AS total\nFROM production\nGROUP BY machine;', tryIt: 'Додай AVG(qty) AS avg_qty.', mistake: 'Кожен стовпець без функції мусить стояти в GROUP BY.',
        },
        {
          title: 'WHERE фільтрує рядки, HAVING групи', text: 'WHERE працює до групування, HAVING після. Тому суму можна перевірити лише в HAVING.', tables: ['production'],
          code: "SELECT machine, SUM(qty) AS total\nFROM production\nWHERE work_date >= '2026-03-03'\nGROUP BY machine\nHAVING SUM(qty) > 500;", tryIt: 'Прибери рядок WHERE і подивись, як зміняться суми.', mistake: 'WHERE SUM(qty) > 500 зупиняється з помилкою.',
        },
        {
          title: 'Пишемо в одному порядку, виконується в іншому', text: 'База починає з FROM, далі WHERE, GROUP BY, HAVING, SELECT, ORDER BY і LIMIT.', tables: ['work_orders'],
          code: 'SELECT product, SUM(qty) AS total\nFROM work_orders\nGROUP BY product\nORDER BY total DESC\nLIMIT 2;', tryIt: 'Додай HAVING total > 50 і прочитай помилку.', mistake: 'Назва з AS з’являється лише на кроці SELECT, тому HAVING її ще не знає.',
        },
      ],
    },
  ],
  checks: [
    ['sql-02-a1', 'sql-02-a2', 'sql-02-a3', 'sql-02-a4', 'sql-02-a5', 'sql-02-a6'],
    ['sql-02-b1', 'sql-02-b2', 'sql-02-b3', 'sql-02-b4', 'sql-02-b5', 'sql-02-b6'],
  ],
  weak: { 'sql-02-a1': 1, 'sql-02-a2': 2, 'sql-02-a3': 3, 'sql-02-a4': 3, 'sql-02-a5': 2, 'sql-02-a6': 3, 'sql-02-b1': 1, 'sql-02-b2': 2, 'sql-02-b3': 3, 'sql-02-b4': 1, 'sql-02-b5': 3, 'sql-02-b6': 3 },
}
