import type { Task, Topic } from './types'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-06-01', kind: 'code', title: 'Зупинки з назвою верстата', tables: ['stops', 'machines'],
    text: 'У stops є лише код верстата, а назва лежить у machines. Виведи для кожної зупинки її id, назву верстата name і minutes. Порожні minutes лиши порожніми.',
    right: ['SELECT s.id, m.name, s.minutes\nFROM stops s\nJOIN machines m\n  ON s.machine = m.machine;', 'SELECT s.id, m.name, s.minutes\nFROM stops s\nLEFT JOIN machines m ON m.machine = s.machine;'],
    wrong: ['SELECT s.id, m.name, s.minutes FROM stops s CROSS JOIN machines m;', 'SELECT s.id, m.name, s.minutes FROM machines m LEFT JOIN stops s ON s.machine = m.machine;', 'SELECT s.id, s.machine, s.minutes FROM stops s JOIN machines m ON s.machine = m.machine;', 'SELECT s.id, m.name, s.minutes FROM stops s JOIN machines m ON m.machine = m.machine;'],
    hints: ['Почни з FROM stops s і приєднай machines m через JOIN.', 'Після ON прирівняй код верстата з обох таблиць: s.machine = m.machine.'],
    explain: 'Для кожної зупинки база знайшла рядок machines із тим самим кодом і взяла з нього назву.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише лінія L1', text: 'Зміни запит: покажи тільки зупинки верстатів лінії L1. Стовпці ті самі.',
      explain: 'Після JOIN у WHERE можна брати стовпці обох таблиць, навіть якщо їх немає в SELECT.',
      right: ["SELECT s.id, m.name, s.minutes\nFROM stops s\nJOIN machines m\n  ON s.machine = m.machine\nWHERE m.line = 'L1';"], wrong: ["SELECT s.id, m.name, s.minutes FROM stops s JOIN machines m ON s.machine = m.machine WHERE m.line = 'L2';", "SELECT s.id, m.name, s.minutes FROM stops s CROSS JOIN machines m WHERE m.line = 'L1';"],
    },
  },
  {
    id: 'sql-06-02', kind: 'code', title: 'Хто працював у зміну', tables: ['shifts', 'operators'],
    text: 'Виведи id зміни, ім’я оператора name і hours. Покажи лише зміни, оператор яких є в operators. У shifts ключ оператора називається operator_id, в operators просто id.',
    right: ['SELECT s.id, o.name, s.hours\nFROM shifts s\nJOIN operators o\n  ON o.id = s.operator_id;'],
    wrong: ['SELECT s.id, o.name, s.hours FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id;', 'SELECT s.id, o.name, s.hours FROM shifts s JOIN operators o ON o.id = s.id;', 'SELECT o.id, o.name, s.hours FROM shifts s JOIN operators o ON o.id = s.operator_id;'],
    hints: ['Потрібні тільки збіги, отже INNER JOIN або просто JOIN.', 'Стовпці в ON можуть мати різні назви: o.id = s.operator_id.'],
    explain: 'Зміни 5 і 7 зникли: оператора 9 немає в довіднику, а в зміні 7 оператора не вписали.', tsql: 'same',
    then: {
      kind: 'change', title: 'Не губи жодної зміни', text: 'Зміни запит: покажи всі зміни. Якщо оператора не знайдено, name має лишитися порожнім.',
      explain: 'LEFT JOIN зберігає всі рядки таблиці з FROM. Для змін 5 і 7 пари немає, тому name там NULL.',
      right: ['SELECT s.id, o.name, s.hours\nFROM shifts s\nLEFT JOIN operators o\n  ON o.id = s.operator_id;', 'SELECT s.id, o.name, s.hours FROM operators o RIGHT JOIN shifts s ON o.id = s.operator_id;'], wrong: ['SELECT s.id, o.name, s.hours FROM operators o LEFT JOIN shifts s ON o.id = s.operator_id;', 'SELECT s.id, o.name, s.hours FROM shifts s LEFT JOIN operators o ON o.id = s.id;'],
    },
  },
  {
    id: 'sql-06-03', kind: 'choice', text: 'У machines 5 верстатів, у production 7 записів. Для M4 і M5 записів немає, решта записів має свій верстат. Скільки рядків поверне цей запит?',
    code: 'SELECT m.machine, p.qty\nFROM machines m\nLEFT JOIN production p\n  ON p.machine = m.machine;',
    options: ['9', '7', '5', '12'], proof: { tables: ['machines', 'production'], code: 'SELECT count(*) FROM machines m LEFT JOIN production p ON p.machine = m.machine' },
    explain: 'Сім збігів, а ще по одному рядку для M4 і M5 із порожнім qty.',
  },
  {
    id: 'sql-06-04', kind: 'bug', text: 'База відповіла: column reference "machine" is ambiguous. У якому рядку помилка?',
    code: 'SELECT machine, m.name, s.minutes\nFROM machines m\nJOIN stops s\n  ON s.machine = m.machine;', lines: [1], proof: { tables: ['machines', 'stops'], code: '' },
    explain: 'Стовпець machine є в обох таблицях. Перед ним треба вказати псевдонім: m.machine або s.machine.',
  },
  {
    id: 'sql-06-05', kind: 'code', title: 'Усі верстати та їхні зупинки', tables: ['machines', 'stops'],
    text: 'Виведи name верстата, stopped_on і minutes його зупинок. Верстат без зупинок теж має бути у списку, один раз, із порожніми stopped_on і minutes.',
    right: ['SELECT m.name, s.stopped_on, s.minutes\nFROM machines m\nLEFT JOIN stops s\n  ON s.machine = m.machine;', 'SELECT m.name, s.stopped_on, s.minutes\nFROM stops s\nRIGHT JOIN machines m ON s.machine = m.machine;'],
    wrong: ['SELECT m.name, s.stopped_on, s.minutes FROM machines m JOIN stops s ON s.machine = m.machine;', 'SELECT m.name, s.stopped_on, s.minutes FROM stops s LEFT JOIN machines m ON s.machine = m.machine;', 'SELECT m.name, s.stopped_on, s.minutes FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.minutes IS NOT NULL;'],
    hints: ['Таблиця, рядки якої не можна загубити, стоїть у FROM.', 'FROM machines m, далі LEFT JOIN stops s і умова на код верстата.'],
    explain: 'Packer і Welder не мають зупинок, але LEFT JOIN лишає їх із NULL праворуч.', tsql: 'same',
    then: {
      kind: 'line', quote: 'LEFT JOIN', ask: 'У Mill стовпець minutes теж порожній. Чому?',
      options: ['Зупинка є, але хвилини не вписали', 'Для Mill немає жодної зупинки', 'LEFT JOIN прибрав значення справа'], explain: 'У Mill заповнено stopped_on, тож пара знайшлася. NULL у minutes прийшов із самої таблиці stops.',
      proof: "SELECT count(*) = 1 AND count(stopped_on) = 1 AND count(minutes) = 0 FROM stops WHERE machine = 'M3'",
    },
  },
  // ---- заняття 2
  {
    id: 'sql-06-06', kind: 'code', title: 'Верстати без жодної зупинки', tables: ['machines', 'stops'],
    text: 'Виведи machine і name верстатів, для яких у stops немає жодного запису.',
    right: ['SELECT m.machine, m.name\nFROM machines m\nLEFT JOIN stops s\n  ON s.machine = m.machine\nWHERE s.machine IS NULL;', 'SELECT m.machine, m.name\nFROM machines m\nLEFT JOIN stops s ON s.machine = m.machine\nWHERE s.id IS NULL;', 'SELECT m.machine, m.name\nFROM machines m\nWHERE NOT EXISTS (SELECT 1 FROM stops s WHERE s.machine = m.machine);'],
    wrong: ['SELECT m.machine, m.name FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.minutes IS NULL;', 'SELECT m.machine, m.name FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.machine = NULL;', 'SELECT m.machine, m.name FROM machines m JOIN stops s ON s.machine = m.machine WHERE s.machine IS NULL;', 'SELECT m.machine, m.name FROM stops s LEFT JOIN machines m ON s.machine = m.machine WHERE m.machine IS NULL;'],
    hints: ['Спершу збережи всі верстати через LEFT JOIN, потім лиши ті, де пари немає.', 'У WHERE перевір ключ правої таблиці через IS NULL.'],
    explain: 'Там, де пари немає, усі стовпці stops порожні, зокрема й ключ. Саме такі рядки лишає WHERE.', tsql: 'same',
    then: {
      kind: 'line', quote: 'WHERE', ask: 'Що зміниться, якщо перевіряти s.minutes IS NULL?',
      options: ['Додасться Mill, бо його зупинка не має хвилин', 'Нічого, результат той самий', 'Зникнуть Packer і Welder'], explain: 'Перевіряй стовпець, який у правій таблиці завжди заповнений: ключ або id.',
      proof: "SELECT string_agg(m.name, ',' ORDER BY m.name) = 'Mill,Packer,Welder' FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.minutes IS NULL",
    },
  },
  {
    id: 'sql-06-07', kind: 'code', title: 'Зміни без відомого оператора', tables: ['shifts', 'operators'],
    text: 'Виведи id і operator_id змін, для яких не знайшлося оператора в operators. Зміни з порожнім operator_id теж потрібні.',
    right: ['SELECT s.id, s.operator_id\nFROM shifts s\nLEFT JOIN operators o\n  ON o.id = s.operator_id\nWHERE o.id IS NULL;', 'SELECT s.id, s.operator_id\nFROM shifts s\nWHERE NOT EXISTS (SELECT 1 FROM operators o WHERE o.id = s.operator_id);'],
    wrong: ['SELECT s.id, s.operator_id FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id WHERE s.operator_id IS NULL;', 'SELECT s.id, s.operator_id FROM operators o LEFT JOIN shifts s ON o.id = s.operator_id WHERE s.id IS NULL;', 'SELECT s.id, s.operator_id FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id;', 'SELECT id, operator_id FROM shifts WHERE operator_id NOT IN (SELECT id FROM operators);'],
    hints: ['Тепер рядки, які треба зберегти, лежать у shifts.', 'LEFT JOIN operators o, а у WHERE перевір o.id, а не s.operator_id.'],
    explain: 'Зміна 5 має оператора 9, якого немає в довіднику. У зміні 7 оператора не вписали. Для обох o.id порожній.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише хибні номери', text: 'Зміни запит: покажи тільки зміни, де operator_id вписано, але такого оператора немає.',
      explain: 'Порожній номер і хибний номер це різні проблеми. Першу виправляють у журналі, другу в довіднику.',
      right: ['SELECT s.id, s.operator_id\nFROM shifts s\nLEFT JOIN operators o\n  ON o.id = s.operator_id\nWHERE o.id IS NULL\n  AND s.operator_id IS NOT NULL;', 'SELECT id, operator_id FROM shifts WHERE operator_id NOT IN (SELECT id FROM operators);'], wrong: ['SELECT s.id, s.operator_id FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id WHERE o.id IS NULL OR s.operator_id IS NOT NULL;', 'SELECT s.id, s.operator_id FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id WHERE s.operator_id IS NOT NULL;'],
    },
  },
  {
    id: 'sql-06-08', kind: 'code', title: 'Звірка в обидва боки', tables: ['machines', 'shifts'],
    text: 'Порівняй коди верстатів у machines і в shifts. Виведи два стовпці: known (код із machines) і logged (код із shifts). Лиши тільки рядки без пари, хоч би з якого боку її бракувало. Відсутній код лиши порожнім.',
    right: ['SELECT m.machine AS known, s.machine AS logged\nFROM machines m\nFULL JOIN shifts s\n  ON s.machine = m.machine\nWHERE m.machine IS NULL\n   OR s.machine IS NULL;', 'SELECT m.machine AS known, s.machine AS logged\nFROM shifts s\nFULL OUTER JOIN machines m ON s.machine = m.machine\nWHERE s.id IS NULL OR m.machine IS NULL;'],
    wrong: ['SELECT m.machine AS known, s.machine AS logged FROM machines m LEFT JOIN shifts s ON s.machine = m.machine WHERE m.machine IS NULL OR s.machine IS NULL;', 'SELECT m.machine AS known, s.machine AS logged FROM machines m RIGHT JOIN shifts s ON s.machine = m.machine WHERE m.machine IS NULL OR s.machine IS NULL;', 'SELECT m.machine AS known, s.machine AS logged FROM machines m FULL JOIN shifts s ON s.machine = m.machine WHERE m.machine IS NULL AND s.machine IS NULL;', 'SELECT m.machine AS known, s.machine AS logged FROM machines m FULL JOIN shifts s ON s.machine = m.machine;'],
    hints: ['Рядки без пари з обох таблиць зберігає лише FULL JOIN.', 'У WHERE дві перевірки IS NULL, по одній на кожну таблицю, між ними OR.'],
    explain: 'M4 і M5 не мали змін, а M7 вписали помилково. Одним запитом видно обидві проблеми.', tsql: 'same',
    then: {
      kind: 'line', quote: 'FULL JOIN', ask: 'Що зникне, якщо написати LEFT JOIN?',
      options: ['Рядок із M7', 'Рядки з M4 і M5', 'Жоден рядок'], explain: 'M7 є лише в shifts, тобто праворуч. LEFT JOIN зберігає тільки ліву таблицю.',
      proof: "SELECT string_agg(m.machine, ',' ORDER BY m.machine) = 'M4,M5' AND count(*) = 2 FROM machines m LEFT JOIN shifts s ON s.machine = m.machine WHERE m.machine IS NULL OR s.machine IS NULL",
    },
  },
  {
    id: 'sql-06-09', kind: 'bug', text: 'Потрібні всі пари «верстат і оператор». База відповіла: syntax error at or near "ON". Який рядок зайвий?',
    code: 'SELECT m.name AS machine, o.name AS worker\nFROM machines m\nCROSS JOIN operators o\n  ON o.line = m.line\nORDER BY m.name;', lines: [4], proof: { tables: ['machines', 'operators'], code: '' },
    explain: 'CROSS JOIN бере кожну пару без умови, тому ON там не пишуть. Якщо умова потрібна, це звичайний JOIN.',
  },
  {
    id: 'sql-06-10', kind: 'choice', text: 'У звіті має бути рядок на кожен верстат і кожен день, навіть якщо випуску не було. Як його побудувати?',
    options: ['CROSS JOIN верстатів і днів, потім LEFT JOIN production', 'JOIN верстатів і production, потім ORDER BY за днем', 'LEFT JOIN production і верстатів, потім GROUP BY за днем', 'CROSS JOIN верстатів і production, потім DISTINCT'],
    explain: 'CROSS JOIN створює всі поєднання верстата й дня. LEFT JOIN додає випуск там, де він є, і нічого не губить.',
  },
  // ---- заняття 3
  {
    id: 'sql-06-11', kind: 'code', title: 'Журнал змін з іменами', tables: ['shifts', 'operators', 'machines'],
    text: 'Виведи для кожної зміни: id зміни, operator (ім’я оператора) і machine (назва верстата з machines). Не загуби жодної зміни: якщо оператора чи верстата не знайдено, лиши відповідний стовпець порожнім.',
    right: ['SELECT s.id, o.name AS operator, m.name AS machine\nFROM shifts s\nLEFT JOIN operators o ON o.id = s.operator_id\nLEFT JOIN machines m ON m.machine = s.machine;'],
    wrong: ['SELECT s.id, o.name AS operator, m.name AS machine FROM shifts s JOIN operators o ON o.id = s.operator_id JOIN machines m ON m.machine = s.machine;', 'SELECT s.id, o.name AS operator, m.name AS machine FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id JOIN machines m ON m.machine = s.machine;', 'SELECT s.id, o.name AS operator, s.machine FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id LEFT JOIN machines m ON m.machine = s.machine;', 'SELECT s.id, o.name AS operator, m.name AS machine FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id LEFT JOIN machines m ON m.line = o.line;'],
    hints: ['Головна таблиця shifts стоїть у FROM. Кожну наступну додає свій JOIN зі своїм ON.', 'Обидва зв’язки необов’язкові, тому LEFT JOIN двічі.'],
    explain: 'Кожен JOIN додає стовпці ще однієї таблиці. Зміни 5 і 7 лишилися без імені, зміна 6 без назви верстата.', tsql: 'same',
    then: {
      kind: 'line', quote: 'LEFT JOIN machines', ask: 'Що зникне, якщо в цьому рядку замість LEFT JOIN написати JOIN?',
      options: ['Зміна 6, бо M7 немає в machines', 'Зміни 5 і 7, бо оператор невідомий', 'Нічого, кожна зміна має код верстата'], explain: 'JOIN вимагає пару саме в machines. Код M7 вписано, але такого верстата в довіднику немає.',
      proof: "SELECT string_agg(s.id::text, ',' ORDER BY s.id) = '1,2,3,4,5,7,8' FROM shifts s LEFT JOIN operators o ON o.id = s.operator_id JOIN machines m ON m.machine = s.machine",
    },
  },
  {
    id: 'sql-06-12', kind: 'choice', text: 'У M1 три записи випуску, разом 1440 штук, і три зупинки. Що покаже цей запит?',
    code: "SELECT SUM(p.qty)\nFROM production p\nJOIN stops s ON s.machine = p.machine\nWHERE p.machine = 'M1';",
    options: ['4320', '1440', '1443', '480'], proof: { tables: ['production', 'stops'], code: "SELECT SUM(p.qty) FROM production p JOIN stops s ON s.machine = p.machine WHERE p.machine = 'M1'" },
    explain: 'Кожен запис випуску з’єднався з трьома зупинками, тож кожне qty пораховано тричі.',
  },
  {
    id: 'sql-06-13', kind: 'bug', text: 'AI написав запит для випуску кожного верстата. Для Press він показав 4320, а в журналі 1440. Який рядок зайвий?',
    code: 'SELECT m.name, SUM(p.qty) AS total\nFROM machines m\nJOIN production p ON p.machine = m.machine\nJOIN stops s ON s.machine = m.machine\nGROUP BY m.name;', lines: [4],
    explain: 'Зупинки у звіті не потрібні, але кожна з них повторює рядки випуску. Після кожного JOIN перевіряй, чи не виросла кількість рядків.',
  },
  {
    id: 'sql-06-14', kind: 'code', title: 'Скільки зупинок у верстата', tables: ['machines', 'stops'],
    text: 'Виведи name верстата і stops_count, кількість його записів у stops. Верстат без зупинок має отримати 0. Запис із порожніми minutes теж є зупинкою.',
    right: ['SELECT m.name, COUNT(s.id) AS stops_count\nFROM machines m\nLEFT JOIN stops s\n  ON s.machine = m.machine\nGROUP BY m.name;', 'SELECT m.name, COUNT(s.machine) AS stops_count\nFROM machines m\nLEFT JOIN stops s ON s.machine = m.machine\nGROUP BY m.machine, m.name;'],
    wrong: ['SELECT m.name, COUNT(*) AS stops_count FROM machines m LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.name;', 'SELECT m.name, COUNT(s.minutes) AS stops_count FROM machines m LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.name;', 'SELECT m.name, COUNT(s.id) AS stops_count FROM machines m JOIN stops s ON s.machine = m.machine GROUP BY m.name;', 'SELECT m.name, COUNT(m.machine) AS stops_count FROM machines m LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.name;'],
    hints: ['Збережи всі верстати через LEFT JOIN, потім групуй за name.', 'COUNT(*) порахує і рядок без пари. Постав у COUNT стовпець зі stops, який завжди заповнений.'],
    explain: 'COUNT(s.id) не рахує NULL, тому Packer і Welder мають 0. COUNT(*) дав би їм 1.', tsql: 'same',
    then: {
      kind: 'change', title: 'Додай хвилини', text: 'Додай третій стовпець minutes_total: сума minutes. Якщо жодного відомого значення немає, лиши його порожнім.',
      explain: 'SUM пропускає NULL. Якщо в групі немає жодного числа, SUM повертає NULL, а не 0.',
      right: ['SELECT m.name, COUNT(s.id) AS stops_count, SUM(s.minutes) AS minutes_total\nFROM machines m\nLEFT JOIN stops s\n  ON s.machine = m.machine\nGROUP BY m.name;'], wrong: ['SELECT m.name, COUNT(*) AS stops_count, SUM(s.minutes) AS minutes_total FROM machines m LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.name;', 'SELECT m.name, COUNT(s.id) AS stops_count, SUM(s.minutes) AS minutes_total FROM machines m JOIN stops s ON s.machine = m.machine GROUP BY m.name;'],
    },
  },
  {
    id: 'sql-06-15', kind: 'code', title: 'Випуск за лініями', tables: ['machines', 'production', 'stops'],
    text: 'Виведи line і total_qty, суму qty всіх верстатів лінії. Покажи всі лінії з machines. Якщо на лінії нічого не випускали, total_qty має бути порожнім.',
    right: ['SELECT m.line, SUM(p.qty) AS total_qty\nFROM machines m\nLEFT JOIN production p\n  ON p.machine = m.machine\nGROUP BY m.line;'],
    wrong: ['SELECT m.line, SUM(p.qty) AS total_qty FROM machines m JOIN production p ON p.machine = m.machine GROUP BY m.line;', 'SELECT m.line, SUM(p.qty) AS total_qty FROM machines m LEFT JOIN production p ON p.machine = m.machine GROUP BY m.line, m.machine;', 'SELECT m.line, SUM(p.qty) AS total_qty FROM machines m LEFT JOIN production p ON p.machine = m.machine LEFT JOIN stops s ON s.machine = m.machine GROUP BY m.line;', 'SELECT m.line, COUNT(p.qty) AS total_qty FROM machines m LEFT JOIN production p ON p.machine = m.machine GROUP BY m.line;'],
    hints: ['Лінія є в machines, qty у production. З’єднай їх, а потім групуй.', 'Щоб не загубити лінію L3, почни з machines і візьми LEFT JOIN.'],
    explain: 'Групувати можна за стовпцем однієї таблиці, а додавати значення з іншої. На L3 випуску не було, тому там NULL.', tsql: 'same',
    then: {
      kind: 'line', quote: 'SUM(p.qty)', ask: 'Чому тут жодне qty не пораховано двічі?',
      options: ['Кожен код верстата є в machines один раз', 'SUM сам пропускає повтори', 'GROUP BY видаляє зайві рядки'], explain: 'Запис випуску знаходить рівно один верстат, тому не повторюється. Повтори з’являються, коли пар кілька.',
      proof: 'SELECT count(*) = count(DISTINCT machine) FROM machines',
    },
  },
  // ---- заняття 4
  {
    id: 'sql-06-16', kind: 'code', title: 'Верстати й довгі зупинки', tables: ['machines', 'stops'],
    text: 'Виведи name верстата і minutes його зупинок, довших за 50 хвилин. Верстат, який таких зупинок не має, покажи один раз із порожнім minutes.',
    right: ['SELECT m.name, s.minutes\nFROM machines m\nLEFT JOIN stops s\n  ON s.machine = m.machine\n  AND s.minutes > 50;'],
    wrong: ['SELECT m.name, s.minutes FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.minutes > 50;', 'SELECT m.name, s.minutes FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.minutes > 50 OR s.minutes IS NULL;', 'SELECT m.name, s.minutes FROM machines m JOIN stops s ON s.machine = m.machine AND s.minutes > 50;', 'SELECT m.name, s.minutes FROM machines m LEFT JOIN stops s ON s.machine = m.machine;'],
    hints: ['Умова стосується зупинок, а верстати мають лишитися всі.', 'Допиши умову до ON через AND, а не у WHERE.'],
    explain: 'Умова в ON вирішує, яку зупинку вважати парою. Верстат лишається, навіть якщо пари не знайшлося.', tsql: 'same',
    then: {
      kind: 'line', quote: 'AND s.minutes', ask: 'Що буде, якщо в цьому рядку AND замінити на WHERE?',
      options: ['Лишиться тільки Press', 'Зникнуть лише Packer і Welder', 'Результат не зміниться'], explain: 'WHERE перевіряє вже готові рядки. NULL > 50 не дає «так», тому всі верстати без довгої зупинки зникають.',
      proof: "SELECT count(*) = 2 AND min(m.name) = 'Press' AND max(m.name) = 'Press' FROM machines m LEFT JOIN stops s ON s.machine = m.machine WHERE s.minutes > 50",
    },
  },
  {
    id: 'sql-06-17', kind: 'choice', text: 'У запиті зі звичайним JOIN умову m.line = L1 перенесли з WHERE в ON. Що зміниться в результаті?',
    options: ['Нічого, рядки ті самі', 'З’являться рядки з NULL', 'Зникнуть верстати без пари', 'Кількість рядків подвоїться'],
    explain: 'INNER JOIN лишає рядок, лише коли виконано всі умови, тому місце не важить. Для LEFT JOIN різниця велика.',
  },
  {
    id: 'sql-06-18', kind: 'bug', text: 'Потрібні всі верстати, навіть ті, на яких ніхто не працював. Packer і Welder зникли. Який рядок їх губить?',
    code: 'SELECT m.name, o.name AS worker\nFROM machines m\nLEFT JOIN shifts s ON s.machine = m.machine\nJOIN operators o ON o.id = s.operator_id\nORDER BY m.name;', lines: [4],
    explain: 'LEFT JOIN лишив ці верстати з порожнім operator_id, а звичайний JOIN після нього вимагає пару. Далі в ланцюжку теж потрібен LEFT JOIN.',
  },
  {
    id: 'sql-06-19', kind: 'order', text: 'Збери запит: для кожної лінії порахуй зупинки, довші за 30 хвилин. Лінії без таких зупинок мають отримати 0.',
    items: ['SELECT m.line, COUNT(s.id) AS long_stops', 'FROM machines m', 'LEFT JOIN stops s', 'ON s.machine = m.machine AND s.minutes > 30', 'GROUP BY m.line', 'ORDER BY m.line;'], proof: { tables: ['machines', 'stops'], code: '' },
    explain: 'Спершу таблиці та умова з’єднання, далі групування, сортування в кінці.',
  },
  {
    id: 'sql-06-20', kind: 'code', title: 'Випуск і зупинка того самого дня', tables: ['production', 'stops'],
    text: 'Для кожного запису production виведи id, machine, qty і minutes зупинки того самого верстата того самого дня. Якщо зупинки не було, лиши minutes порожнім. У stops дата називається stopped_on, у production це work_date.',
    right: ['SELECT p.id, p.machine, p.qty, s.minutes\nFROM production p\nLEFT JOIN stops s\n  ON s.machine = p.machine\n  AND s.stopped_on = p.work_date;'],
    wrong: ['SELECT p.id, p.machine, p.qty, s.minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine;', 'SELECT p.id, p.machine, p.qty, s.minutes FROM production p LEFT JOIN stops s ON s.stopped_on = p.work_date;', 'SELECT p.id, p.machine, p.qty, s.minutes FROM production p JOIN stops s ON s.machine = p.machine AND s.stopped_on = p.work_date;', 'SELECT p.id, p.machine, p.qty, s.minutes FROM production p LEFT JOIN stops s ON s.id = p.id;'],
    hints: ['Одного коду верстата мало: у нього багато днів.', 'В ON має бути дві рівності, з’єднані AND: верстат і дата.'],
    explain: 'Разом верстат і дата вказують не більше ніж на одну зупинку, тому рядки випуску не множаться.', tsql: 'same',
    then: {
      kind: 'change', title: 'Лише дні із зупинкою', text: 'Зміни запит: покажи тільки ті записи, для яких того дня на верстаті була зупинка.',
      explain: 'Коли потрібні лише збіги, досить звичайного JOIN.',
      right: ['SELECT p.id, p.machine, p.qty, s.minutes\nFROM production p\nJOIN stops s\n  ON s.machine = p.machine\n  AND s.stopped_on = p.work_date;', 'SELECT p.id, p.machine, p.qty, s.minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine AND s.stopped_on = p.work_date WHERE s.id IS NOT NULL;'], wrong: ['SELECT p.id, p.machine, p.qty, s.minutes FROM production p JOIN stops s ON s.machine = p.machine;', 'SELECT p.id, p.machine, p.qty, s.minutes FROM production p LEFT JOIN stops s ON s.machine = p.machine AND s.stopped_on = p.work_date WHERE s.id IS NULL;'],
    },
  },
  {
    id: 'sql-06-21', kind: 'choice', text: 'Таблицю operators з’єднують саму із собою, але без псевдонімів: FROM operators JOIN operators ON boss_id = id. Що станеться?',
    options: ['Помилка: назва таблиці повторюється', 'Кожен оператор стане власним керівником', 'База сама назве копії a і b', 'Результат буде порожній'],
    explain: 'Без псевдонімів база не розрізнить дві копії. У self join вони обов’язкові, наприклад o та b.',
  },
  {
    id: 'sql-06-22', kind: 'code', title: 'Оператори та їхні керівники', tables: ['operators'],
    text: 'У operators стовпець boss_id містить id керівника з тієї самої таблиці. Виведи name оператора і boss, ім’я його керівника. Оператора без керівника теж покажи, з порожнім boss.',
    right: ['SELECT o.name, b.name AS boss\nFROM operators o\nLEFT JOIN operators b\n  ON b.id = o.boss_id;'],
    wrong: ['SELECT o.name, b.name AS boss FROM operators o JOIN operators b ON b.id = o.boss_id;', 'SELECT o.name, b.name AS boss FROM operators o LEFT JOIN operators b ON o.id = b.boss_id;', 'SELECT o.name, b.name AS boss FROM operators o LEFT JOIN operators b ON b.id = o.id;', 'SELECT name, boss_id AS boss FROM operators;'],
    hints: ['Візьми operators двічі з різними псевдонімами: o для оператора, b для керівника.', 'Керівник це рядок, у якому b.id дорівнює o.boss_id.'],
    explain: 'База двічі читає одну таблицю. У ролі o рядок є оператором, у ролі b керівником. В Olena керівника немає, тому boss порожній.', tsql: 'same',
    then: {
      kind: 'change', title: 'На одній лінії з керівником', text: 'Зміни запит: покажи лише операторів, які працюють на тій самій line, що й керівник.',
      explain: 'Після self join можна порівнювати два рядки однієї таблиці. Там, де line або керівник невідомі, умова не дає «так».',
      right: ['SELECT o.name, b.name AS boss\nFROM operators o\nJOIN operators b\n  ON b.id = o.boss_id\nWHERE b.line = o.line;', 'SELECT o.name, b.name AS boss FROM operators o JOIN operators b ON b.id = o.boss_id AND b.line = o.line;'], wrong: ['SELECT o.name, b.name AS boss FROM operators o LEFT JOIN operators b ON b.id = o.boss_id AND b.line = o.line;', 'SELECT o.name, b.name AS boss FROM operators o JOIN operators b ON b.line = o.line;', 'SELECT o.name, b.name AS boss FROM operators o JOIN operators b ON b.id = o.boss_id WHERE b.line <> o.line;'],
    },
  },
  // ---- перевірка, набір А
  {
    id: 'sql-06-a1', kind: 'code', title: 'Дорогі ремонти', tables: ['repairs', 'machines'],
    text: 'Виведи id ремонту, name верстата і cost для ремонтів, дорожчих за 240.',
    right: ['SELECT r.id, m.name, r.cost\nFROM repairs r\nJOIN machines m\n  ON m.machine = r.machine\nWHERE r.cost > 240;', 'SELECT r.id, m.name, r.cost FROM repairs r LEFT JOIN machines m ON m.machine = r.machine WHERE r.cost > 240;'],
    wrong: ['SELECT r.id, m.name, r.cost FROM repairs r JOIN machines m ON m.machine = r.machine;', 'SELECT r.id, m.name, r.cost FROM repairs r JOIN machines m ON m.machine = r.machine WHERE r.cost >= 240;', 'SELECT r.id, m.name, r.cost FROM repairs r CROSS JOIN machines m WHERE r.cost > 240;', 'SELECT r.id, r.machine, r.cost FROM repairs r WHERE r.cost > 240;'],
    explain: 'Назву дає JOIN за кодом верстата, а ціну відбирає WHERE. Ремонт за 240 не входить, бо межу не включено.', tsql: 'same',
  },
  {
    id: 'sql-06-a2', kind: 'code', title: 'Хто ще не виходив на зміну', tables: ['operators', 'shifts'],
    text: 'Виведи id і name операторів, для яких немає жодного запису в shifts.',
    right: ['SELECT o.id, o.name\nFROM operators o\nLEFT JOIN shifts s\n  ON s.operator_id = o.id\nWHERE s.id IS NULL;', 'SELECT o.id, o.name FROM operators o WHERE NOT EXISTS (SELECT 1 FROM shifts s WHERE s.operator_id = o.id);'],
    wrong: ['SELECT id, name FROM operators WHERE id NOT IN (SELECT operator_id FROM shifts);', 'SELECT o.id, o.name FROM shifts s LEFT JOIN operators o ON s.operator_id = o.id WHERE o.id IS NULL;', 'SELECT o.id, o.name FROM operators o LEFT JOIN shifts s ON s.id = o.id WHERE s.id IS NULL;', 'SELECT o.id, o.name FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id WHERE s.id = NULL;'],
    explain: 'LEFT JOIN зберіг усіх операторів, а IS NULL лишив тих, кому пари не знайшлося.', tsql: 'same',
  },
  {
    id: 'sql-06-a3', kind: 'code', title: 'Кількість ремонтів', tables: ['machines', 'repairs'],
    text: 'Виведи name верстата і repairs_count, кількість його записів у repairs. Верстат без ремонтів має отримати 0. Ремонт без вказаної cost теж рахуй.',
    right: ['SELECT m.name, COUNT(r.id) AS repairs_count\nFROM machines m\nLEFT JOIN repairs r\n  ON r.machine = m.machine\nGROUP BY m.name;', 'SELECT m.name, COUNT(r.machine) AS repairs_count FROM machines m LEFT JOIN repairs r ON r.machine = m.machine GROUP BY m.machine, m.name;'],
    wrong: ['SELECT m.name, COUNT(*) AS repairs_count FROM machines m LEFT JOIN repairs r ON r.machine = m.machine GROUP BY m.name;', 'SELECT m.name, COUNT(r.cost) AS repairs_count FROM machines m LEFT JOIN repairs r ON r.machine = m.machine GROUP BY m.name;', 'SELECT m.name, COUNT(r.id) AS repairs_count FROM machines m JOIN repairs r ON r.machine = m.machine GROUP BY m.name;'],
    explain: 'COUNT(r.id) рахує лише справжні ремонти. COUNT(*) порахував би й рядок без пари, а COUNT(r.cost) пропустив би ремонт без ціни.', tsql: 'same',
  },
  {
    id: 'sql-06-a4', kind: 'choice', title: 'Скільки рядків', text: 'У M2 два записи в production і два в repairs. Скільки рядків поверне запит?',
    code: "SELECT p.id, r.id\nFROM production p\nJOIN repairs r ON r.machine = p.machine\nWHERE p.machine = 'M2';",
    options: ['4', '2', '3', '1'], proof: { tables: ['production', 'repairs'], code: "SELECT count(*) FROM production p JOIN repairs r ON r.machine = p.machine WHERE p.machine = 'M2'" },
    explain: 'Кожен запис випуску з’єднався з кожним ремонтом того самого верстата: 2 × 2.',
  },
  {
    id: 'sql-06-a5', kind: 'code', title: 'Усі верстати, лише великі витрати', tables: ['machines', 'repairs'],
    text: 'Виведи machine з machines і cost ремонтів, дорожчих за 300. Верстат без таких ремонтів покажи один раз із порожнім cost.',
    right: ['SELECT m.machine, r.cost\nFROM machines m\nLEFT JOIN repairs r\n  ON r.machine = m.machine\n  AND r.cost > 300;'],
    wrong: ['SELECT m.machine, r.cost FROM machines m LEFT JOIN repairs r ON r.machine = m.machine WHERE r.cost > 300;', 'SELECT m.machine, r.cost FROM machines m LEFT JOIN repairs r ON r.machine = m.machine WHERE r.cost > 300 OR r.cost IS NULL;', 'SELECT m.machine, r.cost FROM machines m LEFT JOIN repairs r ON r.machine = m.machine;', 'SELECT m.machine, r.cost FROM machines m JOIN repairs r ON r.machine = m.machine AND r.cost > 300;'],
    explain: 'Умову на праву таблицю пишуть в ON. У WHERE вона прибрала б верстати без пари.', tsql: 'same',
  },
  {
    id: 'sql-06-a6', kind: 'bug', title: 'Керівник чи підлеглий', text: 'Потрібні оператор і його керівник, а запит у стовпці boss показує підлеглих. У якому рядку помилка?',
    code: 'SELECT o.name, b.name AS boss\nFROM operators o\nJOIN operators b\n  ON b.boss_id = o.id\nORDER BY o.name;', lines: [4],
    explain: 'Рядок b має бути керівником, тож потрібно b.id = o.boss_id. Тут навпаки: b це той, у кого керівник o.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-06-b1', kind: 'code', title: 'Випуск лінії L2', tables: ['production', 'machines'],
    text: 'Виведи id запису production, name верстата і qty для верстатів лінії L2.',
    right: ["SELECT p.id, m.name, p.qty\nFROM production p\nJOIN machines m\n  ON m.machine = p.machine\nWHERE m.line = 'L2';", "SELECT p.id, m.name, p.qty FROM production p JOIN machines m ON m.machine = p.machine AND m.line = 'L2';"],
    wrong: ["SELECT p.id, m.name, p.qty FROM production p CROSS JOIN machines m WHERE m.line = 'L2';", 'SELECT p.id, m.name, p.qty FROM production p JOIN machines m ON m.machine = p.machine;', "SELECT p.id, m.name, p.qty FROM machines m LEFT JOIN production p ON m.machine = p.machine WHERE m.line = 'L2';"],
    explain: 'Лінія є лише в machines, тому спершу з’єднання, потім відбір. Packer теж на L2, але записів випуску не має.', tsql: 'same',
  },
  {
    id: 'sql-06-b2', kind: 'code', title: 'Верстат, якого не існує', tables: ['shifts', 'machines'],
    text: 'Виведи id і machine змін, код верстата яких не знайшовся в machines.',
    right: ['SELECT s.id, s.machine\nFROM shifts s\nLEFT JOIN machines m\n  ON m.machine = s.machine\nWHERE m.machine IS NULL;', 'SELECT id, machine FROM shifts WHERE machine NOT IN (SELECT machine FROM machines);', 'SELECT s.id, s.machine FROM shifts s WHERE NOT EXISTS (SELECT 1 FROM machines m WHERE m.machine = s.machine);'],
    wrong: ['SELECT s.id, s.machine FROM machines m LEFT JOIN shifts s ON m.machine = s.machine WHERE s.id IS NULL;', 'SELECT s.id, s.machine FROM shifts s JOIN machines m ON m.machine = s.machine WHERE m.machine IS NULL;', 'SELECT s.id, m.machine FROM shifts s LEFT JOIN machines m ON m.machine = s.machine WHERE m.machine IS NULL;', 'SELECT s.id, s.machine FROM shifts s LEFT JOIN machines m ON m.machine = s.machine WHERE s.machine IS NULL;'],
    explain: 'Код виводимо з shifts, бо в machines для цього рядка все порожнє. Так знаходять помилково вписані коди.', tsql: 'same',
  },
  {
    id: 'sql-06-b3', kind: 'code', title: 'Зміни й години операторів', tables: ['operators', 'shifts'],
    text: 'Для кожного оператора з operators виведи name, shifts_count (кількість змін) і hours_total (сума hours). Якщо змін не було, shifts_count дорівнює 0, а hours_total порожній.',
    right: ['SELECT o.name, COUNT(s.id) AS shifts_count, SUM(s.hours) AS hours_total\nFROM operators o\nLEFT JOIN shifts s\n  ON s.operator_id = o.id\nGROUP BY o.name;', 'SELECT o.name, COUNT(s.operator_id) AS shifts_count, SUM(s.hours) AS hours_total FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id GROUP BY o.id, o.name;'],
    wrong: ['SELECT o.name, COUNT(*) AS shifts_count, SUM(s.hours) AS hours_total FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id GROUP BY o.name;', 'SELECT o.name, COUNT(s.id) AS shifts_count, SUM(s.hours) AS hours_total FROM operators o JOIN shifts s ON s.operator_id = o.id GROUP BY o.name;', 'SELECT o.name, COUNT(s.id) AS shifts_count, SUM(s.hours) AS hours_total FROM shifts s LEFT JOIN operators o ON s.operator_id = o.id GROUP BY o.name;'],
    explain: 'Anna лишилася завдяки LEFT JOIN. COUNT(s.id) дає їй 0, а SUM без жодного числа дає NULL.', tsql: 'same',
  },
  {
    id: 'sql-06-b4', kind: 'choice', title: 'Зайві години', text: 'На M1 було три зміни, разом 24 години, і три зупинки. Що покаже запит?',
    code: "SELECT SUM(w.hours)\nFROM shifts w\nJOIN stops s ON s.machine = w.machine\nWHERE w.machine = 'M1';",
    options: ['72', '24', '27', '8'], proof: { tables: ['shifts', 'stops'], code: "SELECT SUM(w.hours) FROM shifts w JOIN stops s ON s.machine = w.machine WHERE w.machine = 'M1'" },
    explain: 'Кожна зміна повторилася тричі, по разу на кожну зупинку, тому сума втричі більша.',
  },
  {
    id: 'sql-06-b5', kind: 'code', title: 'Хто працював на M3', tables: ['operators', 'shifts'],
    text: 'Виведи name кожного оператора і worked_on його змін на верстаті M3. Оператора, який на M3 не працював, покажи один раз із порожнім worked_on.',
    right: ["SELECT o.name, s.worked_on\nFROM operators o\nLEFT JOIN shifts s\n  ON s.operator_id = o.id\n  AND s.machine = 'M3';"],
    wrong: ["SELECT o.name, s.worked_on FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id WHERE s.machine = 'M3';", "SELECT o.name, s.worked_on FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id WHERE s.machine = 'M3' OR s.machine IS NULL;", 'SELECT o.name, s.worked_on FROM operators o LEFT JOIN shifts s ON s.operator_id = o.id;', "SELECT o.name, s.worked_on FROM operators o LEFT JOIN shifts s ON s.machine = 'M3';"],
    explain: 'Верстат є частиною умови пари, тому він стоїть в ON. Olena, Max і Anna лишаються з порожньою датою.', tsql: 'same',
  },
  {
    id: 'sql-06-b6', kind: 'bug', title: 'Загублені оператори', text: 'Потрібні всі оператори, а ім’я керівника лише тоді, коли той працює на L1. Запит показує тільки двох операторів. Який рядок губить решту?',
    code: "SELECT o.name, b.name AS boss\nFROM operators o\nLEFT JOIN operators b ON b.id = o.boss_id\nWHERE b.line = 'L1'\nORDER BY o.name;", lines: [4],
    explain: 'WHERE прибирає всіх, у кого керівник не з L1 або його немає. Умову треба дописати до ON через AND.',
  },
]

