import type { Task, Topic } from './types'

const KEY = "LOWER(TRIM(REGEXP_REPLACE(name, ' +', ' ', 'g')))"
const AMOUNT = "REPLACE(REPLACE(amount, '.', ''), ',', '.')::numeric"
const TS_KEY = "LOWER(TRIM(REPLACE(name, '  ', ' ')))" // REGEXP_REPLACE є лише в SQL Server 2025
const TS_AMOUNT = "CAST(REPLACE(REPLACE(amount, '.', ''), ',', '.') AS DECIMAL(12, 2))"
const master = (order: string) => `SELECT id, name_key, unit\nFROM (\n  SELECT id, unit,\n         ${KEY} AS name_key,\n         ROW_NUMBER() OVER (\n           PARTITION BY ${KEY}, unit\n           ORDER BY ${order}\n         ) AS rn\n  FROM material_master\n) AS t\nWHERE rn = 1;`

export const tasks: Task[] = [
  // ---- заняття 1: п’ять перевірок
  {
    id: 'sql-18-01', kind: 'choice', text: 'Датчик зламався й записав температуру -999. Яка перевірка це знайде?',
    options: ['Діапазон: значення поза можливими межами', 'Повнота: значення не вписано', 'Унікальність: значення повторюється', 'Зв’язок: коду немає в довіднику'],
    explain: 'Поле заповнене, тому перевірка на порожні його пропустить. Межі називає той, хто знає процес, наприклад майстер лінії.',
  },
  {
    id: 'sql-18-02', kind: 'code', title: 'Повнота: чого бракує', tables: ['inspections'],
    text: 'Один рядок зі стовпцями all_rows, no_part, no_machine, no_temp: скільки всього рядків і в скількох порожні part_no, machine, temp.',
    right: ['SELECT COUNT(*) AS all_rows,\n       COUNT(*) - COUNT(part_no) AS no_part,\n       COUNT(*) - COUNT(machine) AS no_machine,\n       COUNT(*) - COUNT(temp) AS no_temp\nFROM inspections;', 'SELECT COUNT(*) AS all_rows,\n       COUNT(*) FILTER (WHERE part_no IS NULL) AS no_part,\n       COUNT(*) FILTER (WHERE machine IS NULL) AS no_machine,\n       COUNT(*) FILTER (WHERE temp IS NULL) AS no_temp\nFROM inspections;'],
    wrong: ['SELECT COUNT(*) AS all_rows, COUNT(part_no) AS no_part, COUNT(machine) AS no_machine, COUNT(temp) AS no_temp FROM inspections;', 'SELECT COUNT(*) AS all_rows, COUNT(*) FILTER (WHERE part_no = NULL) AS no_part, COUNT(*) FILTER (WHERE machine = NULL) AS no_machine, COUNT(*) FILTER (WHERE temp = NULL) AS no_temp FROM inspections;'],
    hints: ['COUNT(*) рахує всі рядки, а COUNT(стовпець) лише заповнені.', 'Порожніх стільки: COUNT(*) - COUNT(part_no).'],
    explain: 'Одним запитом видно, де саме бракує даних. Порожній рядок \'\' COUNT вважає заповненим, його треба шукати окремо.', tsql: 'same',
    then: {
      kind: 'change', title: 'Скільки заповнено, у відсотках', text: 'Зміни запит: один стовпець filled_pct, тобто частка рядків із заповненим temp у відсотках, до 1 знака.', explain: 'Відсоток зручніше порівнювати між днями. 100.0 потрібне, щоб ділення не стало цілим.',
      right: ['SELECT ROUND(COUNT(temp) * 100.0 / COUNT(*), 1) AS filled_pct\nFROM inspections;'], wrong: ['SELECT COUNT(temp) * 100 / COUNT(*) AS filled_pct FROM inspections;', 'SELECT ROUND((COUNT(*) - COUNT(temp)) * 100.0 / COUNT(*), 1) AS filled_pct FROM inspections;'],
    },
  },
  {
    id: 'sql-18-03', kind: 'code', title: 'Унікальність: номер двічі', tables: ['inspections'],
    text: 'Деталь перевіряють один раз. Знайди номери part_no, які трапляються більше ніж раз. Стовпці part_no і n.',
    right: ['SELECT part_no, COUNT(*) AS n\nFROM inspections\nGROUP BY part_no\nHAVING COUNT(*) > 1;'],
    wrong: ['SELECT part_no, COUNT(*) AS n FROM inspections GROUP BY part_no;', 'SELECT part_no, COUNT(*) AS n FROM inspections GROUP BY part_no, checked_on HAVING COUNT(*) > 1;', 'SELECT DISTINCT part_no, 1 AS n FROM inspections;'],
    hints: ['Згрупуй рядки за номером і порахуй їх у кожній групі.', 'Умову на COUNT(*) пишуть у HAVING, а не у WHERE.'],
    explain: 'У групі мають бути лише стовпці, які разом мали б бути унікальними. Зайва дата в GROUP BY сховала б цей дублікат.', tsql: 'same',
    then: {
      kind: 'line', quote: 'HAVING COUNT(*) > 1', ask: 'Що показав би запит, якби порожніх part_no було два?',
      options: ['Рядок, де part_no NULL, а n дорівнює 2', 'Нічого: GROUP BY пропускає NULL', 'Два окремі рядки з NULL'], explain: 'GROUP BY збирає всі NULL в одну групу. Порожні номери краще винести в перевірку повноти.',
      proof: 'SELECT (SELECT COUNT(*) FROM (VALUES (NULL::text), (NULL)) AS v(p) GROUP BY p HAVING COUNT(*) > 1) = 2',
    },
  },
  {
    id: 'sql-18-04', kind: 'code', title: 'Формат: номер деталі', tables: ['inspections'],
    text: 'Правильний номер: P, дефіс і рівно чотири цифри, наприклад P-1001. Знайди рядки з іншим записом: id і part_no. Порожні номери сюди не входять.',
    right: ["SELECT id, part_no\nFROM inspections\nWHERE part_no !~ '^P-[0-9]{4}$';", "SELECT id, part_no\nFROM inspections\nWHERE part_no NOT SIMILAR TO 'P-[0-9]{4}';"],
    wrong: ["SELECT id, part_no FROM inspections WHERE part_no NOT LIKE 'P-____';", "SELECT id, part_no FROM inspections WHERE part_no !~ 'P-[0-9]{4}';", "SELECT id, part_no FROM inspections WHERE part_no ~ '^P-[0-9]{4}$';", "SELECT id, part_no FROM inspections WHERE part_no IS NULL OR part_no !~ '^P-[0-9]{4}$';"],
    hints: ['LIKE не вміє сказати «лише цифра». Для цього є шаблони: ~ означає «підходить», !~ «не підходить».', '[0-9]{4} це чотири цифри, ^ початок тексту, $ його кінець.'],
    explain: 'У P-10O6 замість нуля стоїть літера O: на око її не видно. Без ^ і $ номер P-10081 пройшов би перевірку.',
    tsql: "SELECT id, part_no\nFROM inspections\nWHERE part_no NOT LIKE 'P-[0-9][0-9][0-9][0-9]';",
    then: {
      kind: 'change', title: 'Скільки номерів правильні', text: 'Зміни запит: одне число у стовпці ok, скільки рядків мають правильний номер.', explain: 'Дублікат P-1002 теж має правильний формат. Кожна перевірка бачить лише свою проблему.',
      right: ["SELECT COUNT(*) AS ok\nFROM inspections\nWHERE part_no ~ '^P-[0-9]{4}$';"], wrong: ["SELECT COUNT(*) AS ok FROM inspections WHERE part_no ~ 'P-[0-9]{4}';", 'SELECT COUNT(part_no) AS ok FROM inspections;'],
    },
  },
  {
    id: 'sql-18-05', kind: 'fill', text: 'Діапазон: знайди рядки, де температура поза 5–60 або відсоток браку поза 0–100.',
    code: 'SELECT id, temp, scrap_pct\nFROM inspections\nWHERE temp NOT [[BETWEEN]] 5 AND 60\n   [[OR]] scrap_pct NOT BETWEEN 0 AND 100;',
    explain: 'BETWEEN бере обидві межі. Порожнє значення не всередині й не зовні, тому рядок 8 у результат не потрапляє.',
  },
  {
    id: 'sql-18-06', kind: 'code', title: 'Зв’язок із довідником', tables: ['inspections', 'machines'],
    text: 'Знайди перевірки з верстатом, якого немає в machines: id і machine. Порожній верстат це проблема повноти, його не показуй.',
    right: ['SELECT i.id, i.machine\nFROM inspections AS i\nLEFT JOIN machines AS m ON m.machine = i.machine\nWHERE m.machine IS NULL\n  AND i.machine IS NOT NULL;', 'SELECT id, machine\nFROM inspections AS i\nWHERE machine IS NOT NULL\n  AND NOT EXISTS (SELECT 1 FROM machines AS m WHERE m.machine = i.machine);'],
    wrong: ['SELECT i.id, i.machine FROM inspections AS i LEFT JOIN machines AS m ON m.machine = i.machine WHERE m.machine IS NULL;', 'SELECT i.id, i.machine FROM inspections AS i JOIN machines AS m ON m.machine = i.machine;', 'SELECT i.id, i.machine FROM inspections AS i JOIN machines AS m ON m.machine <> i.machine;'],
    hints: ['Потрібні рядки, яким не знайшлося пари. Їх лишає LEFT JOIN.', 'WHERE m.machine IS NULL AND i.machine IS NOT NULL.'],
    explain: 'M9 схожий на описку. Зовнішній ключ не пустив би такий рядок у таблицю, але в сирих даних ключів зазвичай немає.', tsql: 'same',
    then: {
      kind: 'change', title: 'Перевірка в інший бік', text: 'Зміни запит: верстати з machines, для яких немає жодної перевірки. Стовпець machine.', explain: 'Тепер основна таблиця machines. M4 і M5 ніхто не перевіряв, і це теж питання до даних.',
      right: ['SELECT m.machine\nFROM machines AS m\nLEFT JOIN inspections AS i ON i.machine = m.machine\nWHERE i.id IS NULL;', 'SELECT machine FROM machines EXCEPT SELECT machine FROM inspections;'], wrong: ['SELECT m.machine FROM machines AS m JOIN inspections AS i ON i.machine = m.machine;'],
    },
  },
  {
    id: 'sql-18-07', kind: 'bug', text: 'Перевірка температури завжди показує 0, хоча -999 у таблиці є. У якому рядку помилка?',
    code: "SELECT 'temp' AS check_name,\n       COUNT(*) AS bad\nFROM inspections\nWHERE temp < 5 AND temp > 60;", lines: [4],
    explain: 'Число не буває водночас меншим за 5 і більшим за 60. Потрібне OR. Нову перевірку випробуй на рядку, про який точно знаєш, що він поганий.',
  },
  {
    id: 'sql-18-08', kind: 'code', title: 'Один звіт про всі перевірки', tables: ['inspections'],
    text: 'Зведи три перевірки в таблицю зі стовпцями check_name і bad: no_part (порожній part_no), bad_part (не P, дефіс і чотири цифри), bad_temp (поза 5–60).',
    right: ["SELECT 'no_part' AS check_name, COUNT(*) AS bad\nFROM inspections\nWHERE part_no IS NULL\nUNION ALL\nSELECT 'bad_part', COUNT(*)\nFROM inspections\nWHERE part_no !~ '^P-[0-9]{4}$'\nUNION ALL\nSELECT 'bad_temp', COUNT(*)\nFROM inspections\nWHERE temp NOT BETWEEN 5 AND 60;"],
    wrong: ["SELECT 'no_part' AS check_name, COUNT(part_no) AS bad FROM inspections WHERE part_no IS NULL UNION ALL SELECT 'bad_part', COUNT(*) FROM inspections WHERE part_no !~ '^P-[0-9]{4}$' UNION ALL SELECT 'bad_temp', COUNT(*) FROM inspections WHERE temp NOT BETWEEN 5 AND 60;", "SELECT 'no_part' AS check_name, COUNT(*) AS bad FROM inspections WHERE part_no IS NULL UNION ALL SELECT 'bad_part', COUNT(*) FROM inspections WHERE part_no ~ '^P-[0-9]{4}$' UNION ALL SELECT 'bad_temp', COUNT(*) FROM inspections WHERE temp NOT BETWEEN 5 AND 60;"],
    hints: ['Кожна перевірка це окремий SELECT з одним рядком: назва в лапках і COUNT(*).', 'Склей їх через UNION ALL. Назви стовпців беруться з першого SELECT.'],
    explain: 'Такий звіт можна запускати щодня: коли bad більше за нуль, дані ще не готові для звіту.',
    tsql: "SELECT 'no_part' AS check_name, COUNT(*) AS bad\nFROM inspections\nWHERE part_no IS NULL\nUNION ALL\nSELECT 'bad_part', COUNT(*)\nFROM inspections\nWHERE part_no NOT LIKE 'P-[0-9][0-9][0-9][0-9]'\nUNION ALL\nSELECT 'bad_temp', COUNT(*)\nFROM inspections\nWHERE temp NOT BETWEEN 5 AND 60;",
    then: {
      kind: 'change', title: 'Ще одна перевірка', text: 'Додай четвертий рядок bad_date: перевірки з датою після 31.12.2026.', explain: 'Рік 2062 замість 2026: переставлені цифри. Таку помилку теж ловить діапазон.',
      right: ["SELECT 'no_part' AS check_name, COUNT(*) AS bad\nFROM inspections\nWHERE part_no IS NULL\nUNION ALL\nSELECT 'bad_part', COUNT(*)\nFROM inspections\nWHERE part_no !~ '^P-[0-9]{4}$'\nUNION ALL\nSELECT 'bad_temp', COUNT(*)\nFROM inspections\nWHERE temp NOT BETWEEN 5 AND 60\nUNION ALL\nSELECT 'bad_date', COUNT(*)\nFROM inspections\nWHERE checked_on > '2026-12-31';"],
      wrong: ["SELECT 'bad_date' AS check_name, COUNT(*) AS bad FROM inspections WHERE checked_on > '2026-12-31';"],
    },
  },
  // ---- заняття 2: довідники й головний запис
  {
    id: 'sql-18-09', kind: 'choice', text: 'Один матеріал записано в довіднику тричі. Що таке головний запис?',
    options: ['Один запис, на який мають посилатися всі інші таблиці', 'Перший рядок у таблиці', 'Запис із найбільшою ціною', 'Копія довідника для звітів'],
    explain: 'Німецькою довідникові дані звуться Stammdaten, а помилки в них розходяться по всіх замовленнях і складах.',
  },
  {
    id: 'sql-18-10', kind: 'code', title: 'Дублікати з різним записом', tables: ['material_master'],
    text: 'Знайди матеріали, записані кілька разів. Зведи назву до name_key: малі літери, без пробілів по краях, один пробіл між словами. Дублікат має той самий name_key і той самий unit. Стовпці name_key, unit, n.',
    right: [`SELECT ${KEY} AS name_key,\n       unit,\n       COUNT(*) AS n\nFROM material_master\nGROUP BY name_key, unit\nHAVING COUNT(*) > 1;`],
    wrong: ['SELECT LOWER(TRIM(name)) AS name_key, unit, COUNT(*) AS n FROM material_master GROUP BY 1, 2 HAVING COUNT(*) > 1;', 'SELECT name AS name_key, unit, COUNT(*) AS n FROM material_master GROUP BY 1, 2 HAVING COUNT(*) > 1;', `SELECT ${KEY} AS name_key, MIN(unit) AS unit, COUNT(*) AS n FROM material_master GROUP BY 1 HAVING COUNT(*) > 1;`],
    hints: ['LOWER прибирає різницю в регістрі, TRIM пробіли по краях. Лишаються два пробіли всередині BOLT  M8.', "REGEXP_REPLACE(name, ' +', ' ', 'g') замінює кілька пробілів одним."],
    explain: 'Ключ порівняння лише для пошуку, саму назву він не змінює. Без REGEXP_REPLACE один із трьох болтів загубився б.',
    tsql: `SELECT ${TS_KEY} AS name_key,\n       unit,\n       COUNT(*) AS n\nFROM material_master\nGROUP BY ${TS_KEY}, unit\nHAVING COUNT(*) > 1;`,
    then: {
      kind: 'line', quote: 'GROUP BY', ask: 'Paint теж записано двічі. Чому його немає в результаті?',
      options: ['У записів різні одиниці: l і kg', 'У записів різні постачальники', 'Перша літера велика'], explain: 'Фарба в літрах і фарба в кілограмах мають різний облік. Однакова назва ще не означає дубліката.',
      proof: "SELECT COUNT(DISTINCT unit) = 2 AND COUNT(DISTINCT supplier) = 1 FROM material_master WHERE name = 'Paint'",
    },
  },
  {
    id: 'sql-18-11', kind: 'choice', text: 'Яке правило головного запису найкраще?',
    options: ['Спершу заповнений постачальник, потім найновіша дата, потім менший id', 'Той, який здається правильним людині, що прибирає дані', 'Будь-який: дублікати однакові', 'Той, який база поверне першим'],
    explain: 'Правило має давати ту саму відповідь щоразу й для кожної групи. Менший id наприкінці потрібен, коли все інше збіглося.',
  },
  {
    id: 'sql-18-12', kind: 'code', title: 'Вибрати головний запис', tables: ['material_master'],
    text: 'Для кожної пари name_key і unit вибери головний запис: спершу той, де supplier заповнено, серед них найновіший за updated_at. Стовпці id, name_key, unit. Матеріали без дублікатів теж показуй.',
    right: [master('supplier IS NULL, updated_at DESC'), `SELECT DISTINCT ON (name_key, unit) id, name_key, unit\nFROM (\n  SELECT *, ${KEY} AS name_key\n  FROM material_master\n) AS t\nORDER BY name_key, unit, supplier IS NULL, updated_at DESC;`],
    wrong: [master('updated_at DESC'), master('supplier, updated_at'), master('supplier IS NULL, updated_at'), master('supplier IS NULL, updated_at DESC').replace(', unit\n           ORDER', '\n           ORDER')],
    hints: ['Пронумеруй записи в кожній групі через ROW_NUMBER і лиши перший номер.', 'ORDER BY supplier IS NULL, updated_at DESC: false стоїть перед true, тому заповнені йдуть першими.'],
    explain: 'Найновіший болт це id 2, але в нього немає постачальника. Тому головним став id 3.',
    tsql: master('CASE WHEN supplier IS NULL THEN 1 ELSE 0 END, updated_at DESC').replaceAll(KEY, TS_KEY),
    then: {
      kind: 'change', title: 'Інше правило', text: 'Зміни правило: головним стає запис із найменшим id. Стовпці ті самі.', explain: 'Головні записи стали іншими, хоча дані ті самі. Тому правило узгоджують до чищення, а не після.',
      right: [master('id')], wrong: [master('id DESC')],
    },
  },
  {
    id: 'sql-18-13', kind: 'fill', text: 'Перш ніж прибирати дублікати, збери з групи те, чого бракує головному запису. Візьми заповненого постачальника й дату останньої зміни.',
    code: 'SELECT LOWER(TRIM(name)) AS name_key,\n       unit,\n       [[MAX|MIN]](supplier) AS supplier,\n       [[MAX]](updated_at) AS updated_at\nFROM material_master\nGROUP BY LOWER(TRIM(name)), unit;',
    explain: 'MAX і MIN пропускають NULL, тому беруть заповнене значення. Якщо в групі два різні постачальники, таке рішення має прийняти людина.',
  },
  {
    id: 'sql-18-14', kind: 'code', title: 'Перевести посилання', tables: ['stock_moves', 'material_map'], probe: 'SELECT id, material_id, qty FROM stock_moves ORDER BY id',
    text: 'У material_map для кожного старого id записано головний: master_id. Зміни stock_moves так, щоб material_id вказував на головний запис.',
    right: ['UPDATE stock_moves AS s\nSET material_id = m.master_id\nFROM material_map AS m\nWHERE m.old_id = s.material_id;', 'UPDATE stock_moves SET material_id = COALESCE((SELECT master_id FROM material_map WHERE old_id = material_id), material_id);'],
    wrong: ['UPDATE stock_moves AS s SET material_id = m.master_id FROM material_map AS m WHERE m.master_id = s.material_id;', 'UPDATE stock_moves AS s SET material_id = m.master_id FROM material_map AS m;', 'UPDATE stock_moves SET material_id = (SELECT master_id FROM material_map WHERE old_id = material_id);'],
    hints: ['Друга таблиця стоїть у FROM, умова з’єднання у WHERE.', 'Зараз у stock_moves старий номер, тому він має збігтися з old_id.'],
    explain: 'Спершу переводять посилання, потім прибирають дублікати. Інакше рухи складу вказували б на записи, яких уже немає.',
    tsql: 'UPDATE s\nSET material_id = m.master_id\nFROM stock_moves AS s\nJOIN material_map AS m ON m.old_id = s.material_id;',
    then: {
      kind: 'line', quote: 'WHERE', ask: 'Що сталося з рухом, де material_id дорівнює 99?',
      options: ['Лишився 99, бо такого old_id немає', 'Став NULL', 'Рядок зник'], explain: 'Такі залишки варто порахувати окремо: це помилка зв’язку, а не дублікат.',
      proof: 'UPDATE stock_moves AS s SET material_id = m.master_id FROM material_map AS m WHERE m.old_id = s.material_id; SELECT material_id = 99 FROM stock_moves WHERE id = 7',
    },
  },
  {
    id: 'sql-18-15', kind: 'bug', text: 'Треба лишити в кожній групі найменший id, а решту прибрати. Запит прибирає не те. У якому рядку помилка?',
    code: 'DELETE FROM material_master\nWHERE id IN (\n  SELECT MIN(id)\n  FROM material_master\n  GROUP BY LOWER(TRIM(name)), unit\n);', lines: [2],
    explain: 'IN прибирає саме ті записи, які мали лишитися. Потрібне NOT IN. Перед DELETE запусти SELECT з тією самою умовою.',
  },
  // ---- заняття 3: перенесення даних
  {
    id: 'sql-18-16', kind: 'choice', text: 'У старій системі 6 замовлень, у новій теж 6. Що це доводить?',
    options: ['Лише те, що кількість збіглася', 'Що всі замовлення перенесено', 'Що дублікатів немає', 'Що суми правильні'],
    explain: 'Одне замовлення могло зникнути, а інше подвоїтися. Тому звіряють ще номери, суми й поля.',
  },
  {
    id: 'sql-18-17', kind: 'code', title: 'Відповідність полів', tables: ['legacy_orders', 'status_map'],
    text: 'Приведи legacy_orders до типів нової системи: order_no, order_date (дата) і amount (число). У старій системі дата має вигляд 05.01.2026, а сума 1.250,50.',
    right: [`SELECT order_no,\n       TO_DATE(order_date, 'DD.MM.YYYY') AS order_date,\n       ${AMOUNT} AS amount\nFROM legacy_orders;`],
    wrong: [`SELECT order_no, TO_DATE(order_date, 'MM.DD.YYYY') AS order_date, ${AMOUNT} AS amount FROM legacy_orders;`, "SELECT order_no, TO_DATE(order_date, 'DD.MM.YYYY') AS order_date, REPLACE(amount, ',', '.')::numeric AS amount FROM legacy_orders;", `SELECT order_no, order_date, ${AMOUNT} AS amount FROM legacy_orders;`, "SELECT order_no, TO_DATE(order_date, 'DD.MM.YYYY') AS order_date, REPLACE(REPLACE(amount, '.', ''), ',', '')::numeric AS amount FROM legacy_orders;"],
    hints: ['Для дати є TO_DATE із шаблоном. У сумі крапка ділить тисячі, а кома дробову частину.', 'Спершу прибери крапки, потім заміни кому на крапку: REPLACE(REPLACE(amount, \'.\', \'\'), \',\', \'.\')::numeric.'],
    explain: 'Порядок замін важливий: якщо спершу замінити кому, обидві крапки стануть однаковими. Порожня сума лишилася порожньою.',
    tsql: `SELECT order_no,\n       CONVERT(date, order_date, 104) AS order_date,\n       ${TS_AMOUNT} AS amount\nFROM legacy_orders;`,
    then: {
      kind: 'change', title: 'Коди станів', text: 'Зміни запит: order_no і status зі status_map замість коду state. Замовлення з невідомим кодом лиши, status буде порожнім.', explain: 'LEFT JOIN показує A-4: коду X немає в таблиці відповідності. Звичайний JOIN мовчки відкинув би це замовлення.',
      right: ['SELECT l.order_no, s.status\nFROM legacy_orders AS l\nLEFT JOIN status_map AS s ON s.state = l.state;'], wrong: ['SELECT l.order_no, s.status FROM legacy_orders AS l JOIN status_map AS s ON s.state = l.state;'],
    },
  },
  {
    id: 'sql-18-18', kind: 'code', title: 'Звірка кількості й сум', tables: ['legacy_orders', 'erp_orders'],
    text: 'Один рядок зі стовпцями old_n, new_n, old_sum, new_sum: кількість рядків і сума amount у legacy_orders та erp_orders. Стару суму переведи з вигляду 1.250,50 у число.',
    right: [`SELECT\n  (SELECT COUNT(*) FROM legacy_orders) AS old_n,\n  (SELECT COUNT(*) FROM erp_orders) AS new_n,\n  (SELECT SUM(${AMOUNT}) FROM legacy_orders) AS old_sum,\n  (SELECT SUM(amount) FROM erp_orders) AS new_sum;`, `WITH o AS (SELECT COUNT(*) AS old_n, SUM(${AMOUNT}) AS old_sum FROM legacy_orders), n AS (SELECT COUNT(*) AS new_n, SUM(amount) AS new_sum FROM erp_orders) SELECT old_n, new_n, old_sum, new_sum FROM o CROSS JOIN n;`],
    wrong: [`SELECT COUNT(*) AS old_n, COUNT(*) AS new_n, SUM(REPLACE(REPLACE(l.amount, '.', ''), ',', '.')::numeric) AS old_sum, SUM(e.amount) AS new_sum FROM legacy_orders l JOIN erp_orders e ON e.order_no = l.order_no;`, "SELECT (SELECT COUNT(*) FROM legacy_orders) AS old_n, (SELECT COUNT(*) FROM erp_orders) AS new_n, (SELECT SUM(REPLACE(REPLACE(amount, '.', ''), ',', '')::numeric) FROM legacy_orders) AS old_sum, (SELECT SUM(amount) FROM erp_orders) AS new_sum;"],
    hints: ['Кожне число порахуй окремим підзапитом у SELECT, без JOIN.', `Стара сума: SUM(${AMOUNT}).`],
    explain: 'Кількість однакова, а сума менша більш ніж удвічі. JOIN тут шкодить: він сам губить і подвоює рядки.',
    tsql: `SELECT\n  (SELECT COUNT(*) FROM legacy_orders) AS old_n,\n  (SELECT COUNT(*) FROM erp_orders) AS new_n,\n  (SELECT SUM(${TS_AMOUNT}) FROM legacy_orders) AS old_sum,\n  (SELECT SUM(amount) FROM erp_orders) AS new_sum;`,
    then: {
      kind: 'change', title: 'Порахуй номери', text: 'Зміни запит: стовпці old_ids і new_ids, тобто скільки різних order_no у кожній таблиці.', explain: 'Різних номерів 6 і 5. Отже, одне замовлення загубилося, а якесь інше записано двічі.',
      right: ['SELECT\n  (SELECT COUNT(DISTINCT order_no) FROM legacy_orders) AS old_ids,\n  (SELECT COUNT(DISTINCT order_no) FROM erp_orders) AS new_ids;'], wrong: ['SELECT (SELECT COUNT(order_no) FROM legacy_orders) AS old_ids, (SELECT COUNT(order_no) FROM erp_orders) AS new_ids;'],
    },
  },
  {
    id: 'sql-18-19', kind: 'fill', text: 'Знайди номери, які є в старій системі, але не потрапили в нову.',
    code: 'SELECT order_no\nFROM [[legacy_orders]]\n[[EXCEPT]]\nSELECT order_no\nFROM erp_orders;',
    explain: 'EXCEPT лишає рядки першого запиту, яких немає в другому. Якщо поміняти таблиці місцями, знайдеться зайве в новій системі.',
  },
  {
    id: 'sql-18-20', kind: 'code', title: 'Загублені й подвоєні', tables: ['legacy_orders', 'erp_orders'],
    text: 'Для кожного order_no зі старої системи порахуй n, скільки разів він є в erp_orders. Покажи лише ті, де n не дорівнює 1.',
    right: ['SELECT l.order_no, COUNT(e.order_no) AS n\nFROM legacy_orders AS l\nLEFT JOIN erp_orders AS e ON e.order_no = l.order_no\nGROUP BY l.order_no\nHAVING COUNT(e.order_no) <> 1;'],
    wrong: ['SELECT l.order_no, COUNT(*) AS n FROM legacy_orders AS l LEFT JOIN erp_orders AS e ON e.order_no = l.order_no GROUP BY l.order_no HAVING COUNT(*) <> 1;', 'SELECT l.order_no, COUNT(e.order_no) AS n FROM legacy_orders AS l JOIN erp_orders AS e ON e.order_no = l.order_no GROUP BY l.order_no HAVING COUNT(e.order_no) <> 1;', 'SELECT l.order_no, COUNT(e.order_no) AS n FROM legacy_orders AS l LEFT JOIN erp_orders AS e ON e.order_no = l.order_no GROUP BY l.order_no;'],
    hints: ['LEFT JOIN збереже й ті замовлення, яких у новій системі немає.', 'Рахуй COUNT(e.order_no), а не COUNT(*): для загубленого це буде 0.'],
    explain: 'COUNT(*) порахував би порожню пару як 1, і A-4 лишилося б непоміченим.', tsql: 'same',
    then: {
      kind: 'line', quote: 'LEFT JOIN', ask: 'Чого не знайде цей запит?',
      options: ['Замовлень, які є лише в новій системі', 'Замовлень, які загубилися', 'Замовлень, які подвоїлися'], explain: 'Основою є legacy_orders, тож зайве в новій системі не видно. Для цього потрібна перевірка в інший бік або FULL JOIN.',
      proof: "INSERT INTO erp_orders (order_no) VALUES ('Z-9'); SELECT COUNT(*) = 0 FROM (SELECT l.order_no FROM legacy_orders AS l LEFT JOIN erp_orders AS e ON e.order_no = l.order_no GROUP BY l.order_no HAVING COUNT(e.order_no) <> 1) AS t WHERE order_no = 'Z-9'",
    },
  },
  {
    id: 'sql-18-21', kind: 'bug', text: 'Запит порівнює ціни у двох довідниках. Матеріал, де ціна порожня лише з одного боку, він не покаже. У якому рядку причина?',
    code: 'SELECT a.id, a.price AS old_price, b.price AS new_price\nFROM materials AS a\nJOIN material_master AS b ON b.id = a.id\nWHERE a.price <> b.price;', lines: [4],
    explain: 'Порівняння з NULL дає NULL, і рядок зникає. IS DISTINCT FROM вважає NULL і число різними.',
  },
  {
    id: 'sql-18-22', kind: 'code', title: 'Звірка кожного поля', tables: ['legacy_orders', 'erp_orders'],
    text: 'Знайди замовлення, де після перенесення змінилася дата або сума. Стовпці order_no, old_date, new_date, old_amount, new_amount. Порожнє з обох боків не вважай різницею.',
    right: [`WITH l AS (\n  SELECT order_no,\n         TO_DATE(order_date, 'DD.MM.YYYY') AS old_date,\n         ${AMOUNT} AS old_amount\n  FROM legacy_orders\n)\nSELECT l.order_no, l.old_date, e.order_date AS new_date,\n       l.old_amount, e.amount AS new_amount\nFROM l\nJOIN erp_orders AS e ON e.order_no = l.order_no\nWHERE l.old_date <> e.order_date\n   OR l.old_amount IS DISTINCT FROM e.amount;`],
    wrong: [`WITH l AS (SELECT order_no, TO_DATE(order_date, 'DD.MM.YYYY') AS old_date, ${AMOUNT} AS old_amount FROM legacy_orders) SELECT l.order_no, l.old_date, e.order_date AS new_date, l.old_amount, e.amount AS new_amount FROM l JOIN erp_orders AS e ON e.order_no = l.order_no WHERE l.old_amount IS DISTINCT FROM e.amount;`, `WITH l AS (SELECT order_no, TO_DATE(order_date, 'DD.MM.YYYY') AS old_date, ${AMOUNT} AS old_amount FROM legacy_orders) SELECT l.order_no, l.old_date, e.order_date AS new_date, l.old_amount, e.amount AS new_amount FROM l JOIN erp_orders AS e ON e.order_no = l.order_no;`, `WITH l AS (SELECT order_no, TO_DATE(order_date, 'DD.MM.YYYY') AS old_date, ${AMOUNT} AS old_amount FROM legacy_orders) SELECT l.order_no, l.old_date, e.order_date AS new_date, l.old_amount, e.amount AS new_amount FROM l JOIN erp_orders AS e ON e.order_no = l.order_no WHERE l.old_date <> e.order_date AND l.old_amount IS DISTINCT FROM e.amount;`],
    hints: ['Спершу в CTE приведи старі дату й суму до типів нової системи.', 'З’єднай за order_no, а у WHERE постав дві умови через OR. Для суми візьми IS DISTINCT FROM.'],
    explain: 'В A-2 день і місяць помінялися місцями, в A-5 сума 2.000,00 стала двійкою. Обидві помилки кількість рядків не показує.',
    tsql: `WITH l AS (\n  SELECT order_no,\n         CONVERT(date, order_date, 104) AS old_date,\n         ${TS_AMOUNT} AS old_amount\n  FROM legacy_orders\n)\nSELECT l.order_no, l.old_date, e.order_date AS new_date,\n       l.old_amount, e.amount AS new_amount\nFROM l\nJOIN erp_orders AS e ON e.order_no = l.order_no\nWHERE l.old_date <> e.order_date\n   OR l.old_amount IS DISTINCT FROM e.amount; -- з SQL Server 2022`,
    then: {
      kind: 'line', quote: 'IS DISTINCT FROM', ask: 'Чому для суми тут IS DISTINCT FROM, а не <>?',
      options: ['Воно помітить, якщо сума порожня лише з одного боку', 'Воно порівнює числа точніше', 'Воно прибирає дублікати'], explain: 'NULL <> 5 дає NULL, і рядок не потрапляє в результат. NULL IS DISTINCT FROM 5 дає true.',
      proof: 'SELECT (NULL::int IS DISTINCT FROM 5) AND (NULL::int <> 5) IS NULL',
    },
  },
  // ---- перевірка, набір a
  {
    id: 'sql-18-a1', kind: 'code', title: 'Порожні адреси', tables: ['raw_contacts'],
    text: 'Один рядок: all_rows і no_email. Порожньою вважай і NULL, і рядок без жодного символу або лише з пробілів.',
    right: ["SELECT COUNT(*) AS all_rows,\n       COUNT(*) FILTER (WHERE TRIM(COALESCE(email, '')) = '') AS no_email\nFROM raw_contacts;", "SELECT COUNT(*) AS all_rows, COUNT(*) - COUNT(NULLIF(TRIM(email), '')) AS no_email FROM raw_contacts;"],
    wrong: ['SELECT COUNT(*) AS all_rows, COUNT(*) - COUNT(email) AS no_email FROM raw_contacts;', "SELECT COUNT(*) AS all_rows, COUNT(*) FILTER (WHERE email = '') AS no_email FROM raw_contacts;", 'SELECT COUNT(*) AS all_rows, COUNT(email) AS no_email FROM raw_contacts;'],
    explain: 'COUNT(email) вважає порожній рядок заповненим. NULLIF або COALESCE зводить обидва випадки до одного.',
    tsql: "SELECT COUNT(*) AS all_rows,\n       COUNT(*) - COUNT(NULLIF(TRIM(email), '')) AS no_email\nFROM raw_contacts;",
  },
  {
    id: 'sql-18-a2', kind: 'code', title: 'Невідомий оператор', tables: ['shifts', 'operators'],
    text: 'Знайди зміни з operator_id, якого немає в operators: id і operator_id. Зміни без оператора не показуй.',
    right: ['SELECT s.id, s.operator_id\nFROM shifts AS s\nLEFT JOIN operators AS o ON o.id = s.operator_id\nWHERE o.id IS NULL\n  AND s.operator_id IS NOT NULL;', 'SELECT id, operator_id FROM shifts WHERE operator_id NOT IN (SELECT id FROM operators);'],
    wrong: ['SELECT s.id, s.operator_id FROM shifts AS s LEFT JOIN operators AS o ON o.id = s.operator_id WHERE o.id IS NULL;', 'SELECT s.id, s.operator_id FROM shifts AS s JOIN operators AS o ON o.id = s.operator_id;'],
    explain: 'Оператор 9 є помилкою зв’язку, а порожній operator_id помилкою повноти. Їх виправляють різні люди.', tsql: 'same',
  },
  {
    id: 'sql-18-a3', kind: 'code', title: 'Прибрати дублікати', tables: ['material_master'], probe: 'SELECT id, name, unit FROM material_master ORDER BY id',
    text: 'Прибери з material_master дублікати, лиши в кожній групі найменший id. Група: та сама назва без різниці в регістрі й зайвих пробілах, також усередині назви, і той самий unit.',
    right: [`DELETE FROM material_master\nWHERE id NOT IN (\n  SELECT MIN(id)\n  FROM material_master\n  GROUP BY ${KEY}, unit\n);`],
    wrong: ['DELETE FROM material_master WHERE id NOT IN (SELECT MIN(id) FROM material_master GROUP BY LOWER(TRIM(name)), unit);', `DELETE FROM material_master WHERE id NOT IN (SELECT MIN(id) FROM material_master GROUP BY ${KEY});`, `DELETE FROM material_master WHERE id IN (SELECT MIN(id) FROM material_master GROUP BY ${KEY}, unit);`],
    explain: 'Лишаються 1, 4, 5, 6 і 8. Paint із різними одиницями не дублікат. У справжній базі спершу переведи посилання.',
    tsql: `DELETE FROM material_master\nWHERE id NOT IN (\n  SELECT MIN(id)\n  FROM material_master\n  GROUP BY ${TS_KEY}, unit\n);`,
  },
  {
    id: 'sql-18-a4', kind: 'code', title: 'Суми за клієнтами', tables: ['legacy_orders', 'erp_orders'],
    text: 'Порахуй суму amount для кожного client у legacy_orders та в erp_orders і покажи лише клієнтів, де суми різні. Стовпці client, old_sum, new_sum. Порожня сума з одного боку теж різниця.',
    right: [`WITH l AS (\n  SELECT client, SUM(${AMOUNT}) AS old_sum\n  FROM legacy_orders\n  GROUP BY client\n), e AS (\n  SELECT client, SUM(amount) AS new_sum\n  FROM erp_orders\n  GROUP BY client\n)\nSELECT l.client, l.old_sum, e.new_sum\nFROM l\nLEFT JOIN e ON e.client = l.client\nWHERE l.old_sum IS DISTINCT FROM e.new_sum;`],
    wrong: [`WITH l AS (SELECT client, SUM(${AMOUNT}) AS old_sum FROM legacy_orders GROUP BY client), e AS (SELECT client, SUM(amount) AS new_sum FROM erp_orders GROUP BY client) SELECT l.client, l.old_sum, e.new_sum FROM l LEFT JOIN e ON e.client = l.client WHERE l.old_sum <> e.new_sum;`, `WITH l AS (SELECT client, SUM(${AMOUNT}) AS old_sum FROM legacy_orders GROUP BY client), e AS (SELECT client, SUM(amount) AS new_sum FROM erp_orders GROUP BY client) SELECT l.client, l.old_sum, e.new_sum FROM l LEFT JOIN e ON e.client = l.client;`],
    explain: 'Підсумок за групами звужує пошук: у Kranbau все гаразд, а шукати треба в Metallix і Holzer.',
    tsql: `WITH l AS (\n  SELECT client, SUM(${TS_AMOUNT}) AS old_sum\n  FROM legacy_orders\n  GROUP BY client\n), e AS (\n  SELECT client, SUM(amount) AS new_sum\n  FROM erp_orders\n  GROUP BY client\n)\nSELECT l.client, l.old_sum, e.new_sum\nFROM l\nLEFT JOIN e ON e.client = l.client\nWHERE l.old_sum IS DISTINCT FROM e.new_sum; -- з SQL Server 2022`,
  },
  {
    id: 'sql-18-a5', kind: 'choice', text: 'Перевірка знайшла 40 рухів складу з матеріалом, якого немає в довіднику. Що зробити спершу?',
    options: ['З’ясувати, звідки ці номери, і лише потім виправляти', 'Видалити ці 40 рядків', 'Замінити номер на найпоширеніший', 'Прибрати перевірку, щоб звіт запустився'],
    explain: 'Це може бути описка, новий матеріал або загублений запис довідника. Виправлення в кожному випадку інше.',
  },
  {
    id: 'sql-18-a6', kind: 'bug', title: 'Дата після перенесення', text: 'Замовлення від 5 січня, у файлі 05.01.2026, після перенесення має дату 1 травня. У якому рядку помилка?',
    code: "SELECT order_no,\n       TO_DATE(order_date, 'MM.DD.YYYY') AS order_date\nFROM legacy_orders\nWHERE order_no = 'A-1';", lines: [2],
    explain: 'У файлі спершу день, потім місяць: DD.MM.YYYY. Для днів після 12 база покаже помилку, а для менших мовчки зробить іншу дату.',
  },
  // ---- перевірка, набір b
  {
    id: 'sql-18-b1', kind: 'code', title: 'Неможливі значення', tables: ['inspections'],
    text: 'Знайди рядки, де temp поза 5–60 або scrap_pct поза 0–100. Стовпці id, temp, scrap_pct.',
    right: ['SELECT id, temp, scrap_pct\nFROM inspections\nWHERE temp NOT BETWEEN 5 AND 60\n   OR scrap_pct NOT BETWEEN 0 AND 100;', 'SELECT id, temp, scrap_pct FROM inspections WHERE temp < 5 OR temp > 60 OR scrap_pct < 0 OR scrap_pct > 100;'],
    wrong: ['SELECT id, temp, scrap_pct FROM inspections WHERE temp NOT BETWEEN 5 AND 60 AND scrap_pct NOT BETWEEN 0 AND 100;', 'SELECT id, temp, scrap_pct FROM inspections WHERE temp NOT BETWEEN 5 AND 60;', 'SELECT id, temp, scrap_pct FROM inspections WHERE temp BETWEEN 5 AND 60 OR scrap_pct BETWEEN 0 AND 100;'],
    explain: 'Досить одного поганого значення, тому між умовами OR.', tsql: 'same',
  },
  {
    id: 'sql-18-b2', kind: 'code', title: 'Двічі завантажений день', tables: ['raw_production'],
    text: 'На верстат і день має бути один рядок. Знайди порушення: machine, work_date і n, скільки рядків насправді.',
    right: ['SELECT machine, work_date, COUNT(*) AS n\nFROM raw_production\nGROUP BY machine, work_date\nHAVING COUNT(*) > 1;'],
    wrong: ['SELECT machine, work_date, COUNT(*) AS n FROM raw_production GROUP BY machine, work_date;', 'SELECT machine, MIN(work_date) AS work_date, COUNT(*) AS n FROM raw_production GROUP BY machine HAVING COUNT(*) > 1;', 'SELECT machine, work_date, COUNT(*) AS n FROM raw_production GROUP BY machine, work_date, qty HAVING COUNT(*) > 1;'],
    explain: 'Унікальною має бути пара, тому обидва стовпці стоять у GROUP BY.', tsql: 'same',
  },
  {
    id: 'sql-18-b3', kind: 'code', title: 'Рухи за головним записом', tables: ['stock_moves', 'material_map'],
    text: 'Порахуй рух складу за головними записами: master_id і сума qty. Рухи з матеріалом, якого немає в material_map, не враховуй.',
    right: ['SELECT m.master_id, SUM(s.qty) AS qty\nFROM stock_moves AS s\nJOIN material_map AS m ON m.old_id = s.material_id\nGROUP BY m.master_id;'],
    wrong: ['SELECT m.old_id AS master_id, SUM(s.qty) AS qty FROM stock_moves AS s JOIN material_map AS m ON m.old_id = s.material_id GROUP BY m.old_id;', 'SELECT m.master_id, SUM(s.qty) AS qty FROM stock_moves AS s JOIN material_map AS m ON m.master_id = s.material_id GROUP BY m.master_id;', 'SELECT m.master_id, SUM(s.qty) AS qty FROM stock_moves AS s LEFT JOIN material_map AS m ON m.old_id = s.material_id GROUP BY m.master_id;'],
    explain: 'Три записи болта дають один залишок 220. З’єднання за master_id подвоїло б рядки.', tsql: 'same',
  },
  {
    id: 'sql-18-b4', kind: 'code', title: 'Коди без відповідності', tables: ['legacy_orders', 'status_map'],
    text: 'Перед перенесенням знайди замовлення, у яких state немає в status_map. Стовпці order_no і state.',
    right: ['SELECT l.order_no, l.state\nFROM legacy_orders AS l\nLEFT JOIN status_map AS s ON s.state = l.state\nWHERE s.state IS NULL;', 'SELECT order_no, state FROM legacy_orders AS l WHERE NOT EXISTS (SELECT 1 FROM status_map AS s WHERE s.state = l.state);'],
    wrong: ['SELECT l.order_no, l.state FROM legacy_orders AS l JOIN status_map AS s ON s.state = l.state;', 'SELECT l.order_no, l.state FROM legacy_orders AS l LEFT JOIN status_map AS s ON s.state = l.state;', 'SELECT l.order_no, l.state FROM legacy_orders AS l JOIN status_map AS s ON s.state <> l.state;'],
    explain: 'Краще знайти такий код до перенесення, ніж шукати загублене замовлення після нього.', tsql: 'same',
  },
  {
    id: 'sql-18-b5', kind: 'choice', text: 'Після перенесення збіглися кількість рядків і загальна сума. Яка перевірка ще потрібна?',
    options: ['Порівняти поля кожного замовлення за номером', 'Жодної: дві перевірки збіглися', 'Порахувати рядки ще раз', 'Перевірити розмір бази'],
    explain: 'Переплутані дати чи клієнти не змінюють ні кількості, ні суми. Їх видно лише у звірці поле за полем.',
  },
  {
    id: 'sql-18-b6', kind: 'bug', title: 'Головний болт', text: 'Головним має бути найновіший запис, а запит вибирає найстаріший. У якому рядку помилка?',
    code: 'SELECT id, name\nFROM (\n  SELECT id, name, ROW_NUMBER() OVER (\n    PARTITION BY LOWER(TRIM(name)), unit\n    ORDER BY updated_at\n  ) AS rn\n  FROM material_master\n) AS t\nWHERE rn = 1;', lines: [5],
    explain: 'Без DESC першим іде найстаріший запис. Потрібне ORDER BY updated_at DESC.',
  },
]

