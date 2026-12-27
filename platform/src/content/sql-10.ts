import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-10-01', kind: 'code', title: 'Що вписано в журнал', tables: ['production'],
    text: 'Порахуй по всій таблиці production один рядок: records (усі записи), with_scrap (записи, де scrap вписано), machines (скільки різних верстатів).',
    right: ['SELECT COUNT(*) AS records,\n       COUNT(scrap) AS with_scrap,\n       COUNT(DISTINCT machine) AS machines\nFROM production;'],
    wrong: ['SELECT COUNT(*) AS records, COUNT(scrap) AS with_scrap, COUNT(machine) AS machines FROM production;', 'SELECT COUNT(*) AS records, COUNT(*) AS with_scrap, COUNT(DISTINCT machine) AS machines FROM production;', 'SELECT COUNT(*) AS records, SUM(scrap) AS with_scrap, COUNT(DISTINCT machine) AS machines FROM production;', 'SELECT COUNT(*) AS records, COUNT(scrap) AS with_scrap, COUNT(DISTINCT machine) AS machines FROM production WHERE scrap IS NOT NULL;'],
    hints: ['COUNT має три форми: усі рядки, заповнені значення, різні значення.', 'Для заповнених напиши COUNT(стовпець), для різних COUNT(DISTINCT стовпець).'],
    explain: 'COUNT(*) рахує рядки, COUNT(scrap) пропускає NULL, а DISTINCT рахує кожен верстат один раз.', tsql: 'same',
    then: {
      kind: 'line', quote: 'COUNT(scrap)', ask: 'Скільки записів COUNT(scrap) пропустив?',
      options: ['2', '5', 'Жодного'], explain: 'У записах 2 і 6 стоїть NULL. Різниця COUNT(*) - COUNT(scrap) показує кількість пропусків.',
      proof: 'SELECT COUNT(*) - COUNT(scrap) = 2 FROM production',
    },
  },
  {
    id: 'sql-10-02', kind: 'bug', text: 'Потрібна кількість різних виробів у замовленнях. AI написав запит, він працює, але products дорівнює 7, хоча виробів 4. У якому рядку помилка?',
    code: 'SELECT COUNT(*) AS orders,\n       COUNT(due) AS with_due,\n       COUNT(product) AS products\nFROM work_orders;', lines: [3],
    explain: 'COUNT(product) рахує всі заповнені значення разом із повторами. Для різних виробів потрібно COUNT(DISTINCT product).',
  },
  {
    id: 'sql-10-03', kind: 'code', title: 'Середній простій двома способами', tables: ['stops'],
    text: 'Порахуй по всій таблиці stops один рядок: avg_known (середнє minutes лише з вписаних значень) і avg_all (середнє, де невписані minutes рахуються як 0). Обидва округли до 1 знака.',
    right: ['SELECT ROUND(AVG(minutes), 1) AS avg_known,\n       ROUND(AVG(COALESCE(minutes, 0)), 1) AS avg_all\nFROM stops;', 'SELECT ROUND(AVG(minutes), 1) AS avg_known,\n       ROUND(SUM(minutes) * 1.0 / COUNT(*), 1) AS avg_all\nFROM stops;'],
    wrong: ['SELECT ROUND(AVG(minutes), 1) AS avg_known, ROUND(COALESCE(AVG(minutes), 0), 1) AS avg_all FROM stops;', 'SELECT ROUND(AVG(minutes), 1) AS avg_known, ROUND(SUM(minutes) * 1.0 / COUNT(minutes), 1) AS avg_all FROM stops;', 'SELECT ROUND(AVG(COALESCE(minutes, 0)), 1) AS avg_known, ROUND(AVG(minutes), 1) AS avg_all FROM stops;'],
    hints: ['AVG сам пропускає NULL. Щоб порожній рядок враховувався, спершу дай йому число.', 'COALESCE(minutes, 0) має стояти всередині AVG.'],
    explain: 'Сума однакова, 200 хвилин. AVG(minutes) ділить її на 5 вписаних значень, а після COALESCE ділення йде на 6 рядків.',
    tsql: 'SELECT ROUND(AVG(minutes * 1.0), 1) AS avg_known,\n       ROUND(AVG(COALESCE(minutes, 0) * 1.0), 1) AS avg_all\nFROM stops;',
    then: {
      kind: 'change', title: 'Тепер для кожного верстата', text: 'Зміни запит: порахуй те саме окремо для кожного верстата. Додай machine першим стовпцем.',
      explain: 'У M3 жодного значення не вписано, тому avg_known порожній. avg_all показує 0, і це легко прочитати як «не зупинявся», хоча хвилини просто невідомі.',
      right: ['SELECT machine,\n       ROUND(AVG(minutes), 1) AS avg_known,\n       ROUND(AVG(COALESCE(minutes, 0)), 1) AS avg_all\nFROM stops\nGROUP BY machine;'],
      wrong: ['SELECT machine, ROUND(AVG(minutes), 1) AS avg_known, ROUND(AVG(COALESCE(minutes, 0)), 1) AS avg_all FROM stops WHERE minutes IS NOT NULL GROUP BY machine;', 'SELECT machine, ROUND(AVG(minutes), 1) AS avg_known, ROUND(AVG(COALESCE(minutes, 0)), 1) AS avg_all FROM stops GROUP BY machine, stopped_on;'],
    },
  },
  {
    id: 'sql-10-04', kind: 'choice', text: 'У таблиці stops немає жодного запису про M5. Що поверне цей запит?', code: "SELECT SUM(minutes)\nFROM stops\nWHERE machine = 'M5';",
    options: ['Один рядок із NULL', 'Один рядок із 0', 'Жодного рядка', 'Помилку'],
    proof: { tables: ['stops'], code: "SELECT CASE WHEN COUNT(*) = 1 AND COUNT(s) = 0 THEN 'Один рядок із NULL' END FROM (SELECT SUM(minutes) AS s FROM stops WHERE machine = 'M5') t" },
    explain: 'Без GROUP BY агрегат завжди повертає один рядок. Додавати не було чого, тому SUM дає NULL. COUNT(*) у такому разі дав би 0.',
  },
  {
    id: 'sql-10-05', kind: 'code', title: 'Підсумок ремонтів', tables: ['repairs'],
    text: 'Порахуй по всій таблиці repairs один рядок: first_start і last_start (найраніший і найпізніший started_at), unfinished (скільки ремонтів без ended_at), max_cost (найбільша cost).',
    right: ['SELECT MIN(started_at) AS first_start,\n       MAX(started_at) AS last_start,\n       COUNT(*) - COUNT(ended_at) AS unfinished,\n       MAX(cost) AS max_cost\nFROM repairs;', 'SELECT MIN(started_at) AS first_start,\n       MAX(started_at) AS last_start,\n       SUM(CASE WHEN ended_at IS NULL THEN 1 ELSE 0 END) AS unfinished,\n       MAX(cost) AS max_cost\nFROM repairs;', 'SELECT MIN(started_at) AS first_start,\n       MAX(started_at) AS last_start,\n       COUNT(*) FILTER (WHERE ended_at IS NULL) AS unfinished,\n       MAX(cost) AS max_cost\nFROM repairs;'],
    wrong: ['SELECT MIN(started_at) AS first_start, MAX(started_at) AS last_start, COUNT(ended_at) AS unfinished, MAX(cost) AS max_cost FROM repairs;', 'SELECT MIN(started_at) AS first_start, MAX(started_at) AS last_start, COUNT(*) AS unfinished, MAX(cost) AS max_cost FROM repairs WHERE ended_at IS NULL;', 'SELECT MIN(started_at) AS first_start, MAX(ended_at) AS last_start, COUNT(*) - COUNT(ended_at) AS unfinished, MAX(cost) AS max_cost FROM repairs;'],
    hints: ['MIN і MAX працюють також із датами й часом.', 'Кількість порожніх: усі рядки мінус заповнені, COUNT(*) - COUNT(стовпець).'],
    explain: 'MIN для часу дає найраніший момент, MAX найпізніший. Різниця двох COUNT показує, скільки значень не заповнено.', tsql: 'same',
    then: {
      kind: 'line', quote: 'MAX(cost)', ask: 'Що поверне MIN(cost) замість MAX(cost)?',
      options: ['0', 'NULL', '80'], explain: 'Ремонт без ціни MIN пропускає. А ремонт 6 має справжню ціну 0, тому вона й найменша.',
      proof: 'SELECT MIN(cost) = 0 FROM repairs',
    },
  },
  // ---- заняття 2
  {
    id: 'sql-10-06', kind: 'order', text: 'Склади запит: вироби, на які відкрито замовлень щонайменше на 40 штук, найбільші зверху.',
    items: ['SELECT product, SUM(qty) AS total_qty', 'FROM work_orders', "WHERE status = 'open'", 'GROUP BY product', 'HAVING SUM(qty) >= 40', 'ORDER BY total_qty DESC;'], proof: { tables: ['work_orders'], code: '' },
    explain: 'WHERE відбирає рядки до групування, HAVING відбирає готові групи, ORDER BY стоїть останнім.',
  },
  {
    id: 'sql-10-07', kind: 'code', title: 'Випуск лінії за день', tables: ['production', 'machines'],
    text: 'Для кожної лінії й кожного дня, коли вона працювала, виведи line, work_date, records (кількість записів production) і total_qty (сума qty). Лінію верстата візьми з machines.',
    right: ['SELECT m.line, p.work_date,\n       COUNT(*) AS records,\n       SUM(p.qty) AS total_qty\nFROM production p\nJOIN machines m ON m.machine = p.machine\nGROUP BY m.line, p.work_date;'],
    wrong: ['SELECT m.line, p.work_date, COUNT(*) AS records, SUM(p.qty) AS total_qty FROM production p JOIN machines m ON m.machine = p.machine GROUP BY m.line, p.work_date, p.machine;', 'SELECT m.line, MIN(p.work_date) AS work_date, COUNT(*) AS records, SUM(p.qty) AS total_qty FROM production p JOIN machines m ON m.machine = p.machine GROUP BY m.line;', 'SELECT m.line, p.work_date, COUNT(*) AS records, SUM(p.qty) AS total_qty FROM machines m LEFT JOIN production p ON m.machine = p.machine GROUP BY m.line, p.work_date;'],
    hints: ['Спершу з’єднай production з machines, потім групуй за двома стовпцями.', 'Обидва стовпці напиши в GROUP BY через кому: лінія, день.'],
    explain: 'Група тут це пара «лінія і день». 2 березня на L1 працювали M1 і M2, тому їхні 480 і 510 склалися в одну суму.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише дні з двома верстатами', text: 'Зміни запит: залиш тільки ті пари «лінія і день», де записів більше ніж один.',
      explain: 'Кількість записів відома лише після групування, тому умова стоїть у HAVING.',
      right: ['SELECT m.line, p.work_date,\n       COUNT(*) AS records,\n       SUM(p.qty) AS total_qty\nFROM production p\nJOIN machines m ON m.machine = p.machine\nGROUP BY m.line, p.work_date\nHAVING COUNT(*) > 1;'],
      wrong: ['SELECT m.line, p.work_date, COUNT(*) AS records, SUM(p.qty) AS total_qty FROM production p JOIN machines m ON m.machine = p.machine GROUP BY m.line, p.work_date HAVING COUNT(*) >= 1;', 'SELECT m.line, p.work_date, COUNT(*) AS records, SUM(p.qty) AS total_qty FROM production p JOIN machines m ON m.machine = p.machine WHERE COUNT(*) > 1 GROUP BY m.line, p.work_date;'],
    },
  },
  {
    id: 'sql-10-08', kind: 'bug', text: 'Потрібні верстати із середнім випуском понад 450. База відповіла: aggregate functions are not allowed in WHERE. У якому рядку помилка?',
    code: 'SELECT machine, AVG(qty) AS avg_qty\nFROM production\nWHERE AVG(qty) > 450\nGROUP BY machine;', lines: [3], proof: { tables: ['production'], code: '' },
    explain: 'WHERE працює до групування, коли середнього ще немає. Умову треба перенести в HAVING після GROUP BY.',
  },
  {
    id: 'sql-10-09', kind: 'code', title: 'Ремонти за місяцями', tables: ['repairs'], ordered: true,
    text: 'Згрупуй ремонти за місяцем started_at. Виведи month (перший день місяця, тип DATE), repairs_cnt (кількість усіх ремонтів) і total_cost (сума відомих cost). Від найдавнішого місяця до найновішого.',
    right: ["SELECT DATE_TRUNC('month', started_at)::date AS month,\n       COUNT(*) AS repairs_cnt,\n       SUM(cost) AS total_cost\nFROM repairs\nGROUP BY DATE_TRUNC('month', started_at)::date\nORDER BY month;", "SELECT CAST(DATE_TRUNC('month', started_at) AS date) AS month,\n       COUNT(*) AS repairs_cnt,\n       SUM(cost) AS total_cost\nFROM repairs\nGROUP BY month\nORDER BY month;"],
    wrong: ["SELECT DATE_TRUNC('month', started_at)::date AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS total_cost FROM repairs GROUP BY DATE_TRUNC('month', started_at)::date, started_at ORDER BY month;", "SELECT DATE_TRUNC('month', started_at)::date AS month, COUNT(cost) AS repairs_cnt, SUM(cost) AS total_cost FROM repairs GROUP BY 1 ORDER BY month;", 'SELECT EXTRACT(MONTH FROM started_at) AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS total_cost FROM repairs GROUP BY 1 ORDER BY month;', "SELECT DATE_TRUNC('month', started_at)::date AS month, COUNT(*) AS repairs_cnt, SUM(cost) AS total_cost FROM repairs GROUP BY 1 ORDER BY month DESC;"],
    hints: ['Групувати можна за виразом. Обріж дату до початку місяця.', "Вираз DATE_TRUNC('month', started_at)::date повтори в SELECT і в GROUP BY."],
    explain: 'DATE_TRUNC робить з усіх дат місяця одну, тому вони потрапляють в одну групу. Рік при цьому не губиться.',
    tsql: 'SELECT DATEFROMPARTS(YEAR(started_at), MONTH(started_at), 1) AS month,\n       COUNT(*) AS repairs_cnt,\n       SUM(cost) AS total_cost\nFROM repairs\nGROUP BY DATEFROMPARTS(YEAR(started_at), MONTH(started_at), 1)\nORDER BY month;',
    then: {
      kind: 'line', quote: 'COUNT(*)', ask: 'Що покаже березень, якщо замість COUNT(*) написати COUNT(cost)?',
      options: ['1', '2', '0'], explain: 'У березні два ремонти, але в незавершеного ціни ще немає. COUNT(cost) його не бачить.',
      proof: "SELECT COUNT(cost) = 1 AND COUNT(*) = 2 FROM repairs WHERE started_at >= '2026-03-01' AND started_at < '2026-04-01'",
    },
  },
  {
    id: 'sql-10-10', kind: 'choice', text: 'У materials є постачальники Nord і Fixo, а у двох матеріалів supplier порожній. Скільки рядків поверне запит?', code: 'SELECT supplier, COUNT(*) AS cnt\nFROM materials\nGROUP BY supplier;',
    options: ['3', '2', '4', '7'], proof: { tables: ['materials'], code: 'SELECT COUNT(*) FROM (SELECT supplier FROM materials GROUP BY supplier) t' },
    explain: 'GROUP BY збирає всі NULL в одну окрему групу. Разом: Nord, Fixo і група без постачальника.',
  },
  {
    id: 'sql-10-11', kind: 'code', title: 'Перевірка завантаження', tables: ['raw_production'],
    text: 'Перевір raw_production одним запитом. Виведи check_name і failed_rows, три рядки: duplicate_day (скільки пар machine і work_date трапляються більше одного разу), qty_null (скільки рядків без qty), loaded_early (скільки рядків, де loaded_on раніше за work_date). Порядок рядків довільний.',
    right: ["SELECT 'duplicate_day' AS check_name, COUNT(*) AS failed_rows\nFROM (SELECT machine, work_date\n      FROM raw_production\n      GROUP BY machine, work_date\n      HAVING COUNT(*) > 1) d\nUNION ALL\nSELECT 'qty_null', COUNT(*)\nFROM raw_production\nWHERE qty IS NULL\nUNION ALL\nSELECT 'loaded_early', COUNT(*)\nFROM raw_production\nWHERE loaded_on < work_date;"],
    wrong: ["SELECT 'duplicate_day' AS check_name, COUNT(*) AS failed_rows FROM (SELECT machine, work_date FROM raw_production GROUP BY machine, work_date) d UNION ALL SELECT 'qty_null', COUNT(*) FROM raw_production WHERE qty IS NULL UNION ALL SELECT 'loaded_early', COUNT(*) FROM raw_production WHERE loaded_on < work_date;", "SELECT 'duplicate_day' AS check_name, COUNT(*) AS failed_rows FROM (SELECT machine, work_date FROM raw_production GROUP BY machine, work_date HAVING COUNT(*) > 1) d UNION ALL SELECT 'qty_null', COUNT(*) FROM raw_production WHERE qty = NULL UNION ALL SELECT 'loaded_early', COUNT(*) FROM raw_production WHERE loaded_on < work_date;", "SELECT 'duplicate_day' AS check_name, COUNT(*) AS failed_rows FROM (SELECT machine FROM raw_production GROUP BY machine HAVING COUNT(*) > 1) d UNION ALL SELECT 'qty_null', COUNT(qty) FROM raw_production UNION ALL SELECT 'loaded_early', COUNT(*) FROM raw_production WHERE loaded_on < work_date;"],
    hints: ['Напиши три окремі SELECT з однаковими двома стовпцями і з’єднай їх через UNION ALL.', 'Для дублікатів спершу знайди групи: GROUP BY machine, work_date HAVING COUNT(*) > 1. Потім порахуй ці групи зовнішнім COUNT(*).'],
    explain: 'Кожна перевірка дає один рядок. Нуль означає, що проблем немає, інше число показує, скільки треба розібрати.', tsql: 'same',
    then: {
      kind: 'change', title: 'Ще одна перевірка: пізні дані', text: 'Додай четвертий рядок loaded_late: скільки рядків завантажено більш ніж через один день після work_date.',
      explain: 'Нову перевірку дописують ще одним SELECT, решта запиту не змінюється. Різниця двох дат у PostgreSQL це кількість днів.',
      right: ["SELECT 'duplicate_day' AS check_name, COUNT(*) AS failed_rows\nFROM (SELECT machine, work_date\n      FROM raw_production\n      GROUP BY machine, work_date\n      HAVING COUNT(*) > 1) d\nUNION ALL\nSELECT 'qty_null', COUNT(*)\nFROM raw_production\nWHERE qty IS NULL\nUNION ALL\nSELECT 'loaded_early', COUNT(*)\nFROM raw_production\nWHERE loaded_on < work_date\nUNION ALL\nSELECT 'loaded_late', COUNT(*)\nFROM raw_production\nWHERE loaded_on - work_date > 1;"],
      wrong: ["SELECT 'duplicate_day' AS check_name, COUNT(*) AS failed_rows FROM (SELECT machine, work_date FROM raw_production GROUP BY machine, work_date HAVING COUNT(*) > 1) d UNION ALL SELECT 'qty_null', COUNT(*) FROM raw_production WHERE qty IS NULL UNION ALL SELECT 'loaded_early', COUNT(*) FROM raw_production WHERE loaded_on < work_date UNION ALL SELECT 'loaded_late', COUNT(*) FROM raw_production WHERE loaded_on - work_date >= 1;"],
    },
  },
  // ---- заняття 3
  {
    id: 'sql-10-12', kind: 'choice', text: 'Лінія A зробила 100 деталей, з них 10 браку. Лінія B зробила 1000 деталей, з них теж 10 браку. Який відсоток браку разом?',
    options: ['1.8%', '5.5%', '11%', '2.2%'], proof: { code: "SELECT ROUND((10 + 10) * 100.0 / (100 + 1000), 1) || '%'" },
    explain: 'Разом 20 бракованих із 1100. Середнє двох відсотків, 10% і 1%, дало б 5.5%, ніби лінії зробили порівну.',
  },
  {
    id: 'sql-10-13', kind: 'code', title: 'Відсоток браку верстата', tables: ['production'],
    text: 'Для кожного верстата виведи machine і scrap_pct: сума scrap, поділена на суму qty, у відсотках, округлено до 2 знаків. Бери лише записи, де scrap вписано. Стовпець qty рахує всі деталі разом із браком.',
    right: ['SELECT machine,\n       ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS scrap_pct\nFROM production\nWHERE scrap IS NOT NULL\nGROUP BY machine;', 'SELECT machine,\n       ROUND(SUM(scrap) * 100.0 / SUM(CASE WHEN scrap IS NOT NULL THEN qty END), 2) AS scrap_pct\nFROM production\nGROUP BY machine;'],
    wrong: ['SELECT machine, ROUND(AVG(scrap * 100.0 / qty), 2) AS scrap_pct FROM production WHERE scrap IS NOT NULL GROUP BY machine;', 'SELECT machine, ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS scrap_pct FROM production GROUP BY machine;', 'SELECT machine, ROUND(SUM(scrap) / SUM(qty) * 100, 2) AS scrap_pct FROM production WHERE scrap IS NOT NULL GROUP BY machine;'],
    hints: ['Спершу склади весь брак і всі деталі, а вже потім діли.', 'Помнож суму браку на 100.0 до ділення, щоб дробова частина не зникла.'],
    explain: 'Ділення сум дає великим партіям більшу вагу, ніж малим. Записи без scrap прибрано, бо їхній брак невідомий.', tsql: 'same',
    then: {
      kind: 'line', quote: 'WHERE scrap IS NOT NULL', ask: 'Що стане з M1, якщо прибрати цей рядок?',
      options: ['Відсоток впаде до 1.53', 'Відсоток не зміниться, бо SUM пропускає NULL', 'Відсоток стане NULL'], explain: 'SUM(scrap) справді пропустить NULL, але SUM(qty) додасть 460 деталей цього запису. Знаменник виросте, і брак здаватиметься меншим.',
      proof: "SELECT ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) = 1.53 FROM production WHERE machine = 'M1'",
    },
  },
  {
    id: 'sql-10-14', kind: 'bug', text: 'Потрібен загальний відсоток браку за всіма деталями, де брак вписано. AI дав 2.59, а правильна відповідь 2.56. У якому рядку помилка?',
    code: 'SELECT COUNT(*) AS records,\n       SUM(scrap) AS scrap,\n       ROUND(AVG(scrap * 100.0 / qty), 2) AS scrap_pct\nFROM production\nWHERE scrap IS NOT NULL;', lines: [3],
    explain: 'Тут рахується середнє відсотків окремих записів, і партія з 300 деталей важить стільки ж, як партія з 510. Потрібно SUM(scrap) * 100.0 / SUM(qty).',
  },
  {
    id: 'sql-10-15', kind: 'choice', text: 'Верстат зробив 480 деталей разом із браком, з них 12 браковані. Quality це частка придатних деталей серед усіх. Чому вона дорівнює?',
    options: ['97.5%', '2.5%', '97.6%', '102.6%'], proof: { code: "SELECT ROUND((480 - 12) * 100.0 / 480, 1) || '%'" },
    explain: 'Придатних 468 із 480. Якби qty не містив браку, знаменником було б 480 + 12, тому спершу дізнайся, що саме записано в стовпці.',
  },
  {
    id: 'sql-10-16', kind: 'code', title: 'Випуск за годину', tables: ['production', 'shifts'],
    text: 'Для кожного верстата з production виведи machine, qty (сума деталей), hours (сума годин) і per_hour (сума деталей на суму годин, округлено до 2 знаків). Запис production відповідає зміні з тим самим верстатом і днем: work_date = worked_on.',
    right: ['SELECT p.machine,\n       SUM(p.qty) AS qty,\n       SUM(s.hours) AS hours,\n       ROUND(SUM(p.qty) / SUM(s.hours), 2) AS per_hour\nFROM production p\nJOIN shifts s ON s.machine = p.machine\n             AND s.worked_on = p.work_date\nGROUP BY p.machine;'],
    wrong: ['SELECT p.machine, SUM(p.qty) AS qty, SUM(s.hours) AS hours, ROUND(SUM(p.qty) / SUM(s.hours), 2) AS per_hour FROM production p JOIN shifts s ON s.machine = p.machine GROUP BY p.machine;', 'SELECT p.machine, SUM(p.qty) AS qty, SUM(s.hours) AS hours, ROUND(AVG(p.qty / s.hours), 2) AS per_hour FROM production p JOIN shifts s ON s.machine = p.machine AND s.worked_on = p.work_date GROUP BY p.machine;', 'SELECT p.machine, SUM(p.qty) AS qty, SUM(s.hours) AS hours, ROUND(SUM(p.qty) / COUNT(s.hours), 2) AS per_hour FROM production p JOIN shifts s ON s.machine = p.machine AND s.worked_on = p.work_date GROUP BY p.machine;'],
    hints: ['З’єднуй за двома умовами: верстат і день. Інакше кожен запис знайде всі зміни верстата.', 'per_hour це SUM(деталі) / SUM(години), а не середнє від ділення в кожному рядку.'],
    explain: 'З умовою лише на верстат три записи M1 з’єдналися б із трьома змінами, і суми виросли б утричі. А ділити треба суми, бо зміни різної довжини.', tsql: 'same',
    then: {
      kind: 'change', title: 'Тепер за днями', text: 'Зміни запит: порахуй те саме для кожного дня, а не верстата. Перший стовпець work_date.',
      explain: 'Формула та сама, змінилася лише група. Так один показник рахують для верстата, лінії чи дня.',
      right: ['SELECT p.work_date,\n       SUM(p.qty) AS qty,\n       SUM(s.hours) AS hours,\n       ROUND(SUM(p.qty) / SUM(s.hours), 2) AS per_hour\nFROM production p\nJOIN shifts s ON s.machine = p.machine\n             AND s.worked_on = p.work_date\nGROUP BY p.work_date;'],
      wrong: ['SELECT p.work_date, SUM(p.qty) AS qty, SUM(s.hours) AS hours, ROUND(SUM(p.qty) / SUM(s.hours), 2) AS per_hour FROM production p JOIN shifts s ON s.worked_on = p.work_date GROUP BY p.work_date;', 'SELECT p.work_date, SUM(p.qty) AS qty, SUM(s.hours) AS hours, ROUND(SUM(p.qty) / SUM(s.hours), 2) AS per_hour FROM production p JOIN shifts s ON s.machine = p.machine AND s.worked_on = p.work_date GROUP BY p.work_date, p.machine;'],
    },
  },
  {
    id: 'sql-10-17', kind: 'code', title: 'Такт для кожного виробу', tables: ['work_orders'],
    text: 'На кожен виріб є 135000 доступних секунд. Для кожного виробу виведи product, qty (сума qty замовлень, status яких не done) і takt_sec: скільки секунд є на одну деталь, округлено до 1 знака.',
    right: ["SELECT product,\n       SUM(qty) AS qty,\n       ROUND(135000.0 / SUM(qty), 1) AS takt_sec\nFROM work_orders\nWHERE status <> 'done'\nGROUP BY product;"],
    wrong: ["SELECT product, SUM(qty) AS qty, ROUND(135000 / SUM(qty), 1) AS takt_sec FROM work_orders WHERE status <> 'done' GROUP BY product;", 'SELECT product, SUM(qty) AS qty, ROUND(135000.0 / SUM(qty), 1) AS takt_sec FROM work_orders GROUP BY product;', "SELECT product, SUM(qty) AS qty, ROUND(135000.0 / SUM(qty), 1) AS takt_sec FROM work_orders WHERE status = 'open' GROUP BY product;", "SELECT product, SUM(qty) AS qty, ROUND(SUM(qty) / 135000.0, 1) AS takt_sec FROM work_orders WHERE status <> 'done' GROUP BY product;"],
    hints: ['Такт це доступний час, поділений на потрібну кількість.', 'Відфільтруй готові замовлення у WHERE. Напиши 135000.0, щоб ділення не стало цілим.'],
    explain: 'Що більше треба зробити за той самий час, то менше секунд на деталь. Panel має два незавершені замовлення, їхні 35 і 40 склалися.', tsql: 'same',
    then: {
      kind: 'line', quote: '135000.0', ask: 'Що зміниться, якщо написати 135000 без .0?',
      options: ['Frame отримає 1687 замість 1687.5', 'Нічого, бо ROUND поверне дробову частину', 'База відповість помилкою'], explain: 'Ціле, поділене на ціле, дає ціле. ROUND отримує вже обрізане число.',
      proof: 'SELECT 135000 / SUM(qty) = 1687 AND ROUND(135000.0 / SUM(qty), 1) = 1687.5 FROM work_orders WHERE id = 103',
    },
  },
  {
    id: 'sql-10-18', kind: 'choice', text: 'OEE = Availability × Performance × Quality. Верстат має Availability 90%, Performance 80% і Quality 95%. Який OEE?',
    options: ['68.4%', '88.3%', '80%', '72%'], proof: { code: "SELECT ROUND(0.90 * 0.80 * 0.95 * 100, 1) || '%'" },
    explain: 'Частки множать: 0.90 × 0.80 × 0.95 = 0.684. Середнє трьох чисел дало б 88.3% і приховало б втрати.',
  },
  // ---- перевірка, набір А
  {
    id: 'sql-10-a1', kind: 'code', title: 'Матеріали й постачальники', tables: ['materials'],
    text: 'Порахуй по всій таблиці materials один рядок: materials_cnt (усі матеріали), with_supplier (матеріали із заповненим supplier), suppliers (скільки різних постачальників).',
    right: ['SELECT COUNT(*) AS materials_cnt,\n       COUNT(supplier) AS with_supplier,\n       COUNT(DISTINCT supplier) AS suppliers\nFROM materials;'],
    wrong: ['SELECT COUNT(*) AS materials_cnt, COUNT(*) AS with_supplier, COUNT(DISTINCT supplier) AS suppliers FROM materials;', 'SELECT COUNT(*) AS materials_cnt, COUNT(supplier) AS with_supplier, COUNT(supplier) AS suppliers FROM materials;', 'SELECT COUNT(supplier) AS materials_cnt, COUNT(supplier) AS with_supplier, COUNT(DISTINCT supplier) AS suppliers FROM materials;'],
    explain: 'COUNT(supplier) пропускає два порожні значення. DISTINCT теж не рахує NULL як постачальника.', tsql: 'same',
  },
  {
    id: 'sql-10-a2', kind: 'code', title: 'Хто на чому працював', tables: ['shifts'],
    text: 'Для кожної пари machine і operator_id виведи machine, operator_id, shifts_cnt (кількість змін) і total_hours (сума годин). Зміни без оператора теж покажи, operator_id у них порожній.',
    right: ['SELECT machine, operator_id,\n       COUNT(*) AS shifts_cnt,\n       SUM(hours) AS total_hours\nFROM shifts\nGROUP BY machine, operator_id;'],
    wrong: ['SELECT machine, operator_id, COUNT(operator_id) AS shifts_cnt, SUM(hours) AS total_hours FROM shifts GROUP BY machine, operator_id;', 'SELECT machine, MAX(operator_id) AS operator_id, COUNT(*) AS shifts_cnt, SUM(hours) AS total_hours FROM shifts GROUP BY machine;', 'SELECT machine, operator_id, COUNT(*) AS shifts_cnt, SUM(hours) AS total_hours FROM shifts WHERE operator_id IS NOT NULL GROUP BY machine, operator_id;', 'SELECT machine, operator_id, COUNT(*) AS shifts_cnt, SUM(hours) AS total_hours FROM shifts GROUP BY machine, operator_id, worked_on;'],
    explain: 'Порожній operator_id утворює свою групу. COUNT(*) рахує її рядок, а COUNT(operator_id) дав би 0.', tsql: 'same',
  },
  {
    id: 'sql-10-a3', kind: 'code', title: 'Коди без різниці в регістрі', tables: ['events'],
    text: 'Датчики пишуть той самий код великими й малими літерами: E101 і e101. Для кожного коду великими літерами виведи code, events_cnt (кількість подій) і machines (скільки різних верстатів його надіслали).',
    right: ['SELECT UPPER(code) AS code,\n       COUNT(*) AS events_cnt,\n       COUNT(DISTINCT machine) AS machines\nFROM events\nGROUP BY UPPER(code);'],
    wrong: ['SELECT code, COUNT(*) AS events_cnt, COUNT(DISTINCT machine) AS machines FROM events GROUP BY code;', 'SELECT UPPER(code) AS code, COUNT(*) AS events_cnt, COUNT(machine) AS machines FROM events GROUP BY UPPER(code);', 'SELECT UPPER(code) AS code, COUNT(*) AS events_cnt, COUNT(DISTINCT machine) AS machines FROM events GROUP BY UPPER(code), machine, logged_at;'],
    explain: 'Групування за UPPER(code) збирає обидва записи E101 разом. Їх надіслав один верстат M1, тому machines дорівнює 1.', tsql: 'same',
  },
  {
    id: 'sql-10-a4', kind: 'code', title: 'Доступність верстатів', tables: ['stops'],
    text: 'Кожен верстат мав працювати 1440 хвилин. Для кожного верстата зі stops виведи machine, stop_min (сума minutes) і availability_pct: (1440 - stop_min) у відсотках від 1440, округлено до 1 знака. Якщо в усіх записах верстата minutes порожні, обидва показники лишаються NULL.',
    right: ['SELECT machine,\n       SUM(minutes) AS stop_min,\n       ROUND((1440 - SUM(minutes)) * 100.0 / 1440, 1) AS availability_pct\nFROM stops\nGROUP BY machine;'],
    wrong: ['SELECT machine, SUM(minutes) AS stop_min, ROUND((1440 - SUM(minutes)) / 1440 * 100, 1) AS availability_pct FROM stops GROUP BY machine;', 'SELECT machine, COALESCE(SUM(minutes), 0) AS stop_min, ROUND((1440 - COALESCE(SUM(minutes), 0)) * 100.0 / 1440, 1) AS availability_pct FROM stops GROUP BY machine;', 'SELECT machine, SUM(minutes) AS stop_min, ROUND(SUM(minutes) * 100.0 / 1440, 1) AS availability_pct FROM stops GROUP BY machine;', 'SELECT machine, SUM(minutes) AS stop_min, ROUND((1440 - SUM(minutes)) * 100.0 / 1440, 1) AS availability_pct FROM stops WHERE minutes IS NOT NULL GROUP BY machine;'],
    explain: 'M1 стояв 140 хвилин, тож доступність 90.3%. Для M3 хвилини невідомі, і 100% тут було б неправдою.', tsql: 'same',
  },
  {
    id: 'sql-10-a5', kind: 'bug', title: 'Середнє від середніх', text: 'Потрібен випуск за годину для кожного верстата за всі його години разом. Зміни мають різну довжину. Запит працює, але для M2 число трохи завищене. Де помилка?',
    code: 'SELECT p.machine,\n       SUM(s.hours) AS hours,\n       ROUND(AVG(p.qty / s.hours), 2) AS per_hour\nFROM production p\nJOIN shifts s ON s.machine = p.machine\n             AND s.worked_on = p.work_date\nGROUP BY p.machine;', lines: [3],
    explain: 'AVG бере кожну зміну з однаковою вагою. Правильно поділити суму деталей на суму годин: SUM(p.qty) / SUM(s.hours).',
  },
  {
    id: 'sql-10-a6', kind: 'choice', title: 'Скільки повторів', text: 'У raw_production такі пари верстата й дня: M1 2 березня, M2 2 березня двічі, M1 3 березня тричі, M2 4 березня. Яке число буде у failed_rows?',
    code: 'SELECT COUNT(*) AS failed_rows\nFROM (SELECT machine, work_date\n      FROM raw_production\n      GROUP BY machine, work_date\n      HAVING COUNT(*) > 1) d;',
    options: ['2', '3', '5', '4'], proof: { tables: ['raw_production'], code: 'SELECT COUNT(*) FROM (SELECT machine, work_date FROM raw_production GROUP BY machine, work_date HAVING COUNT(*) > 1) d' },
    explain: 'Внутрішній запит лишає по одному рядку на пару, що повторюється. Таких пар дві, хоча самих рядків у них п’ять.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-10-b1', kind: 'code', title: 'Зміни й оператори', tables: ['shifts'],
    text: 'Порахуй по всій таблиці shifts один рядок: shifts_cnt (усі зміни), with_operator (зміни із заповненим operator_id), operators_cnt (скільки різних operator_id).',
    right: ['SELECT COUNT(*) AS shifts_cnt,\n       COUNT(operator_id) AS with_operator,\n       COUNT(DISTINCT operator_id) AS operators_cnt\nFROM shifts;'],
    wrong: ['SELECT COUNT(*) AS shifts_cnt, COUNT(*) AS with_operator, COUNT(DISTINCT operator_id) AS operators_cnt FROM shifts;', 'SELECT COUNT(*) AS shifts_cnt, COUNT(operator_id) AS with_operator, COUNT(operator_id) AS operators_cnt FROM shifts;', 'SELECT COUNT(*) AS shifts_cnt, COUNT(operator_id) AS with_operator, MAX(operator_id) AS operators_cnt FROM shifts;'],
    explain: 'Одна зміна не має оператора, тому заповнених значень 7. Оператори 1 і 2 працювали по два рази, тож різних лише 5.', tsql: 'same',
  },
  {
    id: 'sql-10-b2', kind: 'code', title: 'Верстати за лінією і станом', tables: ['machines'],
    text: 'Для кожної пари line і status виведи line, status, machines_cnt (кількість верстатів) і oldest (найменший built). Якщо рік невідомий у всіх верстатів групи, oldest лишається NULL.',
    right: ['SELECT line, status,\n       COUNT(*) AS machines_cnt,\n       MIN(built) AS oldest\nFROM machines\nGROUP BY line, status;'],
    wrong: ['SELECT line, status, COUNT(built) AS machines_cnt, MIN(built) AS oldest FROM machines GROUP BY line, status;', 'SELECT line, MIN(status) AS status, COUNT(*) AS machines_cnt, MIN(built) AS oldest FROM machines GROUP BY line;', 'SELECT line, status, COUNT(*) AS machines_cnt, MAX(built) AS oldest FROM machines GROUP BY line, status;', 'SELECT line, status, COUNT(*) AS machines_cnt, MIN(built) AS oldest FROM machines WHERE built IS NOT NULL GROUP BY line, status;'],
    explain: 'На L2 стан різний, тому там дві групи. У групі L2 і active рік невідомий, але верстат COUNT(*) усе одно рахує.', tsql: 'same',
  },
  {
    id: 'sql-10-b3', kind: 'code', title: 'Події за першою літерою', tables: ['events'],
    text: 'Перша літера коду означає вид події, регістр неважливий: E101 і e101 це той самий вид. Для кожного виду виведи kind (перша літера, велика), events_cnt (кількість подій) і machines (скільки різних верстатів).',
    right: ['SELECT UPPER(LEFT(code, 1)) AS kind,\n       COUNT(*) AS events_cnt,\n       COUNT(DISTINCT machine) AS machines\nFROM events\nGROUP BY UPPER(LEFT(code, 1));', 'SELECT SUBSTRING(UPPER(code), 1, 1) AS kind,\n       COUNT(*) AS events_cnt,\n       COUNT(DISTINCT machine) AS machines\nFROM events\nGROUP BY SUBSTRING(UPPER(code), 1, 1);'],
    wrong: ['SELECT LEFT(code, 1) AS kind, COUNT(*) AS events_cnt, COUNT(DISTINCT machine) AS machines FROM events GROUP BY LEFT(code, 1);', 'SELECT UPPER(LEFT(code, 1)) AS kind, COUNT(*) AS events_cnt, COUNT(machine) AS machines FROM events GROUP BY UPPER(LEFT(code, 1));', 'SELECT UPPER(LEFT(code, 1)) AS kind, COUNT(*) AS events_cnt, COUNT(DISTINCT machine) AS machines FROM events GROUP BY code;'],
    explain: 'Вираз у GROUP BY мусить бути той самий, що в SELECT. Чотири події виду E надійшли від двох верстатів, M1 і M3.', tsql: 'same',
  },
  {
    id: 'sql-10-b4', kind: 'code', title: 'Якість за день', tables: ['production'],
    text: 'Для кожного дня виведи work_date і quality_pct: частка придатних деталей (qty - scrap) серед усіх qty за день, у відсотках, округлено до 2 знаків. Діли суми за день. Бери лише записи, де scrap вписано.',
    right: ['SELECT work_date,\n       ROUND(SUM(qty - scrap) * 100.0 / SUM(qty), 2) AS quality_pct\nFROM production\nWHERE scrap IS NOT NULL\nGROUP BY work_date;', 'SELECT work_date,\n       ROUND((SUM(qty) - SUM(scrap)) * 100.0 / SUM(qty), 2) AS quality_pct\nFROM production\nWHERE scrap IS NOT NULL\nGROUP BY work_date;'],
    wrong: ['SELECT work_date, ROUND(AVG((qty - scrap) * 100.0 / qty), 2) AS quality_pct FROM production WHERE scrap IS NOT NULL GROUP BY work_date;', 'SELECT work_date, ROUND(SUM(qty - scrap) * 100.0 / SUM(qty), 2) AS quality_pct FROM production GROUP BY work_date;', 'SELECT work_date, ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS quality_pct FROM production WHERE scrap IS NOT NULL GROUP BY work_date;', 'SELECT work_date, ROUND(SUM(qty - scrap) / SUM(qty) * 100, 2) AS quality_pct FROM production WHERE scrap IS NOT NULL GROUP BY work_date;'],
    explain: '3 березня разом 781 придатна деталь із 800, це 97.63%. Середнє двох відсотків дало б 97.50%.', tsql: 'same',
  },
  {
    id: 'sql-10-b5', kind: 'bug', title: 'Перевірка, яка завжди дає 0', text: 'У raw_production є рядок без qty, але перевірка qty_null показує 0. Запит працює без помилок. Який рядок треба виправити?',
    code: "SELECT 'qty_null' AS check_name, COUNT(*) AS failed_rows\nFROM raw_production\nWHERE qty = NULL\nUNION ALL\nSELECT 'qty_low', COUNT(*)\nFROM raw_production\nWHERE qty <= 0;", lines: [3],
    explain: 'Порівняння qty = NULL ніколи не істинне, тому COUNT(*) завжди отримує нуль рядків. Потрібно qty IS NULL.',
  },
  {
    id: 'sql-10-b6', kind: 'choice', title: 'Такт лінії', text: 'За зміну лінія має 27000 доступних секунд, а замовники чекають 450 деталей. Який такт?',
    options: ['60 секунд на деталь', '1 деталь за 16.7 секунди', '27 секунд на деталь', '450 секунд на деталь'], proof: { code: "SELECT 27000 / 450 || ' секунд на деталь'" },
    explain: 'Такт це доступний час, поділений на потрібну кількість: 27000 / 450 = 60. Якщо деталь роблять довше, план не виконати.',
  },
]