export const gaps: Record<string, string[][]> = {
  s117: [['WHERE', 'user_id'], ['ON', 'order_id']],
  s108: [['INNER JOIN', 'IS NULL'], ['LEFT JOIN', '= NULL']],
  s111: [['LEFT JOIN', 'ON', 'JOIN'], ['JOIN', 'WHERE', 'LEFT JOIN']],
  s112: [['*'], ['c.customer_id']],
}

export const topic: Topic = {
  id: 'sql-06', name: 'JOIN', sub: 'Зібрати дані з кількох таблиць і не загубити й не помножити рядки.', video: '2:47:57',
  can: ['додати назви з довідника до журналу', 'знайти записи без пари з обох боків', 'порахувати суму, яку не роздув JOIN'],
  atWork: 'У журналах лежать лише коди, а назви й лінії в довідниках. Майже кожен звіт починається з їхнього з’єднання.',
  lessons: [
    {
      id: 'sql-06-1', title: 'INNER JOIN і LEFT JOIN', file: '06_join.sql', video: '2:47:57',
      tasks: ['s117', 'sql-06-01', 's105', 's104', 'sql-06-02', 'sql-06-03', 'sql-06-04', 'sql-06-05'],
      theory: [
        {
          title: 'JOIN ставить дві таблиці поруч', text: 'Після ON пишуть умову, за якою рядки стають парою. Звичайний JOIN це INNER JOIN: лишаються тільки рядки з парою.', tables: ['production', 'machines'],
          code: 'SELECT p.id, m.name, p.qty\nFROM production p\nJOIN machines m\n  ON m.machine = p.machine;', tryIt: 'Додай у SELECT стовпець m.line.', mistake: 'З’єднати за стовпцями, які випадково мають схожі значення, наприклад за id різних таблиць. Помилки не буде, а пари хибні.',
        },
        {
          title: 'Псевдонім каже, з якої таблиці стовпець', text: 'У FROM shifts s літера s це коротка назва таблиці в цьому запиті. Далі пишуть s.id, o.id.', tables: ['shifts', 'operators'],
          code: 'SELECT s.id AS shift_id, o.id AS operator_id, o.name\nFROM shifts s\nJOIN operators o\n  ON o.id = s.operator_id;', tryIt: 'Прибери s. перед першим id і прочитай помилку.', mistake: 'Стовпець, який є в обох таблицях, без псевдоніма зупиняє запит.',
        },
        {
          title: 'LEFT JOIN зберігає всю ліву таблицю', text: 'Ліва таблиця стоїть у FROM. Якщо пари немає, рядок лишається, а стовпці правої таблиці стають NULL.', tables: ['machines', 'production'],
          code: 'SELECT m.name, p.work_date, p.qty\nFROM machines m\nLEFT JOIN production p\n  ON p.machine = m.machine;', tryIt: 'Заміни LEFT JOIN на JOIN і знайди, які верстати зникли.', mistake: 'Поставити в FROM не ту таблицю: тоді зберігаються всі рядки іншого боку.',
        },
      ],
    },
    {
      id: 'sql-06-2', title: 'FULL, RIGHT, CROSS і рядки без пари', file: '06_anti_join.sql', video: '3:27:29',
      tasks: ['s109', 's108', 'sql-06-06', 'sql-06-07', 's107', 'sql-06-08', 's106', 'sql-06-09', 'sql-06-10'],
      theory: [
        {
          title: 'Anti-join: рядки без пари', text: 'LEFT JOIN лишає всі рядки зліва, а WHERE з IS NULL бере лише ті, де справа порожньо. Так шукають записи, яких бракує.', tables: ['machines', 'production'],
          code: 'SELECT m.machine, m.name\nFROM machines m\nLEFT JOIN production p\n  ON p.machine = m.machine\nWHERE p.id IS NULL;', tryIt: 'Прибери WHERE і додай p.id у SELECT: видно, звідки береться NULL.', mistake: 'Перевіряти стовпець, який і сам буває порожнім, наприклад p.scrap. Тоді потрапляють зайві рядки.',
        },
        {
          title: 'RIGHT і FULL JOIN', text: 'RIGHT JOIN зберігає праву таблицю, тому його зазвичай переписують як LEFT. FULL JOIN зберігає обидві.', tables: ['shifts', 'operators'],
          code: 'SELECT s.id AS shift_id, o.name\nFROM shifts s\nFULL JOIN operators o\n  ON o.id = s.operator_id;', tryIt: 'Заміни FULL на LEFT, потім на RIGHT і порівняй рядки з NULL.', mistake: 'Перевіряти довідник лише в один бік. Зміна без оператора й оператор без змін це різні проблеми.',
        },
        {
          title: 'CROSS JOIN дає всі пари', text: 'Кожен рядок першої таблиці стає поруч із кожним рядком другої. Умови ON немає.', tables: ['machines'],
          code: "SELECT m.name, d.day\nFROM machines m\nCROSS JOIN (VALUES ('Mon'), ('Tue')) d(day)\nORDER BY m.name, d.day;", tryIt: 'Додай у VALUES третій день і порахуй рядки.', mistake: 'Дві великі таблиці без умови дають величезний результат: 10 000 на 10 000 це 100 мільйонів рядків.',
        },
      ],
    },
    {
      id: 'sql-06-3', title: 'Кілька таблиць і зайві рядки', file: '06_join_count.sql', video: '3:27:29',
      tasks: ['s111', 'sql-06-11', 's110', 'sql-06-12', 'sql-06-13', 's112', 'sql-06-14', 'sql-06-15'],
      theory: [
        {
          title: 'Таблиці додають одну за одною', text: 'Головна таблиця стоїть у FROM, кожна наступна має свій JOIN і свій ON. Тип з’єднання обирають для кожної окремо.', tables: ['stops', 'machines', 'repairs'],
          code: 'SELECT s.id AS stop_id, m.name, r.id AS repair_id\nFROM stops s\nJOIN machines m ON m.machine = s.machine\nLEFT JOIN repairs r ON r.machine = s.machine AND r.started_at > s.stopped_on;', tryIt: 'Заміни LEFT JOIN на JOIN і порахуй рядки.', mistake: 'Писати всі умови в одному ON у кінці. Умова має стояти біля своєї таблиці.',
        },
        {
          title: 'Кілька пар множать рядки', text: 'Якщо для рядка знайшлося три пари, він повториться тричі. SUM порахує його значення тричі.', tables: ['production', 'stops'],
          code: 'SELECT p.machine, COUNT(*) AS n, SUM(p.qty) AS total\nFROM production p\nJOIN stops s ON s.machine = p.machine\nGROUP BY p.machine;', tryIt: 'Прибери рядок із JOIN і порівняй total.', mistake: 'Прибирати повтори через DISTINCT. Він сховає проблему, а сума може лишитися хибною.',
        },
        {
          title: 'COUNT після LEFT JOIN', text: 'COUNT(*) рахує рядки, навіть рядок без пари. COUNT(стовпець правої таблиці) пропускає NULL і дає чесний нуль.', tables: ['machines', 'production'],
          code: 'SELECT m.name, COUNT(*) AS all_rows, COUNT(p.id) AS records\nFROM machines m\nLEFT JOIN production p ON p.machine = m.machine\nGROUP BY m.name;', tryIt: 'Додай COUNT(p.scrap) і поясни різницю.', mistake: 'Рахувати стовпець, де бувають пропуски: число буде менше за справжнє.',
        },
      ],
    },
    {
      id: 'sql-06-4', title: 'ON чи WHERE, два ключі, self join', file: '06_on_where_self.sql', video: '3:27:29',
      tasks: ['s026', 'sql-06-16', 'sql-06-17', 'sql-06-18', 'sql-06-19', 'sql-06-20', 'sql-06-21', 'sql-06-22'],
      theory: [
        {
          title: 'ON вибирає пари, WHERE прибирає рядки', text: 'Після LEFT JOIN умова в ON лишає всі рядки зліва. Та сама умова у WHERE прибирає рядки, де справа NULL.', tables: ['machines', 'production'],
          code: 'SELECT m.name, p.qty\nFROM machines m\nLEFT JOIN production p\n  ON p.machine = m.machine\n  AND p.qty >= 500;', tryIt: 'Заміни AND на WHERE і порахуй верстати.', mistake: 'Фільтр за правою таблицею у WHERE перетворює LEFT JOIN на INNER.',
        },
        {
          title: 'Ключ із двох стовпців', text: 'Інколи одного стовпця мало, щоб знайти саме той рядок. Тоді в ON пишуть кілька рівностей через AND.', tables: ['production', 'shifts'],
          code: 'SELECT p.id, p.machine, p.work_date, s.hours\nFROM production p\nJOIN shifts s\n  ON s.machine = p.machine\n  AND s.worked_on = p.work_date;', tryIt: 'Прибери останню умову й подивись, скільки стало рядків.', mistake: 'Забути дату: кожен день верстата з’єднається з усіма його днями.',
        },
        {
          title: 'Self join: таблиця сама із собою', text: 'Одну таблицю беруть двічі з різними псевдонімами. Так поруч стають два її рядки, наприклад деталь і вузол, куди вона входить.', tables: ['parts'],
          code: 'SELECT c.name AS part, p.name AS used_in\nFROM parts c\nLEFT JOIN parts p\n  ON p.id = c.parent_id;', tryIt: 'Заміни LEFT JOIN на JOIN і знайди, що зникло.', mistake: 'Переплутати сторони в ON: замість вузла вийде його деталь.',
        },
      ],
    },
  ],
  checks: [
    ['sql-06-a1', 'sql-06-a2', 'sql-06-a3', 'sql-06-a4', 'sql-06-a5', 'sql-06-a6'],
    ['sql-06-b1', 'sql-06-b2', 'sql-06-b3', 'sql-06-b4', 'sql-06-b5', 'sql-06-b6'],
  ],
  weak: { 'sql-06-a1': 1, 'sql-06-a2': 2, 'sql-06-a3': 3, 'sql-06-a4': 3, 'sql-06-a5': 4, 'sql-06-a6': 4, 'sql-06-b1': 1, 'sql-06-b2': 2, 'sql-06-b3': 3, 'sql-06-b4': 3, 'sql-06-b5': 4, 'sql-06-b6': 4 },
}
