import type { Task, Topic } from './types'

const ORDERS = 'SELECT id, product, qty, status, due, priority FROM work_orders ORDER BY id'
const ARCHIVE = 'SELECT id, product, qty, status, due, priority FROM archive_orders ORDER BY id'
const DIM = 'SELECT machine_key, machine, line, valid_from, valid_to, is_current FROM dim_machine ORDER BY machine_key'

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'sql-16-01', kind: 'choice', text: 'У файлі замість qty прийшло n/a. Що робить із цим значенням шар bronze?',
    options: ['Зберігає n/a так, як прийшло', 'Замінює на 0', 'Замінює на NULL', 'Пропускає весь рядок'],
    explain: 'Bronze це копія джерела. Якщо правило очищення виявиться хибним, silver можна зібрати заново без нового запиту до джерела.',
  },
  {
    id: 'sql-16-02', kind: 'code', title: 'Однакові назви верстатів', tables: ['raw_lines'],
    text: 'У raw_lines один верстат записано по-різному: « m1», «M1», «m3 ». Для кожного рядка таблиці виведи line_no і machine без пробілів по краях і великими літерами. Повтори поки не прибирай.',
    right: ['SELECT line_no,\n       UPPER(TRIM(machine)) AS machine\nFROM raw_lines;', 'SELECT line_no, TRIM(UPPER(machine)) AS machine FROM raw_lines;'],
    wrong: ['SELECT line_no, UPPER(machine) AS machine FROM raw_lines;', 'SELECT line_no, TRIM(machine) AS machine FROM raw_lines;', 'SELECT DISTINCT line_no, UPPER(TRIM(machine)) AS machine FROM raw_lines;'],
    hints: ['Потрібні дві функції: одна прибирає пробіли, друга змінює регістр.', 'Одну функцію вкладають в іншу: UPPER(TRIM(…)). Дай стовпцю назву machine.'],
    explain: 'Для бази « m1» і «M1» це різні значення. Після очищення GROUP BY і JOIN бачать один верстат.', tsql: 'same',
    then: {
      kind: 'change', title: 'Скільки верстатів насправді', text: 'Зміни запит: один рядок зі стовпцем machines, кількість різних верстатів після очищення.',
      explain: 'Без очищення COUNT(DISTINCT machine) нарахував би чотири верстати замість трьох.',
      right: ['SELECT COUNT(DISTINCT UPPER(TRIM(machine))) AS machines\nFROM raw_lines;'], wrong: ['SELECT COUNT(DISTINCT machine) AS machines FROM raw_lines;', 'SELECT COUNT(UPPER(TRIM(machine))) AS machines FROM raw_lines;'],
    },
  },
  {
    id: 'sql-16-03', kind: 'code', title: 'Числа з тексту', tables: ['raw_lines'],
    text: "У raw_lines усе збережено текстом. Для кожного рядка виведи line_no, qty і scrap, де qty і scrap мають тип INT. Порожній текст '' і 'n/a' означають «невідомо», тому стають NULL.",
    right: ["SELECT line_no,\n       NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty,\n       NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap\nFROM raw_lines;", "SELECT line_no,\n       CASE WHEN qty NOT IN ('', 'n/a') THEN CAST(qty AS INT) END AS qty,\n       CASE WHEN scrap NOT IN ('', 'n/a') THEN CAST(scrap AS INT) END AS scrap\nFROM raw_lines;"],
    wrong: ['SELECT line_no, qty::int AS qty, scrap::int AS scrap FROM raw_lines;', "SELECT line_no, NULLIF(qty, '')::int AS qty, NULLIF(scrap, '')::int AS scrap FROM raw_lines;", "SELECT line_no, COALESCE(NULLIF(qty, 'n/a'), '0')::int AS qty, COALESCE(NULLIF(scrap, ''), '0')::int AS scrap FROM raw_lines;"],
    hints: ['NULLIF(a, b) повертає NULL, якщо значення однакові. Тут таких значень два.', "Вклади один NULLIF в інший: спершу '', потім 'n/a'. Тип змінюй останнім."],
    explain: "Перетворення 'n/a' на число зупинило б запит. NULLIF прибирає обидві позначки ще до зміни типу.", tsql: "SELECT line_no,\n       CAST(NULLIF(NULLIF(qty, ''), 'n/a') AS INT) AS qty,\n       CAST(NULLIF(NULLIF(scrap, ''), 'n/a') AS INT) AS scrap\nFROM raw_lines;",
    then: {
      kind: 'line', quote: 'AS qty', ask: 'Що буде з AVG(qty), якщо замість NULL записати 0?',
      options: ['Середнє зменшиться', 'Середнє не зміниться', 'Середнє стане NULL'], explain: 'AVG пропускає NULL, але 0 рахує як справжній день без випуску.',
      proof: "SELECT AVG(COALESCE(NULLIF(qty, 'n/a')::int, 0)) < AVG(NULLIF(qty, 'n/a')::int) FROM raw_lines",
    },
  },
  {
    id: 'sql-16-04', kind: 'bug', text: 'Рядок 3 завантажили двічі, потрібна найновіша версія. Запит працює, але показує стару. Який рядок виправити?',
    code: 'SELECT line_no, qty, loaded_at\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY line_no\n    ORDER BY loaded_at) AS rn\n  FROM raw_lines\n) t\nWHERE rn = 1;', lines: [5],
    explain: 'Без DESC номер 1 отримує найстаріше завантаження. Потрібно ORDER BY loaded_at DESC.',
  },
  {
    id: 'sql-16-05', kind: 'code', title: 'Готовий шар silver', tables: ['raw_lines'],
    text: "Збери чисті дані з raw_lines: line_no (INT), machine (без пробілів по краях, великими літерами), work_date (DATE), qty і scrap (INT, а '' і 'n/a' стають NULL). Якщо line_no повторюється, лиши рядок із найновішим loaded_at.",
    right: ["SELECT line_no::int AS line_no,\n       UPPER(TRIM(machine)) AS machine,\n       work_date::date AS work_date,\n       NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty,\n       NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY line_no\n    ORDER BY loaded_at DESC) AS rn\n  FROM raw_lines\n) t\nWHERE rn = 1;", "SELECT DISTINCT ON (raw_lines.line_no)\n       line_no::int AS line_no,\n       UPPER(TRIM(machine)) AS machine,\n       work_date::date AS work_date,\n       NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty,\n       NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap\nFROM raw_lines\nORDER BY raw_lines.line_no, loaded_at DESC;"],
    wrong: ["SELECT line_no::int AS line_no, UPPER(TRIM(machine)) AS machine, work_date::date AS work_date, NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty, NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap FROM raw_lines;", "SELECT line_no::int AS line_no, UPPER(TRIM(machine)) AS machine, work_date::date AS work_date, NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty, NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY line_no ORDER BY loaded_at) AS rn FROM raw_lines) t WHERE rn = 1;", "SELECT line_no::int AS line_no, UPPER(TRIM(machine)) AS machine, work_date::date AS work_date, NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty, NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY loaded_at DESC) AS rn FROM raw_lines) t WHERE rn = 1;"],
    hints: ['Спершу пронумеруй завантаження кожного line_no в підзапиті, потім чисти стовпці.', 'ROW_NUMBER() OVER (PARTITION BY line_no ORDER BY loaded_at DESC) AS rn, а зовні WHERE rn = 1.'],
    explain: 'З шести рядків лишилося п’ять, а рядок 3 має qty 505 з останнього завантаження.', tsql: "SELECT CAST(line_no AS INT) AS line_no,\n       UPPER(TRIM(machine)) AS machine,\n       CAST(work_date AS DATE) AS work_date,\n       CAST(NULLIF(NULLIF(qty, ''), 'n/a') AS INT) AS qty,\n       CAST(NULLIF(NULLIF(scrap, ''), 'n/a') AS INT) AS scrap\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY line_no\n    ORDER BY loaded_at DESC) AS rn\n  FROM raw_lines\n) t\nWHERE rn = 1;",
    then: {
      kind: 'change', title: 'Рядки на перевірку', text: 'Зміни запит: ті самі стовпці й правила, але лише рядки, де qty після очищення невідомий.',
      explain: "У raw_lines порожніх qty немає, там стоїть текст 'n/a'. Тому умова має працювати з очищеним значенням.",
      right: ["SELECT line_no::int AS line_no,\n       UPPER(TRIM(machine)) AS machine,\n       work_date::date AS work_date,\n       NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty,\n       NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY line_no\n    ORDER BY loaded_at DESC) AS rn\n  FROM raw_lines\n) t\nWHERE rn = 1\n  AND NULLIF(NULLIF(qty, ''), 'n/a') IS NULL;"],
      wrong: ["SELECT line_no::int AS line_no, UPPER(TRIM(machine)) AS machine, work_date::date AS work_date, NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty, NULLIF(NULLIF(scrap, ''), 'n/a')::int AS scrap FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY line_no ORDER BY loaded_at DESC) AS rn FROM raw_lines) t WHERE rn = 1 AND qty IS NULL;"],
    },
  },
  // ---- заняття 2
  {
    id: 'sql-16-06', kind: 'code', title: 'Випуск по лініях', tables: ['fact_production', 'dim_machine'],
    text: 'У fact_production є machine_key, а назва лінії лежить у dim_machine. Виведи line і qty, суму випуску кожної лінії.',
    right: ['SELECT d.line, SUM(f.qty) AS qty\nFROM fact_production f\nJOIN dim_machine d ON d.machine_key = f.machine_key\nGROUP BY d.line;'],
    wrong: ['SELECT d.line, SUM(f.qty) AS qty FROM fact_production f JOIN dim_machine d ON d.machine_key = f.machine_key WHERE d.is_current GROUP BY d.line;', 'SELECT d.line, SUM(f.qty) AS qty FROM fact_production f CROSS JOIN dim_machine d GROUP BY d.line;', 'SELECT d.line, COUNT(f.qty) AS qty FROM fact_production f JOIN dim_machine d ON d.machine_key = f.machine_key GROUP BY d.line;'],
    hints: ['Приєднай вимір до фактів за ключем machine_key.', 'Групуй за d.line і додавай f.qty. Фільтр за is_current тут зайвий.'],
    explain: 'Ключ уже вказує на потрібну версію верстата. Фільтр is_current викинув би випуск M3, зроблений до переїзду.', tsql: 'same',
    then: {
      kind: 'line', quote: 'JOIN dim_machine', ask: 'Чому випуск M3 потрапив в обидві лінії?',
      options: ['У M3 дві версії, і кожен факт посилається на свою', 'JOIN подвоїв рядки M3', 'M3 щодня працює на двох лініях'], explain: 'Рядок за 3 березня має ключ 3 (лінія L1), рядок за 5 березня ключ 4 (лінія L2). Загальна сума не змінилася.',
      proof: "SELECT count(*) = 2 AND count(DISTINCT d.line) = 2 AND count(DISTINCT f.machine_key) = 2 FROM fact_production f JOIN dim_machine d ON d.machine_key = f.machine_key WHERE d.machine = 'M3'",
    },
  },
  {
    id: 'sql-16-07', kind: 'choice', text: 'У production 7 рядків. Скільки рядків дасть JOIN із dim_machine лише за стовпцем machine, без дат?',
    options: ['9', '7', '8', '4'], proof: { tables: ['production', 'dim_machine'], code: 'SELECT count(*) FROM production p JOIN dim_machine d ON d.machine = p.machine' },
    explain: 'У M3 дві версії, тому кожен із двох його рядків з’єднався з обома. Сума випуску теж стала б завеликою.',
  },
  {
    id: 'sql-16-08', kind: 'code', title: 'Лінія на той день', tables: ['production', 'dim_machine', 'stops'],
    text: 'Для кожного рядка production виведи id, machine, work_date і line, на якій верстат стояв того дня. Версія в dim_machine діє від valid_from включно до valid_to, сам день valid_to вже не входить. У поточної версії valid_to порожній.',
    right: ['SELECT p.id, p.machine, p.work_date, d.line\nFROM production p\nJOIN dim_machine d\n  ON d.machine = p.machine\n AND p.work_date >= d.valid_from\n AND (p.work_date < d.valid_to OR d.valid_to IS NULL);', "SELECT p.id, p.machine, p.work_date, d.line\nFROM production p\nJOIN dim_machine d\n  ON d.machine = p.machine\n AND p.work_date >= d.valid_from\n AND p.work_date < COALESCE(d.valid_to, '9999-12-31');"],
    wrong: ['SELECT p.id, p.machine, p.work_date, d.line FROM production p JOIN dim_machine d ON d.machine = p.machine;', 'SELECT p.id, p.machine, p.work_date, d.line FROM production p JOIN dim_machine d ON d.machine = p.machine AND d.is_current;', 'SELECT p.id, p.machine, p.work_date, d.line FROM production p JOIN dim_machine d ON d.machine = p.machine AND p.work_date BETWEEN d.valid_from AND d.valid_to;'],
    hints: ['Крім назви верстата, у ON потрібні дві умови на дату.', 'work_date >= valid_from, а також work_date < valid_to або valid_to IS NULL. Умову з OR візьми в дужки.'],
    explain: '3 березня M3 ще стояв на L1, а 5 березня вже на L2. Поточна версія дала б L2 для обох днів.', tsql: 'same',
    then: {
      kind: 'change', title: 'Простій у день переїзду', text: 'Зроби те саме для stops: виведи id, machine, stopped_on і line. Верстат M3 зупинився саме 4 березня, у день переїзду.',
      explain: '4 березня це valid_to старої версії і valid_from нової. Знак <= узяв би обидві, і простій подвоївся б.',
      right: ['SELECT s.id, s.machine, s.stopped_on, d.line\nFROM stops s\nJOIN dim_machine d\n  ON d.machine = s.machine\n AND s.stopped_on >= d.valid_from\n AND (s.stopped_on < d.valid_to OR d.valid_to IS NULL);'],
      wrong: ['SELECT s.id, s.machine, s.stopped_on, d.line FROM stops s JOIN dim_machine d ON d.machine = s.machine AND s.stopped_on >= d.valid_from AND (s.stopped_on <= d.valid_to OR d.valid_to IS NULL);', 'SELECT s.id, s.machine, s.stopped_on, d.line FROM stops s JOIN dim_machine d ON d.machine = s.machine AND s.stopped_on > d.valid_from AND (s.stopped_on <= d.valid_to OR d.valid_to IS NULL);'],
    },
  },
  {
    id: 'sql-16-09', kind: 'code', title: 'Верстат переїхав', tables: ['dim_machine'], probe: DIM,
    text: 'З 2026-03-10 верстат M2 стоїть на лінії L3. Збережи історію (SCD Type 2): у поточній версії M2 постав valid_to 2026-03-10 та is_current FALSE і додай нову версію з machine_key 5, valid_from 2026-03-10, порожнім valid_to та is_current TRUE.',
    right: ["BEGIN;\nUPDATE dim_machine\nSET valid_to = '2026-03-10',\n    is_current = FALSE\nWHERE machine = 'M2' AND is_current;\n\nINSERT INTO dim_machine\n  (machine_key, machine, line, valid_from, valid_to, is_current)\nVALUES (5, 'M2', 'L3', '2026-03-10', NULL, TRUE);\nCOMMIT;"],
    wrong: ["UPDATE dim_machine SET line = 'L3' WHERE machine = 'M2';", "INSERT INTO dim_machine VALUES (5, 'M2', 'L3', '2026-03-10', NULL, TRUE);", "UPDATE dim_machine SET valid_to = '2026-03-10', is_current = FALSE WHERE machine = 'M2'; INSERT INTO dim_machine VALUES (5, 'M2', 'L3', '2026-03-10', NULL, FALSE);", "INSERT INTO dim_machine VALUES (5, 'M2', 'L3', '2026-03-10', NULL, TRUE); UPDATE dim_machine SET valid_to = '2026-03-10', is_current = FALSE WHERE machine = 'M2' AND is_current;"],
    hints: ['Потрібні дві команди: спершу UPDATE старої версії, потім INSERT нової.', 'UPDATE … SET valid_to = …, is_current = FALSE WHERE machine = … AND is_current. Обидві команди постав між BEGIN і COMMIT.'],
    explain: 'Стара версія лишилася з датою кінця, тому звіт за минулий тиждень не зміниться. У зворотному порядку UPDATE закрив би й нову версію.', tsql: "BEGIN TRANSACTION;\nUPDATE dim_machine\nSET valid_to = '2026-03-10',\n    is_current = 0\nWHERE machine = 'M2' AND is_current = 1;\n\nINSERT INTO dim_machine\n  (machine_key, machine, line, valid_from, valid_to, is_current)\nVALUES (5, 'M2', 'L3', '2026-03-10', NULL, 1);\nCOMMIT;",
    then: {
      kind: 'line', quote: 'valid_to =', ask: 'До якої лінії тепер належить випуск M2 за 2026-03-09?',
      options: ['L1', 'L3', 'До обох'], explain: '9 березня ще діяла стара версія. Нова починається 10 березня.',
      proof: "UPDATE dim_machine SET valid_to = '2026-03-10', is_current = FALSE WHERE machine = 'M2' AND is_current; INSERT INTO dim_machine VALUES (5, 'M2', 'L3', '2026-03-10', NULL, TRUE); SELECT string_agg(line, ',') = 'L1' FROM dim_machine WHERE machine = 'M2' AND '2026-03-09' >= valid_from AND ('2026-03-09' < valid_to OR valid_to IS NULL)",
    },
  },
  // ---- заняття 3
  {
    id: 'sql-16-10', kind: 'code', title: 'Лише нові рядки', tables: ['raw_production'],
    text: 'Watermark дорівнює 2026-03-04: усе з loaded_on до цього дня включно вже завантажено. Виведи id, machine, qty і loaded_on рядків, які треба взяти тепер.',
    right: ["SELECT id, machine, qty, loaded_on\nFROM raw_production\nWHERE loaded_on > '2026-03-04';"],
    wrong: ["SELECT id, machine, qty, loaded_on FROM raw_production WHERE loaded_on >= '2026-03-04';", "SELECT id, machine, qty, loaded_on FROM raw_production WHERE work_date > '2026-03-04';", "SELECT id, machine, qty, loaded_on FROM raw_production WHERE loaded_on > (SELECT MAX(loaded_on) FROM raw_production);"],
    hints: ['Порівнюй день завантаження, а не день роботи.', 'Сам день watermark уже оброблено, тому потрібен знак >.'],
    explain: 'Рядок 6 описує роботу за 3 березня, але прийшов 5 березня. За work_date його було б пропущено.', tsql: 'same',
    then: {
      kind: 'change', title: 'Нова позначка', text: 'Ці рядки завантажено. Виведи один стовпець new_watermark: найпізніший loaded_on серед щойно взятих рядків.',
      explain: 'Позначку беруть із завантажених даних. Сьогоднішня дата могла б перескочити рядки, які прийдуть пізніше.',
      right: ["SELECT MAX(loaded_on) AS new_watermark\nFROM raw_production\nWHERE loaded_on > '2026-03-04';"], wrong: ["SELECT MAX(work_date) AS new_watermark FROM raw_production WHERE loaded_on > '2026-03-04';", "SELECT CURRENT_DATE AS new_watermark;", "SELECT MIN(loaded_on) AS new_watermark FROM raw_production WHERE loaded_on > '2026-03-04';"],
    },
  },
  {
    id: 'sql-16-11', kind: 'code', title: 'Завантаження, яке можна повторити', tables: ['new_orders', 'work_orders'], probe: ORDERS,
    text: 'Завантаж new_orders у work_orders так, щоб повторний запуск не створив дублікатів. Рядки з порожнім qty пропусти. Якщо id уже є, онови qty і due. Якщо немає, додай рядок зі status open, а priority не заповнюй.',
    right: ["INSERT INTO work_orders (id, product, qty, status, due)\nSELECT id, product, qty, 'open', due\nFROM new_orders\nWHERE qty IS NOT NULL\nON CONFLICT (id) DO UPDATE\nSET qty = EXCLUDED.qty,\n    due = EXCLUDED.due;", "MERGE INTO work_orders w\nUSING (SELECT * FROM new_orders WHERE qty IS NOT NULL) n\n  ON w.id = n.id\nWHEN MATCHED THEN\n  UPDATE SET qty = n.qty, due = n.due\nWHEN NOT MATCHED THEN\n  INSERT (id, product, qty, status, due)\n  VALUES (n.id, n.product, n.qty, 'open', n.due);"],
    wrong: ["INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders WHERE qty IS NOT NULL;", "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders ON CONFLICT (id) DO UPDATE SET qty = EXCLUDED.qty, due = EXCLUDED.due;", "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders WHERE qty IS NOT NULL ON CONFLICT (id) DO NOTHING;"],
    hints: ['Потрібен UPSERT: ON CONFLICT або MERGE за стовпцем id.', 'WHERE qty IS NOT NULL стоїть після FROM new_orders, а ON CONFLICT (id) DO UPDATE SET … після нього.'],
    explain: 'Замовлення 103 оновилося, 108 додалося, а 109 без кількості не потрапило в таблицю.', tsql: "MERGE INTO work_orders AS w\nUSING (SELECT * FROM new_orders WHERE qty IS NOT NULL) AS n\n  ON w.id = n.id\nWHEN MATCHED THEN\n  UPDATE SET qty = n.qty, due = n.due\nWHEN NOT MATCHED THEN\n  INSERT (id, product, qty, status, due)\n  VALUES (n.id, n.product, n.qty, 'open', n.due);",
    then: {
      kind: 'line', quote: 'ON CONFLICT', ask: 'Після першого запуску в таблиці 8 рядків. Скільки буде після другого?',
      options: ['8', '9', '10'], explain: 'Другий запуск знаходить обидва id і записує ті самі значення. Це й означає ідемпотентність.',
      proof: "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders WHERE qty IS NOT NULL ON CONFLICT (id) DO UPDATE SET qty = EXCLUDED.qty, due = EXCLUDED.due; INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'open', due FROM new_orders WHERE qty IS NOT NULL ON CONFLICT (id) DO UPDATE SET qty = EXCLUDED.qty, due = EXCLUDED.due; SELECT count(*) = 8 FROM work_orders",
    },
  },
  {
    id: 'sql-16-12', kind: 'code', title: 'Звірка джерела й таблиці', tables: ['raw_lines', 'production'],
    text: "Порівняй джерело raw_lines із таблицею production, де id відповідає line_no. З джерела бери найновіше завантаження кожного line_no, а qty 'n/a' вважай невідомим (NULL). Виведи id, source_qty і target_qty лише там, де qty різні, відомий лише з одного боку, або рядка з одного боку немає.",
    right: ["WITH src AS (\n  SELECT line_no::int AS id, NULLIF(qty, 'n/a')::int AS qty\n  FROM (\n    SELECT *, ROW_NUMBER() OVER (\n      PARTITION BY line_no\n      ORDER BY loaded_at DESC) AS rn\n    FROM raw_lines\n  ) t\n  WHERE rn = 1\n)\nSELECT COALESCE(s.id, p.id) AS id,\n       s.qty AS source_qty,\n       p.qty AS target_qty\nFROM src s\nFULL JOIN production p ON p.id = s.id\nWHERE s.qty IS DISTINCT FROM p.qty;", "WITH src AS (\n  SELECT DISTINCT ON (line_no) line_no::int AS id, NULLIF(qty, 'n/a')::int AS qty\n  FROM raw_lines\n  ORDER BY line_no, loaded_at DESC\n)\nSELECT COALESCE(s.id, p.id) AS id, s.qty AS source_qty, p.qty AS target_qty\nFROM src s\nFULL JOIN production p ON p.id = s.id\nWHERE s.qty <> p.qty OR s.qty IS NULL OR p.qty IS NULL;"],
    wrong: ["WITH src AS (SELECT line_no::int AS id, NULLIF(qty, 'n/a')::int AS qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY line_no ORDER BY loaded_at DESC) AS rn FROM raw_lines) t WHERE rn = 1) SELECT p.id, s.qty AS source_qty, p.qty AS target_qty FROM src s JOIN production p ON p.id = s.id WHERE s.qty IS DISTINCT FROM p.qty;", "WITH src AS (SELECT line_no::int AS id, NULLIF(qty, 'n/a')::int AS qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY line_no ORDER BY loaded_at DESC) AS rn FROM raw_lines) t WHERE rn = 1) SELECT COALESCE(s.id, p.id) AS id, s.qty AS source_qty, p.qty AS target_qty FROM src s FULL JOIN production p ON p.id = s.id WHERE s.qty <> p.qty;", "WITH src AS (SELECT line_no::int AS id, NULLIF(qty, 'n/a')::int AS qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY line_no ORDER BY loaded_at) AS rn FROM raw_lines) t WHERE rn = 1) SELECT COALESCE(s.id, p.id) AS id, s.qty AS source_qty, p.qty AS target_qty FROM src s FULL JOIN production p ON p.id = s.id WHERE s.qty IS DISTINCT FROM p.qty;"],
    hints: ['Почни з CTE, де на кожен line_no лишається один рядок. Потім FULL JOIN з production.', 'Звичайний <> губить NULL. Умова s.qty IS DISTINCT FROM p.qty бачить і порожні значення.'],
    explain: 'Рядок 3 має іншу кількість, у рядку 4 джерело її не знає, а рядків 6 і 7 у джерелі немає.', tsql: "WITH src AS (\n  SELECT CAST(line_no AS INT) AS id,\n         CAST(NULLIF(qty, 'n/a') AS INT) AS qty\n  FROM (\n    SELECT *, ROW_NUMBER() OVER (\n      PARTITION BY line_no\n      ORDER BY loaded_at DESC) AS rn\n    FROM raw_lines\n  ) t\n  WHERE rn = 1\n)\nSELECT COALESCE(s.id, p.id) AS id,\n       s.qty AS source_qty,\n       p.qty AS target_qty\nFROM src s\nFULL JOIN production p ON p.id = s.id\nWHERE s.qty <> p.qty OR s.qty IS NULL OR p.qty IS NULL;",
    then: {
      kind: 'change', title: 'Рядки без джерела', text: 'Тепер покажи лише рядки production, яких у raw_lines зовсім немає: id і target_qty.',
      explain: 'Рядок 4 у джерелі є, просто без кількості. Тому перевіряють, чи знайшовся рядок, а не чи заповнено qty.',
      right: ['SELECT p.id, p.qty AS target_qty\nFROM production p\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM raw_lines r\n  WHERE r.line_no::int = p.id\n);'], wrong: ["SELECT p.id, p.qty AS target_qty FROM production p LEFT JOIN raw_lines r ON r.line_no::int = p.id WHERE NULLIF(r.qty, 'n/a') IS NULL;"],
    },
  },
  // ---- заняття 4
  {
    id: 'sql-16-13', kind: 'code', title: 'Перший погляд на таблицю', tables: ['production'],
    text: 'Одним рядком опиши таблицю production: rows_count (кількість рядків), machines (кількість різних верстатів), first_date і last_date (перший і останній work_date), total_qty (сума qty), no_scrap (кількість рядків, де scrap не вписано).',
    right: ['SELECT COUNT(*) AS rows_count,\n       COUNT(DISTINCT machine) AS machines,\n       MIN(work_date) AS first_date,\n       MAX(work_date) AS last_date,\n       SUM(qty) AS total_qty,\n       COUNT(*) - COUNT(scrap) AS no_scrap\nFROM production;', 'SELECT COUNT(*) AS rows_count, COUNT(DISTINCT machine) AS machines, MIN(work_date) AS first_date, MAX(work_date) AS last_date, SUM(qty) AS total_qty, COUNT(*) FILTER (WHERE scrap IS NULL) AS no_scrap FROM production;'],
    wrong: ['SELECT COUNT(*) AS rows_count, COUNT(machine) AS machines, MIN(work_date) AS first_date, MAX(work_date) AS last_date, SUM(qty) AS total_qty, COUNT(*) - COUNT(scrap) AS no_scrap FROM production;', 'SELECT COUNT(scrap) AS rows_count, COUNT(DISTINCT machine) AS machines, MIN(work_date) AS first_date, MAX(work_date) AS last_date, SUM(qty) AS total_qty, COUNT(*) - COUNT(scrap) AS no_scrap FROM production;', 'SELECT COUNT(*) AS rows_count, COUNT(DISTINCT machine) AS machines, MIN(work_date) AS first_date, MAX(work_date) AS last_date, SUM(qty) AS total_qty, COUNT(scrap) AS no_scrap FROM production;'],
    hints: ['Усе це агрегати без GROUP BY, тому результат має один рядок.', 'COUNT(*) рахує всі рядки, COUNT(scrap) лише заповнені. Різниця дає порожні.'],
    explain: 'Сім рядків, три верстати, чотири дні, а у двох рядках scrap невідомий. Це варто знати до будь-яких висновків про брак.', tsql: 'same',
    then: {
      kind: 'change', title: 'Те саме по верстатах', text: 'Зміни запит: один рядок на верстат зі стовпцями machine, rows_count, total_qty і no_scrap.',
      explain: 'Порожній scrap є в M1 і M2, а в M3 усе заповнено.',
      right: ['SELECT machine,\n       COUNT(*) AS rows_count,\n       SUM(qty) AS total_qty,\n       COUNT(*) - COUNT(scrap) AS no_scrap\nFROM production\nGROUP BY machine;'], wrong: ['SELECT machine, COUNT(*) AS rows_count, SUM(qty) AS total_qty, COUNT(scrap) AS no_scrap FROM production GROUP BY machine;', 'SELECT machine, COUNT(*) AS rows_count, SUM(qty) AS total_qty, COUNT(*) - COUNT(scrap) AS no_scrap FROM production WHERE scrap IS NULL GROUP BY machine;'],
    },
  },
  {
    id: 'sql-16-14', kind: 'choice', text: 'У stops два простої по 60 хвилин, і це найбільше значення. Який запит покаже обидва?',
    options: ['RANK() OVER (ORDER BY minutes DESC NULLS LAST) = 1', 'ROW_NUMBER() OVER (ORDER BY minutes DESC NULLS LAST) = 1', 'ORDER BY minutes DESC NULLS LAST LIMIT 1', 'ORDER BY minutes DESC LIMIT 2'],
    explain: 'RANK дає однаковим значенням одне місце. LIMIT 2 без NULLS LAST показав би спершу простій із порожніми хвилинами.',
  },
  {
    id: 'sql-16-15', kind: 'code', title: 'Частка кожного верстата', tables: ['production'], ordered: true,
    text: 'Виведи machine, qty (сума випуску) і share_pct (яка це частка всього випуску у відсотках, 1 знак). Від більшого qty до меншого.',
    right: ['SELECT machine,\n       SUM(qty) AS qty,\n       ROUND(SUM(qty) * 100.0 / SUM(SUM(qty)) OVER (), 1) AS share_pct\nFROM production\nGROUP BY machine\nORDER BY qty DESC;', 'SELECT machine,\n       SUM(qty) AS qty,\n       ROUND(SUM(qty) * 100.0 / (SELECT SUM(qty) FROM production), 1) AS share_pct\nFROM production\nGROUP BY machine\nORDER BY SUM(qty) DESC;', 'WITH m AS (\n  SELECT machine, SUM(qty) AS qty\n  FROM production\n  GROUP BY machine\n)\nSELECT machine, qty, ROUND(qty * 100.0 / SUM(qty) OVER (), 1) AS share_pct\nFROM m\nORDER BY qty DESC;'],
    wrong: ['SELECT machine, SUM(qty) AS qty, ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS share_pct FROM production GROUP BY machine ORDER BY qty DESC;', 'SELECT machine, SUM(qty) AS qty, ROUND(SUM(qty) * 100.0 / SUM(SUM(qty)) OVER (PARTITION BY machine), 1) AS share_pct FROM production GROUP BY machine ORDER BY qty DESC;', 'SELECT machine, SUM(qty) AS qty, ROUND(SUM(qty) * 100.0 / SUM(SUM(qty)) OVER (), 1) AS share_pct FROM production GROUP BY machine ORDER BY machine DESC;'],
    hints: ['Спершу сума по верстату, потім поділ на загальну суму.', 'Загальну суму після GROUP BY дає SUM(SUM(qty)) OVER (). Помнож на 100.0 і округли.'],
    explain: 'Внутрішня SUM рахує випуск верстата, зовнішня з OVER () додає суми всіх верстатів.', tsql: 'same',
    then: {
      kind: 'line', quote: 'OVER ()', ask: 'Що стане з частками, якщо в кінці додати LIMIT 2?',
      options: ['Не зміняться, бо LIMIT діє після їх підрахунку', 'Разом дадуть рівно 100%', 'Обидві стануть по 50%'], explain: 'База спершу рахує вікно по всіх верстатах, а потім обрізає результат. Тому частки в топі рахуються від усього випуску.',
      proof: 'SELECT SUM(share_pct) = 79.9 FROM (SELECT ROUND(SUM(qty) * 100.0 / SUM(SUM(qty)) OVER (), 1) AS share_pct FROM production GROUP BY machine ORDER BY SUM(qty) DESC LIMIT 2) t',
    },
  },
  {
    id: 'sql-16-16', kind: 'bug', text: 'Треба порівняти випуск кожного дня з попереднім днем. Запит працює, але в prev стоїть наступний день. Який рядок винен?',
    code: 'SELECT work_date,\n       SUM(qty) AS qty,\n       LAG(SUM(qty)) OVER (ORDER BY work_date DESC) AS prev\nFROM production\nGROUP BY work_date\nORDER BY work_date;', lines: [3],
    explain: 'LAG бере попередній рядок у порядку вікна. Коли дати йдуть від нових до старих, попереднім стає пізніший день.',
  },
  {
    id: 'sql-16-17', kind: 'code', title: 'Зміна день до дня', tables: ['production'], ordered: true,
    text: 'Виведи work_date, qty (випуск усіх верстатів за день) і diff (на скільки він більший або менший за попередній день у таблиці). Від ранішої дати до пізнішої. У першого дня diff порожній.',
    right: ['SELECT work_date,\n       SUM(qty) AS qty,\n       SUM(qty) - LAG(SUM(qty)) OVER (ORDER BY work_date) AS diff\nFROM production\nGROUP BY work_date\nORDER BY work_date;', 'WITH d AS (\n  SELECT work_date, SUM(qty) AS qty\n  FROM production\n  GROUP BY work_date\n)\nSELECT work_date, qty, qty - LAG(qty) OVER (ORDER BY work_date) AS diff\nFROM d\nORDER BY work_date;'],
    wrong: ['SELECT work_date, qty, qty - LAG(qty) OVER (ORDER BY work_date) AS diff FROM production ORDER BY work_date;', 'SELECT work_date, SUM(qty) AS qty, LAG(SUM(qty)) OVER (ORDER BY work_date) - SUM(qty) AS diff FROM production GROUP BY work_date ORDER BY work_date;', 'SELECT work_date, SUM(qty) AS qty, SUM(qty) - LAG(SUM(qty), 1, 0) OVER (ORDER BY work_date) AS diff FROM production GROUP BY work_date ORDER BY work_date;'],
    hints: ['Спершу один рядок на день, потім порівняння з попереднім рядком.', 'SUM(qty) - LAG(SUM(qty)) OVER (ORDER BY work_date).'],
    explain: 'Випуск змінювався на -190, +170 і -650. Останнє падення може означати, що за 5 березня записано ще не всі верстати.', tsql: 'same',
    then: {
      kind: 'change', title: 'Зміна у відсотках', text: 'Зміни запит: замість diff виведи diff_pct, зміну у відсотках від попереднього дня, 1 знак. Порядок той самий.',
      explain: 'Ділять на попередній день, бо зміну рахують від нього.',
      right: ['SELECT work_date,\n       SUM(qty) AS qty,\n       ROUND((SUM(qty) - LAG(SUM(qty)) OVER (ORDER BY work_date)) * 100.0\n             / LAG(SUM(qty)) OVER (ORDER BY work_date), 1) AS diff_pct\nFROM production\nGROUP BY work_date\nORDER BY work_date;'],
      wrong: ['SELECT work_date, SUM(qty) AS qty, ROUND((SUM(qty) - LAG(SUM(qty)) OVER (ORDER BY work_date)) * 100.0 / SUM(qty), 1) AS diff_pct FROM production GROUP BY work_date ORDER BY work_date;', 'SELECT work_date, SUM(qty) AS qty, ROUND(SUM(qty) * 100.0 / LAG(SUM(qty)) OVER (ORDER BY work_date), 1) AS diff_pct FROM production GROUP BY work_date ORDER BY work_date;'],
    },
  },
  {
    id: 'sql-16-18', kind: 'choice', text: 'У звіті за місяцями останній місяць упав на 60%. Що перевірити першим?',
    options: ['Чи є в даних усі дні цього місяця', 'Чи правильно округлено відсотки', 'Чи не варто замінити суму на середнє', 'Чи відсортовано місяці за зростанням'],
    explain: 'Незакінчений місяць завжди менший за повний. MAX(дата) одразу покаже, де закінчуються дані.',
  },
  // ---- перевірка, набір А
  {
    id: 'sql-16-a1', kind: 'code', title: 'Чисті контакти', tables: ['raw_contacts'],
    text: "Очисти raw_contacts: виведи id, email (без пробілів по краях, малими літерами), phone і hired (тип DATE). У всіх трьох стовпцях '' і 'n/a' означають «невідомо», тому стають NULL. Формат phone не змінюй.",
    right: ["SELECT id,\n       NULLIF(NULLIF(LOWER(TRIM(email)), ''), 'n/a') AS email,\n       NULLIF(NULLIF(phone, ''), 'n/a') AS phone,\n       NULLIF(NULLIF(hired, ''), 'n/a')::date AS hired\nFROM raw_contacts;", "SELECT id, CASE WHEN TRIM(email) NOT IN ('', 'n/a') THEN LOWER(TRIM(email)) END AS email, CASE WHEN phone NOT IN ('', 'n/a') THEN phone END AS phone, CASE WHEN hired NOT IN ('', 'n/a') THEN hired::date END AS hired FROM raw_contacts;"],
    wrong: ["SELECT id, LOWER(TRIM(email)) AS email, NULLIF(phone, 'n/a') AS phone, NULLIF(hired, '')::date AS hired FROM raw_contacts;", "SELECT id, NULLIF(LOWER(email), '') AS email, NULLIF(phone, 'n/a') AS phone, NULLIF(hired, '')::date AS hired FROM raw_contacts;", "SELECT id, NULLIF(LOWER(TRIM(email)), '') AS email, NULLIF(phone, '') AS phone, NULLIF(hired, '')::date AS hired FROM raw_contacts;", 'SELECT id, LOWER(TRIM(email)) AS email, phone, hired::date AS hired FROM raw_contacts;'],
    explain: 'Після очищення невідоме скрізь позначене однаково, і його знаходить IS NULL.', tsql: "SELECT id,\n       NULLIF(NULLIF(LOWER(TRIM(email)), ''), 'n/a') AS email,\n       NULLIF(NULLIF(phone, ''), 'n/a') AS phone,\n       CAST(NULLIF(NULLIF(hired, ''), 'n/a') AS DATE) AS hired\nFROM raw_contacts;",
  },
  {
    id: 'sql-16-a2', kind: 'code', title: 'Години по лініях', tables: ['shifts', 'dim_machine'],
    text: 'Виведи line і hours, суму годин зі shifts для кожної лінії. Лінію бери з тієї версії dim_machine, яка діяла в день worked_on: від valid_from включно до valid_to не включно, порожній valid_to означає поточну версію. Зміни на верстатах, яких немає в dim_machine, не враховуй.',
    right: ['SELECT d.line, SUM(s.hours) AS hours\nFROM shifts s\nJOIN dim_machine d\n  ON d.machine = s.machine\n AND s.worked_on >= d.valid_from\n AND (s.worked_on < d.valid_to OR d.valid_to IS NULL)\nGROUP BY d.line;', "SELECT d.line, SUM(s.hours) AS hours FROM shifts s JOIN dim_machine d ON d.machine = s.machine AND s.worked_on >= d.valid_from AND s.worked_on < COALESCE(d.valid_to, '9999-12-31') GROUP BY d.line;"],
    wrong: ['SELECT d.line, SUM(s.hours) AS hours FROM shifts s JOIN dim_machine d ON d.machine = s.machine GROUP BY d.line;', 'SELECT d.line, SUM(s.hours) AS hours FROM shifts s JOIN dim_machine d ON d.machine = s.machine AND d.is_current GROUP BY d.line;', 'SELECT d.line, SUM(s.hours) AS hours FROM shifts s JOIN dim_machine d ON d.machine = s.machine AND s.worked_on >= d.valid_from AND s.worked_on < d.valid_to GROUP BY d.line;'],
    explain: 'Зміна на M3 за 3 березня належить L1, а за 5 березня L2. Без умови на дату обидві порахувалися б двічі.', tsql: 'same',
  },
  {
    id: 'sql-16-a3', kind: 'code', title: 'Файл з архівом', tables: ['archive_orders'], probe: ARCHIVE,
    text: "Прийшов файл із двома рядками: id 98, product Cover, qty 30, status done та id 99, product Door, qty 12, status done. Завантаж їх у archive_orders одним запитом, який можна запустити двічі: якщо id уже є, онови лише qty, якщо немає, додай рядок. Інші стовпці не заповнюй.",
    right: ["INSERT INTO archive_orders (id, product, qty, status)\nVALUES (98, 'Cover', 30, 'done'),\n       (99, 'Door', 12, 'done')\nON CONFLICT (id) DO UPDATE\nSET qty = EXCLUDED.qty;", "MERGE INTO archive_orders a USING (VALUES (98, 'Cover', 30, 'done'), (99, 'Door', 12, 'done')) f(id, product, qty, status) ON a.id = f.id WHEN MATCHED THEN UPDATE SET qty = f.qty WHEN NOT MATCHED THEN INSERT (id, product, qty, status) VALUES (f.id, f.product, f.qty, f.status);"],
    wrong: ["INSERT INTO archive_orders (id, product, qty, status) VALUES (98, 'Cover', 30, 'done'), (99, 'Door', 12, 'done');", "INSERT INTO archive_orders (id, product, qty, status) VALUES (98, 'Cover', 30, 'done'), (99, 'Door', 12, 'done') ON CONFLICT (id) DO NOTHING;", "INSERT INTO archive_orders (id, product, qty, status) VALUES (98, 'Cover', 30, 'done'), (99, 'Door', 12, 'done') ON CONFLICT (id) DO UPDATE SET qty = archive_orders.qty + EXCLUDED.qty;"],
    explain: 'EXCLUDED.qty записує значення з файлу, тому повтор нічого не змінить. Додавання до старого qty росло б із кожним запуском.', tsql: "MERGE INTO archive_orders AS a\nUSING (VALUES (98, 'Cover', 30, 'done'),\n              (99, 'Door', 12, 'done')) AS f (id, product, qty, status)\n  ON a.id = f.id\nWHEN MATCHED THEN\n  UPDATE SET qty = f.qty\nWHEN NOT MATCHED THEN\n  INSERT (id, product, qty, status)\n  VALUES (f.id, f.product, f.qty, f.status);",
  },
  {
    id: 'sql-16-a4', kind: 'choice', title: 'Коли зсувати watermark', text: 'Нічне завантаження впало посередині. Коли треба було зсувати watermark, щоб наступний запуск нічого не пропустив?',
    options: ['Після успішного кінця завантаження', 'Перед початком завантаження', 'Після першого завантаженого рядка', 'За розкладом, опівночі'],
    explain: 'Якщо позначку зсунути раніше, незавантажені рядки опиняться «в минулому», і наступний запуск їх не візьме.',
  },
  {
    id: 'sql-16-a5', kind: 'code', title: 'Частка простоїв', tables: ['stops'], ordered: true,
    text: 'Виведи machine, minutes (сума хвилин простою) і share_pct (частка від усіх записаних хвилин у відсотках, 1 знак). Простої без записаних хвилин пропусти. Від більшої суми до меншої.',
    right: ['SELECT machine,\n       SUM(minutes) AS minutes,\n       ROUND(SUM(minutes) * 100.0 / SUM(SUM(minutes)) OVER (), 1) AS share_pct\nFROM stops\nWHERE minutes IS NOT NULL\nGROUP BY machine\nORDER BY minutes DESC;', 'SELECT machine, SUM(minutes) AS minutes, ROUND(SUM(minutes) * 100.0 / (SELECT SUM(minutes) FROM stops), 1) AS share_pct FROM stops WHERE minutes IS NOT NULL GROUP BY machine ORDER BY SUM(minutes) DESC;'],
    wrong: ['SELECT machine, SUM(minutes) AS minutes, ROUND(SUM(minutes) * 100.0 / SUM(SUM(minutes)) OVER (), 1) AS share_pct FROM stops GROUP BY machine ORDER BY SUM(minutes) DESC;', 'SELECT machine, SUM(minutes) AS minutes, ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS share_pct FROM stops WHERE minutes IS NOT NULL GROUP BY machine ORDER BY SUM(minutes) DESC;', 'SELECT machine, SUM(minutes) AS minutes, ROUND(SUM(minutes) * 100.0 / SUM(SUM(minutes)) OVER (), 1) AS share_pct FROM stops WHERE minutes IS NOT NULL GROUP BY machine ORDER BY SUM(minutes);'],
    explain: 'M1 стояв 140 хвилин із 200 записаних. У M3 хвилини невідомі, тому справжня частка може бути іншою.', tsql: 'same',
  },
  {
    id: 'sql-16-a6', kind: 'bug', title: 'Зникли поточні версії', text: 'Кожен рядок production має отримати лінію, що діяла того дня. Запит працює, але з 7 рядків лишився один. Який рядок винен?',
    code: 'SELECT p.id, p.machine, d.line\nFROM production p\nJOIN dim_machine d\n  ON d.machine = p.machine\n AND p.work_date >= d.valid_from\n AND p.work_date < d.valid_to\nORDER BY p.id;', lines: [6],
    explain: 'У поточних версій valid_to порожній, і порівняння з NULL не дає «так». Потрібно додати OR d.valid_to IS NULL.',
  },
  // ---- перевірка, набір Б
  {
    id: 'sql-16-b1', kind: 'code', title: 'Останнє завантаження', tables: ['raw_production'],
    text: 'У raw_production той самий верстат за той самий день могли завантажити кілька разів. Для кожної пари machine і work_date лиши рядок із найновішим loaded_on і виведи machine, work_date і qty. Якщо в ньому qty порожній, лиши NULL.',
    right: ['SELECT machine, work_date, qty\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY machine, work_date\n    ORDER BY loaded_on DESC) AS rn\n  FROM raw_production\n) t\nWHERE rn = 1;', 'SELECT DISTINCT ON (machine, work_date) machine, work_date, qty\nFROM raw_production\nORDER BY machine, work_date, loaded_on DESC;'],
    wrong: ['SELECT machine, work_date, MAX(qty) AS qty FROM raw_production GROUP BY machine, work_date;', 'SELECT machine, work_date, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine, work_date ORDER BY loaded_on) AS rn FROM raw_production) t WHERE rn = 1;', 'SELECT machine, work_date, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine ORDER BY loaded_on DESC) AS rn FROM raw_production) t WHERE rn = 1;', 'SELECT machine, work_date, qty FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY machine, work_date ORDER BY id DESC) AS rn FROM raw_production) t WHERE rn = 1;'],
    explain: 'Для M1 за 3 березня найновіше число 490. Воно не найбільше, і його id не останній.', tsql: 'SELECT machine, work_date, qty\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY machine, work_date\n    ORDER BY loaded_on DESC) AS rn\n  FROM raw_production\n) t\nWHERE rn = 1;',
  },
  {
    id: 'sql-16-b2', kind: 'code', title: 'Ремонти по лініях', tables: ['repairs', 'dim_machine'],
    text: 'Виведи line і n, кількість ремонтів, які почалися, коли верстат стояв на цій лінії. Версія в dim_machine діє від valid_from включно до valid_to не включно, порожній valid_to означає поточну версію. День ремонту бери зі started_at.',
    right: ['SELECT d.line, COUNT(*) AS n\nFROM repairs r\nJOIN dim_machine d\n  ON d.machine = r.machine\n AND r.started_at >= d.valid_from\n AND (r.started_at < d.valid_to OR d.valid_to IS NULL)\nGROUP BY d.line;', "SELECT d.line, COUNT(*) AS n FROM repairs r JOIN dim_machine d ON d.machine = r.machine AND r.started_at >= d.valid_from AND r.started_at < COALESCE(d.valid_to, '9999-12-31') GROUP BY d.line;"],
    wrong: ['SELECT d.line, COUNT(*) AS n FROM repairs r JOIN dim_machine d ON d.machine = r.machine GROUP BY d.line;', 'SELECT d.line, COUNT(*) AS n FROM repairs r JOIN dim_machine d ON d.machine = r.machine AND d.is_current GROUP BY d.line;', 'SELECT d.line, COUNT(*) AS n FROM repairs r JOIN dim_machine d ON d.machine = r.machine AND r.started_at BETWEEN d.valid_from AND d.valid_to GROUP BY d.line;'],
    explain: 'Січневий ремонт M3 був ще на L1, березневий уже на L2. За поточною версією обидва потрапили б до L2.', tsql: 'same',
  },
  {
    id: 'sql-16-b3', kind: 'code', title: 'Додай лише те, чого немає', tables: ['new_orders', 'work_orders'], probe: ORDERS,
    text: 'Додай у work_orders ті рядки з new_orders, id яких там ще немає: id, product, qty, due і status new. Порожній qty лиши порожнім, priority не заповнюй. Наявні замовлення не змінюй. Повторний запуск не має створити дублікатів або зупинитися з помилкою.',
    right: ["INSERT INTO work_orders (id, product, qty, status, due)\nSELECT id, product, qty, 'new', due\nFROM new_orders\nON CONFLICT (id) DO NOTHING;", "INSERT INTO work_orders (id, product, qty, status, due)\nSELECT n.id, n.product, n.qty, 'new', n.due\nFROM new_orders n\nWHERE NOT EXISTS (\n  SELECT 1 FROM work_orders w WHERE w.id = n.id\n);"],
    wrong: ["INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'new', due FROM new_orders;", "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'new', due FROM new_orders ON CONFLICT (id) DO UPDATE SET qty = EXCLUDED.qty, due = EXCLUDED.due;", "INSERT INTO work_orders (id, product, qty, status, due) SELECT id, product, qty, 'new', due FROM new_orders WHERE qty IS NOT NULL ON CONFLICT (id) DO NOTHING;"],
    explain: 'Додалися 108 і 109, а 103 лишилося зі старими значеннями. Під час повтору всі три id уже є, тож нічого не додається.', tsql: "INSERT INTO work_orders (id, product, qty, status, due)\nSELECT n.id, n.product, n.qty, 'new', n.due\nFROM new_orders n\nWHERE NOT EXISTS (\n  SELECT 1 FROM work_orders w WHERE w.id = n.id\n);",
  },
  {
    id: 'sql-16-b4', kind: 'choice', title: 'Числа не збіглися', text: 'Звірка показала: у source і target ті самі id, по одному рядку на кожен, але сума qty різна. Що сталося?',
    options: ['У частини рядків qty має інше значення', 'Частину рядків завантажено двічі', 'Частина рядків загубилася', 'Watermark зсунули зарано'],
    explain: 'Кількість і ключі збіглися, тож рядки на місці. Далі порівнюють qty для кожного id.',
  },
  {
    id: 'sql-16-b5', kind: 'code', title: 'Вартість складу', tables: ['materials'], ordered: true,
    text: 'Виведи supplier, value (сума stock * price) і share_pct (частка від вартості всього складу у відсотках, 1 знак). Матеріали без постачальника збери в рядок невідомо. Від більшої вартості до меншої.',
    right: ["SELECT COALESCE(supplier, 'невідомо') AS supplier,\n       SUM(stock * price) AS value,\n       ROUND(SUM(stock * price) * 100.0\n             / SUM(SUM(stock * price)) OVER (), 1) AS share_pct\nFROM materials\nGROUP BY COALESCE(supplier, 'невідомо')\nORDER BY SUM(stock * price) DESC;", "SELECT COALESCE(supplier, 'невідомо') AS supplier, SUM(stock * price) AS value, ROUND(SUM(stock * price) * 100 / (SELECT SUM(stock * price) FROM materials), 1) AS share_pct FROM materials GROUP BY supplier ORDER BY value DESC;"],
    wrong: ["SELECT supplier, SUM(stock * price) AS value, ROUND(SUM(stock * price) * 100.0 / SUM(SUM(stock * price)) OVER (), 1) AS share_pct FROM materials GROUP BY supplier ORDER BY value DESC;", "SELECT supplier, SUM(stock * price) AS value, ROUND(SUM(stock * price) * 100.0 / SUM(SUM(stock * price)) OVER (), 1) AS share_pct FROM materials WHERE supplier IS NOT NULL GROUP BY supplier ORDER BY value DESC;", "SELECT COALESCE(supplier, 'невідомо') AS supplier, SUM(stock) * SUM(price) AS value, ROUND(SUM(stock) * SUM(price) * 100.0 / SUM(SUM(stock) * SUM(price)) OVER (), 1) AS share_pct FROM materials GROUP BY supplier ORDER BY value DESC;"],
    explain: 'Вартість рахують для кожного матеріалу, а потім додають. Без рядка «невідомо» зі звіту зникла б сьома частина складу.', tsql: "SELECT COALESCE(supplier, N'невідомо') AS supplier,\n       SUM(stock * price) AS value,\n       ROUND(SUM(stock * price) * 100.0\n             / SUM(SUM(stock * price)) OVER (), 1) AS share_pct\nFROM materials\nGROUP BY COALESCE(supplier, N'невідомо')\nORDER BY SUM(stock * price) DESC;",
  },
  {
    id: 'sql-16-b6', kind: 'bug', title: 'Середній випуск замалий', text: 'Цей запит очищає raw_lines для шару silver. Невідома кількість має лишитися невідомою, але середній qty виходить замалим. Який рядок винен?',
    code: "SELECT line_no,\n       UPPER(TRIM(machine)) AS machine,\n       COALESCE(NULLIF(qty, 'n/a'), '0')::int AS qty\nFROM raw_lines;", lines: [3],
    explain: "COALESCE перетворив «невідомо» на 0, і AVG рахує цей рядок як справжній. Досить NULLIF(qty, 'n/a')::int.",
  },
]

