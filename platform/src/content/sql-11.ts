import type { Task, Topic } from './types'

const LAST_ORDER = `SELECT order_id, customer_id, order_date
FROM (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY customer_id
    ORDER BY order_date DESC) AS rn
  FROM orders
) t
WHERE rn = 1;`

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-11-01', kind: 'choice', text: 'У таблиці orders 6 рядків. Скільки рядків поверне цей запит?',
    code: 'SELECT customer_id,\n       SUM(amount) OVER (PARTITION BY customer_id) AS total\nFROM orders;',
    options: ['6', '3', '1', '9'],
    proof: { tables: ['orders'], code: 'SELECT count(*) FROM (SELECT customer_id, SUM(amount) OVER (PARTITION BY customer_id) AS total FROM orders) t' },
    explain: 'Вікно додає стовпець, але не згортає рядки. GROUP BY customer_id повернув би 3.',
  },
  {
    id: 'sql-11-02', kind: 'code', title: 'Скільки замовлень у клієнта', tables: ['orders'],
    text: 'Виведи order_id, customer_id і orders_count: скільки всього замовлень у цього клієнта. Усі 6 рядків мають лишитися.',
    right: ['SELECT order_id, customer_id,\n       COUNT(*) OVER (PARTITION BY customer_id) AS orders_count\nFROM orders;'],
    wrong: [
      'SELECT order_id, customer_id, COUNT(*) OVER () AS orders_count FROM orders;',
      'SELECT customer_id, COUNT(*) AS orders_count FROM orders GROUP BY customer_id;',
      'SELECT order_id, customer_id, COUNT(*) OVER (PARTITION BY customer_id ORDER BY order_date) AS orders_count FROM orders;',
    ],
    hints: ['GROUP BY згорнув би рядки. Потрібна агрегатна функція з OVER.', 'Рахуй COUNT(*) окремо для кожного customer_id: PARTITION BY.'],
    explain: 'PARTITION BY customer_id рахує рядки в межах одного клієнта й лишає кожен рядок на місці.', tsql: 'same',
    then: {
      kind: 'line', quote: 'PARTITION BY', ask: 'Що зміниться, якщо прибрати PARTITION BY customer_id?',
      options: ['Кожен рядок отримає 6, кількість усіх замовлень', 'Лишиться по одному рядку на клієнта', 'Запит зупиниться з помилкою'],
      explain: 'Порожній OVER () бере всю таблицю як одне вікно. Рядки при цьому не зникають.',
      proof: `SELECT count(*) = 6 AND bool_and(n = 6) FROM (SELECT COUNT(*) OVER () AS n FROM orders) t`,
    },
  },
  {
    id: 'sql-11-03', kind: 'code', title: 'Частка замовлення в сумі клієнта', tables: ['orders'],
    text: 'Виведи order_id, customer_id і pct: скільки відсотків становить amount від суми всіх замовлень клієнта. Округли до одного знака.',
    right: ['SELECT order_id, customer_id,\n       ROUND(amount * 100.0 / SUM(amount) OVER (PARTITION BY customer_id), 1) AS pct\nFROM orders;'],
    wrong: [
      'SELECT order_id, customer_id, amount * 100 / SUM(amount) OVER (PARTITION BY customer_id) AS pct FROM orders;',
      'SELECT order_id, customer_id, ROUND(amount * 100.0 / SUM(amount) OVER (), 1) AS pct FROM orders;',
    ],
    hints: ['Суму клієнта дає SUM(amount) OVER (PARTITION BY customer_id). На неї треба поділити.', 'Помнож на 100.0, а не на 100: ціле на ціле дає ціле число.'],
    explain: 'Множник 100.0 робить ділення дробовим. Із 100 дробова частина зникла б.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер частка від усіх замовлень', text: 'Зміни свій запит: pct рахуй від суми всіх замовлень, а не одного клієнта. Стовпці ті самі.',
      explain: 'Порожній OVER () дає суму за всю таблицю, тож усі частки разом становлять близько 100.',
      right: ['SELECT order_id, customer_id,\n       ROUND(amount * 100.0 / SUM(amount) OVER (), 1) AS pct\nFROM orders;'],
      wrong: ['SELECT order_id, customer_id, amount * 100 / SUM(amount) OVER () AS pct FROM orders;'],
    },
  },
  {
    id: 'sql-11-04', kind: 'bug', text: 'Потрібні замовлення клієнтів, які разом витратили понад 100. Де помилка?',
    code: 'SELECT order_id, customer_id, amount\nFROM orders\nWHERE SUM(amount) OVER (PARTITION BY customer_id) > 100;',
    lines: [3], proof: { tables: ['orders'], code: '' },
    explain: 'WHERE виконується раніше за віконні функції. Порахуй суму в підзапиті, а відфільтруй ззовні.',
  },
  {
    id: 'sql-11-05', kind: 'code', title: 'Дорожчі за середнє свого клієнта', tables: ['orders'],
    text: 'Виведи order_id, customer_id і amount замовлень, які дорожчі за середнє замовлення того самого клієнта.',
    right: [
      'SELECT order_id, customer_id, amount\nFROM (\n  SELECT *, AVG(amount) OVER (PARTITION BY customer_id) AS avg_amount\n  FROM orders\n) t\nWHERE amount > avg_amount;',
      'SELECT order_id, customer_id, amount FROM orders o WHERE amount > (SELECT AVG(amount) FROM orders x WHERE x.customer_id = o.customer_id)',
    ],
    wrong: [
      'SELECT order_id, customer_id, amount FROM (SELECT *, AVG(amount) OVER () AS a FROM orders) t WHERE amount > a;',
      'SELECT order_id, customer_id, amount FROM (SELECT *, AVG(amount) OVER (PARTITION BY customer_id) AS a FROM orders) t WHERE amount >= a;',
    ],
    hints: ['Спершу порахуй середнє кожного клієнта поруч із рядком.', 'У WHERE віконну функцію писати не можна. Загорни запит у підзапит і порівнюй ззовні.'],
    explain: 'Вікно рахує середнє в підзапиті, а зовнішній WHERE уже бачить його як звичайний стовпець.', tsql: 'same',
    then: {
      kind: 'line', quote: 'amount >', ask: 'Що зміниться, якщо замість > написати >=?',
      options: ['Додадуться замовлення, які дорівнюють середньому свого клієнта', 'Нічого, бо сум, рівних середньому, тут немає', 'Лишиться лише найдорожче замовлення кожного клієнта'],
      explain: 'У клієнта 2 обидва замовлення по 80, а в клієнта 3 замовлення одне. Вони дорівнюють своєму середньому.',
      proof: `SELECT string_agg(order_id::text, ',' ORDER BY order_id) = '2,4,5' FROM (SELECT *, AVG(amount) OVER (PARTITION BY customer_id) AS a FROM orders) t WHERE amount = a`,
    },
  },
  // ---- заняття 2
  {
    id: 'sql-11-06', kind: 'choice', text: 'Два замовлення мають однакову дату. Що дасть для них цей вираз?',
    code: 'SUM(amount) OVER (ORDER BY order_date)',
    options: ['Однакову суму, до якої входять обидва', 'Різні суми: друга більша за першу', 'NULL для другого', 'Помилку через однакові дати'],
    explain: 'Без ROWS рамка працює за значенням дати: усі рядки з тією самою датою входять разом. ROWS додає їх по одному.',
  },
  {
    id: 'sql-11-07', kind: 'code', title: 'Наростаюча сума клієнта', tables: ['orders'],
    text: 'Виведи order_id, customer_id, order_date і running_total: скільки клієнт витратив від першого замовлення до цього включно.',
    right: ['SELECT order_id, customer_id, order_date,\n       SUM(amount) OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date) AS running_total\nFROM orders;'],
    wrong: [
      'SELECT order_id, customer_id, order_date, SUM(amount) OVER (ORDER BY order_date) AS running_total FROM orders;',
      'SELECT order_id, customer_id, order_date, SUM(amount) OVER (PARTITION BY customer_id) AS running_total FROM orders;',
    ],
    hints: ['ORDER BY всередині OVER перетворює суму на наростаючу.', 'Щоб для кожного клієнта рахунок починався з нуля, додай PARTITION BY customer_id.'],
    explain: 'PARTITION BY починає рахунок заново для кожного клієнта, ORDER BY додає замовлення за датою.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер сума всіх клієнтів разом', text: 'Зміни свій запит: running_total має рости за датою через усі замовлення, без поділу на клієнтів. Стовпці ті самі.',
      explain: 'Без PARTITION BY вікно одне на всю таблицю, а ORDER BY і далі робить суму наростаючою.',
      right: ['SELECT order_id, customer_id, order_date,\n       SUM(amount) OVER (\n         ORDER BY order_date) AS running_total\nFROM orders;'],
      wrong: ['SELECT order_id, customer_id, order_date, SUM(amount) OVER () AS running_total FROM orders;'],
    },
  },
  {
    id: 'sql-11-08', kind: 'code', title: 'Середнє за три дні', tables: ['daily'],
    text: 'Виведи order_date і avg_3: середній revenue за цей день і два попередні. Округли до одного знака. На початку днів менше, це нормально.',
    right: ['SELECT order_date,\n       ROUND(AVG(revenue) OVER (\n         ORDER BY order_date\n         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS avg_3\nFROM daily;'],
    wrong: [
      'SELECT order_date, ROUND(AVG(revenue) OVER (ORDER BY order_date ROWS BETWEEN 3 PRECEDING AND CURRENT ROW), 1) AS avg_3 FROM daily;',
      'SELECT order_date, ROUND(AVG(revenue) OVER (ORDER BY order_date), 1) AS avg_3 FROM daily;',
    ],
    hints: ['Рамку вікна задає ROWS BETWEEN … AND ….', 'Три рядки це поточний і два перед ним: 2 PRECEDING і CURRENT ROW.'],
    explain: 'Рамка рухається разом із рядком: два попередні й поточний.',
    tsql: 'SELECT order_date,\n       ROUND(AVG(revenue * 1.0) OVER (\n         ORDER BY order_date\n         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS avg_3\nFROM daily;',
    then: {
      kind: 'line', quote: 'PRECEDING', ask: 'Що порахує avg_3, якщо замість 2 PRECEDING написати 1 PRECEDING?',
      options: ['Середнє за два дні: попередній і цей', 'Середнє за три дні, як і було', 'Лише значення попереднього дня'],
      explain: 'Рамка завжди включає поточний рядок, тому 1 PRECEDING і CURRENT ROW разом дають два рядки.',
      proof: `SELECT max(n) = 2 FROM (SELECT COUNT(*) OVER (ORDER BY order_date ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS n FROM daily) t`,
    },
  },
  {
    id: 'sql-11-09', kind: 'code', title: 'Скільки заробили до цього дня', tables: ['daily'],
    text: 'Виведи order_date і before_today: суму revenue за всі попередні дні, без поточного. Для першого дня має бути NULL.',
    right: ['SELECT order_date,\n       SUM(revenue) OVER (\n         ORDER BY order_date\n         ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS before_today\nFROM daily;'],
    wrong: [
      'SELECT order_date, SUM(revenue) OVER (ORDER BY order_date) AS before_today FROM daily;',
      'SELECT order_date, SUM(revenue) OVER (ORDER BY order_date) - revenue AS before_today FROM daily;',
      'SELECT order_date, LAG(revenue) OVER (ORDER BY order_date) AS before_today FROM daily;',
    ],
    hints: ['Рамка може закінчуватися не на поточному рядку, а раніше.', 'Початок рамки UNBOUNDED PRECEDING, кінець 1 PRECEDING.'],
    explain: 'Для першого дня рамка порожня, тому SUM повертає NULL, а не 0.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер разом із цим днем', text: 'Зміни свій запит: замість before_today виведи with_today, суму за всі попередні дні й поточний.',
      explain: 'Рамка закінчується на CURRENT ROW, тому перший день має свою суму, а не NULL.',
      right: ['SELECT order_date,\n       SUM(revenue) OVER (\n         ORDER BY order_date\n         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS with_today\nFROM daily;', 'SELECT order_date, SUM(revenue) OVER (ORDER BY order_date) AS with_today FROM daily;'],
      wrong: ['SELECT order_date, SUM(revenue) OVER (ORDER BY order_date ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS with_today FROM daily;'],
    },
  },
  // ---- заняття 3
  {
    id: 'sql-11-10', kind: 'order', text: 'Склади запит: найбільше замовлення кожного клієнта.',
    items: ['SELECT order_id, customer_id, amount', 'FROM (', '  SELECT *, ROW_NUMBER() OVER (', '    PARTITION BY customer_id', '    ORDER BY amount DESC) AS rn', '  FROM orders', ') t', 'WHERE rn = 1;'],
    proof: { tables: ['orders'], code: '' },
    explain: 'Номер рахується всередині, а рядок із номером 1 вибирає зовнішній запит.',
  },
  {
    id: 'sql-11-11', kind: 'code', title: 'Останнє замовлення кожного клієнта', tables: ['orders'],
    text: 'Виведи order_id, customer_id і order_date. Один рядок на клієнта.',
    right: [LAST_ORDER, 'SELECT DISTINCT ON (customer_id) order_id, customer_id, order_date\nFROM orders\nORDER BY customer_id, order_date DESC;'],
    wrong: [LAST_ORDER.replace(' DESC', ''), 'SELECT MAX(order_id) AS order_id, customer_id, MIN(order_date) AS order_date FROM orders GROUP BY customer_id;', 'SELECT order_id, customer_id, order_date FROM orders;'],
    hints: ['Пронумеруй замовлення кожного клієнта: ROW_NUMBER() з PARTITION BY customer_id.', 'Номер 1 має отримати найновіше замовлення. Сортуй за датою від нової до старої.'],
    explain: 'DESC ставить найновіше замовлення першим, тому rn = 1 отримує саме воно.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер два останні замовлення', text: 'Зміни свій запит: до двох найновіших замовлень на клієнта. Стовпці ті самі.',
      explain: 'Номери вже є, змінюється лише умова: rn <= 2. DISTINCT ON так не вміє, він лишає рівно один рядок.',
      right: ['SELECT order_id, customer_id, order_date\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY customer_id\n    ORDER BY order_date DESC) AS rn\n  FROM orders\n) t\nWHERE rn <= 2;'],
      wrong: ['SELECT order_id, customer_id, order_date FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS rn FROM orders) t WHERE rn = 2;', 'SELECT order_id, customer_id, order_date FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn FROM orders) t WHERE rn <= 2;'],
    },
  },
  {
    id: 'sql-11-12', kind: 'code', title: 'Дві найвищі зарплати у відділі', tables: ['employees'],
    text: 'Виведи department, name і salary тих, чия зарплата перша або друга за розміром у своєму відділі. Однакові зарплати ділять одне місце.',
    right: ['SELECT department, name, salary\nFROM (\n  SELECT *, DENSE_RANK() OVER (\n    PARTITION BY department\n    ORDER BY salary DESC) AS place\n  FROM employees\n) t\nWHERE place <= 2;'],
    wrong: ['RANK()', 'ROW_NUMBER()'].map((f) => `SELECT department, name, salary FROM (SELECT *, ${f} OVER (PARTITION BY department ORDER BY salary DESC) AS place FROM employees) t WHERE place <= 2;`),
    hints: ['У відділі Data двоє мають по 5000. Після них друга зарплата це 4200.', 'RANK після двох перших місць дасть 3. Потрібна функція без пропусків.'],
    explain: 'DENSE_RANK не пропускає місця після однакових зарплат, тому третя людина має місце 2.', tsql: 'same',
    then: {
      kind: 'line', quote: 'DENSE_RANK', ask: 'Що зміниться, якщо замість DENSE_RANK написати ROW_NUMBER?',
      options: ['З відділу Data зникне Марія із зарплатою 4200', 'Нічого, бо умова та сама', 'З відділу Data зникне одна з двох зарплат 5000'],
      explain: 'ROW_NUMBER дасть двом зарплатам по 5000 номери 1 і 2, тож 4200 матиме номер 3.',
      proof: `SELECT bool_and(salary = 5000) AND count(*) = 2 FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS place FROM employees) t WHERE place <= 2 AND department = 'Data'`,
    },
  },
  // ---- заняття 4
  {
    id: 'sql-11-13', kind: 'code', title: 'Скільки днів до наступного замовлення', tables: ['orders'],
    text: 'Виведи order_id, customer_id і days_to_next: через скільки днів клієнт замовив знову. Якщо наступного немає, NULL.',
    right: ['SELECT order_id, customer_id,\n       LEAD(order_date) OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date) - order_date AS days_to_next\nFROM orders;'],
    wrong: [
      'SELECT order_id, customer_id, order_date - LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS days_to_next FROM orders;',
      'SELECT order_id, customer_id, LEAD(order_date) OVER (ORDER BY order_date) - order_date AS days_to_next FROM orders;',
    ],
    hints: ['Наступний рядок бере LEAD, попередній бере LAG.', 'У PostgreSQL різниця двох дат це число днів. Від наступної дати відніми поточну.'],
    explain: 'LEAD бере дату наступного замовлення того самого клієнта. Для останнього її немає, тому NULL.',
    tsql: 'SELECT order_id, customer_id,\n       DATEDIFF(day, order_date, LEAD(order_date) OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date)) AS days_to_next\nFROM orders;',
    then: {
      kind: 'change', title: 'Тепер дні від попереднього', text: 'Зміни свій запит: замість days_to_next виведи days_from_prev, скільки днів минуло від попереднього замовлення клієнта. Для першого NULL.',
      explain: 'LAG бере попередню дату. Тепер її віднімаємо від поточної, тому порядок у різниці змінився.',
      right: ['SELECT order_id, customer_id,\n       order_date - LAG(order_date) OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date) AS days_from_prev\nFROM orders;'],
      wrong: ['SELECT order_id, customer_id, LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) - order_date AS days_from_prev FROM orders;', 'SELECT order_id, customer_id, order_date - LAG(order_date) OVER (ORDER BY order_date) AS days_from_prev FROM orders;'],
    },
  },
  {
    id: 'sql-11-14', kind: 'code', title: 'Зміна до попереднього місяця', tables: ['monthly'],
    text: 'Виведи month, revenue і pct_change: на скільки відсотків revenue змінився порівняно з попереднім місяцем. Округли до одного знака. Якщо попередній місяць нульовий або його немає, NULL.',
    right: ['SELECT month, revenue,\n       ROUND((revenue - LAG(revenue) OVER (ORDER BY month)) * 100.0\n             / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 1) AS pct_change\nFROM monthly;'],
    wrong: [
      'SELECT month, revenue, ROUND((revenue - LAG(revenue) OVER (ORDER BY month)) * 100.0 / LAG(revenue) OVER (ORDER BY month), 1) AS pct_change FROM monthly;',
      'SELECT month, revenue, ROUND((revenue - LAG(revenue) OVER (ORDER BY month)) * 100.0 / NULLIF(revenue, 0), 1) AS pct_change FROM monthly;',
    ],
    hints: ['Попередній місяць дає LAG(revenue) OVER (ORDER BY month). Він потрібен двічі: у різниці й у дільнику.', 'У квітні revenue дорівнює 0. NULLIF(x, 0) перетворить його на NULL, і ділення не зламається.'],
    explain: 'Ділимо на попередній місяць, бо зміну рахують від нього. NULLIF захищає травень від ділення на нуль.', tsql: 'same',
    then: {
      kind: 'line', quote: 'NULLIF', ask: 'Для якого місяця тут потрібен NULLIF?',
      options: ['Для травня, бо у квітні revenue дорівнює 0', 'Для січня, бо попереднього місяця немає', 'Для квітня, бо його revenue дорівнює 0'],
      explain: 'Ділимо на попередній місяць. Для травня це квітень із нулем. Для січня LAG і так дає NULL, а квітень ділиться на березень.',
      proof: `SELECT string_agg(month::text, ',') = '2026-05-01' FROM (SELECT month, LAG(revenue) OVER (ORDER BY month) AS prev FROM monthly) t WHERE prev = 0`,
    },
  },
  {
    id: 'sql-11-15', kind: 'code', title: 'Перше замовлення поруч із кожним', tables: ['orders'],
    text: 'Виведи order_id, customer_id, amount і first_amount: суму найпершого за датою замовлення цього клієнта.',
    right: ['SELECT order_id, customer_id, amount,\n       FIRST_VALUE(amount) OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date) AS first_amount\nFROM orders;'],
    wrong: [
      'SELECT order_id, customer_id, amount, MIN(amount) OVER (PARTITION BY customer_id) AS first_amount FROM orders;',
      'SELECT order_id, customer_id, amount, FIRST_VALUE(amount) OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS first_amount FROM orders;',
    ],
    hints: ['Потрібне перше за датою, а не найменше.', 'FIRST_VALUE бере значення з першого рядка вікна. Який рядок перший, вирішує ORDER BY.'],
    explain: 'FIRST_VALUE бере суму з першого рядка вікна, а порядок у вікні задає order_date.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер різниця з першим', text: 'Зміни свій запит: замість first_amount виведи diff, на скільки amount більший за суму першого замовлення клієнта.',
      explain: 'Результат FIRST_VALUE можна одразу використати у виразі. Для першого замовлення різниця 0.',
      right: ['SELECT order_id, customer_id, amount,\n       amount - FIRST_VALUE(amount) OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date) AS diff\nFROM orders;'],
      wrong: ['SELECT order_id, customer_id, amount, amount - MIN(amount) OVER (PARTITION BY customer_id) AS diff FROM orders;', 'SELECT order_id, customer_id, amount, amount - LAG(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS diff FROM orders;'],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-11-a1', kind: 'code', title: 'Номер запису верстата', tables: ['production'],
    text: 'Виведи id, machine і n: яким за рахунком є цей запис для свого верстата, від найдавнішого work_date.',
    right: ['SELECT id, machine,\n       ROW_NUMBER() OVER (PARTITION BY machine ORDER BY work_date) AS n\nFROM production;'],
    wrong: ['SELECT id, machine, ROW_NUMBER() OVER (ORDER BY work_date) AS n FROM production;', 'SELECT id, machine, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY work_date DESC) AS n FROM production;'],
    explain: 'PARTITION BY починає номери заново для кожного верстата.', tsql: 'same',
  },
  {
    id: 'sql-11-a2', kind: 'code', title: 'Дані завантажили двічі', tables: ['raw_production'],
    text: 'За один день верстата має бути один запис, а в raw_production їх інколи кілька. Виведи id, machine, work_date і qty, лишивши запис із найновішим loaded_on.',
    right: ['SELECT id, machine, work_date, qty\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY machine, work_date\n    ORDER BY loaded_on DESC) AS rn\n  FROM raw_production\n) t\nWHERE rn = 1;'],
    wrong: [
      'SELECT id, machine, work_date, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine, work_date ORDER BY loaded_on) AS rn FROM raw_production) t WHERE rn = 1;',
      'SELECT id, machine, work_date, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY loaded_on DESC) AS rn FROM raw_production) t WHERE rn = 1;',
      'SELECT id, machine, work_date, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine, work_date ORDER BY id DESC) AS rn FROM raw_production) t WHERE rn = 1;',
      'SELECT DISTINCT id, machine, work_date, qty FROM raw_production;',
    ],
    explain: 'Ключ запису складається з двох стовпців: верстат і день. Нумеруємо за цим ключем, найновіший перший, і лишаємо rn = 1. Порожній qty теж лишається: дедуплікація не прибирає пропусків.', tsql: 'same',
  },
  {
    id: 'sql-11-a3', kind: 'code', title: 'Різниця з попереднім записом верстата', tables: ['production'],
    text: 'Виведи id, machine, qty і diff: qty мінус qty попереднього за work_date запису цього верстата. Для першого NULL.',
    right: ['SELECT id, machine, qty,\n       qty - LAG(qty) OVER (PARTITION BY machine ORDER BY work_date) AS diff\nFROM production;'],
    wrong: [
      'SELECT id, machine, qty, qty - LAG(qty) OVER (ORDER BY work_date, id) AS diff FROM production;',
      'SELECT id, machine, qty, qty - LAG(qty, 1, 0) OVER (PARTITION BY machine ORDER BY work_date) AS diff FROM production;',
    ],
    explain: 'Без PARTITION BY попереднім став би запис іншого верстата.', tsql: 'same',
  },
  {
    id: 'sql-11-a4', kind: 'choice', title: 'RANK чи DENSE_RANK', text: 'Двоє мають однакову найбільшу зарплату. Яка функція дасть наступній людині місце 2?',
    options: ['DENSE_RANK', 'RANK', 'ROW_NUMBER', 'CUME_DIST'],
    explain: 'RANK після двох перших місць дає 3, ROW_NUMBER теж 3. DENSE_RANK місця не пропускає.',
  },
  {
    id: 'sql-11-a5', kind: 'code', title: 'Наростаючі хвилини простоїв', tables: ['stops'],
    text: 'Виведи id і total_minutes: скільки хвилин простою накопичилося до цього запису включно. Рахуй за stopped_on, а в межах одного дня за id. Простій без minutes суму не змінює.',
    right: [
      'SELECT id,\n       SUM(minutes) OVER (ORDER BY stopped_on, id) AS total_minutes\nFROM stops;',
      'SELECT id, SUM(COALESCE(minutes, 0)) OVER (ORDER BY stopped_on, id ROWS UNBOUNDED PRECEDING) AS total_minutes FROM stops;',
    ],
    wrong: ['SELECT id, SUM(minutes) OVER (ORDER BY stopped_on) AS total_minutes FROM stops;', 'SELECT id, SUM(minutes) OVER (PARTITION BY stopped_on ORDER BY id) AS total_minutes FROM stops;',
      'SELECT id, SUM(minutes) OVER (ORDER BY stopped_on, id) AS total_minutes FROM stops WHERE minutes IS NOT NULL;'],
    explain: 'SUM сама пропускає NULL. Якщо сортувати лише за stopped_on, простої одного дня отримають однакову суму, а другий ключ робить порядок однозначним.', tsql: 'same',
  },
  {
    id: 'sql-11-a6', kind: 'choice', title: 'Що поверне запит', text: 'У стовпці v значення 10, 20, 30. Що поверне вираз для цих рядків?', code: 'LAG(v, 1, 0) OVER (ORDER BY v)',
    options: ['0, 10, 20', 'NULL, 10, 20', '20, 30, 0', '10, 20, 30'],
    proof: { code: `SELECT string_agg(x::text, ', ' ORDER BY v) FROM (SELECT v, LAG(v, 1, 0) OVER (ORDER BY v) AS x FROM (VALUES (10), (20), (30)) a(v)) t` },
    explain: 'LAG бере попередній рядок. Для першого його немає, тому працює третій аргумент: 0.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-11-b1', kind: 'code', title: 'Найдовші простої верстата', tables: ['stops'],
    text: 'Виведи id, machine і place: місце простою за minutes серед простоїв свого верстата, від найдовшого. Однакові ділять місце, а після них номер пропускається. Простої без minutes не показуй.',
    right: ['SELECT id, machine,\n       RANK() OVER (PARTITION BY machine ORDER BY minutes DESC) AS place\nFROM stops\nWHERE minutes IS NOT NULL;'],
    wrong: [
      'SELECT id, machine, DENSE_RANK() OVER (PARTITION BY machine ORDER BY minutes DESC) AS place FROM stops WHERE minutes IS NOT NULL;',
      'SELECT id, machine, RANK() OVER (ORDER BY minutes DESC) AS place FROM stops WHERE minutes IS NOT NULL;',
      'SELECT id, machine, RANK() OVER (PARTITION BY machine ORDER BY minutes DESC) AS place FROM stops;',
    ],
    explain: 'RANK дає 1, 1, 3. Пропуск прибираємо, бо PostgreSQL із DESC ставить NULL на перше місце.', tsql: 'same',
  },
  {
    id: 'sql-11-b2', kind: 'code', title: 'Найбільший випуск кожного верстата', tables: ['production'],
    text: 'Виведи id, machine і qty, один рядок на верстат. Якщо найбільший qty трапляється двічі, бери раніший запис.',
    right: ['SELECT id, machine, qty\nFROM (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY qty DESC, work_date) AS rn\n  FROM production\n) t\nWHERE rn = 1;'],
    wrong: [
      'SELECT id, machine, qty FROM (SELECT *, RANK() OVER (PARTITION BY machine ORDER BY qty DESC) AS rn FROM production) t WHERE rn = 1;',
      'SELECT id, machine, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY qty DESC, work_date DESC) AS rn FROM production) t WHERE rn = 1;',
    ],
    explain: 'Верстат M2 двічі випустив по 510. Другий ключ сортування вирішує, який запис перший.', tsql: 'same',
  },
  {
    id: 'sql-11-b3', kind: 'code', title: 'Випуск зріс', tables: ['production'],
    text: 'Виведи id, machine і qty тих записів, де qty більший, ніж у попередньому за work_date записі цього верстата.',
    right: ['SELECT id, machine, qty\nFROM (\n  SELECT *, LAG(qty) OVER (PARTITION BY machine ORDER BY work_date) AS prev\n  FROM production\n) t\nWHERE qty > prev;'],
    wrong: [
      'SELECT id, machine, qty FROM (SELECT *, LAG(qty) OVER (PARTITION BY machine ORDER BY work_date) AS prev FROM production) t WHERE qty >= prev;',
      'SELECT id, machine, qty FROM (SELECT *, LEAD(qty) OVER (PARTITION BY machine ORDER BY work_date) AS prev FROM production) t WHERE qty > prev;',
      'SELECT id, machine, qty FROM (SELECT *, LAG(qty) OVER (ORDER BY work_date, id) AS prev FROM production) t WHERE qty > prev;',
      'SELECT id, machine, qty FROM (SELECT *, LAG(qty, 1, 0) OVER (PARTITION BY machine ORDER BY work_date) AS prev FROM production) t WHERE qty > prev;',
    ],
    explain: 'Для першого запису верстата LAG повертає NULL, порівняння з NULL не істинне, тому цей рядок не потрапляє в результат.', tsql: 'same',
  },
  {
    id: 'sql-11-b4', kind: 'choice', title: 'Як ділить NTILE', text: 'У таблиці 7 рядків. По скільки рядків матимуть групи NTILE(3)?',
    options: ['3, 2, 2', '2, 2, 3', '3, 3, 1', 'Помилка: 7 не ділиться на 3'],
    proof: { code: `SELECT string_agg(n::text, ', ' ORDER BY g) FROM (SELECT g, count(*) n FROM (SELECT NTILE(3) OVER (ORDER BY v) g FROM generate_series(1, 7) v) a GROUP BY g) b` },
    explain: 'NTILE роздає зайві рядки першим групам, тому перша на рядок більша.',
  },
  {
    id: 'sql-11-b5', kind: 'code', title: 'Наростаюча частка простоїв', tables: ['stops'],
    text: 'Виведи id і pct_so_far: який відсоток усіх minutes накопичено до цього запису включно. Рахуй за stopped_on, а в межах дня за id. Округли до одного знака.',
    right: ['SELECT id,\n       ROUND(SUM(minutes) OVER (ORDER BY stopped_on, id) * 100.0 / SUM(minutes) OVER (), 1) AS pct_so_far\nFROM stops;'],
    wrong: [
      'SELECT id, ROUND(minutes * 100.0 / SUM(minutes) OVER (), 1) AS pct_so_far FROM stops;',
      'SELECT id, ROUND(SUM(minutes) OVER (ORDER BY stopped_on) * 100.0 / SUM(minutes) OVER (), 1) AS pct_so_far FROM stops;',
      'SELECT id, ROUND(SUM(minutes) OVER (ORDER BY stopped_on, id) * 100.0 / SUM(minutes) OVER (ORDER BY stopped_on, id), 1) AS pct_so_far FROM stops;',
    ],
    explain: 'Чисельник наростає завдяки ORDER BY, а порожній OVER () завжди дає суму за всі простої. Пропуск у minutes частку не змінює.', tsql: 'same',
  },
  {
    id: 'sql-11-b6', kind: 'choice', title: 'Що поверне запит', text: 'У стовпці v значення 10, 20, 30. Що поверне вираз для цих рядків?', code: 'LAST_VALUE(v) OVER (ORDER BY v)',
    options: ['10, 20, 30', '30, 30, 30', '10, 10, 10', 'NULL, 10, 20'],
    proof: { code: `SELECT string_agg(x::text, ', ' ORDER BY v) FROM (SELECT v, LAST_VALUE(v) OVER (ORDER BY v) AS x FROM (VALUES (10), (20), (30)) a(v)) t` },
    explain: 'Рамка за замовчуванням закінчується на поточному рядку, тому останнє значення це він сам.',
  },
]

