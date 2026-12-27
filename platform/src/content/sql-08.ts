import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-08-01', kind: 'code', title: 'Пошта в одному вигляді', tables: ['raw_contacts'],
    text: 'Виведи id і email усіх контактів. В email прибери пробіли на краях і зроби всі літери малими. Порожній текст і NULL лиши як є.',
    right: ['SELECT id,\n       LOWER(TRIM(email)) AS email\nFROM raw_contacts;', 'SELECT id, TRIM(LOWER(email)) AS email FROM raw_contacts;'],
    wrong: ['SELECT id, LOWER(email) AS email FROM raw_contacts;', 'SELECT id, TRIM(email) AS email FROM raw_contacts;', 'SELECT id, UPPER(TRIM(email)) AS email FROM raw_contacts;'],
    hints: ['Потрібні дві функції, одна всередині іншої.', 'TRIM прибирає пробіли на краях, LOWER робить літери малими. Не забудь AS email.'],
    explain: 'Спершу виконується внутрішня функція, потім зовнішня. Для тексту NULL обидві повертають NULL.', tsql: 'same',
    then: {
      kind: 'line', quote: 'TRIM(email)', ask: 'У яких рядках зміниться результат, якщо прибрати TRIM?',
      options: ['Лише в рядку 5', 'У рядках 1 і 5', 'У жодному'], explain: 'Пробіл на початку є тільки в пошті Anna. У рядку 1 пробіли стоять в імені, а не в пошті.',
      proof: `SELECT string_agg(id::text, ',') = '5' FROM raw_contacts WHERE LOWER(email) <> LOWER(TRIM(email))`,
    },
  },
  {
    id: 'sql-08-02', kind: 'choice', text: 'У тексті «  ira  bondar » два пробіли на початку, два посередині й один у кінці. Скільки символів поверне LENGTH(TRIM(…)) для нього?',
    options: ['11', '10', '9', '14'], proof: { code: `SELECT LENGTH(TRIM('  ira  bondar '))` },
    explain: 'TRIM прибирає пробіли лише на краях. Два пробіли посередині лишаються: 3 + 2 + 6.',
  },
  {
    id: 'sql-08-03', kind: 'code', title: 'Телефон без зайвих знаків', tables: ['raw_contacts'],
    text: 'Виведи id і phone, але без пробілів і дефісів у номері. Знак + лишається. Рядки, де phone дорівнює NULL або n/a, не показуй.',
    right: ["SELECT id,\n       REPLACE(REPLACE(phone, ' ', ''), '-', '') AS phone\nFROM raw_contacts\nWHERE phone <> 'n/a';", "SELECT id, TRANSLATE(phone, ' -', '') AS phone FROM raw_contacts WHERE phone IS NOT NULL AND phone <> 'n/a';"],
    wrong: ["SELECT id, REPLACE(phone, '-', '') AS phone FROM raw_contacts WHERE phone <> 'n/a';", "SELECT id, REPLACE(phone, ' -', '') AS phone FROM raw_contacts WHERE phone <> 'n/a';", "SELECT id, REPLACE(TRIM(phone), '-', '') AS phone FROM raw_contacts WHERE phone <> 'n/a';", "SELECT id, REPLACE(REPLACE(phone, ' ', ''), '-', '') AS phone FROM raw_contacts WHERE phone IS NOT NULL;"],
    hints: ['Один REPLACE замінює один шматок тексту. Тут потрібні два.', "REPLACE(REPLACE(phone, що, на_що), що, на_що). «Нічого» це порожні лапки ''."],
    explain: 'Другий REPLACE працює з результатом першого. Умова phone <> n/a відкидає і NULL, бо таке порівняння дає «невідомо».', tsql: 'same',
    then: {
      kind: 'change', title: 'Без плюса', text: 'Зміни запит: прибери з номера ще й знак +.',
      explain: 'Кожна наступна заміна огортає попередню. Номер лишається текстом, тому нуль на початку не губиться.',
      right: ["SELECT id,\n       REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '+', '') AS phone\nFROM raw_contacts\nWHERE phone <> 'n/a';", "SELECT id, TRANSLATE(phone, ' -+', '') AS phone FROM raw_contacts WHERE phone <> 'n/a';"],
      wrong: ["SELECT id, REPLACE(phone, '+', '') AS phone FROM raw_contacts WHERE phone <> 'n/a';", "SELECT id, REPLACE(REPLACE(phone, '-', ''), '+', '') AS phone FROM raw_contacts WHERE phone <> 'n/a';"],
    },
  },
  {
    id: 'sql-08-04', kind: 'code', title: 'Розбери код події', tables: ['events'],
    text: 'Код події складається з літери і трьох цифр. Виведи id, kind (літера, завжди велика) і number (три цифри після неї) для всіх подій.',
    right: ['SELECT id,\n       UPPER(LEFT(code, 1)) AS kind,\n       RIGHT(code, 3) AS number\nFROM events;', 'SELECT id, UPPER(SUBSTRING(code, 1, 1)) AS kind, SUBSTRING(code, 2, 3) AS number FROM events;', 'SELECT id, LEFT(UPPER(code), 1) AS kind, SUBSTRING(code, 2) AS number FROM events;'],
    wrong: ['SELECT id, LEFT(code, 1) AS kind, RIGHT(code, 3) AS number FROM events;', 'SELECT id, UPPER(LEFT(code, 1)) AS kind, SUBSTRING(code, 1, 3) AS number FROM events;', 'SELECT id, UPPER(LEFT(code, 1)) AS kind, RIGHT(code, 2) AS number FROM events;'],
    hints: ['LEFT бере символи з початку, RIGHT з кінця.', 'Літеру з події 3 ще треба зробити великою: UPPER навколо LEFT.'],
    explain: 'Код розділено за місцем символів. UPPER зводить e та E до одного значення, інакше в групуванні це були б дві різні групи.', tsql: 'same',
    then: {
      kind: 'line', quote: 'RIGHT(code, 3)', ask: 'Що поверне RIGHT(code, 3), якщо прийде довший код E1015?',
      options: ['015', '101', '1015'], explain: 'RIGHT рахує від кінця і не знає, де починається номер. Для кодів різної довжини бери SUBSTRING(code, 2): усе з другого символу.',
      proof: `SELECT RIGHT('E1015', 3) = '015'`,
    },
  },
  {
    id: 'sql-08-05', kind: 'choice', text: "Що поверне SPLIT_PART('max@example.com', '@', 2)?",
    options: ['example.com', 'max', '@example.com', 'ax'], proof: { code: `SELECT SPLIT_PART('max@example.com', '@', 2)` },
    explain: 'Текст ділиться за знаком @, і береться друга частина. Сам розділювач у результат не входить.',
  },
  {
    id: 'sql-08-06', kind: 'choice', text: "У контакту 3 phone дорівнює NULL. Що дасть 'Tel: ' || phone?",
    options: ['NULL', 'Tel:', 'Tel: NULL', 'Помилку'], proof: { tables: ['raw_contacts'], code: `SELECT 'NULL' FROM raw_contacts WHERE id = 3 AND ('Tel: ' || phone) IS NULL` },
    explain: 'Оператор || з NULL дає NULL. Функція CONCAT поводиться інакше: вона пропускає NULL.',
  },
  {
    id: 'sql-08-07', kind: 'bug', text: 'Olena Koval точно є в таблиці, але запит нічого не знаходить. Який рядок треба виправити?',
    code: "SELECT id, email\nFROM raw_contacts\nWHERE full_name = 'Olena Koval';", lines: [3],
    explain: 'У таблиці ім’я записане з пробілами на краях, а знак = порівнює кожен символ. Допоможе TRIM(full_name).',
  },
  // ---- заняття 2
  {
    id: 'sql-08-08', kind: 'code', title: 'Відсоток браку', tables: ['production'],
    text: 'Для кожного запису production виведи id і scrap_pct: скільки відсотків від qty становить scrap. Округли до одного знака після коми. Де scrap не вписано, лишається NULL.',
    right: ['SELECT id,\n       ROUND(scrap * 100.0 / qty, 1) AS scrap_pct\nFROM production;', 'SELECT id, ROUND(scrap::numeric / qty * 100, 1) AS scrap_pct FROM production;', 'SELECT id, ROUND(CAST(scrap AS numeric) * 100 / qty, 1) AS scrap_pct FROM production;'],
    wrong: ['SELECT id, ROUND(scrap * 100 / qty, 1) AS scrap_pct FROM production;', 'SELECT id, ROUND(scrap / qty * 100, 1) AS scrap_pct FROM production;', 'SELECT id, ROUND(scrap * 100.0 / qty) AS scrap_pct FROM production;', 'SELECT id, ROUND(scrap * 100.0 / qty, 1) AS scrap_pct FROM production WHERE scrap IS NOT NULL;'],
    hints: ['Обидва стовпці цілі, тому звичайне ділення відкине дробову частину.', 'Помнож на 100.0, а не на 100, і лише потім діли. ROUND(число, 1).'],
    explain: 'Число 100.0 має дробову частину, тому все обчислення стає дробовим. ROUND округлює вже готовий результат.', tsql: 'same',
    then: {
      kind: 'line', quote: '100.0', ask: 'У рядку 1 scrap 12 і qty 480. Що вийде, якщо написати 100 замість 100.0?',
      options: ['2', '2.5', '3'], explain: '1200 / 480 це 2.5, але цілі числа дають цілий результат: дробова частина зникає ще до ROUND.',
      proof: 'SELECT ROUND(scrap * 100 / qty, 1) = 2 FROM production WHERE id = 1',
    },
  },
  {
    id: 'sql-08-09', kind: 'code', title: 'Скільки коробок потрібно', tables: ['work_orders'],
    text: 'В одну коробку входить 12 виробів. Для кожного замовлення виведи id, qty і boxes: скільки коробок потрібно, щоб помістилося все. Неповна коробка теж рахується.',
    right: ['SELECT id,\n       qty,\n       CEIL(qty / 12.0) AS boxes\nFROM work_orders;', 'SELECT id, qty, CEILING(qty::numeric / 12) AS boxes FROM work_orders;'],
    wrong: ['SELECT id, qty, CEIL(qty / 12) AS boxes FROM work_orders;', 'SELECT id, qty, ROUND(qty / 12.0) AS boxes FROM work_orders;', 'SELECT id, qty, qty / 12 AS boxes FROM work_orders;', 'SELECT id, qty, qty / 12 + 1 AS boxes FROM work_orders;'],
    hints: ['Результат завжди треба округлити вгору.', 'CEIL округлює вгору. Ділення має бути дробовим: 12.0.'],
    explain: 'Для 50 виробів 50 / 12.0 це 4.17, отже 5 коробок. Для 60 виходить рівно 5, зайва коробка не додається.', tsql: 'SELECT id,\n       qty,\n       CEILING(qty / 12.0) AS boxes\nFROM work_orders;',
    then: {
      kind: 'change', title: 'Лише повні коробки', text: 'Зміни запит: у boxes покажи, скільки коробок буде заповнено повністю.',
      explain: 'FLOOR округлює вниз. Для додатних цілих чисел звичайне ділення qty / 12 дає те саме.',
      right: ['SELECT id,\n       qty,\n       FLOOR(qty / 12.0) AS boxes\nFROM work_orders;', 'SELECT id, qty, qty / 12 AS boxes FROM work_orders;'], wrong: ['SELECT id, qty, ROUND(qty / 12.0) AS boxes FROM work_orders;', 'SELECT id, qty, CEIL(qty / 12.0) - 1 AS boxes FROM work_orders;'],
    },
  },
  {
    id: 'sql-08-10', kind: 'code', title: 'Числа, які прийшли текстом', tables: ['raw_lines'], ordered: true,
    text: 'У raw_lines стовпець scrap має тип text. Виведи line_no і scrap, від найбільшого браку до найменшого, порівнюй значення як числа. Рядок, де scrap це порожній текст, не показуй. Повторний рядок 3 лиши.',
    right: ["SELECT line_no, scrap\nFROM raw_lines\nWHERE scrap <> ''\nORDER BY CAST(scrap AS int) DESC;", "SELECT line_no, scrap FROM raw_lines WHERE scrap <> '' ORDER BY scrap::int DESC;"],
    wrong: ["SELECT line_no, scrap FROM raw_lines WHERE scrap <> '' ORDER BY scrap DESC;", 'SELECT line_no, scrap FROM raw_lines ORDER BY CAST(scrap AS int) DESC;', "SELECT line_no, scrap FROM raw_lines WHERE scrap <> '' ORDER BY CAST(scrap AS int);"],
    hints: ['Текст сортується посимвольно, тому тип треба змінити прямо в ORDER BY.', "CAST(scrap AS int). Порожній текст відкинь у WHERE: scrap <> ''."],
    explain: 'Числа порівнюються за величиною: 15, 12, 10, 10, 9. Порожній текст не перетворюється на число, тому без WHERE запит зупинився б.', tsql: 'same',
    then: {
      kind: 'line', quote: 'CAST(scrap', ask: 'Яке значення буде першим, якщо сортувати просто за scrap DESC?',
      options: ['9', '15', '12'], explain: 'У тексті спершу порівнюється перший символ, а 9 більше за 1. Скільки символів далі, вже не важливо.',
      proof: `SELECT scrap = '9' FROM raw_lines WHERE scrap <> '' ORDER BY scrap DESC LIMIT 1`,
    },
  },
  {
    id: 'sql-08-11', kind: 'choice', text: 'План зміни 500 деталей. Який вираз покаже, наскільки qty відрізняється від плану, без знака мінус?',
    options: ['ABS(qty - 500)', 'FLOOR(qty - 500)', 'ABS(qty) - 500', 'ROUND(500 - qty)'],
    explain: 'ABS прибирає знак із готової різниці. У ABS(qty) - 500 віднімання йде вже після ABS, тому мінус лишається.',
  },
  {
    id: 'sql-08-12', kind: 'choice', text: "З німецького Excel прийшла ціна '12,5'. Що зробить CAST('12,5' AS numeric)?",
    options: ['Зупинить запит з помилкою', 'Поверне 12.5', 'Поверне 125', 'Поверне NULL'],
    explain: "PostgreSQL чекає крапку в числі. Спершу заміни кому: REPLACE('12,5', ',', '.'), а потім перетворюй.",
  },
  {
    id: 'sql-08-13', kind: 'bug', text: 'Запит написав AI. База відповіла: function round(double precision, integer) does not exist. У якому рядку причина?',
    code: 'SELECT id,\n       qty,\n       ROUND(qty::float / 7, 2) AS per_hour\nFROM production\nORDER BY id;', lines: [3], proof: { tables: ['production'], code: '' },
    explain: 'У PostgreSQL ROUND із кількістю знаків працює з numeric, а не з float. Правильно: qty::numeric / 7.',
  },
  // ---- заняття 3
  {
    id: 'sql-08-14', kind: 'code', title: 'Ремонти за місяцями', tables: ['repairs'], ordered: true,
    text: 'Для кожного місяця, коли починалися ремонти (started_at), виведи month (перший день місяця, дата без часу), repairs_cnt (кількість ремонтів) і cost_sum (сума cost). Відсортуй за month від старого до нового.',
    right: ["SELECT DATE_TRUNC('month', started_at)::date AS month,\n       COUNT(*) AS repairs_cnt,\n       SUM(cost) AS cost_sum\nFROM repairs\nGROUP BY 1\nORDER BY 1;", "SELECT CAST(DATE_TRUNC('month', started_at) AS date) AS month, COUNT(id) AS repairs_cnt, SUM(cost) AS cost_sum FROM repairs GROUP BY DATE_TRUNC('month', started_at) ORDER BY month;"],
    wrong: ['SELECT EXTRACT(MONTH FROM started_at) AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS cost_sum FROM repairs GROUP BY 1 ORDER BY 1;', 'SELECT started_at::date AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS cost_sum FROM repairs GROUP BY 1 ORDER BY 1;', "SELECT DATE_TRUNC('month', started_at)::date AS month, COUNT(cost) AS repairs_cnt, SUM(cost) AS cost_sum FROM repairs GROUP BY 1 ORDER BY 1;"],
    hints: ['Усі дати одного місяця треба звести до одного значення.', "DATE_TRUNC('month', started_at)::date, а потім GROUP BY 1."],
    explain: 'DATE_TRUNC дає початок місяця для кожної дати, тому ремонти одного місяця потрапляють в одну групу. Рік при цьому зберігається.',
    tsql: 'SELECT CAST(DATETRUNC(month, started_at) AS date) AS month,\n       COUNT(*) AS repairs_cnt,\n       SUM(cost) AS cost_sum\nFROM repairs\nGROUP BY CAST(DATETRUNC(month, started_at) AS date)\nORDER BY month;',
    then: {
      kind: 'change', title: 'Місяць текстом', text: 'Зміни запит: у month покажи рік і місяць текстом, наприклад 2026-01.',
      explain: 'TO_CHAR перетворює дату на текст за шаблоном. Завдяки порядку «рік, потім місяць» такий текст сортується правильно.',
      right: ["SELECT TO_CHAR(started_at, 'YYYY-MM') AS month,\n       COUNT(*) AS repairs_cnt,\n       SUM(cost) AS cost_sum\nFROM repairs\nGROUP BY 1\nORDER BY 1;"],
      wrong: ["SELECT TO_CHAR(started_at, 'MM-YYYY') AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS cost_sum FROM repairs GROUP BY 1 ORDER BY 1;", "SELECT TO_CHAR(started_at, 'YYYY-DD') AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS cost_sum FROM repairs GROUP BY 1 ORDER BY 1;"],
    },
  },
  {
    id: 'sql-08-15', kind: 'code', title: 'Скільки годин тривав ремонт', tables: ['repairs'],
    text: 'Для кожного ремонту виведи id і hours: час від started_at до ended_at у годинах, округлений до двох знаків. Пів години це 0.5. Для незавершеного ремонту лишається NULL.',
    right: ['SELECT id,\n       ROUND(EXTRACT(EPOCH FROM ended_at - started_at) / 3600, 2) AS hours\nFROM repairs;'],
    wrong: ['SELECT id, EXTRACT(HOUR FROM ended_at - started_at) AS hours FROM repairs;', 'SELECT id, EXTRACT(HOUR FROM ended_at) - EXTRACT(HOUR FROM started_at) AS hours FROM repairs;', 'SELECT id, ROUND(EXTRACT(EPOCH FROM ended_at - started_at) / 60, 2) AS hours FROM repairs;', 'SELECT id, ended_at - started_at AS hours FROM repairs;'],
    hints: ['Різниця двох timestamp це interval. Його можна перевести в секунди.', 'EXTRACT(EPOCH FROM різниця) дає секунди. У годині їх 3600.'],
    explain: 'EPOCH рахує весь проміжок у секундах, тому ремонт через північ теж виходить правильно.', tsql: 'SELECT id,\n       ROUND(DATEDIFF(minute, started_at, ended_at) / 60.0, 2) AS hours\nFROM repairs;',
    then: {
      kind: 'line', quote: 'EXTRACT(EPOCH', ask: 'Ремонт 1 тривав з 08:00 до 11:30. Що дасть для нього EXTRACT(HOUR FROM ended_at - started_at)?',
      options: ['3', '3.5', '11'], explain: 'HOUR бере з проміжку 03:30 лише частину «години». Хвилини губляться.',
      proof: 'SELECT EXTRACT(HOUR FROM ended_at - started_at) = 3 FROM repairs WHERE id = 1',
    },
  },
  {
    id: 'sql-08-16', kind: 'code', title: 'Простої по днях без пропусків', tables: ['stops'], ordered: true,
    text: 'Для кожного дня від 2026-03-02 до 2026-03-07, обидва включено, виведи day (дата без часу) і stops_cnt (кількість записів у stops за цей день). День без простоїв теж покажи, з числом 0. Відсортуй за day.',
    right: ["SELECT d::date AS day,\n       COUNT(s.id) AS stops_cnt\nFROM generate_series('2026-03-02'::date, '2026-03-07', INTERVAL '1 day') AS d\nLEFT JOIN stops AS s ON s.stopped_on = d::date\nGROUP BY d\nORDER BY d;", "SELECT d::date AS day, COUNT(s.stopped_on) AS stops_cnt FROM generate_series('2026-03-02'::timestamp, '2026-03-07', '1 day') d LEFT JOIN stops s ON s.stopped_on = d GROUP BY 1 ORDER BY 1;"],
    wrong: ['SELECT stopped_on AS day, COUNT(*) AS stops_cnt FROM stops GROUP BY 1 ORDER BY 1;', "SELECT d::date AS day, COUNT(*) AS stops_cnt FROM generate_series('2026-03-02'::date, '2026-03-07', INTERVAL '1 day') d LEFT JOIN stops s ON s.stopped_on = d::date GROUP BY d ORDER BY d;", "SELECT d::date AS day, COUNT(s.id) AS stops_cnt FROM generate_series('2026-03-02'::date, '2026-03-07', INTERVAL '1 day') d JOIN stops s ON s.stopped_on = d::date GROUP BY d ORDER BY d;", "SELECT d::date AS day, COUNT(s.id) AS stops_cnt FROM generate_series('2026-03-02'::date, '2026-03-06', INTERVAL '1 day') d LEFT JOIN stops s ON s.stopped_on = d::date GROUP BY d ORDER BY d;"],
    hints: ['Спершу створи всі дні через generate_series, потім приєднай до них stops.', 'LEFT JOIN зберігає день без записів. COUNT(s.id) дасть для нього 0, а COUNT(*) дав би 1.'],
    explain: 'Список днів не залежить від таблиці stops, тому 6 і 7 березня не зникають.',
    tsql: "SELECT DATEADD(day, g.value, CAST('2026-03-02' AS date)) AS day,\n       COUNT(s.id) AS stops_cnt\nFROM GENERATE_SERIES(0, 5) AS g\nLEFT JOIN stops AS s\n  ON s.stopped_on = DATEADD(day, g.value, CAST('2026-03-02' AS date))\nGROUP BY g.value\nORDER BY g.value;",
    then: {
      kind: 'change', title: 'Лише верстат M1', text: 'Зміни запит: рахуй тільки простої верстата M1. Усі шість днів мають лишитися.',
      explain: 'Умова в ON обмежує те, що приєднується. У WHERE вона прибрала б дні без M1, бо там machine дорівнює NULL.',
      right: ["SELECT d::date AS day,\n       COUNT(s.id) AS stops_cnt\nFROM generate_series('2026-03-02'::date, '2026-03-07', INTERVAL '1 day') AS d\nLEFT JOIN stops AS s ON s.stopped_on = d::date\n  AND s.machine = 'M1'\nGROUP BY d\nORDER BY d;", "SELECT d::date AS day, COUNT(s.id) FILTER (WHERE s.machine = 'M1') AS stops_cnt FROM generate_series('2026-03-02'::date, '2026-03-07', INTERVAL '1 day') d LEFT JOIN stops s ON s.stopped_on = d::date GROUP BY d ORDER BY d;"],
      wrong: ["SELECT d::date AS day, COUNT(s.id) AS stops_cnt FROM generate_series('2026-03-02'::date, '2026-03-07', INTERVAL '1 day') d LEFT JOIN stops s ON s.stopped_on = d::date WHERE s.machine = 'M1' GROUP BY d ORDER BY d;"],
    },
  },
  {
    id: 'sql-08-17', kind: 'choice', text: "Яка дата вийде з '2026-01-31'::date + INTERVAL '1 month'?",
    options: ['2026-02-28', '2026-03-03', '2026-03-02', '2026-02-31'], proof: { code: `SELECT ('2026-01-31'::date + INTERVAL '1 month')::date` },
    explain: 'База переходить у наступний місяць. Якщо такого дня там немає, вона бере останній день місяця.',
  },
  {
    id: 'sql-08-18', kind: 'bug', text: 'Подія сталася 31 січня о 18:20, а звіт показує 18:01. Який рядок винен?',
    code: "SELECT id,\n       TO_CHAR(logged_at, 'YYYY-MM-DD') AS day,\n       TO_CHAR(logged_at, 'HH24:MM') AS clock\nFROM events\nORDER BY logged_at;", lines: [3],
    explain: 'У шаблоні TO_CHAR MM завжди означає місяць, тому тут 01. Хвилини це MI: HH24:MI.',
  },
  // ---- заняття 4
  {
    id: 'sql-08-19', kind: 'code', title: 'Нуль замість порожнього', tables: ['stops'],
    text: 'Для кожного верстата зі stops виведи machine і minutes_total: суму minutes. Якщо для верстата не записано жодної хвилини, покажи 0.',
    right: ['SELECT machine,\n       COALESCE(SUM(minutes), 0) AS minutes_total\nFROM stops\nGROUP BY machine;', 'SELECT machine, SUM(COALESCE(minutes, 0)) AS minutes_total FROM stops GROUP BY machine;'],
    wrong: ['SELECT machine, SUM(minutes) AS minutes_total FROM stops GROUP BY machine;', 'SELECT machine, SUM(minutes) AS minutes_total FROM stops WHERE minutes IS NOT NULL GROUP BY machine;', 'SELECT machine, NULLIF(SUM(minutes), 0) AS minutes_total FROM stops GROUP BY machine;'],
    hints: ['Сума лише з порожніх значень сама порожня. Її треба замінити.', 'COALESCE(значення, запасне) повертає запасне, коли значення NULL.'],
    explain: 'SUM пропускає NULL. У M3 немає жодного числа, тому сума дорівнює NULL, і COALESCE підставляє 0.', tsql: 'same',
    then: {
      kind: 'line', quote: 'COALESCE', ask: 'Що буде з верстатом M3, якщо лишити просто SUM(minutes)?',
      options: ['Його сума буде NULL', 'Його сума буде 0', 'Його рядок зникне'], explain: 'Рядок M3 є в таблиці, тому група існує. Додавати в ній нічого, і SUM повертає NULL.',
      proof: `SELECT SUM(minutes) IS NULL FROM stops WHERE machine = 'M3' GROUP BY machine`,
    },
  },
  {
    id: 'sql-08-20', kind: 'code', title: 'Ділення, яке не падає', tables: ['materials'],
    text: 'Виведи name і ratio: min_stock, поділений на stock, округлено до двох знаків. Якщо stock дорівнює 0 або min_stock невідомий, ratio має бути NULL.',
    right: ['SELECT name,\n       ROUND(min_stock * 1.0 / NULLIF(stock, 0), 2) AS ratio\nFROM materials;', 'SELECT name, ROUND(min_stock::numeric / NULLIF(stock, 0), 2) AS ratio FROM materials;'],
    wrong: ['SELECT name, ROUND(min_stock * 1.0 / stock, 2) AS ratio FROM materials;', 'SELECT name, ROUND(min_stock / NULLIF(stock, 0), 2) AS ratio FROM materials;', 'SELECT name, ROUND(min_stock * 1.0 / stock, 2) AS ratio FROM materials WHERE stock > 0;', 'SELECT name, COALESCE(ROUND(min_stock * 1.0 / NULLIF(stock, 0), 2), 0) AS ratio FROM materials;'],
    hints: ['Дільник 0 треба перетворити на NULL ще до ділення.', 'NULLIF(stock, 0). І не забудь зробити ділення дробовим: * 1.0.'],
    explain: 'NULLIF повертає NULL, коли stock дорівнює 0. Ділення на NULL дає NULL, а не помилку.', tsql: 'same',
    then: {
      kind: 'change', title: 'Межа невідома, отже 0', text: 'Зміни запит: якщо min_stock невідомий, вважай його нулем. Де stock дорівнює 0, лишається NULL.',
      explain: 'COALESCE стоїть лише навколо min_stock. Навколо всього виразу він замінив би нулем і Copper wire, хоча там ділити не можна.',
      right: ['SELECT name,\n       ROUND(COALESCE(min_stock, 0) * 1.0 / NULLIF(stock, 0), 2) AS ratio\nFROM materials;'],
      wrong: ['SELECT name, COALESCE(ROUND(min_stock * 1.0 / NULLIF(stock, 0), 2), 0) AS ratio FROM materials;', 'SELECT name, ROUND(COALESCE(min_stock, 0) * 1.0 / stock, 2) AS ratio FROM materials;'],
    },
  },
  {
    id: 'sql-08-21', kind: 'code', title: 'Порожнє має бути NULL', tables: ['raw_contacts'],
    text: 'Виведи id, email і phone всіх контактів. В email прибери пробіли на краях і зроби літери малими, а порожній текст заміни на NULL. У phone заміни n/a на NULL, решту лиши як є.',
    right: ["SELECT id,\n       NULLIF(LOWER(TRIM(email)), '') AS email,\n       NULLIF(phone, 'n/a') AS phone\nFROM raw_contacts;", "SELECT id, LOWER(NULLIF(TRIM(email), '')) AS email, NULLIF(TRIM(phone), 'n/a') AS phone FROM raw_contacts;"],
    wrong: ["SELECT id, LOWER(TRIM(email)) AS email, NULLIF(phone, 'n/a') AS phone FROM raw_contacts;", "SELECT id, NULLIF(LOWER(email), '') AS email, NULLIF(phone, 'n/a') AS phone FROM raw_contacts;", "SELECT id, COALESCE(LOWER(TRIM(email)), '') AS email, COALESCE(phone, 'n/a') AS phone FROM raw_contacts;", "SELECT id, NULLIF(LOWER(TRIM(email)), '') AS email, NULLIF(phone, '') AS phone FROM raw_contacts;"],
    hints: ['Функція, що робить NULL із певного значення, це NULLIF.', "Спершу очисти текст, потім порівнюй із порожнім: NULLIF(очищений email, '')."],
    explain: 'Після заміни всі порожні значення однакові, і IS NULL знаходить їх усі. TRIM усередині ловить і текст з одних пробілів.', tsql: 'same',
    then: {
      kind: 'line', quote: 'NULLIF(phone', ask: 'Тепер COUNT(phone) дав би 3. Скільки він дає в сирій таблиці?',
      options: ['4', '5', '3'], explain: 'Для COUNT текст n/a це звичайне значення, тому контакт без телефону рахувався б як контакт із телефоном.',
      proof: 'SELECT COUNT(phone) = 4 FROM raw_contacts',
    },
  },
  {
    id: 'sql-08-22', kind: 'choice', text: "В email записано порожній текст ''. Що поверне COALESCE(email, 'немає')?",
    options: ['Порожній текст', 'немає', 'NULL', 'Помилку'], proof: { tables: ['raw_contacts'], code: `SELECT 'Порожній текст' FROM raw_contacts WHERE id = 3 AND COALESCE(email, 'немає') = ''` },
    explain: 'COALESCE замінює лише NULL. Порожній текст це вже значення, спершу перетвори його через NULLIF.',
  },
  {
    id: 'sql-08-23', kind: 'bug', text: 'Замість порожніх хвилин хочуть бачити слова «немає даних». База відповіла: invalid input syntax for type integer. У якому рядку причина?',
    code: "SELECT id,\n       machine,\n       COALESCE(minutes, 'немає даних') AS minutes\nFROM stops\nORDER BY id;", lines: [3], proof: { tables: ['stops'], code: '' },
    explain: 'Усі значення в COALESCE мають бути одного типу. Спершу зроби число текстом: COALESCE(minutes::text, …).',
  },
  {
    id: 'sql-08-24', kind: 'choice', text: 'У stops шість записів, в одного minutes дорівнює NULL. Чим AVG(COALESCE(minutes, 0)) відрізняється від AVG(minutes)?',
    options: ['Середнє буде меншим', 'Середнє буде більшим', 'Результат той самий', 'Результат буде NULL'], proof: { tables: ['stops'], code: `SELECT 'Середнє буде меншим' FROM stops HAVING AVG(COALESCE(minutes, 0)) < AVG(minutes)` },
    explain: 'AVG пропускає NULL і ділить на 5. Після COALESCE невідоме стає нулем, і та сама сума ділиться на 6.',
  },
  // ---- перевірка, набір А
  {
    id: 'sql-08-a1', kind: 'code', title: 'Імена для списку', tables: ['raw_contacts'],
    text: 'Виведи id і first_name усіх контактів. first_name це перше слово з full_name, усі літери великі, без пробілів на краях.',
    right: ["SELECT id,\n       UPPER(SPLIT_PART(TRIM(full_name), ' ', 1)) AS first_name\nFROM raw_contacts;"],
    wrong: ["SELECT id, UPPER(SPLIT_PART(full_name, ' ', 1)) AS first_name FROM raw_contacts;", "SELECT id, SPLIT_PART(TRIM(full_name), ' ', 1) AS first_name FROM raw_contacts;", 'SELECT id, UPPER(LEFT(TRIM(full_name), 5)) AS first_name FROM raw_contacts;', "SELECT id, UPPER(SPLIT_PART(TRIM(full_name), ' ', 2)) AS first_name FROM raw_contacts;"],
    explain: 'Без TRIM перша частина імені Olena порожня, бо текст починається з пробілу.', tsql: "SELECT id,\n       UPPER(LEFT(TRIM(full_name), CHARINDEX(' ', TRIM(full_name)) - 1)) AS first_name\nFROM raw_contacts;",
  },
  {
    id: 'sql-08-a2', kind: 'code', title: 'Відхилення від плану', tables: ['production'],
    text: 'План для кожного запису 490 деталей. Виведи id і diff_pct: на скільки відсотків від плану qty відрізняється від нього, у більший чи менший бік. Число без мінуса, округлене до одного знака.',
    right: ['SELECT id,\n       ROUND(ABS(qty - 490) * 100.0 / 490, 1) AS diff_pct\nFROM production;', 'SELECT id, ROUND(ABS(qty - 490)::numeric / 490 * 100, 1) AS diff_pct FROM production;', 'SELECT id, ABS(ROUND((qty - 490) * 100.0 / 490, 1)) AS diff_pct FROM production;'],
    wrong: ['SELECT id, ROUND((qty - 490) * 100.0 / 490, 1) AS diff_pct FROM production;', 'SELECT id, ROUND(ABS(qty - 490) * 100 / 490, 1) AS diff_pct FROM production;', 'SELECT id, ROUND(ABS(qty - 490) * 100.0 / qty, 1) AS diff_pct FROM production;', 'SELECT id, ABS(qty - 490) AS diff_pct FROM production;'],
    explain: 'ABS прибирає знак різниці, а 100.0 не дає втратити дробову частину. Ділимо на план, а не на факт.', tsql: 'same',
  },
  {
    id: 'sql-08-a3', kind: 'code', title: 'Події за місяцями', tables: ['events'], ordered: true,
    text: 'Для кожного місяця, у якому були події (logged_at), виведи month (перший день місяця, дата без часу) і events_cnt (кількість подій). Відсортуй за month від старого до нового.',
    right: ["SELECT DATE_TRUNC('month', logged_at)::date AS month,\n       COUNT(*) AS events_cnt\nFROM events\nGROUP BY 1\nORDER BY 1;", "SELECT CAST(DATE_TRUNC('month', logged_at) AS date) AS month, COUNT(id) AS events_cnt FROM events GROUP BY DATE_TRUNC('month', logged_at) ORDER BY month;"],
    wrong: ['SELECT EXTRACT(MONTH FROM logged_at) AS month, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1;', 'SELECT logged_at::date AS month, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1;', "SELECT DATE_TRUNC('year', logged_at)::date AS month, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1;", "SELECT DATE_TRUNC('month', logged_at)::date AS month, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1 DESC;"],
    explain: 'DATE_TRUNC зберігає рік, тому грудень 2025 стоїть перед січнем 2026. EXTRACT(MONTH) дав би 12 і поставив його в кінець.',
    tsql: 'SELECT CAST(DATETRUNC(month, logged_at) AS date) AS month,\n       COUNT(*) AS events_cnt\nFROM events\nGROUP BY CAST(DATETRUNC(month, logged_at) AS date)\nORDER BY month;',
  },
  {
    id: 'sql-08-a4', kind: 'code', title: 'Кінець випробувального терміну', tables: ['raw_contacts'],
    text: 'Стовпець hired має тип text, а невідома дата записана порожнім текстом. Виведи id і probation_end усіх контактів: дата через 6 місяців після hired, без часу. Якщо hired порожній, probation_end має бути NULL.',
    right: ["SELECT id,\n       (NULLIF(hired, '')::date + INTERVAL '6 months')::date AS probation_end\nFROM raw_contacts;", "SELECT id, CAST(CAST(NULLIF(hired, '') AS date) + INTERVAL '6 months' AS date) AS probation_end FROM raw_contacts;"],
    wrong: ["SELECT id, (hired::date + INTERVAL '6 months')::date AS probation_end FROM raw_contacts;", "SELECT id, (hired::date + INTERVAL '6 months')::date AS probation_end FROM raw_contacts WHERE hired <> '';", "SELECT id, NULLIF(hired, '')::date + 6 AS probation_end FROM raw_contacts;", "SELECT id, (COALESCE(hired, '')::date + INTERVAL '6 months')::date AS probation_end FROM raw_contacts;"],
    explain: 'Порожній текст не можна перетворити на дату, а NULL можна. Тому NULLIF стоїть ще до зміни типу.', tsql: "SELECT id,\n       DATEADD(month, 6, CAST(NULLIF(hired, '') AS date)) AS probation_end\nFROM raw_contacts;",
  },
  {
    id: 'sql-08-a5', kind: 'choice', title: 'Ремонт через північ', text: 'Ремонт почався 20 лютого о 22:30 і закінчився 21 лютого о 01:00. Що поверне EXTRACT(HOUR FROM ended_at - started_at)?',
    options: ['2', '2.5', '-21', '21'], proof: { tables: ['repairs'], code: 'SELECT EXTRACT(HOUR FROM ended_at - started_at) FROM repairs WHERE id = 4' },
    explain: 'Різниця дорівнює 02:30, а HOUR бере з неї лише години. Щоб отримати 2.5, потрібен EPOCH і ділення на 3600.',
  },
  {
    id: 'sql-08-a6', kind: 'bug', title: 'Ділення на нуль', text: 'Запит зупинився: division by zero. Який рядок треба виправити?',
    code: 'SELECT name,\n       COALESCE(supplier, \'невідомо\') AS supplier,\n       ROUND(min_stock * 1.0 / stock, 1) AS ratio\nFROM materials\nORDER BY name;', lines: [3],
    explain: 'У Copper wire stock дорівнює 0. NULLIF(stock, 0) перетворить дільник на NULL, і запит покаже решту рядків.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-08-b1', kind: 'code', title: 'Код контакту', tables: ['raw_contacts'],
    text: 'Для кожного контакту виведи id і label: перші три літери full_name без пробілів на початку, великими літерами, потім дефіс і id. Наприклад, OLE-1.',
    right: ["SELECT id,\n       UPPER(LEFT(TRIM(full_name), 3)) || '-' || id AS label\nFROM raw_contacts;", "SELECT id, CONCAT(UPPER(LEFT(TRIM(full_name), 3)), '-', id) AS label FROM raw_contacts;", "SELECT id, UPPER(SUBSTRING(TRIM(full_name), 1, 3)) || '-' || id AS label FROM raw_contacts;"],
    wrong: ["SELECT id, UPPER(LEFT(full_name, 3)) || '-' || id AS label FROM raw_contacts;", "SELECT id, LEFT(TRIM(full_name), 3) || '-' || id AS label FROM raw_contacts;", "SELECT id, UPPER(LEFT(TRIM(full_name), 3)) || id AS label FROM raw_contacts;", "SELECT id, UPPER(TRIM(LEFT(full_name, 3))) || '-' || id AS label FROM raw_contacts;"],
    explain: 'TRIM має спрацювати до LEFT. Інакше серед трьох перших символів будуть пробіли.', tsql: "SELECT id,\n       CONCAT(UPPER(LEFT(TRIM(full_name), 3)), '-', id) AS label\nFROM raw_contacts;",
  },
  {
    id: 'sql-08-b2', kind: 'code', title: 'Незвичні партії', tables: ['work_orders'],
    text: 'Типова партія це 45 виробів. Для кожного замовлення виведи id і diff_pct: на скільки відсотків від типової партії qty відрізняється від неї, у більший чи менший бік. Число без мінуса, округлене до одного знака.',
    right: ['SELECT id,\n       ROUND(ABS(qty - 45) * 100.0 / 45, 1) AS diff_pct\nFROM work_orders;', 'SELECT id, ROUND(ABS(qty - 45)::numeric / 45 * 100, 1) AS diff_pct FROM work_orders;', 'SELECT id, ABS(ROUND((qty - 45) * 100.0 / 45, 1)) AS diff_pct FROM work_orders;'],
    wrong: ['SELECT id, ROUND((qty - 45) * 100.0 / 45, 1) AS diff_pct FROM work_orders;', 'SELECT id, ROUND(ABS(qty - 45) / 45 * 100, 1) AS diff_pct FROM work_orders;', 'SELECT id, ROUND(ABS(qty - 45) * 100.0 / 45) AS diff_pct FROM work_orders;', 'SELECT id, ROUND(ABS(qty - 45) * 100.0 / qty, 1) AS diff_pct FROM work_orders;'],
    explain: 'ABS однаково рахує 40 і 50: обидві партії відхиляються на 5 виробів, тобто на 11.1%.', tsql: 'same',
  },
  {
    id: 'sql-08-b3', kind: 'code', title: 'Події за тижнями', tables: ['events'], ordered: true,
    text: 'Для кожного тижня, у якому були події (logged_at), виведи week_start (понеділок цього тижня, дата без часу) і events_cnt (кількість подій). Відсортуй за week_start від старого до нового.',
    right: ["SELECT DATE_TRUNC('week', logged_at)::date AS week_start,\n       COUNT(*) AS events_cnt\nFROM events\nGROUP BY 1\nORDER BY 1;", "SELECT CAST(DATE_TRUNC('week', logged_at) AS date) AS week_start, COUNT(id) AS events_cnt FROM events GROUP BY DATE_TRUNC('week', logged_at) ORDER BY week_start;"],
    wrong: ['SELECT EXTRACT(WEEK FROM logged_at) AS week_start, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1;', 'SELECT logged_at::date AS week_start, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1;', "SELECT DATE_TRUNC('month', logged_at)::date AS week_start, COUNT(*) AS events_cnt FROM events GROUP BY 1 ORDER BY 1;"],
    explain: 'DATE_TRUNC з week повертає понеділок. Події 31 грудня і 1 січня належать одному тижню, хоча рік у них різний.',
    tsql: 'SELECT CAST(DATETRUNC(iso_week, logged_at) AS date) AS week_start,\n       COUNT(*) AS events_cnt\nFROM events\nGROUP BY CAST(DATETRUNC(iso_week, logged_at) AS date)\nORDER BY week_start;',
  },
  {
    id: 'sql-08-b4', kind: 'code', title: 'Придатні деталі', tables: ['raw_lines'],
    text: 'У raw_lines стовпці qty і scrap мають тип text. Виведи для всіх шести рядків line_no і good_qty: qty мінус scrap. Порожній scrap рахуй як 0. Якщо qty дорівнює n/a, good_qty має бути NULL.',
    right: ["SELECT line_no,\n       NULLIF(qty, 'n/a')::int - COALESCE(NULLIF(scrap, '')::int, 0) AS good_qty\nFROM raw_lines;", "SELECT line_no, CAST(NULLIF(qty, 'n/a') AS int) - CAST(COALESCE(NULLIF(scrap, ''), '0') AS int) AS good_qty FROM raw_lines;"],
    wrong: ["SELECT line_no, NULLIF(qty, 'n/a')::int - NULLIF(scrap, '')::int AS good_qty FROM raw_lines;", "SELECT line_no, COALESCE(NULLIF(qty, 'n/a')::int, 0) - COALESCE(NULLIF(scrap, '')::int, 0) AS good_qty FROM raw_lines;", "SELECT line_no, NULLIF(qty, 'n/a')::int - COALESCE(scrap, '0')::int AS good_qty FROM raw_lines;", "SELECT line_no, qty::int - scrap::int AS good_qty FROM raw_lines WHERE qty <> 'n/a' AND scrap <> '';"],
    explain: 'Порожній scrap свідомо стає нулем, а невідомий qty лишається NULL. Якби n/a теж став нулем, вийшло б -9 деталей.',
    tsql: "SELECT line_no,\n       CAST(NULLIF(qty, 'n/a') AS int) - COALESCE(CAST(NULLIF(scrap, '') AS int), 0) AS good_qty\nFROM raw_lines;",
  },
  {
    id: 'sql-08-b5', kind: 'choice', title: 'Короткий ремонт', text: 'Ремонт тривав з 10:00 до 10:20. Що поверне EXTRACT(EPOCH FROM ended_at - started_at) / 60?',
    options: ['20', '1200', '0', '0.33'], proof: { tables: ['repairs'], code: 'SELECT (EXTRACT(EPOCH FROM ended_at - started_at) / 60)::int FROM repairs WHERE id = 6' },
    explain: 'EPOCH дає весь проміжок у секундах: 1200. Після ділення на 60 виходять хвилини.',
  },
  {
    id: 'sql-08-b6', kind: 'bug', title: 'Невідоме стало нулем', text: 'Тривалість простою M3 ніхто не записав, а звіт показує для нього в середньому 0 хвилин. Який рядок це робить?',
    code: 'SELECT machine,\n       COUNT(*) AS stops_cnt,\n       AVG(COALESCE(minutes, 0)) AS avg_minutes\nFROM stops\nGROUP BY machine\nORDER BY machine;', lines: [3],
    explain: 'COALESCE видає невідому тривалість за нульову. Просто AVG(minutes) дав би для M3 NULL.',
  },
]