export const gaps: Record<string, string[][]> = {
  s213: [['COALESCE', 'CAST', 'TRIM'], ['TRIM', 'COALESCE', 'CAST']],
  s204: [['JOIN', 'IS NULL'], ['LEFT JOIN', 'IS NOT NULL']],
  s214: [['DELETE'], ['DROP']],
  s024: [['ASC', '>'], ['DESC', '=']],
  s184: [['valid_from', 'FALSE'], ['is_current', 'FALSE']],
  s029: [['MIN'], ['COUNT']],
  s011: [['FROM', 'NOT MATCHED', 'MATCHED'], ['USING', 'NOT MATCHED', 'MATCHED']],
}

export const topic: Topic = {
  id: 'sql-16', name: 'Проєкти: DWH, EDA, аналітика', sub: 'Від сирого файлу до звіту, якому можна вірити.', video: '23:21:04',
  can: ['очистити сирі дані шар за шаром', 'зберегти історію змін у вимірі', 'завантажити нове без дублікатів і звірити суми', 'дослідити незнайому таблицю'],
  atWork: 'Верстати щодня надсилають файли. Їх треба завантажити, очистити, звірити й показати у звіті по лініях.',
  lessons: [
    {
      id: 'sql-16-1', title: 'Bronze, silver, gold', file: '16_bronze_silver.sql', video: '24:32:54',
      tasks: ['s207', 's216', 'sql-16-01', 's214', 's213', 'sql-16-02', 's208', 'sql-16-03', 's024', 'sql-16-04', 'sql-16-05'],
      theory: [
        {
          title: 'Три шари, у кожного одна робота', text: 'Bronze (або raw) зберігає дані як прийшли. Silver (staging) їх чистить, gold (mart) готує таблиці для звітів.', tables: ['raw_lines'],
          code: 'SELECT line_no, machine, qty, scrap, loaded_at\nFROM raw_lines\nORDER BY line_no, loaded_at;',
          tryIt: 'Знайди п’ять проблем: пробіли, регістр, n/a, порожній scrap і повтор.', mistake: 'Якщо чистити дані просто в bronze, початковий вигляд втрачено, і помилку очищення не виправити.',
        },
        {
          title: 'Silver: спершу позначки порожнього, потім тип', text: "Прибери пробіли, вирівняй регістр, '' і 'n/a' перетвори на NULL. Лише після цього змінюй тип.", tables: ['raw_lines'],
          code: "SELECT line_no,\n       UPPER(TRIM(machine)) AS machine,\n       work_date::date AS work_date,\n       NULLIF(NULLIF(qty, ''), 'n/a')::int AS qty\nFROM raw_lines;",
          tryIt: "Прибери зовнішній NULLIF із 'n/a' і прочитай помилку.", mistake: 'Замінити невідоме на 0: сума не зміниться, а середнє стане меншим за справжнє.',
        },
        {
          title: 'Повтор: лишити останнє завантаження', text: 'Пронумеруй завантаження кожного рядка від найновішого й візьми номер 1.', tables: ['raw_lines'],
          code: 'SELECT line_no, qty, loaded_at\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY line_no\n    ORDER BY loaded_at DESC) AS rn\n  FROM raw_lines\n) t\nWHERE rn = 1;',
          tryIt: 'Постав rn > 1: побачиш рядок, який silver не бере.', mistake: 'DISTINCT тут не допоможе, бо в повторів різні qty і loaded_at.',
        },
      ],
    },
    {
      id: 'sql-16-2', title: 'Star schema і SCD Type 2', file: '16_star_scd2.sql', video: '26:47:46',
      tasks: ['s182', 's181', 'sql-16-06', 's174', 's186', 's183', 's185', 'sql-16-07', 'sql-16-08', 's184', 'sql-16-09'],
      theory: [
        {
          title: 'Факти посередині, виміри навколо', text: 'Fact містить числа й ключі, dimension описує, що це за верстат чи день. Ключ machine_key штучний (surrogate), а machine це natural key із джерела.', tables: ['fact_production', 'dim_machine'],
          code: 'SELECT f.work_date, d.machine, d.line, f.qty\nFROM fact_production f\nJOIN dim_machine d ON d.machine_key = f.machine_key\nORDER BY f.work_date, d.machine;',
          tryIt: 'Заміни стовпці на d.machine і SUM(f.qty), додай GROUP BY.', mistake: 'Вибрати таблицю фактів, не назвавши grain. Тут один рядок це випуск одного верстата за день.',
        },
        {
          title: 'SCD Type 2 зберігає версії', text: 'Type 1 перезаписує значення, Type 2 закриває стару версію й додає нову. У поточної версії valid_to порожній.', tables: ['dim_machine'],
          code: "SELECT machine_key, machine, line, valid_from, valid_to, is_current\nFROM dim_machine\nWHERE machine = 'M3'\nORDER BY valid_from;",
          tryIt: 'Прибери WHERE й порахуй, скільки верстатів і скільки версій.', mistake: 'Забути закрити стару версію: у верстата буде дві поточні, і JOIN подвоїть факти.',
        },
        {
          title: 'З’єднати з версією того дня', text: 'Якщо у фактах лише назва верстата, додай до JOIN дати: від valid_from включно до valid_to не включно.', tables: ['production', 'dim_machine'],
          code: 'SELECT p.work_date, p.machine, d.line\nFROM production p\nJOIN dim_machine d\n  ON d.machine = p.machine\n AND p.work_date >= d.valid_from\n AND (p.work_date < d.valid_to OR d.valid_to IS NULL)\nORDER BY p.work_date, p.machine;',
          tryIt: 'Заміни умови на дату на d.is_current і подивись, що стало з M3 за 3 березня.', mistake: 'BETWEEN із valid_to губить поточні версії, бо там NULL.',
        },
      ],
    },
    {
      id: 'sql-16-3', title: 'Інкрементальне завантаження і звірка', file: '16_incremental_load.sql', video: '23:21:04',
      tasks: ['s202', 's215', 'sql-16-10', 's029', 's203', 's011', 's012', 's059', 'sql-16-11', 's220', 's204', 's206', 'sql-16-12'],
      theory: [
        {
          title: 'Watermark: де ми зупинилися', text: 'Повне завантаження щоразу бере всю таблицю, інкрементальне лише рядки після позначки. Позначку зсувають тільки після успішного кінця.', tables: ['raw_production'],
          code: "WITH state AS (\n  SELECT DATE '2026-03-04' AS watermark\n)\nSELECT r.id, r.work_date, r.loaded_on\nFROM raw_production r\nCROSS JOIN state s\nWHERE r.loaded_on > s.watermark\nORDER BY r.loaded_on;",
          tryIt: 'Постав 2026-03-06: нових рядків не буде.', mistake: 'Watermark не бачить рядків, видалених у джерелі. INSERT, UPDATE і DELETE передає CDC (Change Data Capture).',
        },
        {
          title: 'Повторний запуск без шкоди', text: 'Завантаження ідемпотентне, якщо другий запуск нічого не псує. Допомагають стабільний ключ і UPSERT або MERGE.', tables: ['new_orders', 'work_orders'],
          code: "MERGE INTO work_orders w\nUSING new_orders n ON w.id = n.id\nWHEN MATCHED THEN\n  UPDATE SET qty = n.qty, due = n.due\nWHEN NOT MATCHED THEN\n  INSERT (id, product, qty, status, due)\n  VALUES (n.id, n.product, n.qty, 'open', n.due);\n\nSELECT id, product, qty, due FROM work_orders ORDER BY id;",
          tryIt: 'Скопіюй MERGE ще раз перед SELECT: рядків не побільшає.', mistake: 'Звичайний INSERT у таблицю без ключа під час повтору подвоїть дані, і помилки не буде.',
        },
        {
          title: 'Звірка: кількість і сума', text: 'Після завантаження порівняй джерело (source) і таблицю (target). Кількість показує загублені рядки, сума змінені значення.', tables: ['production', 'fact_production'],
          code: "SELECT 'source' AS side, COUNT(*) AS rows_count, SUM(qty) AS qty\nFROM production\nUNION ALL\nSELECT 'target', COUNT(*), SUM(qty)\nFROM fact_production;",
          tryIt: 'Додай до обох частин WHERE work_date = 2026-03-05 (дату візьми в лапки).', mistake: 'Порівняти лише кількість: одне загублене і одне подвоєне дадуть те саме число.',
        },
      ],
    },
    {
      id: 'sql-16-4', title: 'EDA і аналітика', file: '16_eda_analytics.sql', video: '27:41:51',
      tasks: ['s201', 's217', 'sql-16-13', 'sql-16-14', 'sql-16-15', 'sql-16-16', 'sql-16-17', 'sql-16-18'],
      theory: [
        {
          title: 'Спершу розмір і межі даних', text: 'EDA це перше знайомство з таблицею: скільки рядків, які значення, за які дати, де порожньо.', tables: ['repairs'],
          code: 'SELECT COUNT(*) AS rows_count,\n       COUNT(DISTINCT machine) AS machines,\n       MIN(started_at) AS first_start,\n       MAX(started_at) AS last_start,\n       COUNT(*) - COUNT(cost) AS no_cost\nFROM repairs;',
          tryIt: 'Зроби те саме для таблиці events: порахуй machine і logged_at.', mistake: 'Рахувати середні й частки, не перевіривши, скільки значень порожні.',
        },
        {
          title: 'Величина, частка, топ', text: 'Порахуй показник по групах, поділи на загальну суму й відсортуй. SUM(SUM(…)) OVER () дає загальну суму після GROUP BY.', tables: ['repairs'],
          code: 'SELECT machine,\n       SUM(cost) AS cost,\n       ROUND(SUM(cost) * 100.0 / SUM(SUM(cost)) OVER (), 1) AS share_pct\nFROM repairs\nGROUP BY machine\nORDER BY cost DESC;',
          tryIt: 'Додай LIMIT 1: частка першого верстата не зміниться.', mistake: 'LIMIT 1 показує одного переможця, навіть якщо таких самих значень два. RANK показує всіх.',
        },
        {
          title: 'Зміна в часі', text: 'Спершу один рядок на період, потім LAG для порівняння з попереднім.', tables: ['monthly'],
          code: 'SELECT month, revenue,\n       revenue - LAG(revenue) OVER (ORDER BY month) AS diff\nFROM monthly\nORDER BY month;',
          tryIt: 'Додай SUM(revenue) OVER (ORDER BY month): це наростаюча сума.', mistake: 'Порівнювати незакінчений місяць із повним: падіння буде лише на папері.',
        },
      ],
    },
  ],
  checks: ['a', 'b'].map((s) => [1, 2, 3, 4, 5, 6].map((n) => `sql-16-${s}${n}`)),
  weak: {
    'sql-16-a1': 1, 'sql-16-a2': 2, 'sql-16-a3': 3, 'sql-16-a4': 3, 'sql-16-a5': 4, 'sql-16-a6': 2,
    'sql-16-b1': 1, 'sql-16-b2': 2, 'sql-16-b3': 3, 'sql-16-b4': 3, 'sql-16-b5': 4, 'sql-16-b6': 1,
  },
}