export const gaps: Record<string, string[][]> = {
  s100: [['ALL', 'COUNT', 'MAX'], ['UNIQUE', 'SUM', 'AVG']],
  s097: [['ORDER BY', 'WHERE'], ['GROUP BY', 'WHERE']],
  s205: [['ORDER BY', '>'], ['GROUP BY', '=']],
  s014: [['WHERE', 'UNION ALL', 'IS NULL'], ['HAVING', 'JOIN', '= NULL']],
}

export const topic: Topic = {
  id: 'sql-10', name: 'Агрегатні функції', sub: 'Порахувати показники так, щоб їм можна було вірити.', video: '8:43:36',
  can: ['порахувати рядки, заповнені й різні значення', 'згрупувати за кількома стовпцями або за виразом', 'порахувати відсоток браку, випуск за годину і такт', 'перевірити завантажені дані одним запитом'],
  atWork: 'Звіт про зміну: скільки зробили, скільки браку, скільки стояли. І перевірка, чи дані взагалі завантажилися правильно.',
  lessons: [
    {
      id: 'sql-10-1', title: 'COUNT, SUM, AVG і порожні значення', file: '10_aggregates.sql', video: '8:43:36',
      tasks: ['s096', 'sql-10-01', 'sql-10-02', 's103', 'sql-10-03', 's100', 's101', 'sql-10-04', 'sql-10-05'],
      theory: [
        {
          title: 'Три форми COUNT', text: 'COUNT(*) рахує рядки, COUNT(стовпець) лише заповнені значення. COUNT(DISTINCT стовпець) рахує різні значення без NULL.', tables: ['work_orders'],
          code: 'SELECT COUNT(*) AS orders,\n       COUNT(due) AS with_due,\n       COUNT(DISTINCT product) AS products\nFROM work_orders;', tryIt: 'Прибери DISTINCT і порівняй останнє число.', mistake: 'Рахувати різні значення без DISTINCT: повтори теж увійдуть.',
        },
        {
          title: 'SUM і AVG пропускають NULL', text: 'AVG ділить суму на кількість заповнених значень, а не на кількість рядків. Якщо порожнє справді означає нуль, постав COALESCE всередині AVG.', tables: ['materials'],
          code: 'SELECT AVG(min_stock) AS avg_known,\n       AVG(COALESCE(min_stock, 0)) AS avg_all\nFROM materials;', tryIt: 'Додай COUNT(*) і COUNT(min_stock): видно, на що ділить кожен AVG.', mistake: 'Замінювати невідоме нулем, не з’ясувавши, що означає порожня клітинка.',
        },
        {
          title: 'MIN, MAX і порожній набір', text: 'MIN і MAX працюють із числами, датами й текстом. Якщо жоден рядок не підійшов, вони та SUM дають NULL, а COUNT дає 0.', tables: ['stops'],
          code: "SELECT COUNT(*) AS stops_cnt,\n       MIN(stopped_on) AS first_stop,\n       MAX(stopped_on) AS last_stop,\n       SUM(minutes) AS stop_min\nFROM stops\nWHERE machine = 'M1';", tryIt: 'Заміни M1 на M5: про нього записів немає.', mistake: 'Чекати 0 від SUM. Якщо у звіті потрібен нуль, пиши COALESCE(SUM(minutes), 0).',
        },
      ],
    },
    {
      id: 'sql-10-2', title: 'Групи й перевірка даних', file: '10_groups_quality.sql', video: '8:43:36',
      tasks: ['s097', 'sql-10-06', 'sql-10-07', 'sql-10-08', 'sql-10-09', 'sql-10-10', 's205', 's014', 's015', 'sql-10-11'],
      theory: [
        {
          title: 'Група з кількох стовпців', text: 'GROUP BY line, status створює окрему групу для кожної пари значень. Порожні значення теж утворюють групу.', tables: ['machines'],
          code: 'SELECT line, status, COUNT(*) AS machines_cnt\nFROM machines\nGROUP BY line, status\nORDER BY line, status;', tryIt: 'Прибери status із SELECT і GROUP BY: груп стане менше.', mistake: 'Додати в GROUP BY зайвий стовпець. Групи розпадуться, і суми стануть меншими.',
        },
        {
          title: 'Група за виразом', text: 'У GROUP BY можна написати вираз, наприклад місяць дати. Усі рядки з однаковим результатом потраплять в одну групу.', tables: ['work_orders'],
          code: "SELECT DATE_TRUNC('month', due)::date AS month,\n       COUNT(*) AS orders,\n       SUM(qty) AS total_qty\nFROM work_orders\nGROUP BY DATE_TRUNC('month', due)::date;", tryIt: 'Заміни month на week у двох місцях.', mistake: 'Групувати за самим номером місяця: січень різних років складеться разом.',
        },
        {
          title: 'Пакет перевірок через UNION ALL', text: 'Кожна перевірка це окремий SELECT, який рахує погані рядки. UNION ALL складає їх в одну таблицю.', tables: ['production'],
          code: "SELECT 'scrap_null' AS check_name, COUNT(*) AS failed_rows\nFROM production\nWHERE scrap IS NULL\nUNION ALL\nSELECT 'scrap_too_big', COUNT(*)\nFROM production\nWHERE scrap > qty;", tryIt: 'Додай третю перевірку: qty менший або дорівнює нулю.', mistake: 'Рахувати всі рядки замість поганих. Після вдалого завантаження кожна перевірка має дати 0.',
        },
      ],
    },
    {
      id: 'sql-10-3', title: 'Показники виробництва', file: '10_kpi.sql', video: '8:43:36',
      tasks: ['sql-10-12', 'sql-10-13', 'sql-10-14', 'sql-10-15', 'sql-10-16', 'sql-10-17', 'sql-10-18'],
      theory: [
        {
          title: 'Відсоток рахують із сум', text: 'Спершу склади чисельник і знаменник, потім діли. Середнє готових відсотків дає малій партії таку саму вагу, як великій.', tables: ['production'],
          code: 'SELECT ROUND(SUM(scrap) * 100.0 / SUM(qty), 2) AS right_pct,\n       ROUND(AVG(scrap * 100.0 / qty), 2) AS wrong_pct\nFROM production\nWHERE scrap IS NOT NULL;', tryIt: 'Прибери WHERE і подивись, як упаде right_pct.', mistake: 'Ділити цілі числа: SUM(scrap) / SUM(qty) дає 0. Помнож на 100.0 до ділення.',
        },
        {
          title: 'Випуск за годину', text: 'Деталі лежать у production, години у shifts. З’єднай їх за верстатом і днем та поділи суму на суму.', tables: ['production', 'shifts'],
          code: "SELECT SUM(p.qty) AS qty,\n       SUM(s.hours) AS hours,\n       ROUND(SUM(p.qty) / SUM(s.hours), 2) AS per_hour\nFROM production p\nJOIN shifts s ON s.machine = p.machine\n             AND s.worked_on = p.work_date\nWHERE p.machine = 'M2';", tryIt: 'Прибери умову на день: qty і hours подвояться.', mistake: 'З’єднати лише за верстатом. Рядки помножаться, хоча саме per_hour може виглядати правильно.',
        },
        {
          title: 'Такт і OEE', text: 'Такт це доступні секунди, поділені на потрібну кількість деталей. OEE = Availability × Performance × Quality, тобто частка часу роботи, швидкості та придатних деталей.', tables: ['work_orders'],
          code: "SELECT SUM(qty) AS need_qty,\n       ROUND(27000.0 / SUM(qty), 1) AS takt_sec,\n       ROUND(0.90 * 0.95 * 0.98 * 100, 1) AS oee_pct\nFROM work_orders\nWHERE status = 'open';", tryIt: 'Зменш Performance з 0.95 до 0.70 і подивись на oee_pct.', mistake: 'Плутати такт із фактичним часом на деталь. Такт показує, скільки часу є, а не скільки пішло.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-10-${s}${n}`)),
  weak: {
    'sql-10-a1': 1, 'sql-10-a2': 2, 'sql-10-a3': 2, 'sql-10-a4': 3, 'sql-10-a5': 3, 'sql-10-a6': 2,
    'sql-10-b1': 1, 'sql-10-b2': 2, 'sql-10-b3': 2, 'sql-10-b4': 3, 'sql-10-b5': 2, 'sql-10-b6': 3,
  },
}