export const gaps: Record<string, string[][]> = {
  s092: [['MD5', '256'], ['SHA2', '128']],
  s078: [['REPLACE', 'CONCAT', 'TRIM', 'UPPER'], ['CONCAT', 'LEFT', 'SUBSTRING', 'UPPER']],
  s047: [['CONVERT', 'AS'], ['CAST', 'TO']],
  s083: [['DATE_TRUNC', 'EXTRACT', 'INTERVAL'], ['EXTRACT', 'DATE_TRUNC', 'DAYS']],
  s021: [['EXTRACT', '1'], ['DATE_TRUNC', '2']],
  s090: [['FORMAT', 'TO_CHAR'], ['DATE_TRUNC', 'CONVERT']],
  s002: [['EXTRACT', '<', '1 month'], ['DATE_TRUNC', '<=', '1 day']],
  s084: [['DATEDIFF', 'DATEADD'], ['INTERVAL', 'EXTRACT']],
  s020: [['NULLIF', 'generate_series', 'LEFT JOIN'], ['COALESCE', 'DATE_TRUNC', 'JOIN']],
}

export const topic: Topic = {
  id: 'sql-08', name: 'Функції: рядки, числа, дати, NULL', sub: 'Очистити сирі дані й порахувати без пасток.', video: '4:47:41',
  can: ['звести текст із різних джерел до одного вигляду', 'порахувати відсоток, місяць або тривалість', 'обробити порожні значення без помилок'],
  atWork: 'Файли з Excel приходять із пробілами, n/a і датами у вигляді тексту. Спершу їх чистять, потім рахують.',
  lessons: [
    {
      id: 'sql-08-1', title: 'Текст', file: '08_text.sql', video: '4:52:58',
      tasks: ['s079', 'sql-08-01', 'sql-08-02', 's078', 'sql-08-03', 's080', 'sql-08-04', 'sql-08-05', 'sql-08-06', 'sql-08-07'],
      theory: [
        {
          title: 'Очистити: TRIM, LOWER, REPLACE', text: 'TRIM прибирає пробіли на краях, LOWER і UPPER змінюють регістр, REPLACE замінює шматок тексту. Функції можна вкладати: спершу працює внутрішня.', tables: ['raw_contacts'],
          code: "SELECT full_name,\n       UPPER(TRIM(full_name)) AS clean,\n       REPLACE(phone, '-', '/') AS phone\nFROM raw_contacts\nORDER BY id;", tryIt: "Заміни '/' на порожні лапки ''.", mistake: 'TRIM не чіпає пробілів посередині: в ira  bondar їх так і лишиться два.',
        },
        {
          title: 'Взяти частину тексту', text: 'LEFT і RIGHT беруть символи з краю, SUBSTRING(текст, звідки, скільки) із середини, SPLIT_PART ділить за розділювачем. LENGTH рахує символи.', tables: ['raw_contacts'],
          code: "SELECT email,\n       LENGTH(email) AS len,\n       LEFT(email, 3) AS start,\n       SUBSTRING(email, 2, 3) AS middle,\n       SPLIT_PART(email, '@', 1) AS login\nFROM raw_contacts\nWHERE id IN (2, 5);", tryIt: 'Заміни останнє число 1 на 2 і подивись на login.', mistake: 'Перший символ має номер 1, а не 0. Пробіл на початку теж займає місце.',
        },
        {
          title: 'З’єднати текст: ||', text: 'Оператор || склеює шматки. Якщо хоч один із них NULL, результат теж NULL.', tables: ['raw_contacts'],
          code: "SELECT id,\n       'Tel: ' || phone AS with_operator,\n       CONCAT('Tel: ', phone) AS with_concat\nFROM raw_contacts\nORDER BY id;", tryIt: "Додай після phone ще шматок: || ' (Büro)'.", mistake: 'Через один порожній стовпець зникає весь склеєний текст. CONCAT натомість пропускає NULL.',
        },
      ],
    },
    {
      id: 'sql-08-2', title: 'Числа й типи', file: '08_numbers.sql', video: '5:18:44',
      tasks: ['s081', 's082', 'sql-08-11', 'sql-08-08', 's047', 'sql-08-12', 's088', 's089', 'sql-08-09', 'sql-08-13', 'sql-08-10'],
      theory: [
        {
          title: 'Округлення й модуль', text: 'ROUND округлює до потрібного знака, CEIL завжди вгору, FLOOR завжди вниз. ABS прибирає мінус, MOD дає залишок від ділення.', tables: ['materials'],
          code: 'SELECT name,\n       price,\n       ROUND(price, 1) AS rounded,\n       CEIL(price) AS up,\n       FLOOR(price) AS down,\n       ABS(price - 5) AS diff\nFROM materials;', tryIt: 'Заміни ROUND(price, 1) на ROUND(price).', mistake: 'Округляти до підсумку. Спершу рахуй, округлюй один раз наприкінці.',
        },
        {
          title: 'Ціле на ціле дає ціле', text: 'Якщо обидва числа цілі, дробова частина зникає. Щоб її зберегти, зроби одне з чисел дробовим.', tables: ['production'],
          code: 'SELECT id,\n       scrap * 100 / qty AS whole,\n       scrap * 100.0 / qty AS exact\nFROM production\nWHERE scrap IS NOT NULL;', tryIt: 'Огорни exact у ROUND(…, 1).', mistake: 'ROUND не поверне того, що вже зникло під час ділення.',
        },
        {
          title: 'Змінити тип: CAST і ::', text: 'CAST(значення AS тип) працює в різних базах, запис значення::тип є скороченням PostgreSQL.', tables: ['raw_lines'],
          code: "SELECT line_no,\n       qty,\n       CAST(qty AS int) + 1 AS with_cast,\n       qty::int + 1 AS short_form\nFROM raw_lines\nWHERE qty <> 'n/a';", tryIt: 'Прибери WHERE і прочитай помилку.', mistake: 'Одне погане значення, наприклад n/a або порожній текст, зупиняє весь запит.',
        },
      ],
    },
    {
      id: 'sql-08-3', title: 'Дати й час', file: '08_dates.sql', video: '5:22:48',
      tasks: ['s083', 's085', 's021', 'sql-08-14', 's090', 'sql-08-18', 'sql-08-17', 'sql-08-15', 's002', 's084', 'sql-08-16'],
      theory: [
        {
          title: 'Число, дата або текст', text: 'EXTRACT дістає частину дати як число. DATE_TRUNC повертає початок періоду, TO_CHAR робить текст за шаблоном.', tables: ['events'],
          code: "SELECT logged_at,\n       EXTRACT(MONTH FROM logged_at) AS month_no,\n       DATE_TRUNC('month', logged_at)::date AS month_start,\n       TO_CHAR(logged_at, 'DD.MM.YYYY HH24:MI') AS label\nFROM events\nORDER BY logged_at;", tryIt: "Заміни 'month' у DATE_TRUNC на 'week': вийде понеділок того тижня.", mistake: 'EXTRACT(MONTH) змішує січень 2025 із січнем 2026. Для звіту за місяцями бери DATE_TRUNC.',
        },
        {
          title: 'Різниця та INTERVAL', text: 'Дата мінус дата дає кількість днів, timestamp мінус timestamp дає interval. EXTRACT(EPOCH FROM …) переводить interval у секунди.', tables: ['repairs'],
          code: "SELECT id,\n       ended_at - started_at AS duration,\n       EXTRACT(EPOCH FROM ended_at - started_at) / 60 AS minutes,\n       ended_at::date - started_at::date AS nights,\n       started_at + INTERVAL '7 days' AS check_on\nFROM repairs\nORDER BY id;", tryIt: "Заміни '7 days' на '1 month' і знайди ремонт 6.", mistake: 'EXTRACT(HOUR FROM різниця) дає лише частину «години». Хвилини й цілі дні туди не входять.',
        },
        {
          title: 'Дні, яких немає в таблиці', text: 'generate_series створює всі дні проміжку. LEFT JOIN приєднує до них дані й зберігає порожні дні.', tables: ['production'],
          code: "SELECT d::date AS day,\n       COUNT(p.id) AS records\nFROM generate_series('2026-03-01'::date, '2026-03-07', INTERVAL '1 day') AS d\nLEFT JOIN production AS p ON p.work_date = d::date\nGROUP BY d\nORDER BY d;", tryIt: 'Заміни COUNT(p.id) на COUNT(*) і подивись на 1 березня.', mistake: 'GROUP BY за самою таблицею не покаже день, для якого немає жодного запису.',
        },
      ],
    },
    {
      id: 'sql-08-4', title: 'Функції для NULL', file: '08_null.sql', video: '6:59:06',
      tasks: ['s075', 'sql-08-22', 'sql-08-19', 's077', 'sql-08-23', 's076', 'sql-08-20', 'sql-08-24', 's020', 'sql-08-21'],
      theory: [
        {
          title: 'COALESCE: запасне значення', text: 'COALESCE повертає перше значення, яке не NULL. Їх може бути скільки завгодно, але всі одного типу.', tables: ['materials'],
          code: "SELECT name,\n       supplier,\n       COALESCE(supplier, 'невідомо') AS supplier_label\nFROM materials\nORDER BY id;", tryIt: 'Додай стовпець COALESCE(min_stock, 0) AS min_stock.', mistake: 'Нуль замість невідомого числа змінює середнє. Підставляй 0 лише тоді, коли це справді нуль.',
        },
        {
          title: 'NULLIF: ділення без помилки', text: 'NULLIF(a, b) повертає NULL, якщо значення однакові, інакше a. Так дільник 0 стає NULL, і запит не зупиняється.', tables: ['repairs'],
          code: 'SELECT id,\n       cost,\n       ROUND(1000 / NULLIF(cost, 0), 1) AS repairs_for_1000\nFROM repairs\nORDER BY id;', tryIt: 'Заміни NULLIF(cost, 0) на cost і прочитай помилку.', mistake: 'Плутати COALESCE і NULLIF: перша прибирає NULL, друга його створює.',
        },
        {
          title: 'Порожній текст це не NULL', text: "Файли позначають порожнє по-різному: '', пробіли, n/a. NULLIF(TRIM(…), '') зводить порожній текст до NULL.", tables: ['raw_contacts'],
          code: "SELECT id,\n       email IS NULL AS raw_is_null,\n       NULLIF(TRIM(email), '') IS NULL AS clean_is_null\nFROM raw_contacts\nORDER BY id;", tryIt: "Перевір так само phone і значення 'n/a'.", mistake: 'Умова IS NULL не знаходить порожній текст, тому кількість пропусків виходить замалою.',
        },
      ],
    },
    {
      id: 'sql-08-5', title: 'Хеш: порівняти рядки, захистити паролі', file: '08_hash.sql',
      tasks: ['s094', 's092', 's095', 's093'],
      theory: [
        {
          title: 'Хеш як відбиток рядка', text: 'Хеш-функція робить із тексту будь-якої довжини короткий код. Однаковий текст завжди дає той самий код, а назад його не розгорнути. Так порівнюють, чи змінився рядок у джерелі.', tables: ['machines'],
          code: "SELECT machine,\n       MD5(CONCAT_WS('|', name, line, status)) AS row_hash\nFROM machines\nORDER BY machine;", tryIt: 'Прибери status і порівняй коди.', mistake: 'Без роздільника «ab» і «c» дають той самий хеш, що «a» і «bc».',
        },
        {
          title: 'SHA-256 і паролі', text: 'MD5 має 128 біт і підходить лише для порівняння рядків. SHA-256 надійніший. У MySQL це SHA2(текст, 256), у PostgreSQL sha256(). Для паролів беруть повільні функції, наприклад Argon2 або bcrypt.', tables: [],
          code: "SELECT ENCODE(SHA256('hello'::bytea), 'hex') AS sha_256,\n       MD5('hello') AS md_5;", tryIt: 'Заміни hello на Hello: зміниться весь код.', mistake: 'Хеш не шифрування: його не розшифровують, а рахують знову й порівнюють.',
        },
      ],
    },
  ],
  checks: [
    ['sql-08-a1', 'sql-08-a2', 'sql-08-a3', 'sql-08-a4', 'sql-08-a5', 'sql-08-a6'],
    ['sql-08-b1', 'sql-08-b2', 'sql-08-b3', 'sql-08-b4', 'sql-08-b5', 'sql-08-b6'],
  ],
  weak: { 'sql-08-a1': 1, 'sql-08-a2': 2, 'sql-08-a3': 3, 'sql-08-a4': 4, 'sql-08-a5': 3, 'sql-08-a6': 4, 'sql-08-b1': 1, 'sql-08-b2': 2, 'sql-08-b3': 3, 'sql-08-b4': 4, 'sql-08-b5': 3, 'sql-08-b6': 4 },
}