export const gaps: Record<string, string[][]> = {
  'sql-18-05': [['BETWEEN', 'AND'], ['IN', 'OR']],
  'sql-18-13': [['COUNT', 'MAX'], ['MAX', 'MIN']],
  'sql-18-19': [['erp_orders', 'EXCEPT'], ['legacy_orders', 'UNION']],
}

export const topic: Topic = {
  id: 'sql-18', name: 'Якість даних', sub: 'Знайти погані дані, прибрати дублікати й довести, що перенесення нічого не загубило.',
  can: ['перевірити повноту, унікальність, формат, діапазон і зв’язки', 'знайти дублікати в довіднику й вибрати головний запис', 'звірити дані до та після перенесення'],
  atWork: 'Це щоденна робота в напрямі якості даних і перша перевірка перед будь-яким звітом.',
  lessons: [
    {
      id: 'sql-18-1', title: 'П’ять перевірок', file: '18_quality_checks.sql',
      tasks: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `sql-18-0${n}`),
      theory: [
        {
          title: 'Повнота й унікальність', text: 'Повнота: чи заповнено потрібне поле. Унікальність: чи не повторюється те, що має бути одне. Ці дві перевірки роблять першими.', tables: ['inspections'],
          code: 'SELECT COUNT(*) AS all_rows,\n       COUNT(part_no) AS filled,\n       COUNT(DISTINCT part_no) AS different\nFROM inspections;',
          tryIt: 'Заміни part_no на machine: тут повтори нормальні, бо верстат робить багато деталей.', mistake: 'WHERE part_no = NULL нічого не знаходить. Порожнє шукають через IS NULL.',
        },
        {
          title: 'Формат і діапазон', text: 'Формат: чи має значення правильний вигляд. Діапазон: чи може воно таким бути. ~ порівнює текст із шаблоном, !~ шукає невідповідні.', tables: ['inspections'],
          code: "SELECT id, part_no, temp,\n       part_no ~ '^P-[0-9]{4}$' AS part_ok,\n       temp BETWEEN 5 AND 60 AS temp_ok\nFROM inspections;",
          tryIt: 'Прибери $ із шаблону й подивись на P-10081.', mistake: 'Порожнє значення дає NULL, а не false. Воно не потрапляє ні в хороші, ні в погані.',
        },
        {
          title: 'Зв’язки між таблицями', text: 'Кожен код має бути в довіднику. LEFT JOIN лишає рядки без пари, а IS NULL їх показує.', tables: ['inspections', 'machines'],
          code: 'SELECT i.id, i.machine, m.name\nFROM inspections AS i\nLEFT JOIN machines AS m ON m.machine = i.machine\nWHERE m.machine IS NULL;',
          tryIt: 'Додай AND i.machine IS NOT NULL: лишиться тільки невідомий код.', mistake: 'Звичайний JOIN не покаже помилку, а сховає її разом із рядком.',
        },
      ],
    },
    {
      id: 'sql-18-2', title: 'Довідники й головний запис', file: '18_master_data.sql',
      tasks: ['sql-18-09', ...[10, 11, 12, 13, 14, 15].map((n) => `sql-18-${n}`)],
      theory: [
        {
          title: 'Ключ порівняння', text: 'Люди пишуть ту саму назву по-різному. Для порівняння зведи її до одного вигляду, а саму назву не чіпай.', tables: ['material_master'],
          code: `SELECT id, name, unit,\n       ${KEY} AS name_key\nFROM material_master\nORDER BY name_key, unit;`,
          tryIt: 'Прибери REGEXP_REPLACE і порівняй рядки з болтом.', mistake: 'Однакова назва з різною одиницею може бути іншим матеріалом. Дивись на всі поля, які відрізняють записи.',
        },
        {
          title: 'Правило головного запису', text: 'Правило записують як порядок сортування: спершу повніший запис, потім новіший. Перший у групі стає головним.', tables: ['material_master'],
          code: `SELECT id, name, supplier, updated_at,\n       ROW_NUMBER() OVER (\n         PARTITION BY ${KEY}, unit\n         ORDER BY supplier IS NULL, updated_at DESC\n       ) AS rn\nFROM material_master;`,
          tryIt: 'Прибери supplier IS NULL: головним стане болт без постачальника.', mistake: 'Без ORDER BY база сама вибирає, хто перший, і завтра відповідь може бути іншою.',
        },
        {
          title: 'Безпечний порядок дій', text: 'Вибери головні, переведи на них посилання, перевір, що на дублікати ніхто не вказує, і лише тоді прибирай.', tables: ['stock_moves', 'material_map'],
          code: 'BEGIN;\nUPDATE stock_moves AS s\nSET material_id = m.master_id\nFROM material_map AS m\nWHERE m.old_id = s.material_id;\n\nSELECT COUNT(*) AS still_on_duplicates\nFROM stock_moves AS s\nJOIN material_map AS m ON m.old_id = s.material_id\nWHERE m.old_id <> m.master_id;\nROLLBACK;',
          tryIt: 'Прибери весь UPDATE: перевірка покаже, скільки рухів ще на дублікатах.', mistake: 'Якщо спершу прибрати дублікати, рухи складу лишаться з номером, якого вже немає.',
        },
      ],
    },
    {
      id: 'sql-18-3', title: 'Перенести дані й звірити', file: '18_migration.sql',
      tasks: [16, 17, 18, 19, 20, 21, 22].map((n) => `sql-18-${n}`),
      theory: [
        {
          title: 'Відповідність полів', text: 'Для кожного поля нової системи запиши, звідки воно береться і як змінюється. Німецьке 1.250,50 і дата 05.01.2026 потребують перетворення.', tables: ['legacy_orders'],
          code: `SELECT order_no,\n       order_date, TO_DATE(order_date, 'DD.MM.YYYY') AS new_date,\n       amount, ${AMOUNT} AS new_amount\nFROM legacy_orders;`,
          tryIt: 'Прибери внутрішній REPLACE: база не прочитає 1.250.50.', mistake: 'Якщо крапку прийняти за дробову, 2.000 стане двійкою, і помилки ніхто не покаже.',
        },
        {
          title: 'Звірка до та після', text: 'Порахуй кількість рядків, кількість різних номерів і суму в обох системах. Збігтися мають усі три.', tables: ['legacy_orders', 'erp_orders'],
          code: `SELECT 'old' AS system, COUNT(*) AS n, COUNT(DISTINCT order_no) AS ids,\n       SUM(${AMOUNT}) AS total\nFROM legacy_orders\nUNION ALL\nSELECT 'new', COUNT(*), COUNT(DISTINCT order_no), SUM(amount)\nFROM erp_orders;`,
          tryIt: 'Прибери DISTINCT: здаватиметься, що все перенеслося.', mistake: 'Однакова кількість рядків не доводить, що це ті самі рядки.',
        },
        {
          title: 'Поле за полем', text: 'З’єднай обидві системи за номером і порівняй кожне поле. IS DISTINCT FROM помічає й різницю між NULL та значенням.', tables: ['legacy_orders', 'erp_orders'],
          code: "SELECT l.order_no, l.order_date AS old_date, e.order_date AS new_date\nFROM legacy_orders AS l\nJOIN erp_orders AS e ON e.order_no = l.order_no\nWHERE TO_DATE(l.order_date, 'DD.MM.YYYY') IS DISTINCT FROM e.order_date;",
          tryIt: 'Заміни WHERE на AND і JOIN на LEFT JOIN: побачиш усі замовлення, а new_date лише там, де вона інша.', mistake: 'JOIN не покаже замовлень, яких немає в одній із систем. Для них потрібна окрема перевірка.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-18-${s}${n}`)),
  weak: {
    'sql-18-a1': 1, 'sql-18-a2': 1, 'sql-18-a3': 2, 'sql-18-a4': 3, 'sql-18-a5': 1, 'sql-18-a6': 3,
    'sql-18-b1': 1, 'sql-18-b2': 1, 'sql-18-b3': 2, 'sql-18-b4': 3, 'sql-18-b5': 3, 'sql-18-b6': 2,
  },
}
