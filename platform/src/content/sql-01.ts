import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-01-01', kind: 'choice', text: 'У таблиці machines 5 рядків і 5 стовпців. Що описує один рядок?',
    options: ['Один верстат', 'Одну характеристику всіх верстатів', 'Одну таблицю бази', 'Один тип даних'],
    explain: 'Рядок це один запис: конкретний верстат. Стовпець це одна характеристика, наприклад name, для всіх верстатів.',
  },
  {
    id: 'sql-01-02', kind: 'code', title: 'Уся таблиця', tables: ['machines'],
    text: 'Виведи всі стовпці й усі рядки таблиці machines.',
    right: ['SELECT *\nFROM machines;'],
    wrong: ['SELECT machine, name FROM machines;', 'SELECT machines;'],
    hints: ['Запит має дві частини: що взяти (SELECT) і звідки (FROM).', 'Усі стовпці одразу позначає зірочка: SELECT *.'],
    explain: 'SELECT каже, які стовпці показати, FROM каже, з якої таблиці. Зірочка означає всі стовпці.', tsql: 'same',
    then: {
      kind: 'line', quote: 'SELECT *', ask: 'Що означає зірочка в цьому запиті?',
      options: ['Усі стовпці таблиці', 'Лише рядки без пропусків', 'Кількість рядків'],
      explain: 'Зірочка стосується стовпців. Усі рядки повертаються тому, що в запиті немає умови.',
      proof: `SELECT count(*) = 5 FROM information_schema.columns WHERE table_name = 'machines'`,
    },
  },
  {
    id: 'sql-01-03', kind: 'code', title: 'Лише назви верстатів', tables: ['machines'],
    text: 'Виведи два стовпці таблиці machines: machine і name.',
    right: ['SELECT machine, name\nFROM machines;'],
    wrong: ['SELECT * FROM machines;', 'SELECT machine name FROM machines;', 'SELECT name, machine FROM machines;'],
    hints: ['Замість зірочки перелічи потрібні стовпці.', 'Між назвами стовпців стоїть кома, після останньої коми немає.'],
    explain: 'Стовпці йдуть у результаті в тому порядку, у якому їх названо в SELECT.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер інший порядок', text: 'Зміни свій запит: спершу name, потім machine, а третім стовпцем line.',
      explain: 'Порядок стовпців у таблиці не змінився. Змінився лише порядок у результаті.',
      right: ['SELECT name, machine, line\nFROM machines;'], wrong: ['SELECT machine, name, line FROM machines;', 'SELECT name, machine FROM machines;'],
    },
  },
  {
    id: 'sql-01-04', kind: 'bug', text: 'Потрібні три стовпці: machine, name і line. Запит працює, але стовпців лише два. У якому рядку помилка?',
    code: 'SELECT machine\n       name,\n       line\nFROM machines;', lines: [1],
    explain: 'Після machine немає коми, тому база прочитала name як нову назву стовпця machine. Помилки немає, а результат неправильний.',
  },
  {
    id: 'sql-01-05', kind: 'code', title: 'Скільки тривали простої', tables: ['stops'],
    text: 'Виведи id і minutes усіх простоїв із таблиці stops.',
    right: ['SELECT id, minutes\nFROM stops;'],
    wrong: ['SELECT minutes FROM stops;', 'SELECT id, machine FROM stops;', "SELECT 'id', 'minutes' FROM stops;"],
    hints: ['Назви стовпців пишуться без лапок.', 'Потрібні два стовпці через кому й FROM stops.'],
    explain: 'База повертає всі рядки, навіть той, де minutes порожнє.', tsql: 'same',
    then: {
      kind: 'line', quote: 'minutes', ask: 'У рядку з id 4 стоїть NULL. Що це означає?',
      options: ['Значення не вписали', 'Простій тривав 0 хвилин', 'Рядок видалено'],
      explain: 'NULL означає «невідомо». Це не нуль і не порожній текст, тому з NULL далі доведеться працювати окремо.',
      proof: 'SELECT minutes IS NULL FROM stops WHERE id = 4',
    },
  },
  // ---- заняття 2
  {
    id: 'sql-01-06', kind: 'choice', text: 'Який запит PostgreSQL виконає так само, як SELECT name FROM machines?',
    options: ['select NAME from Machines', 'SELECT name FROM "Machines"', "SELECT 'name' FROM machines", 'SELECT name, FROM machines'],
    explain: 'Без лапок регістр не важливий. Подвійні лапки вимагають точної назви, а одинарні роблять із назви звичайний текст.',
  },
  {
    id: 'sql-01-07', kind: 'code', title: 'Однаковий текст у кожному рядку', tables: ['machines'],
    text: 'Виведи machine і стовпець plant, у якому для кожного верстата стоїть текст North.',
    right: ["SELECT machine, 'North' AS plant\nFROM machines;"],
    wrong: ['SELECT machine, "North" AS plant FROM machines;', "SELECT machine, 'North' FROM machines;", "SELECT 'machine', 'North' AS plant FROM machines;"],
    hints: ['Текст пишеться в одинарних лапках.', 'Назву новому стовпцю дає AS: … AS plant.'],
    explain: 'Одинарні лапки позначають текст. AS дає стовпцю назву, без нього PostgreSQL назвав би його ?column?.', tsql: 'same',
    then: {
      kind: 'change', title: 'Ще один стовпець', text: 'Додай після plant третій стовпець country з текстом DE.',
      explain: 'Кожен новий стовпець додається через кому й має власну назву.',
      right: ["SELECT machine, 'North' AS plant, 'DE' AS country\nFROM machines;"], wrong: ["SELECT machine, 'DE' AS country FROM machines;", "SELECT machine, 'North' AS plant, 'DE' FROM machines;"],
    },
  },
  {
    id: 'sql-01-08', kind: 'bug', text: 'База відповіла: column "nme" does not exist. У якому рядку помилка?',
    code: 'SELECT machine,\n       nme,\n       line\nFROM machines;', lines: [2], proof: { tables: ['machines'], code: '' },
    explain: 'Повідомлення називає слово, якого база не знає. Шукай його в запиті: тут пропущено літеру в name.',
  },
  {
    id: 'sql-01-09', kind: 'code', title: 'Полагодь запит колеги', tables: ['stops'],
    text: 'Колега надіслав запит: SELECT id stopped_on minutes FROM stop. Він не працює. Напиши правильний, щоб він повернув id, stopped_on і minutes.',
    right: ['SELECT id, stopped_on, minutes\nFROM stops;'],
    wrong: ['SELECT id stopped_on, minutes FROM stops;', 'SELECT id, stopped_on, minutes FROM stop;', 'SELECT id stopped_on minutes FROM stop;'],
    hints: ['Перевір, чи є між стовпцями коми.', 'Порівняй назву таблиці в запиті з назвою ліворуч.'],
    explain: 'Помилок дві: немає ком, а таблиця називається stops.', tsql: 'same',
    then: {
      kind: 'line', quote: 'FROM', ask: 'Що відповість база, якщо написати FROM stop?',
      options: ['Помилку: такої таблиці немає', 'Порожній результат', 'Те саме, бо назва схожа'],
      explain: 'База не вгадує назв. Таблиця stop не існує, тому запит не виконується зовсім.',
      proof: `SELECT to_regclass('stop') IS NULL`,
    },
  },
  {
    id: 'sql-01-10', kind: 'code', title: 'Скільки рядків у таблиці', tables: ['production', 'stops'],
    text: 'Порахуй рядки таблиці production. Результат: один рядок зі стовпцем n.',
    right: ['SELECT COUNT(*) AS n\nFROM production;'],
    wrong: ['SELECT COUNT(scrap) AS n FROM production;', 'SELECT COUNT(*) FROM production;', 'SELECT COUNT(*) AS n FROM stops;'],
    hints: ['Рядки рахує COUNT(*).', 'Дай результату назву: COUNT(*) AS n.'],
    explain: 'COUNT(*) рахує всі рядки. COUNT(scrap) пропустив би ті, де scrap порожнє.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер простої', text: 'Порахуй так само рядки таблиці stops. Назва стовпця n лишається.',
      explain: 'Змінилася лише таблиця. Так перевіряють, чи завантажилося стільки рядків, скільки було у файлі.',
      right: ['SELECT COUNT(*) AS n\nFROM stops;'], wrong: ['SELECT COUNT(minutes) AS n FROM stops;'],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-01-a1', kind: 'code', title: 'Випуск верстатів', tables: ['production'],
    text: 'Виведи id, machine і qty з таблиці production саме в такому порядку.',
    right: ['SELECT id, machine, qty\nFROM production;'], wrong: ['SELECT * FROM production;', 'SELECT id, qty, machine FROM production;', 'SELECT id machine, qty FROM production;'],
    explain: 'Стовпці перелічено через кому, порядок у SELECT визначає порядок у результаті.', tsql: 'same',
  },
  {
    id: 'sql-01-a2', kind: 'code', title: 'Позначка для кожного простою', tables: ['stops'],
    text: 'Виведи id і стовпець source, у якому в кожному рядку стоїть текст manual.',
    right: ["SELECT id, 'manual' AS source\nFROM stops;"], wrong: ['SELECT id, "manual" AS source FROM stops;', "SELECT id, 'manual' FROM stops;"],
    explain: 'Текст стоїть в одинарних лапках, а назву стовпця задає AS.', tsql: 'same',
  },
  {
    id: 'sql-01-a3', kind: 'code', title: 'Запит із чату не працює', tables: ['machines'],
    text: 'ШІ написав: SELECT machine, status, FROM machine. Виправ запит, щоб він повернув machine і status усіх верстатів.',
    right: ['SELECT machine, status\nFROM machines;'], wrong: ['SELECT machine, status, FROM machines;', 'SELECT machine status FROM machines;', 'SELECT machine, status FROM machine;'],
    explain: 'Зайва кома перед FROM і неправильна назва таблиці. Згенерований код завжди варто звірити зі справжніми назвами.', tsql: 'same',
  },
  {
    id: 'sql-01-a4', kind: 'choice', title: 'Що таке NULL', text: 'Чим NULL відрізняється від 0?',
    options: ['NULL означає, що значення невідоме, а 0 це відоме число', 'Нічим, це два записи нуля', 'NULL це текст, а 0 це число', 'NULL означає видалений рядок'],
    explain: 'Простій на 0 хвилин відомий. Простій із NULL хвилин хтось не дописав.',
  },
  {
    id: 'sql-01-a5', kind: 'code', title: 'Скільки матеріалів', tables: ['materials'],
    text: 'Порахуй, скільки рядків у таблиці materials. Результат: один стовпець n.',
    right: ['SELECT COUNT(*) AS n\nFROM materials;'], wrong: ['SELECT COUNT(supplier) AS n FROM materials;', 'SELECT COUNT(*) FROM materials;'],
    explain: 'COUNT(*) рахує рядки незалежно від порожніх значень.', tsql: 'same',
  },
  {
    id: 'sql-01-a6', kind: 'bug', title: 'Зайвий символ', text: 'Запит зупиняється з помилкою біля FROM. Який рядок треба виправити?',
    code: 'SELECT id,\n       name,\n       price,\nFROM materials;', lines: [3],
    explain: 'База помічає проблему на слові FROM, але причина рядком вище: після останнього стовпця коми бути не може.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-01-b1', kind: 'code', title: 'Залишки на складі', tables: ['materials'],
    text: 'Виведи name, stock і unit з таблиці materials саме в такому порядку.',
    right: ['SELECT name, stock, unit\nFROM materials;'], wrong: ['SELECT * FROM materials;', 'SELECT name, unit, stock FROM materials;', 'SELECT name stock, unit FROM materials;'],
    explain: 'Порядок у SELECT не мусить збігатися з порядком стовпців у таблиці.', tsql: 'same',
  },
  {
    id: 'sql-01-b2', kind: 'code', title: 'Звідки дані', tables: ['production'],
    text: 'Виведи id, qty і стовпець system, у якому в кожному рядку стоїть текст MES.',
    right: ["SELECT id, qty, 'MES' AS system\nFROM production;"], wrong: ['SELECT id, qty, MES AS system FROM production;', "SELECT id, 'MES' AS system FROM production;"],
    explain: 'Без лапок база шукала б стовпець MES, якого немає.', tsql: "SELECT id, qty, 'MES' AS [system]\nFROM production;",
  },
  {
    id: 'sql-01-b3', kind: 'code', title: 'Запит не запускається', tables: ['work_orders'],
    text: 'У запиті колеги три помилки: SELEC id product, qty FROM work_order. Напиши правильний, щоб він повернув id, product і qty.',
    right: ['SELECT id, product, qty\nFROM work_orders;'], wrong: ['SELECT id product, qty FROM work_orders;', 'SELEC id, product, qty FROM work_orders;'],
    explain: 'Помилка в слові SELECT, пропущена кома після id і неправильна назва таблиці.', tsql: 'same',
  },
  {
    id: 'sql-01-b4', kind: 'choice', title: 'Рядок чи стовпець', text: 'У таблиці stops 6 рядків і 4 стовпці. Додали ще один простій. Що змінилося?',
    options: ['Рядків стало 7', 'Стовпців стало 5', 'З’явилася нова таблиця', 'Змінилася схема бази'],
    explain: 'Новий запис це новий рядок. Набір стовпців, тобто структура, лишився той самий.',
  },
  {
    id: 'sql-01-b5', kind: 'code', title: 'Скільки виробничих замовлень', tables: ['work_orders'],
    text: 'Порахуй усі рядки таблиці work_orders. Результат: один стовпець orders_count.',
    right: ['SELECT COUNT(*) AS orders_count\nFROM work_orders;'], wrong: ['SELECT COUNT(due) AS orders_count FROM work_orders;', 'SELECT COUNT(*) FROM work_orders;'],
    explain: 'COUNT(due) пропустив би замовлення без дати.', tsql: 'same',
  },
  {
    id: 'sql-01-b6', kind: 'choice', title: 'Одинарні чи подвійні лапки', text: "Що поверне SELECT 'name' FROM machines?",
    options: ['Слово name у кожному з 5 рядків', 'Назви п’яти верстатів', 'Один рядок зі словом name', 'Помилку'],
    proof: { tables: ['machines'], code: `SELECT CASE WHEN count(*) = 5 AND min(x) = 'name' AND max(x) = 'name' THEN 'Слово name у кожному з 5 рядків' END FROM (SELECT 'name' AS x FROM machines) t` },
    explain: 'В одинарних лапках це текст, а не стовпець. FROM machines повторює його для кожного рядка таблиці.',
  },
]

