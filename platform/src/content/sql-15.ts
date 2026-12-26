import type { Task, Topic } from './types'

const ORDERS = 'SELECT id, product, qty, status, due FROM work_orders ORDER BY id'
const PRICES = 'SELECT id, name, supplier, price FROM materials ORDER BY id'
const MACHINES = 'SELECT machine, line, status FROM machines ORDER BY machine'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-15-01', kind: 'choice', text: 'ШІ бачить лише те, що ти йому пишеш. З яким описом він найімовірніше напише правильний запит?',
    options: ['PostgreSQL, production: machine text, qty int. Рядок на верстат: machine, сума qty', 'Напиши правильний і швидкий запит про випуск верстатів, перевір його двічі', 'У мене є база заводу з випуском за березень, покажи суму по кожному верстату', 'Ти досвідчений аналітик. Порахуй випуск по верстатах у таблиці production'],
    explain: 'У першому описі є база, таблиця, стовпці й вигляд результату. В інших ШІ мусить вгадувати назви, і частину він вигадає.',
  },
  {
    id: 'sql-15-02', kind: 'code', title: 'Чужа база й вигаданий стовпець', tables: ['materials'], ordered: true,
    text: 'ШІ написав: SELECT TOP 3 name, quantity FROM materials ORDER BY quantity DESC; Запит не запускається в PostgreSQL. Виправ: три матеріали з найбільшим запасом, стовпці name і stock, від більшого запасу до меншого.',
    right: ['SELECT name, stock\nFROM materials\nORDER BY stock DESC\nLIMIT 3;', 'SELECT name, stock\nFROM materials\nORDER BY stock DESC\nFETCH FIRST 3 ROWS ONLY;'],
    wrong: ['SELECT TOP 3 name, quantity FROM materials ORDER BY quantity DESC;', 'SELECT name, quantity FROM materials ORDER BY quantity DESC LIMIT 3;', 'SELECT name, stock FROM materials ORDER BY stock LIMIT 3;', 'SELECT name, stock FROM materials LIMIT 3;'],
    hints: ['Тут дві помилки: TOP належить SQL Server, а стовпця quantity в таблиці немає.', 'Запас лежить у stock. Кількість рядків у PostgreSQL обмежує LIMIT наприкінці запиту.'],
    explain: 'ШІ не знав ні бази, ні назв стовпців, тому вгадав і те, і те. Після першого виправлення база показала б другу помилку.', tsql: 'SELECT TOP 3 name, stock\nFROM materials\nORDER BY stock DESC;',
    then: {
      kind: 'change', title: 'Тепер найменші запаси', text: 'Зміни запит: три матеріали з найменшим запасом, який більший за нуль, від меншого до більшого.',
      explain: 'Copper wire має запас 0. Без умови stock > 0 він стояв би першим.',
      right: ['SELECT name, stock\nFROM materials\nWHERE stock > 0\nORDER BY stock\nLIMIT 3;'], wrong: ['SELECT name, stock FROM materials ORDER BY stock LIMIT 3;', 'SELECT name, stock FROM materials WHERE stock > 0 ORDER BY stock DESC LIMIT 3;'],
    },
  },
  {
    id: 'sql-15-03', kind: 'fill', text: 'Дістань назви й типи стовпців, щоб додати їх до опису для ШІ. Самих даних запит не показує.',
    code: "SELECT column_name, [[data_type]]\nFROM information_schema.[[columns]]\nWHERE table_name = 'materials'\nORDER BY ordinal_position;",
    explain: 'information_schema.columns описує стовпці всіх таблиць. Такий список можна дати ШІ замість справжніх рядків.',
  },
  {
    id: 'sql-15-04', kind: 'bug', text: 'ШІ шукав прострочені замовлення. PostgreSQL відповів: function getdate() does not exist. У якому рядку синтаксис іншої бази?',
    code: 'SELECT id, product, due\nFROM work_orders\nWHERE due < GETDATE()\nORDER BY due;', lines: [3], proof: { tables: ['work_orders'], code: '' },
    explain: 'GETDATE() є в SQL Server. У PostgreSQL сьогоднішню дату дає CURRENT_DATE. Назва бази в описі прибирає таку помилку.',
  },
  {
    id: 'sql-15-05', kind: 'choice', text: 'ШІ має з’єднати production зі stops. Яке речення в описі найкраще вбереже від подвоєних сум?',
    options: ['У верстата буває кілька рядків в обох таблицях', 'Обидві таблиці мають стовпець machine', 'Дані за березень 2026, таблиці невеликі', 'Результат потрібен відсортованим за machine'],
    explain: 'Це опис grain: що означає один рядок. Якщо верстат повторюється з обох боків, JOIN множить рядки, і суми треба рахувати до з’єднання.',
  },
  {
    id: 'sql-15-06', kind: 'code', title: 'Суми виросли після JOIN', tables: ['production', 'stops'],
    text: 'ШІ написав: SELECT p.machine, SUM(p.qty) AS qty, SUM(s.minutes) AS minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine GROUP BY p.machine; Він працює, але суми завеликі. Виправ: для кожного верстата з production виведи machine, qty (весь випуск) і minutes (усі хвилини простою). Якщо хвилини не записані, лиши NULL.',
    right: ['WITH q AS (\n  SELECT machine, SUM(qty) AS qty\n  FROM production\n  GROUP BY machine\n), s AS (\n  SELECT machine, SUM(minutes) AS minutes\n  FROM stops\n  GROUP BY machine\n)\nSELECT q.machine, q.qty, s.minutes\nFROM q\nLEFT JOIN s ON s.machine = q.machine;', 'SELECT p.machine, SUM(p.qty) AS qty,\n       (SELECT SUM(s.minutes) FROM stops s WHERE s.machine = p.machine) AS minutes\nFROM production p\nGROUP BY p.machine;'],
    wrong: ['SELECT p.machine, SUM(p.qty) AS qty, SUM(s.minutes) AS minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine GROUP BY p.machine;', 'SELECT p.machine, SUM(DISTINCT p.qty) AS qty, SUM(DISTINCT s.minutes) AS minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine GROUP BY p.machine;', 'SELECT p.machine, SUM(p.qty) AS qty, SUM(s.minutes) AS minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine AND s.stopped_on = p.work_date GROUP BY p.machine;'],
    hints: ['Кожен випуск з’єднався з кожним простоєм того самого верстата. Порахуй суми до JOIN.', 'Один CTE: machine і SUM(qty) з production. Другий: machine і SUM(minutes) зі stops. Потім LEFT JOIN за machine.'],
    explain: 'Після групування в кожному CTE лишається один рядок на верстат, тож JOIN нічого не множить. DISTINCT не рятує: він викидає й справжні однакові значення.', tsql: 'same',
    then: {
      kind: 'line', quote: 'SUM(qty) AS qty', ask: 'Якою була qty для M1 у запиті ШІ?',
      options: ['Утричі більшою за справжню', 'Удвічі більшою за справжню', 'Правильною, помилка лише в minutes'], explain: 'У M1 три простої, тому кожен випуск порахувався тричі.',
      proof: "SELECT (SELECT SUM(p.qty) FROM production p LEFT JOIN stops s ON s.machine = p.machine WHERE p.machine = 'M1') = 3 * (SELECT SUM(qty) FROM production WHERE machine = 'M1')",
    },
  },
  {
    id: 'sql-15-07', kind: 'choice', text: 'Що з цього не можна вставляти в чат із ШІ, навіть щоб швидше знайти помилку?',
    options: ['Рядок підключення з паролем', 'Текст помилки від бази', 'Назви й типи стовпців вигаданої таблиці', 'Вигаданий приклад результату'],
    explain: 'Паролі й персональні дані не вставляють ніколи. Дані та структуру баз компанії лише тоді, коли компанія це дозволила. Для більшості питань досить вигаданого прикладу.',
  },
  {
    id: 'sql-15-08', kind: 'code', title: 'Середнє від відсотків', tables: ['production'],
    text: 'ШІ написав: SELECT machine, ROUND(AVG(scrap * 100.0 / qty), 2) AS scrap_pct FROM production GROUP BY machine; Він працює, але рахує середнє від денних відсотків. Виправ: machine і scrap_pct, тобто сума scrap у відсотках від суми qty, до 2 знаків. Дні, де scrap не вписано, не враховуй ні в scrap, ні в qty.',
    right: ['SELECT machine,\n       ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS scrap_pct\nFROM production\nWHERE scrap IS NOT NULL\nGROUP BY machine;', 'SELECT machine,\n       ROUND(SUM(scrap) * 100.0 / SUM(qty) FILTER (WHERE scrap IS NOT NULL), 2) AS scrap_pct\nFROM production\nGROUP BY machine;'],
    wrong: ['SELECT machine, ROUND(AVG(scrap * 100.0 / qty), 2) AS scrap_pct FROM production GROUP BY machine;', 'SELECT machine, ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS scrap_pct FROM production GROUP BY machine;', 'SELECT machine, SUM(scrap) * 100 / SUM(qty) AS scrap_pct FROM production WHERE scrap IS NOT NULL GROUP BY machine;'],
    hints: ['Спершу додай scrap і qty окремо, а поділи вже суми.', 'SUM(scrap) * 100.0 / SUM(qty), а рядки з порожнім scrap прибери у WHERE.'],
    explain: 'День із випуском 300 і день із випуском 500 мають різну вагу. Середнє від відсотків цього не бачить, а ділення сум бачить.', tsql: 'SELECT machine,\n       CAST(SUM(scrap) * 100.0 / SUM(qty) AS DECIMAL(5, 2)) AS scrap_pct\nFROM production\nWHERE scrap IS NOT NULL\nGROUP BY machine;',
    then: {
      kind: 'change', title: 'Одне число для заводу', text: 'Зміни запит: один рядок зі стовпцем scrap_pct для всіх верстатів разом, за тим самим правилом.',
      explain: 'Без GROUP BY суми беруться з усієї таблиці. Середнє від трьох відсотків верстатів дало б інше число.',
      right: ['SELECT ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS scrap_pct\nFROM production\nWHERE scrap IS NOT NULL;'], wrong: ['SELECT ROUND(AVG(scrap * 100.0 / qty), 2) AS scrap_pct FROM production;', 'SELECT ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS scrap_pct FROM production;'],
    },
  },
  // ---- заняття 2
  {
    id: 'sql-15-09', kind: 'code', title: 'Порожньо без помилки', tables: ['operators', 'shifts'],
    text: 'ШІ написав: SELECT id, name FROM operators WHERE id NOT IN (SELECT operator_id FROM shifts); Він працює, але не повертає жодного рядка. Виправ: id і name операторів, які не мають жодної зміни в shifts.',
    right: ['SELECT id, name\nFROM operators o\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM shifts s\n  WHERE s.operator_id = o.id\n);', 'SELECT id, name\nFROM operators\nWHERE id NOT IN (SELECT operator_id FROM shifts WHERE operator_id IS NOT NULL);', 'SELECT o.id, o.name\nFROM operators o\nLEFT JOIN shifts s ON s.operator_id = o.id\nWHERE s.id IS NULL;'],
    wrong: ['SELECT id, name FROM operators WHERE id NOT IN (SELECT operator_id FROM shifts);', 'SELECT id, name FROM operators WHERE id IN (SELECT operator_id FROM shifts);', 'SELECT o.id, o.name FROM operators o JOIN shifts s ON s.operator_id <> o.id;'],
    hints: ['Подивись, чи є в shifts порожній operator_id.', 'NOT EXISTS із підзапитом WHERE s.operator_id = o.id не боїться NULL.'],
    explain: 'В одній зміні operator_id порожній. NOT IN порівнює з ним, отримує «невідомо» і не пропускає нікого.', tsql: 'same',
    then: {
      kind: 'line', quote: 'NOT EXISTS', ask: 'Що дає умова 5 NOT IN (1, NULL)?',
      options: ['NULL, тому рядок не потрапить у результат', 'TRUE, бо числа 5 у списку немає', 'Помилку, бо у списку є NULL'], explain: 'База не знає, чи порожнє значення не дорівнює 5, тому не може відповісти «так».',
      proof: 'SELECT (5 NOT IN (1, NULL)) IS NULL',
    },
  },
  {
    id: 'sql-15-10', kind: 'order', text: 'Розстав кроки перевірки запиту від ШІ. Почни з читання самого запиту.',
    items: ['Прочитати запит: таблиці, JOIN, умови', 'Створити малу таблицю з вигаданими рядками', 'Порахувати відповідь для неї вручну', 'Запустити запит і порівняти з ручною відповіддю', 'Запустити на справжніх даних і звірити загальну суму'],
    explain: 'Відповідь рахують до запуску. Інакше легко повірити першому числу, яке покаже база.',
  },
  {
    id: 'sql-15-11', kind: 'choice', text: 'Запит з’єднує випуск із простоями й додає qty. Які тестові рядки покажуть, що JOIN подвоює суму?',
    options: ['Один верстат: один випуск, два простої', 'Один верстат: один випуск, один простій', 'Два верстати: у кожного по одному випуску й простою', 'Один верстат: два випуски, один простій'],
    explain: 'qty повторюється стільки разів, скільки є простоїв. Коли простій один, помилка нічого не змінює, і тест її не покаже.',
  },
  {
    id: 'sql-15-12', kind: 'code', title: 'Останній день березня', tables: ['repairs'],
    text: "ШІ написав: SELECT id, machine, started_at FROM repairs WHERE started_at BETWEEN '2026-03-01' AND '2026-03-31'; Він працює, але одного ремонту бракує. Виправ: id, machine і started_at усіх ремонтів, які почалися в березні 2026.",
    right: ["SELECT id, machine, started_at\nFROM repairs\nWHERE started_at >= '2026-03-01'\n  AND started_at < '2026-04-01';", "SELECT id, machine, started_at\nFROM repairs\nWHERE started_at::date BETWEEN '2026-03-01' AND '2026-03-31';"],
    wrong: ["SELECT id, machine, started_at FROM repairs WHERE started_at BETWEEN '2026-03-01' AND '2026-03-31';", "SELECT id, machine, started_at FROM repairs WHERE ended_at >= '2026-03-01' AND ended_at < '2026-04-01';", "SELECT id, machine, started_at FROM repairs WHERE started_at >= '2026-03-01' AND started_at < '2026-03-31';"],
    hints: ['started_at має час. Дата 2026-03-31 без часу означає північ на початку дня.', 'Початок березня включи через >=, початок квітня не включай через <.'],
    explain: 'Ремонт 6 почався 31 березня о 10:00, тобто після півночі. Умова < 2026-04-01 бере весь останній день.', tsql: "SELECT id, machine, started_at\nFROM repairs\nWHERE started_at >= '2026-03-01'\n  AND started_at < '2026-04-01';",
    then: {
      kind: 'change', title: 'Лише 31 березня', text: 'Зміни запит: ті самі стовпці, але лише ремонти, які почалися 31 березня 2026 у будь-який час.',
      explain: 'Умова started_at = 2026-03-31 знайшла б лише ремонт, який почався рівно опівночі.',
      right: ["SELECT id, machine, started_at\nFROM repairs\nWHERE started_at >= '2026-03-31'\n  AND started_at < '2026-04-01';", "SELECT id, machine, started_at\nFROM repairs\nWHERE started_at::date = '2026-03-31';"], wrong: ["SELECT id, machine, started_at FROM repairs WHERE started_at = '2026-03-31';"],
    },
  },
  {
    id: 'sql-15-13', kind: 'bug', text: 'Потрібні всі верстати з machines і кількість їхніх простоїв, довших за 10 хвилин, навіть якщо це 0. Запит від ШІ працює, але M3, M4 і M5 зникли. Який рядок винен?',
    code: 'SELECT m.machine, COUNT(s.id) AS stops\nFROM machines m\nLEFT JOIN stops s ON s.machine = m.machine\nWHERE s.minutes > 10\nGROUP BY m.machine;', lines: [4],
    explain: 'Для верстата без таких простоїв s.minutes порожнє, і WHERE викидає рядок. Умову треба перенести в ON.',
  },
  {
    id: 'sql-15-14', kind: 'choice', text: 'ШІ дав UPDATE для таблиці, з якою працюють інші. Як запустити його найбезпечніше?',
    options: ['Перевірити умову через SELECT, потім BEGIN, UPDATE, перегляд і COMMIT', 'Запустити UPDATE і подивитися, чи не буде помилки', 'Попросити ШІ підтвердити, що запит правильний, і запустити', 'Запустити UPDATE двічі й порівняти кількість змінених рядків'],
    explain: 'Відсутність помилки не означає, що змінилися правильні рядки. До COMMIT усе ще можна скасувати через ROLLBACK.',
  },
  {
    id: 'sql-15-15', kind: 'code', title: 'Ціна зросла в усіх', tables: ['materials'], probe: PRICES,
    text: 'Постачальник Nord підняв ціни на 10%. ШІ написав: UPDATE materials SET price = price * 1.1; Він працює, але змінює зайве. Виправ: онови price лише для матеріалів Nord.',
    right: ["UPDATE materials\nSET price = price * 1.1\nWHERE supplier = 'Nord';", "UPDATE materials\nSET price = price + price * 0.1\nWHERE supplier = 'Nord';"],
    wrong: ['UPDATE materials SET price = price * 1.1;', "UPDATE materials SET price = price * 1.1 WHERE name = 'Nord';", "UPDATE materials SET price = price * 0.1 WHERE supplier = 'Nord';", "UPDATE materials SET price = price + 10 WHERE supplier = 'Nord';"],
    hints: ['Які рядки зачепить UPDATE без умови?', 'Додай WHERE зі стовпцем supplier.'],
    explain: 'Без WHERE база змінює кожен рядок і не попереджає про це. Синтаксис правильний, тому помилки немає.', tsql: 'same',
    then: {
      kind: 'line', quote: 'WHERE', ask: 'Скільки рядків змінив би запит ШІ?',
      options: ['7, тобто всі', '3, тобто лише Nord', '5, тобто всі з постачальником'], explain: 'Умови немає, тому змінюються й матеріали Fixo, і матеріали без постачальника.',
      proof: 'WITH u AS (UPDATE materials SET price = price * 1.1 RETURNING id) SELECT count(*) = 7 FROM u',
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-15-a1', kind: 'code', title: 'Тривалість ремонтів', tables: ['repairs'],
    text: 'ШІ написав: SELECT id, DATEDIFF(minute, started_at, ended_at) AS minutes FROM repairs WHERE ended_at IS NOT NULL; У PostgreSQL він не запускається. Виправ: id і minutes, повна тривалість у хвилинах, лише для закінчених ремонтів.',
    right: ['SELECT id,\n       EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes\nFROM repairs\nWHERE ended_at IS NOT NULL;', "SELECT id, (EXTRACT(EPOCH FROM ended_at) - EXTRACT(EPOCH FROM started_at)) / 60 AS minutes FROM repairs WHERE ended_at IS NOT NULL;"],
    wrong: ['SELECT id, DATEDIFF(minute, started_at, ended_at) AS minutes FROM repairs WHERE ended_at IS NOT NULL;', 'SELECT id, EXTRACT(MINUTE FROM ended_at - started_at) AS minutes FROM repairs WHERE ended_at IS NOT NULL;', 'SELECT id, ended_at - started_at AS minutes FROM repairs WHERE ended_at IS NOT NULL;', 'SELECT id, EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes FROM repairs;'],
    explain: 'DATEDIFF є в SQL Server. EPOCH дає всю тривалість у секундах, а MINUTE лише хвилини понад цілі години.', tsql: 'SELECT id, DATEDIFF(minute, started_at, ended_at) AS minutes\nFROM repairs\nWHERE ended_at IS NOT NULL;',
  },
  {
    id: 'sql-15-a2', kind: 'code', title: 'Випуск і години', tables: ['production', 'shifts'],
    text: 'ШІ написав: SELECT p.machine, SUM(p.qty) AS qty, SUM(s.hours) AS hours FROM production p JOIN shifts s ON s.machine = p.machine GROUP BY p.machine; Він працює, але числа завеликі. Виправ: для кожного верстата з production виведи machine, qty (весь випуск) і hours (усі години з shifts).',
    right: ['WITH q AS (\n  SELECT machine, SUM(qty) AS qty\n  FROM production\n  GROUP BY machine\n), h AS (\n  SELECT machine, SUM(hours) AS hours\n  FROM shifts\n  GROUP BY machine\n)\nSELECT q.machine, q.qty, h.hours\nFROM q\nLEFT JOIN h ON h.machine = q.machine;', 'SELECT p.machine, SUM(p.qty) AS qty, (SELECT SUM(s.hours) FROM shifts s WHERE s.machine = p.machine) AS hours FROM production p GROUP BY p.machine;'],
    wrong: ['SELECT p.machine, SUM(p.qty) AS qty, SUM(s.hours) AS hours FROM production p JOIN shifts s ON s.machine = p.machine GROUP BY p.machine;', 'SELECT p.machine, SUM(DISTINCT p.qty) AS qty, SUM(DISTINCT s.hours) AS hours FROM production p JOIN shifts s ON s.machine = p.machine GROUP BY p.machine;', 'WITH h AS (SELECT machine, SUM(hours) AS hours FROM shifts GROUP BY machine) SELECT p.machine, SUM(p.qty) AS qty, SUM(h.hours) AS hours FROM production p JOIN h ON h.machine = p.machine GROUP BY p.machine;'],
    explain: 'І випусків, і змін у верстата кілька. Обидві суми рахують окремо, а з’єднують уже по одному рядку на верстат.', tsql: 'same',
  },
  {
    id: 'sql-15-a3', kind: 'code', title: 'Події січня по верстатах', tables: ['events'],
    text: "ШІ написав: SELECT machine, COUNT(*) AS n FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-01-31' GROUP BY machine; Він працює, але один верстат зник. Виправ: machine і n, кількість подій за весь січень 2026, для верстатів, які мали такі події.",
    right: ["SELECT machine, COUNT(*) AS n\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at < '2026-02-01'\nGROUP BY machine;", "SELECT machine, COUNT(*) AS n FROM events WHERE logged_at::date BETWEEN '2026-01-01' AND '2026-01-31' GROUP BY machine;"],
    wrong: ["SELECT machine, COUNT(*) AS n FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-01-31' GROUP BY machine;", "SELECT machine, COUNT(*) AS n FROM events WHERE logged_at BETWEEN '2026-01-01' AND '2026-02-01' GROUP BY machine;", "SELECT machine, COUNT(*) AS n FROM events WHERE logged_at > '2026-01-01' AND logged_at < '2026-02-01' GROUP BY machine;"],
    explain: 'Єдина січнева подія M3 сталася 31 січня о 18:20. BETWEEN зупинився опівночі на початку цього дня.', tsql: "SELECT machine, COUNT(*) AS n\nFROM events\nWHERE logged_at >= '2026-01-01'\n  AND logged_at < '2026-02-01'\nGROUP BY machine;",
  },
  {
    id: 'sql-15-a4', kind: 'choice', title: 'Приклад рядків для ШІ', text: 'ШІ просить показати кілька рядків із таблиці клієнтів. Дозволу від компанії немає. Що можна вставити?',
    options: ['Вигадані рядки з вигаданими назвами', 'Справжні рядки без прізвищ', 'Три справжні рядки, якщо потім видалити чат', 'Справжні рядки, але лише email і телефон'],
    explain: 'Email, телефон чи адреса теж вказують на людину. Після надсилання дані вже в чужій системі, і видалення чату цього не змінює.',
  },
  {
    id: 'sql-15-a5', kind: 'code', title: 'Зайві замовлення на паузі', tables: ['work_orders'], probe: ORDERS,
    text: "Треба поставити на паузу відкриті замовлення (status open), у яких due раніше за 2026-03-10. ШІ написав: UPDATE work_orders SET status = 'paused' WHERE due < '2026-03-10'; Він працює, але змінює й готові замовлення. Виправ запит.",
    right: ["UPDATE work_orders\nSET status = 'paused'\nWHERE due < '2026-03-10'\n  AND status = 'open';"],
    wrong: ["UPDATE work_orders SET status = 'paused' WHERE due < '2026-03-10';", "UPDATE work_orders SET status = 'paused' WHERE status = 'open';", "UPDATE work_orders SET status = 'paused' WHERE due < '2026-03-10' OR status = 'open';"],
    explain: 'Замовлення 101 і 105 уже готові. SELECT з тією самою умовою показав би їх ще до зміни.', tsql: 'same',
  },
  {
    id: 'sql-15-a6', kind: 'bug', title: 'Хто нікому не начальник', text: 'Потрібні оператори, які нікому не є начальником. Запит від ШІ працює, але нічого не повертає. Де помилка?',
    code: 'SELECT id, name\nFROM operators\nWHERE id NOT IN (SELECT boss_id FROM operators)\nORDER BY id;', lines: [3],
    explain: 'В Olena boss_id порожній. Через цей NULL умова NOT IN не дає «так» жодному рядку. Допоможе NOT EXISTS.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-15-b1', kind: 'code', title: 'Підпис матеріалу', tables: ['materials'],
    text: "ШІ написав: SELECT id, name + ' (' + unit + ')' AS label, ISNULL(supplier, 'невідомо') AS supplier FROM materials; У PostgreSQL він не запускається. Виправ: id, label (наприклад, Paint (l)) і supplier, де замість порожнього стоїть невідомо.",
    right: ["SELECT id,\n       name || ' (' || unit || ')' AS label,\n       COALESCE(supplier, 'невідомо') AS supplier\nFROM materials;", "SELECT id, CONCAT(name, ' (', unit, ')') AS label, COALESCE(supplier, 'невідомо') AS supplier FROM materials;"],
    wrong: ["SELECT id, name + ' (' + unit + ')' AS label, ISNULL(supplier, 'невідомо') AS supplier FROM materials;", "SELECT id, name || ' (' || unit || ')' AS label, NULLIF(supplier, 'невідомо') AS supplier FROM materials;", "SELECT id, name || '(' || unit || ')' AS label, COALESCE(supplier, 'невідомо') AS supplier FROM materials;"],
    explain: 'Плюс для тексту й ISNULL належать SQL Server. У PostgreSQL текст з’єднує ||, а порожнє замінює COALESCE.', tsql: "SELECT id,\n       CONCAT(name, ' (', unit, ')') AS label,\n       COALESCE(supplier, N'невідомо') AS supplier\nFROM materials;",
  },
  {
    id: 'sql-15-b2', kind: 'code', title: 'Ремонти й простої', tables: ['repairs', 'stops'],
    text: 'ШІ написав: SELECT r.machine, SUM(r.cost) AS cost, SUM(s.minutes) AS minutes FROM repairs r JOIN stops s ON s.machine = r.machine GROUP BY r.machine; Він працює, але суми завеликі. Виправ: для кожного верстата з repairs виведи machine, cost (усі витрати) і minutes (усі хвилини зі stops). Якщо хвилини не записані, лиши NULL.',
    right: ['WITH r AS (\n  SELECT machine, SUM(cost) AS cost\n  FROM repairs\n  GROUP BY machine\n), s AS (\n  SELECT machine, SUM(minutes) AS minutes\n  FROM stops\n  GROUP BY machine\n)\nSELECT r.machine, r.cost, s.minutes\nFROM r\nLEFT JOIN s ON s.machine = r.machine;', 'SELECT r.machine, SUM(r.cost) AS cost, (SELECT SUM(s.minutes) FROM stops s WHERE s.machine = r.machine) AS minutes FROM repairs r GROUP BY r.machine;'],
    wrong: ['SELECT r.machine, SUM(r.cost) AS cost, SUM(s.minutes) AS minutes FROM repairs r JOIN stops s ON s.machine = r.machine GROUP BY r.machine;', 'SELECT r.machine, SUM(DISTINCT r.cost) AS cost, SUM(DISTINCT s.minutes) AS minutes FROM repairs r JOIN stops s ON s.machine = r.machine GROUP BY r.machine;', 'WITH s AS (SELECT machine, SUM(minutes) AS minutes FROM stops GROUP BY machine) SELECT r.machine, SUM(r.cost) AS cost, SUM(s.minutes) AS minutes FROM repairs r JOIN s ON s.machine = r.machine GROUP BY r.machine;'],
    explain: 'Кожен ремонт з’єднався з кожним простоєм. Якщо згрупувати лише один бік, другий усе одно повториться.', tsql: 'same',
  },
  {
    id: 'sql-15-b3', kind: 'code', title: 'Події грудня', tables: ['events'],
    text: "ШІ написав: SELECT id, machine, logged_at FROM events WHERE logged_at BETWEEN '2025-12-01' AND '2025-12-31'; Він працює, але результат порожній, хоча подія була. Виправ: id, machine і logged_at усіх подій за грудень 2025.",
    right: ["SELECT id, machine, logged_at\nFROM events\nWHERE logged_at >= '2025-12-01'\n  AND logged_at < '2026-01-01';", "SELECT id, machine, logged_at FROM events WHERE logged_at::date BETWEEN '2025-12-01' AND '2025-12-31';"],
    wrong: ["SELECT id, machine, logged_at FROM events WHERE logged_at BETWEEN '2025-12-01' AND '2025-12-31';", "SELECT id, machine, logged_at FROM events WHERE logged_at BETWEEN '2025-12-01' AND '2026-01-01';", "SELECT id, machine, logged_at FROM events WHERE logged_at <= '2026-01-01';"],
    explain: 'Подія сталася 31 грудня о 23:50. Межа < 2026-01-01 бере її, але не бере подію рівно опівночі 1 січня.', tsql: "SELECT id, machine, logged_at\nFROM events\nWHERE logged_at >= '2025-12-01'\n  AND logged_at < '2026-01-01';",
  },
  {
    id: 'sql-15-b4', kind: 'choice', title: 'Помилка підключення', text: 'Програма не підключається до бази. Що можна надіслати ШІ, щоб він допоміг?',
    options: ['Текст помилки, з якого прибрано адресу, логін і пароль', 'Увесь файл налаштувань, щоб ШІ бачив повну картину', 'Рядок підключення, якщо пароль у ньому тимчасовий', 'Логін і пароль окремими повідомленнями'],
    explain: 'Для поради досить тексту помилки. Тимчасовий пароль теж відкриває базу, поки його не змінили.',
  },
  {
    id: 'sql-15-b5', kind: 'code', title: 'Верстат повернувся з ремонту', tables: ['machines'], probe: MACHINES,
    text: "Верстат M3 відремонтували, його status має стати active. ШІ написав: UPDATE machines SET status = 'active' WHERE status <> 'active'; Він працює, але вмикає ще один верстат. Виправ запит.",
    right: ["UPDATE machines\nSET status = 'active'\nWHERE machine = 'M3';", "UPDATE machines SET status = 'active' WHERE status = 'repair';"],
    wrong: ["UPDATE machines SET status = 'active' WHERE status <> 'active';", "UPDATE machines SET status = 'active';", "UPDATE machines SET status = 'active' WHERE line = 'L3';"],
    explain: 'M5 має status off, і умова <> active зачепила і його. Умова має називати саме той рядок, який треба змінити.', tsql: 'same',
  },
  {
    id: 'sql-15-b6', kind: 'bug', title: 'Деталі без складників', text: 'Потрібні деталі, у які нічого не входить: їхнього id немає серед parent_id. Запит від ШІ працює, але результат порожній. Де помилка?',
    code: 'SELECT id, name\nFROM parts\nWHERE id NOT IN (SELECT parent_id FROM parts)\nORDER BY id;', lines: [3],
    explain: 'У Door parent_id порожній, і через цей NULL умова нікого не пропускає. Допоможе NOT EXISTS або WHERE parent_id IS NOT NULL у підзапиті.',
  },
]