/** Хибні варіанти для старих завдань із пропусками. */
export const gaps: Record<string, string[][]> = {
  s009: [['GROUP BY', 'ORDER BY'], ['ORDER BY', 'PARTITION BY']],
  s019: [['MAX', 'FIRST_VALUE'], ['MIN', 'LAG']],
  s141: [['OVER', 'GROUP BY'], ['WITHIN', 'PARTITION BY']],
  s023: [['GROUP BY', '>'], ['PARTITION BY', '=']],
  s135: [['PARTITION BY', 'FOLLOWING'], ['GROUP BY', 'PRECEDING']],
  s136: [['3', 'CURRENT ROW'], ['2', '1 FOLLOWING']],
  s006: [['ROWS', '3', 'CURRENT ROW', 'OVER'], ['RANGE', '2', 'CURRENT ROW', 'OVER']],
  s131: [['OVER', 'GROUP BY', 'ORDER BY'], ['OVER', 'ORDER BY', 'PARTITION BY']],
  s134: [['UNBOUNDED PRECEDING', 'CURRENT ROW'], ['1 PRECEDING', '1 FOLLOWING']],
  s007: [['LEAD', 'NULLIF'], ['LAG', 'COALESCE']],
}

export const topic: Topic = {
  id: 'sql-11', name: 'Window Functions', sub: 'Рахувати по групі й не втрачати рядки.', video: '8:50:11',
  can: ['знайти останній запис кожного клієнта', 'прибрати дублікати', 'порахувати running total'],
  atWork: 'Дедуплікація під час завантаження. Ти використаєш її в етапі staging свого проєкту.',
  lessons: [
    {
      id: 'sql-11-1', title: 'OVER і PARTITION BY', file: '11_over.sql', video: '8:50:11',
      tasks: ['s102', 'sql-11-01', 's141', 'sql-11-02', 's023', 's140', 'sql-11-04', 'sql-11-03', 'sql-11-05'],
      theory: [
        {
          title: 'Вікно рахує, але не згортає рядки', text: 'GROUP BY лишає один рядок на групу. OVER () рахує те саме й дописує результат до кожного рядка.', tables: ['orders'],
          code: 'SELECT order_id, amount,\n       SUM(amount) OVER () AS total\nFROM orders;',
          tryIt: 'Заміни SUM на AVG або COUNT і запусти ще раз.', mistake: 'Без OVER запит зупиниться: SUM поруч із order_id вимагає GROUP BY.',
        },
        {
          title: 'PARTITION BY ділить рядки на групи', text: 'Кожна група рахується окремо. Рядки при цьому лишаються на місці.', tables: ['orders'],
          code: 'SELECT order_id, customer_id, amount,\n       SUM(amount) OVER (\n         PARTITION BY customer_id) AS customer_total\nFROM orders;',
          tryIt: 'Прибери PARTITION BY customer_id і подивись, що станеться із сумою.', mistake: 'PARTITION BY стоїть усередині дужок OVER, а не наприкінці запиту.',
        },
        {
          title: 'Спершу WHERE, потім вікно', text: 'WHERE не бачить віконних функцій. Щоб відфільтрувати за ними, загорни запит у підзапит.', tables: ['orders'],
          code: 'SELECT *\nFROM (\n  SELECT order_id, customer_id,\n         SUM(amount) OVER (\n           PARTITION BY customer_id) AS customer_total\n  FROM orders\n) t\nWHERE customer_total > 100;',
          tryIt: 'Зміни 100 на 200 і подивись, хто лишиться.', mistake: 'WHERE усередині підзапиту прибирає рядки ще до підрахунку, і сума стає меншою.',
        },
      ],
    },
    {
      id: 'sql-11-2', title: 'Агрегати у вікні, running total', file: '11_running_total.sql', video: '9:47:00',
      tasks: ['s135', 's218', 'sql-11-06', 's136', 's006', 'sql-11-07', 'sql-11-08', 'sql-11-09'],
      theory: [
        {
          title: 'ORDER BY робить суму наростаючою', text: 'Кожен рядок бачить себе й усе, що було раніше. Так рахують running total.', tables: ['daily'],
          code: 'SELECT order_date, revenue,\n       SUM(revenue) OVER (\n         ORDER BY order_date) AS running_total\nFROM daily;',
          tryIt: 'Додай DESC після order_date: сума почне рости з кінця.', mistake: 'ORDER BY в кінці запиту лише сортує вивід і суму не змінює.',
        },
        {
          title: 'ROWS задає, скільки рядків узяти', text: '2 PRECEDING і CURRENT ROW разом дають три рядки: два попередні й поточний.', tables: ['daily'],
          code: 'SELECT order_date, revenue,\n       SUM(revenue) OVER (\n         ORDER BY order_date\n         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS sum_3\nFROM daily;',
          tryIt: 'Постав 1 замість 2 і порівняй.', mistake: '3 PRECEDING дає чотири рядки, бо поточний теж рахується.',
        },
        {
          title: 'Однакові дати потрапляють разом', text: 'Без ROWS рядки з тією самою датою отримують спільну суму. З ROWS вони додаються по одному.', tables: ['payments'],
          code: 'SELECT payment_id, paid_on, amount,\n       SUM(amount) OVER (ORDER BY paid_on) AS by_date,\n       SUM(amount) OVER (\n         ORDER BY paid_on, payment_id\n         ROWS UNBOUNDED PRECEDING) AS by_row\nFROM payments;',
          tryIt: 'Порівняй обидва стовпці для платежів 2 і 3.', mistake: 'Наростаюча сума «стрибає», якщо забути про однакові дати.',
        },
      ],
    },
    {
      id: 'sql-11-3', title: 'ROW_NUMBER, RANK, DENSE_RANK', file: '11_row_number.sql', video: '10:53:09',
      tasks: ['s128', 's130', 's129', 's131', 's137', 's139', 'sql-11-10', 'sql-11-11', 'sql-11-12'],
      theory: [
        {
          title: 'Три способи дати номер', text: 'Різниця видна лише там, де значення однакові. ROW_NUMBER не повторює номерів, RANK пропускає місця, DENSE_RANK ні.', tables: ['employees'],
          code: 'SELECT name, salary,\n       ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_number,\n       RANK() OVER (ORDER BY salary DESC) AS rank,\n       DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rank\nFROM employees;',
          tryIt: 'Прибери DESC: місце 1 отримає найменша зарплата.', mistake: 'RANK після двох перших місць дає 3, а не 2.',
        },
        {
          title: 'ROW_NUMBER нумерує рядки всередині групи', text: 'PARTITION BY ділить рядки на групи. ORDER BY вирішує, хто отримає номер 1. Жоден рядок не зникає.', tables: ['orders'],
          code: 'SELECT customer_id, order_date,\n       ROW_NUMBER() OVER (\n         PARTITION BY customer_id\n         ORDER BY order_date) AS rn\nFROM orders;',
          tryIt: 'Зміни ORDER BY і подивись, що станеться з rn.', mistake: 'Без ORDER BY номери роздаються в довільному порядку.',
        },
        {
          title: 'Один рядок на групу: rn = 1', text: 'Пронумеруй у підзапиті, вибери номер 1 ззовні. Так знаходять останній запис і прибирають дублікати.', tables: ['stg_customers'],
          code: 'SELECT customer_id, email, loaded_at\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY email\n    ORDER BY loaded_at DESC) AS rn\n  FROM stg_customers\n) t\nWHERE rn = 1;',
          tryIt: 'Постав rn > 1: побачиш саме дублікати.', mistake: 'Без DESC лишиться найстаріший запис, а не найновіший.',
        },
      ],
    },
    {
      id: 'sql-11-4', title: 'LAG, LEAD, FIRST_VALUE', file: '11_lag_lead.sql', video: '11:56:05',
      tasks: ['s132', 's133', 's134', 's138', 's007', 's008', 's009', 's017', 's019', 'sql-11-13', 'sql-11-14', 'sql-11-15'],
      theory: [
        {
          title: 'LAG дивиться назад, LEAD вперед', text: 'Обидві функції беруть значення із сусіднього рядка. Якщо його немає, повертають NULL.', tables: ['daily'],
          code: 'SELECT order_date, revenue,\n       LAG(revenue) OVER (ORDER BY order_date) AS yesterday,\n       LEAD(revenue) OVER (ORDER BY order_date) AS tomorrow\nFROM daily;',
          tryIt: 'Напиши LAG(revenue, 2) і порівняй із позавчора.', mistake: 'Без PARTITION BY попереднім може стати рядок іншого клієнта.',
        },
        {
          title: 'Зміна між періодами', text: 'Відніми попереднє значення від поточного. Для відсотків поділи на попереднє.', tables: ['monthly'],
          code: 'SELECT month, revenue,\n       revenue - LAG(revenue) OVER (ORDER BY month) AS diff\nFROM monthly;',
          tryIt: 'Додай третій аргумент: LAG(revenue, 1, 0). Що стало з першим місяцем?', mistake: 'Ділення на нульовий місяць зупиняє запит. Допомагає NULLIF.',
        },
        {
          title: 'FIRST_VALUE і LAST_VALUE', text: 'FIRST_VALUE бере перший рядок вікна. Для LAST_VALUE рамку треба розтягнути до кінця.', tables: ['orders'],
          code: 'SELECT order_id, customer_id, amount,\n       FIRST_VALUE(amount) OVER (\n         PARTITION BY customer_id ORDER BY order_date) AS first_amount,\n       LAST_VALUE(amount) OVER (\n         PARTITION BY customer_id ORDER BY order_date\n         ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_amount\nFROM orders;',
          tryIt: 'Прибери рядок ROWS: last_amount стане таким самим, як amount.', mistake: 'LAST_VALUE без ROWS повертає поточний рядок, а не останній.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-11-${s}${n}`)),
  weak: {
    'sql-11-a1': 3, 'sql-11-a2': 3, 'sql-11-a3': 4, 'sql-11-a4': 3, 'sql-11-a5': 2, 'sql-11-a6': 4,
    'sql-11-b1': 3, 'sql-11-b2': 3, 'sql-11-b3': 4, 'sql-11-b4': 3, 'sql-11-b5': 2, 'sql-11-b6': 4,
  },
}