export const gaps: Record<string, string[][]> = {
  s040: [['UPDATE', 'CREATE', 'REVOKE', 'DELETE'], ['INSERT', 'GRANT', 'ALTER', 'SELECT']],
}

export const topic: Topic = {
  id: 'sql-01', name: 'Вступ і налаштування', sub: 'Що таке база, таблиця й запит.', video: '7:38',
  can: ['прочитати таблицю: рядки, стовпці, пропуски', 'написати перший SELECT', 'зрозуміти повідомлення про помилку'],
  atWork: 'Перше, що роблять із новою базою: дивляться, які є таблиці, скільки в них рядків і де пропуски.',
  lessons: [
    {
      id: 'sql-01-1', title: 'База, таблиця, перший запит', file: '01_first_select.sql', video: '7:38',
      tasks: ['s036', 's038', 'sql-01-01', 'sql-01-02', 's035', 'sql-01-03', 'sql-01-04', 's037', 's030', 'sql-01-05'],
      theory: [
        {
          title: 'Таблиця це рядки й стовпці', text: 'Рядок описує один предмет, стовпець одну його характеристику. SELECT * показує всю таблицю.', tables: ['machines'],
          code: 'SELECT *\nFROM machines;',
          tryIt: 'Заміни зірочку на name і запусти ще раз.', mistake: 'Назву таблиці пишуть точно: machines, а не machine.',
        },
        {
          title: 'SELECT бере лише потрібне', text: 'Стовпці перелічують через кому. У результаті вони йдуть у тому самому порядку.', tables: ['machines'],
          code: 'SELECT name, line\nFROM machines;',
          tryIt: 'Додай третім стовпцем status.', mistake: 'Без коми SELECT name line поверне один стовпець із чужою назвою, і помилки ти не побачиш.',
        },
        {
          title: 'NULL означає «невідомо»', text: 'Порожня клітинка це не нуль. Хтось не вписав значення, і база показує NULL.', tables: ['stops'],
          code: 'SELECT id, machine, minutes\nFROM stops;',
          tryIt: 'Знайди рядок, де minutes порожнє.', mistake: 'Рахувати NULL як 0: тоді простій без даних виглядає як простій без втрат.',
        },
      ],
    },
    {
      id: 'sql-01-2', title: 'Команди, текст і помилки', file: '01_errors.sql', video: '22:33',
      tasks: ['sql-01-06', 's031', 'sql-01-07', 's040', 'sql-01-08', 's032', 'sql-01-09', 's033', 's039', 'sql-01-10'],
      theory: [
        {
          title: 'Текст стоїть в одинарних лапках', text: 'Слово без лапок база вважає назвою стовпця. Текст у лапках повторюється в кожному рядку, а AS дає йому назву.', tables: ['machines'],
          code: "SELECT machine,\n       'Berlin' AS city -- це коментар\nFROM machines;",
          tryIt: 'Заміни одинарні лапки на подвійні й прочитай помилку.', mistake: 'Подвійні лапки в PostgreSQL позначають назву, а не текст.',
        },
        {
          title: 'Команди діляться на чотири групи', text: 'SELECT читає. INSERT, UPDATE і DELETE змінюють рядки. CREATE й ALTER змінюють структуру. GRANT дає права, COMMIT і ROLLBACK керують транзакцією.', tables: [],
          code: "CREATE TABLE shifts (name TEXT);       -- структура\nINSERT INTO shifts VALUES ('Early');   -- рядки\nSELECT * FROM shifts;                  -- читання",
          tryIt: 'Додай другий INSERT зі зміною Late.', mistake: 'Крапка з комою розділяє команди. Без неї база читає їх як одну.',
        },
        {
          title: 'COUNT(*) рахує рядки', text: 'Перша перевірка після завантаження даних: чи прийшло стільки рядків, скільки було у файлі.', tables: ['production'],
          code: 'SELECT COUNT(*) AS n\nFROM production;',
          tryIt: 'Постав scrap замість зірочки й порівняй число.', mistake: 'COUNT(scrap) рахує лише заповнені значення, тому число менше.',
        },
      ],
    },
  ],
  checks: [
    ['sql-01-a1', 'sql-01-a2', 'sql-01-a3', 'sql-01-a4', 'sql-01-a5', 'sql-01-a6'],
    ['sql-01-b1', 'sql-01-b2', 'sql-01-b3', 'sql-01-b4', 'sql-01-b5', 'sql-01-b6'],
  ],
  weak: { 'sql-01-a1': 1, 'sql-01-a2': 2, 'sql-01-a3': 2, 'sql-01-a4': 1, 'sql-01-a5': 2, 'sql-01-a6': 2, 'sql-01-b1': 1, 'sql-01-b2': 2, 'sql-01-b3': 2, 'sql-01-b4': 1, 'sql-01-b5': 2, 'sql-01-b6': 2 },
}