export const gaps: Record<string, string[][]> = {
  'sql-15-03': [['column_type', 'tables'], ['type', 'fields']],
}

export const topic: Topic = {
  id: 'sql-15', name: 'AI і SQL', sub: 'Отримати від ШІ запит і не повірити йому на слово.', video: '22:24:25',
  can: ['описати ШІ таблиці й потрібний результат', 'знайти в чужому запиті подвоєні суми й загублені рядки', 'перевірити запит на малій таблиці'],
  atWork: 'ШІ пише запит за секунди, але за число у звіті відповідаєш ти.',
  lessons: [
    {
      id: 'sql-15-1', title: 'Що сказати ШІ про твої таблиці', file: '15_ai_context.sql', video: '22:24:25',
      tasks: ['sql-15-01', 'sql-15-02', 'sql-15-03', 'sql-15-04', 'sql-15-05', 'sql-15-06', 'sql-15-07', 'sql-15-08'],
      theory: [
        {
          title: 'П’ять речей в описі', text: 'Назви базу, таблицю, стовпці з типами, що означає один рядок, і який результат потрібен. Опис зручно лишити коментарем над запитом.', tables: ['production'],
          code: '-- База: PostgreSQL. Таблиця: production.\n-- machine text, work_date date, qty int, scrap int (буває NULL)\n-- Один рядок: випуск верстата за день.\n-- Результат: рядок на верстат, стовпці machine, qty (сума).\nSELECT machine, SUM(qty) AS qty\nFROM production\nGROUP BY machine;',
          tryIt: 'Зміни опис: рядок на день замість верстата. Потім виправ запит під нього.', mistake: 'Якщо не назвати стовпців, ШІ вигадає схожі назви, і запит не запуститься.',
        },
        {
          title: 'Grain: що означає один рядок', text: 'Перед JOIN порахуй, скільки рядків припадає на ключ. Якщо багато з обох боків, рядки множаться.', tables: ['production', 'stops'],
          code: "SELECT 'production' AS table_name, machine, COUNT(*) AS n\nFROM production\nGROUP BY machine\nUNION ALL\nSELECT 'stops', machine, COUNT(*)\nFROM stops\nGROUP BY machine\nORDER BY machine, table_name;",
          tryIt: 'Помнож два числа для M1: стільки рядків дасть JOIN за machine.', mistake: 'Подвоєна сума не дає помилки. Її видно лише тоді, коли порівняти з сумою без JOIN.',
        },
        {
          title: 'Структура замість даних', text: 'ШІ потрібні назви й типи, а не справжні рядки. Паролі та персональні дані не вставляй ніколи, дані компанії лише з її дозволу.', tables: ['materials'],
          code: "SELECT column_name, data_type\nFROM information_schema.columns\nWHERE table_name = 'materials'\nORDER BY ordinal_position;",
          tryIt: 'Додай у SELECT стовпець is_nullable.', mistake: 'Прибрати прізвища недостатньо: email, телефон чи номер працівника теж вказують на людину.',
        },
      ],
    },
    {
      id: 'sql-15-2', title: 'Перевірити запит від ШІ', file: '15_ai_check.sql', video: '22:24:25',
      tasks: ['s219', 'sql-15-10', 'sql-15-11', 'sql-15-09', 'sql-15-13', 'sql-15-12', 'sql-15-14', 'sql-15-15'],
      theory: [
        {
          title: 'Мала таблиця з відомою відповіддю', text: 'Вигадай два або три рядки, порахуй відповідь вручну й лише потім запускай запит. Тут випуск 30, а запит показує 60.', tables: [],
          code: "WITH production(machine, qty) AS (\n  VALUES ('A', 10), ('A', 20)\n), stops(machine, minutes) AS (\n  VALUES ('A', 5), ('A', 7)\n)\nSELECT p.machine, SUM(p.qty) AS qty\nFROM production p\nJOIN stops s ON s.machine = p.machine\nGROUP BY p.machine;",
          tryIt: 'Прибери другий простій: сума стане правильною, і помилки вже не видно.', mistake: 'Тест, де всього по одному, не показує ні подвоєння, ні загублених рядків.',
        },
        {
          title: 'Порівняй кількість рядків', text: 'Порахуй рядки до і після JOIN. Різниця покаже, чи щось зникло або подвоїлося.', tables: ['shifts', 'operators'],
          code: 'SELECT\n  (SELECT COUNT(*) FROM shifts) AS before_join,\n  (SELECT COUNT(*)\n   FROM shifts s\n   JOIN operators o ON o.id = s.operator_id) AS after_join;',
          tryIt: 'Заміни JOIN на LEFT JOIN: числа збіжаться.', mistake: 'Рядки з NULL або невідомим кодом зникають мовчки, і сума стає меншою.',
        },
        {
          title: 'Зміни спершу пробуй у транзакції', text: 'BEGIN, UPDATE з RETURNING, ROLLBACK: видно, які рядки зміняться, а таблиця лишається як була.', tables: ['materials'],
          code: "BEGIN;\nUPDATE materials\nSET price = price * 1.1\nWHERE supplier = 'Nord'\nRETURNING name, supplier, price;\nROLLBACK;",
          tryIt: 'Прибери WHERE й подивись, скільки рядків покаже RETURNING.', mistake: 'Запит без помилки ще не правильний: UPDATE без WHERE теж виконується успішно.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-15-${s}${n}`)),
  weak: {
    'sql-15-a1': 1, 'sql-15-a2': 1, 'sql-15-a3': 2, 'sql-15-a4': 1, 'sql-15-a5': 2, 'sql-15-a6': 2,
    'sql-15-b1': 1, 'sql-15-b2': 1, 'sql-15-b3': 2, 'sql-15-b4': 1, 'sql-15-b5': 2, 'sql-15-b6': 2,
  },
}
