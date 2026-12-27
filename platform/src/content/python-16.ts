import type { Task, Topic } from './types'

/** Навчальна база: sqlite3 вбудовано в Python, підключення й запити такі самі за змістом, як у драйвера PostgreSQL. */
const files = { 'factory.py': `import sqlite3

def connect():
    conn = sqlite3.connect(':memory:')
    conn.executescript("""
        CREATE TABLE stops (id INTEGER PRIMARY KEY, machine TEXT NOT NULL,
                            day TEXT NOT NULL, minutes INTEGER CHECK (minutes >= 0));
        INSERT INTO stops VALUES (1, 'M1', '2026-05-01', 12), (2, 'M2', '2026-05-01', 45),
                                 (3, 'M1', '2026-05-02', 8), (4, 'M4', '2026-05-02', 20);
        CREATE TABLE machines (id TEXT PRIMARY KEY, name TEXT NOT NULL);
        INSERT INTO machines VALUES ('M1', 'Press'), ('M2', 'Lathe');
    """)
    return conn
` }
const START = 'from factory import connect\n\n\n'
const COUNT = "c.execute('SELECT COUNT(*) FROM stops').fetchone()[0]"
const ALL = "c.execute('SELECT * FROM stops ORDER BY id').fetchall()"

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'python-16-01', kind: 'choice', title: 'Що повертає fetchall()?', text: 'Запит `SELECT machine, minutes FROM stops` виконано. Що дасть fetchall()?',
    options: ['Список кортежів, по одному на рядок', 'Один словник', 'Таблицю pandas', 'Текст у форматі CSV'],
    explain: 'Кожен рядок таблиці це кортеж (tuple), значення йдуть у порядку стовпців із SELECT.',
  },
  {
    id: 'python-16-02', kind: 'code', title: 'Перший запит із коду', files, start: `${START}def count_stops(conn):\n    `,
    text: 'Напиши count_stops(conn): вона рахує рядки таблиці stops запитом SQL і повертає число.',
    tests: [{ name: 'чотири рядки', call: 'count_stops(connect())', want: '4' }, { name: 'порожня таблиця', call: "(c := connect(), c.execute('DELETE FROM stops'), count_stops(c))[2]", want: '0' }],
    right: [`${START}def count_stops(conn):\n    return conn.execute('SELECT COUNT(*) FROM stops').fetchone()[0]`, `${START}def count_stops(conn):\n    cur = conn.cursor()\n    cur.execute('SELECT * FROM stops')\n    return len(cur.fetchall())`],
    wrong: [`${START}def count_stops(conn):\n    return conn.execute('SELECT COUNT(*) FROM stops').fetchone()`, `${START}def count_stops(conn):\n    return conn.execute('SELECT COUNT(*) FROM stops')`, `${START}def count_stops(conn):\n    return 4`],
    hints: ['COUNT(*) повертає один рядок з одним стовпцем.', 'fetchone() дає кортеж з одним значенням, число лежить під індексом 0.'],
    explain: 'База рахує сама й віддає одне число. fetchone() все одно повертає кортеж, тому потрібен [0].',
    then: { kind: 'line', quote: 'fetchone()', ask: 'Що повернув би fetchone(), якби запит не знайшов жодного рядка?', options: ['None', 'Порожній кортеж', 'Помилку'], explain: 'Немає рядка, немає кортежа: приходить None. Для COUNT(*) такого не буває, він завжди дає рядок.', proof: "connect().execute('SELECT id FROM stops WHERE id = 99').fetchone() is None" },
  },
  {
    id: 'python-16-03', kind: 'code', title: 'Значення окремо від запиту', files, start: `${START}def stops_of(conn, machine):\n    `,
    text: 'Напиши stops_of(conn, machine): вона повертає список minutes для одного верстата за зростанням id. Назва верстата приходить від користувача, тому передай її параметром через знак питання.',
    tests: [{ name: 'M1', call: "stops_of(connect(), 'M1')", want: '[12, 8]' }, { name: 'верстат без простоїв', call: "stops_of(connect(), 'M9')", want: '[]' }, { name: 'апостроф у назві', call: `stops_of(connect(), "M'1")`, want: '[]' }, { name: 'підступний текст', call: `stops_of(connect(), "x' OR '1'='1")`, want: '[]' }],
    right: [`${START}def stops_of(conn, machine):\n    rows = conn.execute('SELECT minutes FROM stops WHERE machine = ? ORDER BY id', (machine,)).fetchall()\n    return [row[0] for row in rows]`],
    wrong: [`${START}def stops_of(conn, machine):\n    rows = conn.execute(f"SELECT minutes FROM stops WHERE machine = '{machine}' ORDER BY id").fetchall()\n    return [row[0] for row in rows]`, `${START}def stops_of(conn, machine):\n    return conn.execute('SELECT minutes FROM stops WHERE machine = ? ORDER BY id', (machine,)).fetchall()`, `${START}def stops_of(conn, machine):\n    rows = conn.execute('SELECT minutes FROM stops WHERE machine = ? ORDER BY id', (machine)).fetchall()\n    return [row[0] for row in rows]`],
    hints: ['У запиті на місці значення стоїть ?, саме значення йде другим аргументом execute().', 'Другий аргумент це кортеж. Для одного значення він пишеться з комою: (machine,).'],
    explain: 'База отримує запит і значення окремо, тому лапка чи шматок SQL у назві лишаються просто текстом. У драйвері PostgreSQL замість ? пишуть %s.',
    then: { kind: 'line', quote: '(machine,)', ask: 'Навіщо кома після machine?', options: ['Без неї це просто текст у дужках, а не кортеж', 'Вона додає другий порожній параметр', 'Так SQL виконується швидше'], explain: 'Кортеж створює кома, дужки лише групують. Без коми драйвер сприйме кожну літеру як окремий параметр.', proof: "('M1',) != ('M1') and isinstance(('M1'), str)" },
  },
  {
    id: 'python-16-04', kind: 'bug', title: 'Знайди небезпечний рядок', text: 'Код працює, поки хтось не введе назву з апострофом або шматком SQL. Який рядок треба змінити?',
    code: "def find(conn, name):\n    sql = f\"SELECT * FROM machines WHERE name = '{name}'\"\n    cur = conn.execute(sql)\n    return cur.fetchall()", lines: [2],
    explain: 'Значення вклеєно просто в текст запиту. Це SQL injection: чужий текст стає частиною команди. Потрібен ? і параметр.',
  },
  {
    id: 'python-16-05', kind: 'fill', title: 'Запит із двома параметрами', text: 'Вибери простої верстата, довші за межу.',
    code: "rows = conn.[[execute]](\n    'SELECT id FROM stops WHERE machine = [[?]] AND minutes > ?',\n    ('M1', 10),\n).[[fetchall]]()", gaps: [['commit', '{}', 'fetchone'], ['select', '$', 'read'], ['execute', "'?'", 'fetchall']],
    explain: 'Знаки питання заповнюються по порядку. Лапок навколо ? немає: драйвер сам знає, що це текст.',
  },
  {
    id: 'python-16-06', kind: 'code', title: 'Рядки як словники', files, start: `${START}def load_machines(conn):\n    `,
    text: 'Напиши load_machines(conn): вона повертає всі рядки таблиці machines як список словників із ключами id і name, за зростанням id.',
    tests: [{ name: 'два верстати', call: 'load_machines(connect())', want: "[{'id': 'M1', 'name': 'Press'}, {'id': 'M2', 'name': 'Lathe'}]" }, { name: 'новий верстат', call: `(c := connect(), c.execute("INSERT INTO machines VALUES ('M0', 'Saw')"), load_machines(c)[0])[2]`, want: "{'id': 'M0', 'name': 'Saw'}" }, { name: 'порожньо', call: "(c := connect(), c.execute('DELETE FROM machines'), load_machines(c))[2]", want: '[]' }],
    right: [`${START}def load_machines(conn):\n    rows = conn.execute('SELECT id, name FROM machines ORDER BY id').fetchall()\n    return [{'id': id_, 'name': name} for id_, name in rows]`, `${START}def load_machines(conn):\n    cur = conn.execute('SELECT id, name FROM machines ORDER BY id')\n    names = [d[0] for d in cur.description]\n    return [dict(zip(names, row)) for row in cur]`],
    wrong: [`${START}def load_machines(conn):\n    return conn.execute('SELECT id, name FROM machines ORDER BY id').fetchall()`, `${START}def load_machines(conn):\n    rows = conn.execute('SELECT name, id FROM machines ORDER BY id').fetchall()\n    return [{'id': a, 'name': b} for a, b in rows]`, `${START}def load_machines(conn):\n    rows = conn.execute('SELECT id, name FROM machines').fetchall()\n    return [dict(rows)]`],
    hints: ['Кожен рядок це кортеж із двох значень, його можна розпакувати в циклі.', "List comprehension: для кожної пари збери словник {'id': …, 'name': …}."],
    explain: 'Стовпці названо в SELECT явно, тому порядок у кортежі відомий. Із SELECT * він змінився б разом із таблицею.',
    then: {
      kind: 'change', title: 'Довідник за id', text: 'Зміни функцію: хай повертає один словник, де ключ це id верстата, а значення його name.',
      tests: [{ name: 'довідник', call: 'load_machines(connect())', want: "{'M1': 'Press', 'M2': 'Lathe'}" }, { name: 'порожньо', call: "(c := connect(), c.execute('DELETE FROM machines'), load_machines(c))[2]", want: '{}' }],
      explain: 'Список пар dict() перетворює на словник одразу. Такий довідник зручний, щоб швидко знаходити назву за id.',
      right: [`${START}def load_machines(conn):\n    return dict(conn.execute('SELECT id, name FROM machines').fetchall())`],
      wrong: [`${START}def load_machines(conn):\n    return dict(conn.execute('SELECT name, id FROM machines').fetchall())`],
    },
  },
  {
    id: 'python-16-07', kind: 'code', title: 'Рядка може не бути', files, start: `${START}def machine_name(conn, machine_id):\n    `,
    text: 'Напиши machine_name(conn, machine_id): вона повертає name верстата з таблиці machines. Якщо такого id немає, поверни \'unknown\'.',
    tests: [{ name: 'є в довіднику', call: "machine_name(connect(), 'M1')", want: "'Press'" }, { name: 'немає', call: "machine_name(connect(), 'M4')", want: "'unknown'" }],
    right: [`${START}def machine_name(conn, machine_id):\n    row = conn.execute('SELECT name FROM machines WHERE id = ?', (machine_id,)).fetchone()\n    return row[0] if row else 'unknown'`],
    wrong: [`${START}def machine_name(conn, machine_id):\n    return conn.execute('SELECT name FROM machines WHERE id = ?', (machine_id,)).fetchone()[0]`, `${START}def machine_name(conn, machine_id):\n    row = conn.execute('SELECT name FROM machines WHERE id = ?', (machine_id,)).fetchone()\n    return row or 'unknown'`],
    hints: ['fetchone() повертає None, коли рядка немає.', 'Спершу збережи рядок у змінну, потім перевір її й лише тоді бери [0].'],
    explain: 'Індекс [0] від None дає TypeError. Тому рядок спершу перевіряють.',
    then: { kind: 'line', quote: 'if row', ask: 'Чи спрацює ця умова хибно, якщо name у таблиці порожній рядок?', options: ['Ні, кортеж з одним порожнім рядком це True', 'Так, порожній рядок дає False', 'Так, база поверне None'], explain: "Перевіряємо кортеж, а не значення в ньому. ('',) містить один елемент, тому він істинний.", proof: "bool(('',)) is True" },
  },
  // ---- заняття 2
  {
    id: 'python-16-08', kind: 'choice', title: 'Скрипт без commit', text: 'Скрипт виконав INSERT, помилок не було, програма закінчилась. commit() ніхто не викликав. Що в таблиці?',
    options: ['Нових рядків немає', 'Рядки збережено', 'Збережено лише перший рядок', 'Таблиця заблокована назавжди'],
    explain: 'INSERT відкриває транзакцію. Без commit база скасовує її, коли з’єднання закривається. Так поводяться і sqlite3, і драйвер PostgreSQL.',
  },
  {
    id: 'python-16-09', kind: 'code', title: 'Додай простій', files, start: `${START}def add_stop(conn, machine, day, minutes):\n    `,
    text: 'Напиши add_stop(conn, machine, day, minutes): вона додає рядок у stops і зберігає зміну. id база призначить сама, тому перелічи в INSERT лише три стовпці.',
    tests: [{ name: 'рядок у таблиці', call: `(c := connect(), add_stop(c, 'M2', '2026-05-03', 7), c.execute('SELECT * FROM stops WHERE id = 5').fetchone())[2]`, want: "(5, 'M2', '2026-05-03', 7)" }, { name: 'збережено після rollback', call: `(c := connect(), add_stop(c, 'M2', '2026-05-03', 7), c.rollback(), ${COUNT})[3]`, want: '5' }],
    right: [`${START}def add_stop(conn, machine, day, minutes):\n    conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', (machine, day, minutes))\n    conn.commit()`, `${START}def add_stop(conn, machine, day, minutes):\n    with conn:\n        conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', (machine, day, minutes))`],
    wrong: [`${START}def add_stop(conn, machine, day, minutes):\n    conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', (machine, day, minutes))`, `${START}def add_stop(conn, machine, day, minutes):\n    conn.execute('INSERT INTO stops VALUES (?, ?, ?)', (machine, day, minutes))\n    conn.commit()`, `${START}def add_stop(conn, machine, day, minutes):\n    conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', (day, machine, minutes))\n    conn.commit()`],
    hints: ['Три стовпці, три знаки питання, кортеж із трьох значень.', 'Після execute() зміну ще треба підтвердити методом з’єднання.'],
    explain: 'execute() лише готує зміну в транзакції. commit() робить її видимою для всіх.',
    then: { kind: 'line', quote: '(machine, day, minutes)', ask: 'Навіщо перелічувати стовпці в INSERT?', options: ['Запит не зламається, коли в таблиці з’явиться новий стовпець', 'Без переліку INSERT не працює ніколи', 'Так рядки пишуться швидше'], explain: 'Без переліку значень має бути рівно стільки, скільки стовпців. Перелік також захищає від переплутаного порядку.', proof: `(lambda c: (c.execute("ALTER TABLE stops ADD COLUMN note TEXT"), c.execute("INSERT INTO stops (machine, day, minutes) VALUES ('M1', '2026-05-03', 1)").rowcount == 1)[1])(connect())` },
  },
  {
    id: 'python-16-10', kind: 'code', title: 'Багато рядків за раз', files, start: `${START}def add_all(conn, rows):\n    `,
    text: 'rows це список кортежів (machine, day, minutes). Напиши add_all(conn, rows): вона вставляє всі рядки одним викликом executemany(), зберігає зміни й повертає кількість рядків у rows.',
    tests: [{ name: 'два рядки', call: `(c := connect(), add_all(c, [('M1', '2026-05-03', 5), ('M2', '2026-05-03', 6)]), c.rollback(), ${COUNT})[1::2]`, want: '(2, 6)' }, { name: 'порожній список', call: `(c := connect(), add_all(c, []), ${COUNT})[1:]`, want: '(0, 4)' }],
    right: [`${START}def add_all(conn, rows):\n    conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', rows)\n    conn.commit()\n    return len(rows)`, `${START}def add_all(conn, rows):\n    with conn:\n        conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', rows)\n    return len(rows)`],
    wrong: [`${START}def add_all(conn, rows):\n    conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', rows)\n    conn.commit()\n    return len(rows)`, `${START}def add_all(conn, rows):\n    conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', rows)\n    return len(rows)`],
    hints: ['executemany() приймає той самий запит і список кортежів.', 'Одне commit() стоїть після вставки, а не для кожного рядка.'],
    explain: 'Один запит на весь список і один commit. commit після кожного рядка змушує базу щоразу писати на диск, це в рази повільніше.',
    then: { kind: 'line', quote: 'commit', ask: 'П’ятий рядок зі ста виявився поганим, і executemany() упав. Що буде з першими чотирма без commit?', options: ['Вони зникнуть після rollback', 'Вони вже збережені', 'Вони збережуться, але без id'], explain: 'Усі рядки в одній транзакції: або всі, або жодного. Тому після збою не лишається половини файлу.', proof: `(lambda c: (_raises(lambda: c.executemany("INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)", [('M1', 'd', 1), ('M1', 'd', -1)])), c.rollback(), c.execute("SELECT COUNT(*) FROM stops").fetchone()[0] == 4)[2])(connect())` },
  },
  {
    id: 'python-16-11', kind: 'order', title: 'Збережи або скасуй', text: 'Склади запис, який після помилки повертає таблицю до попереднього стану й не ховає саму помилку.',
    items: ['try:', '    conn.executemany(sql, rows)', '    conn.commit()', 'except Exception:', '    conn.rollback()', '    raise'],
    explain: 'commit стоїть останнім у try: до нього доходить лише вдалий запис. raise передає помилку далі, щоб запуск не вважався успішним.',
  },
  {
    id: 'python-16-12', kind: 'code', title: 'Усе або нічого', files, start: `${START}def replace_day(conn, day, rows):\n    `,
    text: 'rows це список пар (machine, minutes) за день day. Напиши replace_day(conn, day, rows): вона видаляє старі рядки цього дня і вставляє нові в одній транзакції. Якщо вставка впаде, старі рядки мають лишитися, а помилка піти далі.',
    tests: [{ name: 'день замінено', call: `(c := connect(), replace_day(c, '2026-05-01', [('M4', 3)]), c.execute("SELECT machine, minutes FROM stops WHERE day = '2026-05-01'").fetchall())[2]`, want: "[('M4', 3)]" }, { name: 'повтор не додає рядків', call: `(c := connect(), replace_day(c, '2026-05-01', [('M4', 3)]), replace_day(c, '2026-05-01', [('M4', 3)]), ${COUNT})[3]`, want: '3' }, { name: 'після збою старі рядки на місці', call: `(c := connect(), _raises(lambda: replace_day(c, '2026-05-01', [('M4', 3), ('M1', -5)])), ${COUNT})[1:]`, want: '(True, 4)' }, { name: 'зміну збережено', call: `(c := connect(), replace_day(c, '2026-05-01', []), c.rollback(), ${COUNT})[3]`, want: '2' }],
    right: [`${START}def replace_day(conn, day, rows):\n    with conn:\n        conn.execute('DELETE FROM stops WHERE day = ?', (day,))\n        conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', [(m, day, n) for m, n in rows])`, `${START}def replace_day(conn, day, rows):\n    try:\n        conn.execute('DELETE FROM stops WHERE day = ?', (day,))\n        for machine, minutes in rows:\n            conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', (machine, day, minutes))\n        conn.commit()\n    except Exception:\n        conn.rollback()\n        raise`],
    wrong: [`${START}def replace_day(conn, day, rows):\n    conn.execute('DELETE FROM stops WHERE day = ?', (day,))\n    conn.commit()\n    conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', [(m, day, n) for m, n in rows])\n    conn.commit()`, `${START}def replace_day(conn, day, rows):\n    with conn:\n        conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', [(m, day, n) for m, n in rows])`, `${START}def replace_day(conn, day, rows):\n    with conn:\n        conn.execute('DELETE FROM stops')\n        conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', [(m, day, n) for m, n in rows])`],
    hints: ['DELETE і INSERT мають бути між одним початком і одним commit.', 'Блок with conn: сам робить commit після успіху й rollback після помилки.'],
    explain: 'Поки немає commit, інші бачать старі дані. Якщо вставка падає, rollback повертає й видалене. Тому скрипт можна запускати повторно.',
    then: { kind: 'line', quote: 'DELETE FROM stops WHERE day', ask: 'Що дає видалення перед вставкою?', options: ['Повторний запуск не створює дублікатів', 'Нові рядки отримують ті самі id', 'Таблиця займає менше місця'], explain: 'Скрипт за той самий день можна запустити двічі, результат буде однаковий. Таку властивість називають idempotent.', proof: `(lambda c: (c.execute("DELETE FROM stops WHERE day = '2026-05-01'"), c.execute("DELETE FROM stops WHERE day = '2026-05-01'").rowcount == 0)[1])(connect())` },
  },
  {
    id: 'python-16-13', kind: 'bug', title: 'Чому лишилася половина?', text: 'Після збою на третьому рядку в таблиці лишилося два. Який рядок треба перенести за межі циклу?',
    code: 'def load(conn, rows):\n    for row in rows:\n        conn.execute(SQL, row)\n        conn.commit()\n    print(len(rows))', lines: [4],
    explain: 'commit у циклі зберігає кожен рядок окремо. Після циклу він збереже все разом або нічого.',
  },
  {
    id: 'python-16-14', kind: 'code', title: 'Онови або додай', files, start: `${START}def save_machine(conn, machine_id, name):\n    `,
    text: 'Напиши save_machine(conn, machine_id, name): якщо верстат із таким id уже є в machines, онови name, інакше додай рядок. Зроби це одним запитом INSERT … ON CONFLICT і збережи зміну.',
    tests: [{ name: 'оновлено', call: `(c := connect(), save_machine(c, 'M1', 'Press 2'), c.execute('SELECT * FROM machines ORDER BY id').fetchall())[2]`, want: "[('M1', 'Press 2'), ('M2', 'Lathe')]" }, { name: 'додано', call: `(c := connect(), save_machine(c, 'M4', 'Packer'), c.rollback(), c.execute("SELECT name FROM machines WHERE id = 'M4'").fetchone())[3]`, want: "('Packer',)" }],
    right: [`${START}def save_machine(conn, machine_id, name):\n    conn.execute(\n        'INSERT INTO machines (id, name) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name',\n        (machine_id, name),\n    )\n    conn.commit()`],
    wrong: [`${START}def save_machine(conn, machine_id, name):\n    conn.execute('INSERT INTO machines (id, name) VALUES (?, ?) ON CONFLICT (id) DO NOTHING', (machine_id, name))\n    conn.commit()`, `${START}def save_machine(conn, machine_id, name):\n    conn.execute('INSERT INTO machines (id, name) VALUES (?, ?)', (machine_id, name))\n    conn.commit()`, `${START}def save_machine(conn, machine_id, name):\n    conn.execute('UPDATE machines SET name = ? WHERE id = ?', (name, machine_id))\n    conn.commit()`],
    hints: ['Після VALUES додай ON CONFLICT (id) DO UPDATE SET …', 'Нове значення, яке не вдалося вставити, доступне як excluded.name.'],
    explain: 'Це UPSERT. База сама вирішує, вставити чи оновити, тому два запуски одночасно не зіткнуться. Такий самий запис працює в PostgreSQL.',
    then: { kind: 'line', quote: 'excluded.name', ask: 'Що таке excluded?', options: ['Рядок, який намагалися вставити', 'Старий рядок таблиці', 'Список видалених рядків'], explain: 'Старе значення називалося б machines.name. excluded.name це нове, яке прийшло з VALUES.', proof: `(lambda c: (c.execute("INSERT INTO machines VALUES ('M1', 'New') ON CONFLICT (id) DO UPDATE SET name = excluded.name"), c.execute("SELECT name FROM machines WHERE id = 'M1'").fetchone()[0] == 'New')[1])(connect())` },
  },
  // ---- заняття 3
  {
    id: 'python-16-15', kind: 'choice', title: 'Де лежить пароль?', text: 'Скрипту потрібен пароль до бази. Звідки його брати?',
    options: ['Зі змінної середовища', 'З коду, бо репозиторій приватний', 'З README поруч зі скриптом', 'Із назви таблиці'],
    explain: 'Код бачать усі, хто має доступ до репозиторію, і пароль лишається в історії. Змінну середовища задають на сервері.',
  },
  {
    id: 'python-16-16', kind: 'code', title: 'Лише нові рядки', files, start: `${START}def new_rows(conn, rows):\n    `,
    text: 'rows це список кортежів (id, machine, day, minutes) з іншої системи. Напиши new_rows(conn, rows): вона повертає лише ті, де id більший за найбільший id у таблиці stops. Якщо таблиця порожня, поверни всі.',
    tests: [{ name: 'два нові', call: "new_rows(connect(), [(4, 'M4', 'd', 20), (5, 'M1', 'd', 1), (6, 'M2', 'd', 2)])", want: "[(5, 'M1', 'd', 1), (6, 'M2', 'd', 2)]" }, { name: 'нових немає', call: "new_rows(connect(), [(2, 'M2', 'd', 45)])", want: '[]' }, { name: 'перше завантаження', call: "(c := connect(), c.execute('DELETE FROM stops'), new_rows(c, [(1, 'M1', 'd', 12)]))[2]", want: "[(1, 'M1', 'd', 12)]" }],
    right: [`${START}def new_rows(conn, rows):\n    last = conn.execute('SELECT COALESCE(MAX(id), 0) FROM stops').fetchone()[0]\n    return [row for row in rows if row[0] > last]`, `${START}def new_rows(conn, rows):\n    last = conn.execute('SELECT MAX(id) FROM stops').fetchone()[0]\n    return [row for row in rows if last is None or row[0] > last]`],
    wrong: [`${START}def new_rows(conn, rows):\n    last = conn.execute('SELECT MAX(id) FROM stops').fetchone()[0]\n    return [row for row in rows if row[0] > last]`, `${START}def new_rows(conn, rows):\n    last = conn.execute('SELECT COUNT(*) FROM stops').fetchone()[0]\n    return [row for row in rows if row[0] >= last]`],
    hints: ['Найбільший id дає MAX(id) у SQL.', 'На порожній таблиці MAX повертає NULL, у Python це None. Подбай про цей випадок.'],
    explain: 'Найбільше завантажене значення це watermark, позначка «досюди вже є». На порожній таблиці MAX дає NULL, тому перше завантаження треба передбачити окремо.',
    then: { kind: 'line', quote: 'MAX(id)', ask: 'Коли такий спосіб пропустить дані?', options: ['Коли в джерелі змінився старий рядок', 'Коли нових рядків більше за сто', 'Коли таблиця порожня'], explain: 'У зміненого рядка id старий, тож він не потрапить у вибірку. Для таких джерел беруть час останньої зміни.', proof: '[r for r in [(2, 99)] if r[0] > 4] == []' },
  },
  {
    id: 'python-16-17', kind: 'code', title: 'Запит одразу в pandas', files, start: `import pandas as pd\n${START}def minutes_by_machine(conn):\n    `,
    text: 'Напиши minutes_by_machine(conn): вона читає через pd.read_sql суму minutes для кожного machine і повертає DataFrame зі стовпцями machine і total, від найбільшої суми.',
    tests: [{ name: 'три верстати', call: "minutes_by_machine(connect()).to_dict('records')", want: "[{'machine': 'M2', 'total': 45}, {'machine': 'M1', 'total': 20}, {'machine': 'M4', 'total': 20}]" }, { name: 'інші дані', call: "(c := connect(), c.execute(\"DELETE FROM stops WHERE machine <> 'M1'\"), minutes_by_machine(c).to_dict('records'))[2]", want: "[{'machine': 'M1', 'total': 20}]" }],
    right: [`import pandas as pd\n${START}def minutes_by_machine(conn):\n    return pd.read_sql('SELECT machine, SUM(minutes) AS total FROM stops GROUP BY machine ORDER BY total DESC, machine', conn)`, `import pandas as pd\n${START}def minutes_by_machine(conn):\n    df = pd.read_sql('SELECT machine, minutes FROM stops', conn)\n    out = df.groupby('machine', as_index=False)['minutes'].sum().rename(columns={'minutes': 'total'})\n    return out.sort_values(['total', 'machine'], ascending=[False, True])`],
    wrong: [`import pandas as pd\n${START}def minutes_by_machine(conn):\n    return pd.read_sql('SELECT machine, SUM(minutes) FROM stops GROUP BY machine ORDER BY 2 DESC, machine', conn)`, `import pandas as pd\n${START}def minutes_by_machine(conn):\n    return pd.read_sql('SELECT machine, SUM(minutes) AS total FROM stops GROUP BY machine ORDER BY machine', conn)`],
    hints: ['pd.read_sql приймає текст запиту й з’єднання.', 'Групування зроби в SQL: SUM(minutes) AS total і GROUP BY machine.'],
    explain: 'Базі легше порахувати суму в себе й віддати три рядки, ніж передати всю таблицю в Python. Стовпці DataFrame беруть назви із SELECT.',
    then: { kind: 'line', quote: 'SUM(minutes)', ask: 'Чому суму краще рахувати в SQL, а не в pandas?', options: ['Мережею піде три рядки, а не вся таблиця', 'pandas не вміє рахувати суми', 'SQL округлює точніше'], explain: 'На мільйонах рядків різниця відчутна: дані не треба передавати й тримати в пам’яті.', proof: "len(connect().execute('SELECT machine, SUM(minutes) FROM stops GROUP BY machine').fetchall()) == 3" },
  },
  {
    id: 'python-16-18', kind: 'code', title: 'Великий список частинами', files, start: `${START}SQL = 'INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)'\n\n\ndef load(conn, rows, size):\n    `,
    text: 'Напиши load(conn, rows, size): вона вставляє rows частинами не більшими за size, після кожної частини робить commit і повертає кількість частин.',
    tests: [{ name: 'п’ять рядків по два', call: `(c := connect(), load(c, [('M1', 'd', n) for n in range(5)], 2), c.rollback(), ${COUNT})[1::2]`, want: '(3, 9)' }, { name: 'порожньо', call: 'load(connect(), [], 2)', want: '0' }, { name: 'рівно одна частина', call: "load(connect(), [('M1', 'd', 1), ('M1', 'd', 2)], 2)", want: '1' }],
    right: [`${START}SQL = 'INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)'\n\n\ndef load(conn, rows, size):\n    parts = 0\n    for i in range(0, len(rows), size):\n        conn.executemany(SQL, rows[i:i + size])\n        conn.commit()\n        parts += 1\n    return parts`],
    wrong: [`${START}SQL = 'INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)'\n\n\ndef load(conn, rows, size):\n    parts = len(rows) // size\n    for i in range(parts):\n        conn.executemany(SQL, rows[i * size:(i + 1) * size])\n        conn.commit()\n    return parts`, `${START}SQL = 'INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)'\n\n\ndef load(conn, rows, size):\n    conn.executemany(SQL, rows)\n    conn.commit()\n    return 1`],
    hints: ['range() із кроком size дає початок кожної частини.', 'Зріз rows[i:i + size] сам обріжеться на останній, неповній частині.'],
    explain: 'Частини тримають пам’ять і транзакцію невеликими. Ціна: після збою частина рядків уже збережена, тому повторний запуск має вміти їх упізнати.',
    then: { kind: 'line', quote: 'range(0, len(rows), size)', ask: 'Що поверне rows[4:6] для списку з п’яти елементів?', options: ['Список з одного елемента', 'Помилку IndexError', 'Порожній список'], explain: 'Зріз за межами списку просто коротший. Тому остання неповна частина не потребує окремої умови.', proof: '[0, 1, 2, 3, 4][4:6] == [4]' },
  },
  {
    id: 'python-16-19', kind: 'fill', title: 'Підключення до PostgreSQL', text: 'На роботі підключення виглядає так. Адреса з паролем лежить у змінній середовища DB_URL, драйвер psycopg.',
    code: "import os\nimport psycopg\n\nwith psycopg.connect(os.[[environ]]['DB_URL']) as conn:\n    rows = conn.execute('SELECT id FROM stops WHERE machine = [[%s]]', ('M1',)).fetchall()", gaps: [['path', '?'], ['getcwd', '{machine}']],
    explain: 'Код майже той самий, змінився знак параметра: у psycopg це %s. Блок with тут не лише робить commit або rollback, а й закриває з’єднання.',
  },
  // ---- перевірка А
  { id: 'python-16-a1', kind: 'code', title: 'Простої за день', files, start: `${START}def day_total(conn, day):\n    `, text: 'Напиши day_total(conn, day): вона повертає суму minutes за день. Якщо рядків немає, поверни 0. Значення передай параметром.',
    tests: [{ name: 'перше травня', call: "day_total(connect(), '2026-05-01')", want: '57' }, { name: 'день без простоїв', call: "day_total(connect(), '2026-06-01')", want: '0' }, { name: 'чужий текст', call: `day_total(connect(), "x' OR '1'='1")`, want: '0' }],
    right: [`${START}def day_total(conn, day):\n    return conn.execute('SELECT COALESCE(SUM(minutes), 0) FROM stops WHERE day = ?', (day,)).fetchone()[0]`, `${START}def day_total(conn, day):\n    return sum(m for (m,) in conn.execute('SELECT minutes FROM stops WHERE day = ?', (day,)))`], wrong: [`${START}def day_total(conn, day):\n    return conn.execute('SELECT SUM(minutes) FROM stops WHERE day = ?', (day,)).fetchone()[0]`, `${START}def day_total(conn, day):\n    return conn.execute(f"SELECT COALESCE(SUM(minutes), 0) FROM stops WHERE day = '{day}'").fetchone()[0]`], explain: 'SUM без рядків дає NULL, у Python це None. COALESCE замінює його нулем.' },
  { id: 'python-16-a2', kind: 'choice', title: 'Збій посеред запису', text: 'executemany() упав на десятому рядку зі ста, commit() не було, виконано rollback(). Скільки нових рядків у таблиці?', options: ['0', '9', '10', '100'], explain: 'Усі рядки належать одній транзакції. rollback скасовує її цілком.' },
  { id: 'python-16-a3', kind: 'code', title: 'Полагодь запис', files, start: `${START}def add_machine(conn, machine_id, name):\n    conn.execute(f"INSERT INTO machines (id, name) VALUES ('{machine_id}', '{name}')")`, text: 'Функція має додати верстат і зберегти зміну. Назва може містити апостроф, наприклад O\'Neil. Знайди й виправ дві помилки.',
    tests: [{ name: 'назва з апострофом', call: `(c := connect(), add_machine(c, 'M5', "O'Neil"), c.rollback(), c.execute("SELECT name FROM machines WHERE id = 'M5'").fetchone())[3]`, want: `("O'Neil",)` }, { name: 'звичайна назва', call: `(c := connect(), add_machine(c, 'M6', 'Saw'), c.rollback(), c.execute('SELECT COUNT(*) FROM machines').fetchone()[0])[3]`, want: '3' }],
    right: [`${START}def add_machine(conn, machine_id, name):\n    conn.execute('INSERT INTO machines (id, name) VALUES (?, ?)', (machine_id, name))\n    conn.commit()`], wrong: [`${START}def add_machine(conn, machine_id, name):\n    conn.execute('INSERT INTO machines (id, name) VALUES (?, ?)', (machine_id, name))`, `${START}def add_machine(conn, machine_id, name):\n    conn.execute(f"INSERT INTO machines (id, name) VALUES ('{machine_id}', '{name}')")\n    conn.commit()`], explain: 'Апостроф у вклеєному тексті закриває лапку раніше, ніж треба. Параметр від цього захищає. Друга помилка: бракувало commit().' },
  { id: 'python-16-a4', kind: 'code', title: 'Записати й порахувати', files, start: `${START}def load_checked(conn, rows):\n    `, text: 'rows це кортежі (machine, day, minutes). Напиши load_checked(conn, rows): в одній транзакції вставляє всі рядки і повертає, на скільки рядків побільшала таблиця stops. Якщо вставка впаде, у таблиці нічого не змінюється, а помилка йде далі.',
    tests: [{ name: 'два рядки', call: `(c := connect(), load_checked(c, [('M1', 'd', 1), ('M2', 'd', 2)]), c.rollback(), ${COUNT})[1::2]`, want: '(2, 6)' }, { name: 'поганий рядок', call: `(c := connect(), _raises(lambda: load_checked(c, [('M1', 'd', 1), ('M2', 'd', -2)])), ${COUNT})[1:]`, want: '(True, 4)' }, { name: 'порожньо', call: 'load_checked(connect(), [])', want: '0' }],
    right: [`${START}def load_checked(conn, rows):\n    count = 'SELECT COUNT(*) FROM stops'\n    before = conn.execute(count).fetchone()[0]\n    with conn:\n        conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', rows)\n    return conn.execute(count).fetchone()[0] - before`], wrong: [`${START}def load_checked(conn, rows):\n    for row in rows:\n        conn.execute('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', row)\n        conn.commit()\n    return len(rows)`, `${START}def load_checked(conn, rows):\n    with conn:\n        conn.executemany('INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)', rows)\n    return conn.execute('SELECT COUNT(*) FROM stops').fetchone()[0]`], explain: 'Кількість до й після показує, що справді потрапило в таблицю. Її порівнюють із кількістю в джерелі.' },
  { id: 'python-16-a5', kind: 'bug', title: 'Рядки зникають', text: 'Функція не показує помилок, але після перезапуску програми нових рядків немає. Після якого рядка бракує команди?', code: "def save(conn, rows):\n    sql = 'INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)'\n    conn.executemany(sql, rows)\n    print('saved', len(rows))", lines: [3], explain: 'Після executemany() потрібен commit(). print повідомляє про збереження, якого ще не було.' },
  { id: 'python-16-a6', kind: 'code', title: 'Останній простій', files, start: `${START}def last_stop(conn, machine):\n    `, text: 'Напиши last_stop(conn, machine): вона повертає словник із ключами day і minutes для рядка з найбільшим id цього верстата. Якщо рядків немає, поверни None.',
    tests: [{ name: 'M1', call: "last_stop(connect(), 'M1')", want: "{'day': '2026-05-02', 'minutes': 8}" }, { name: 'немає рядків', call: "last_stop(connect(), 'M9')", want: 'None' }],
    right: [`${START}def last_stop(conn, machine):\n    row = conn.execute('SELECT day, minutes FROM stops WHERE machine = ? ORDER BY id DESC LIMIT 1', (machine,)).fetchone()\n    return {'day': row[0], 'minutes': row[1]} if row else None`], wrong: [`${START}def last_stop(conn, machine):\n    row = conn.execute('SELECT day, minutes FROM stops WHERE machine = ? ORDER BY id LIMIT 1', (machine,)).fetchone()\n    return {'day': row[0], 'minutes': row[1]} if row else None`, `${START}def last_stop(conn, machine):\n    row = conn.execute('SELECT day, minutes FROM stops WHERE machine = ? ORDER BY id DESC LIMIT 1', (machine,)).fetchone()\n    return {'day': row[0], 'minutes': row[1]}`], explain: 'ORDER BY id DESC LIMIT 1 дає останній рядок, а перевірка на None рятує від верстата без простоїв.' },
  // ---- перевірка Б
  { id: 'python-16-b1', kind: 'code', title: 'Довгі простої', files, start: `${START}def long_stops(conn, limit):\n    `, text: 'Напиши long_stops(conn, limit): вона повертає список кортежів (machine, minutes), де minutes більше за limit, від найдовшого. Межу передай параметром.',
    tests: [{ name: 'понад 10', call: 'long_stops(connect(), 10)', want: "[('M2', 45), ('M4', 20), ('M1', 12)]" }, { name: 'рівно межа не входить', call: 'long_stops(connect(), 20)', want: "[('M2', 45)]" }, { name: 'нічого', call: 'long_stops(connect(), 100)', want: '[]' }],
    right: [`${START}def long_stops(conn, limit):\n    return conn.execute('SELECT machine, minutes FROM stops WHERE minutes > ? ORDER BY minutes DESC', (limit,)).fetchall()`], wrong: [`${START}def long_stops(conn, limit):\n    return conn.execute('SELECT machine, minutes FROM stops WHERE minutes >= ? ORDER BY minutes DESC', (limit,)).fetchall()`, `${START}def long_stops(conn, limit):\n    return conn.execute('SELECT machine, minutes FROM stops WHERE minutes > ? ORDER BY minutes', (limit,)).fetchall()`], explain: 'Фільтр і сортування робить база, Python отримує вже готовий список.' },
  { id: 'python-16-b2', kind: 'choice', title: 'Навіщо параметри', text: 'Що головне дає запис `WHERE name = ?` з параметром замість f-string?', options: ['Чужий текст не стане частиною SQL', 'Запит можна писати без лапок у Python', 'Рядки приходять словниками', 'commit() більше не потрібен'], explain: 'Значення йде окремо від команди. Що б у ньому не було, база сприйме його лише як значення.' },
  { id: 'python-16-b3', kind: 'code', title: 'Верстати без довідника', files, start: `${START}def missing_machines(conn):\n    `, text: 'У stops є верстати, яких немає в machines. Напиши missing_machines(conn): вона повертає список їхніх назв із stops без повторів, за алфавітом.',
    tests: [{ name: 'бракує M4', call: 'missing_machines(connect())', want: "['M4']" }, { name: 'усі на місці', call: `(c := connect(), c.execute("INSERT INTO machines VALUES ('M4', 'Packer')"), missing_machines(c))[2]`, want: '[]' }, { name: 'порожній довідник', call: "(c := connect(), c.execute('DELETE FROM machines'), missing_machines(c))[2]", want: "['M1', 'M2', 'M4']" }],
    right: [`${START}def missing_machines(conn):\n    sql = '''\n        SELECT DISTINCT s.machine\n        FROM stops s LEFT JOIN machines m ON m.id = s.machine\n        WHERE m.id IS NULL\n        ORDER BY s.machine\n    '''\n    return [row[0] for row in conn.execute(sql)]`, `${START}def missing_machines(conn):\n    used = {row[0] for row in conn.execute('SELECT machine FROM stops')}\n    known = {row[0] for row in conn.execute('SELECT id FROM machines')}\n    return sorted(used - known)`], wrong: [`${START}def missing_machines(conn):\n    sql = 'SELECT s.machine FROM stops s LEFT JOIN machines m ON m.id = s.machine WHERE m.id IS NULL ORDER BY s.machine'\n    return [row[0] for row in conn.execute(sql)]`, `${START}def missing_machines(conn):\n    return [row[0] for row in conn.execute('SELECT id FROM machines WHERE id NOT IN (SELECT machine FROM stops)')]`], explain: 'LEFT JOIN лишає рядки без пари, у них id з довідника порожній. DISTINCT прибирає повтори.' },
  { id: 'python-16-b4', kind: 'code', title: 'Запис, який можна повторити', files, start: `${START}def load_stops(conn, rows):\n    conn.executemany('INSERT INTO stops (id, machine, day, minutes) VALUES (?, ?, ?, ?)', rows)\n    conn.commit()`, text: 'Повторний запуск падає, бо рядки з такими id вже є. Виправ функцію: для наявного id онови machine, day і minutes, для нового додай рядок.',
    tests: [{ name: 'оновлено й додано', call: `(c := connect(), load_stops(c, [(4, 'M4', '2026-05-02', 25), (5, 'M1', '2026-05-03', 9)]), c.rollback(), ${ALL}[3:])[3]`, want: "[(4, 'M4', '2026-05-02', 25), (5, 'M1', '2026-05-03', 9)]" }, { name: 'два запуски', call: `(c := connect(), load_stops(c, [(5, 'M1', 'd', 9)]), load_stops(c, [(5, 'M1', 'd', 9)]), ${COUNT})[3]`, want: '5' }, { name: 'оновлено всі поля', call: `(c := connect(), load_stops(c, [(1, 'M3', 'd', 0)]), ${ALL}[0])[2]`, want: "(1, 'M3', 'd', 0)" }],
    right: [`${START}def load_stops(conn, rows):\n    conn.executemany('''\n        INSERT INTO stops (id, machine, day, minutes) VALUES (?, ?, ?, ?)\n        ON CONFLICT (id) DO UPDATE SET machine = excluded.machine, day = excluded.day, minutes = excluded.minutes\n    ''', rows)\n    conn.commit()`], wrong: [`${START}def load_stops(conn, rows):\n    conn.executemany('INSERT INTO stops (id, machine, day, minutes) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING', rows)\n    conn.commit()`, `${START}def load_stops(conn, rows):\n    conn.executemany('INSERT INTO stops (id, machine, day, minutes) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET minutes = excluded.minutes', rows)\n    conn.commit()`], explain: 'DO NOTHING залишив би старі значення. DO UPDATE приводить рядок до стану джерела, скільки б разів скрипт не запускали.' },
  { id: 'python-16-b5', kind: 'bug', title: 'Дані зникли після збою', text: 'Вставка впала, і таблиця лишилася порожньою. Який рядок зайвий?', code: "def refresh(conn, rows):\n    conn.execute('DELETE FROM stops')\n    conn.commit()\n    conn.executemany(SQL, rows)\n    conn.commit()", lines: [3], explain: 'Перший commit остаточно зберіг видалення. Без нього DELETE й INSERT були б однією транзакцією, і rollback повернув би старі рядки.' },
  { id: 'python-16-b6', kind: 'code', title: 'Скільки ще завантажити', files, start: `${START}def days_to_load(conn, days):\n    `, text: 'days це список днів, за які джерело має дані. Напиши days_to_load(conn, days): вона повертає дні, яких ще немає в таблиці stops, у тому самому порядку.',
    tests: [{ name: 'один новий', call: "days_to_load(connect(), ['2026-05-01', '2026-05-03'])", want: "['2026-05-03']" }, { name: 'усе завантажено', call: "days_to_load(connect(), ['2026-05-02'])", want: '[]' }, { name: 'пропущений день усередині', call: "days_to_load(connect(), ['2026-04-30', '2026-05-01', '2026-05-04'])", want: "['2026-04-30', '2026-05-04']" }],
    right: [`${START}def days_to_load(conn, days):\n    loaded = {row[0] for row in conn.execute('SELECT DISTINCT day FROM stops')}\n    return [day for day in days if day not in loaded]`], wrong: [`${START}def days_to_load(conn, days):\n    last = conn.execute('SELECT MAX(day) FROM stops').fetchone()[0]\n    return [day for day in days if day > last]`, `${START}def days_to_load(conn, days):\n    loaded = conn.execute('SELECT DISTINCT day FROM stops').fetchall()\n    return [day for day in days if day not in loaded]`], explain: 'Порівняння з MAX(day) не помітило б пропущеного дня всередині. Множина завантажених днів його показує.' },
]

export const topic: Topic = {
  id: 'python-16', name: 'База даних із Python', sub: 'Читати таблиці й записувати дані так, щоб збій нічого не зіпсував.',
  can: ['виконати запит і отримати рядки', 'передати значення безпечно', 'записати дані транзакцією й повторити запуск'],
  atWork: 'Скрипт щоночі забирає дані й пише їх у таблицю. Він має пережити збій, повторний запуск і дивні символи в назвах.',
  lessons: [
    {
      id: 'python-16-1', title: 'Запит і параметри', file: '16_query.py',
      tasks: ['python-16-01', 'python-16-02', 'python-16-05', 'python-16-03', 'python-16-04', 'python-16-07', 'python-16-06'],
      theory: [
        { title: 'З’єднання виконує SQL', text: 'connect() відкриває з’єднання, execute() надсилає запит, fetchall() забирає рядки. Тут база навчальна, sqlite3 вбудовано в Python.', files,
          code: "from factory import connect\n\nconn = connect()\nrows = conn.execute('SELECT machine, minutes FROM stops').fetchall()\nprint(rows[0])\nfor machine, minutes in rows:\n    print(machine, minutes)", tryIt: 'Додай у запит ORDER BY minutes DESC.', mistake: 'Забути fetchall() і друкувати сам курсор. Рядки треба забрати окремо.' },
        { title: 'Значення передаємо окремо', text: 'У запиті на місці значення стоїть знак питання, саме значення йде в кортежі поруч. У PostgreSQL замість нього пишуть %s.', files,
          code: "from factory import connect\n\nconn = connect()\nmachine = 'M1'\nsql = 'SELECT day, minutes FROM stops WHERE machine = ?'\nfor row in conn.execute(sql, (machine,)):\n    print(row)", tryIt: "Запиши в machine значення x' OR '1'='1. Скільки рядків прийде?", mistake: 'Склеїти SQL зі значенням через f-string. Чужий текст стане командою.' },
      ],
    },
    {
      id: 'python-16-2', title: 'Запис і транзакція', file: '16_transaction.py',
      tasks: ['python-16-08', 'python-16-09', 'python-16-10', 'python-16-13', 'python-16-11', 'python-16-12', 'python-16-14'],
      theory: [
        { title: 'Зміна існує лише після commit()', text: 'INSERT, UPDATE і DELETE відкривають транзакцію. commit() зберігає її, rollback() скасовує.', files,
          code: "from factory import connect\n\nconn = connect()\nconn.execute('DELETE FROM stops')\nprint(conn.execute('SELECT COUNT(*) FROM stops').fetchone())\nconn.rollback()\nprint(conn.execute('SELECT COUNT(*) FROM stops').fetchone())", tryIt: 'Постав conn.commit() перед rollback() і порівняй друге число.', mistake: 'Забути commit(). Помилки не буде, але рядки не збережуться.' },
        { title: 'with робить commit або rollback сам', text: 'Блок закінчився без помилки, отже commit. Усередині сталася помилка, отже rollback, і помилка йде далі.', files,
          code: "from factory import connect\n\nconn = connect()\ntry:\n    with conn:\n        conn.execute('DELETE FROM stops')\n        conn.execute('INSERT INTO stops (machine) VALUES (NULL)')\nexcept Exception as e:\n    print(type(e).__name__)\nprint(conn.execute('SELECT COUNT(*) FROM stops').fetchone())", tryIt: 'Прибери рядок з INSERT і подивись, скільки рядків лишиться.', mistake: 'Думати, що with закриває з’єднання sqlite3. Він закінчує лише транзакцію.' },
        { title: 'Багато рядків одним викликом', text: 'executemany() повторює запит для кожного кортежа зі списку. commit() потрібен один, наприкінці.', files,
          code: "from factory import connect\n\nconn = connect()\nrows = [('M1', '2026-05-03', 5), ('M2', '2026-05-03', 9)]\nsql = 'INSERT INTO stops (machine, day, minutes) VALUES (?, ?, ?)'\nconn.executemany(sql, rows)\nconn.commit()\nprint(conn.execute('SELECT COUNT(*) FROM stops').fetchone())", tryIt: 'Додай третій кортеж із minutes = -1 і прочитай помилку.', mistake: 'Робити commit() після кожного рядка. Це повільно й лишає половину даних після збою.' },
      ],
    },
    {
      id: 'python-16-3', title: 'Завантаження щоночі', file: '16_load.py',
      tasks: ['python-16-15', 'python-16-19', 'python-16-16', 'python-16-17', 'python-16-18'],
      theory: [
        { title: 'Беремо лише нове', text: 'Питаємо таблицю, що в ній останнє, і завантажуємо рядки після цієї позначки. Її називають watermark.', files,
          code: "from factory import connect\n\nconn = connect()\nlast = conn.execute('SELECT MAX(id) FROM stops').fetchone()[0]\nsource = [(4, 'M4'), (5, 'M1'), (6, 'M2')]\nprint(last)\nprint([row for row in source if row[0] > last])", tryIt: "Перед SELECT додай conn.execute('DELETE FROM stops') і прочитай помилку.", mistake: 'Забути про порожню таблицю: MAX дає None, а його не можна порівняти з числом.' },
        { title: 'pandas читає запит у таблицю', text: 'pd.read_sql виконує запит і повертає DataFrame. Фільтр і суму краще лишити базі.', files,
          code: "import pandas as pd\nfrom factory import connect\n\ndf = pd.read_sql('SELECT machine, minutes FROM stops', connect())\nprint(df)\nprint(df['minutes'].sum())", tryIt: 'Додай у запит WHERE minutes > 10.', mistake: 'Прочитати всю таблицю, щоб лишити з неї три рядки.' },
        { title: 'Адреса й пароль поза кодом', text: 'Рядок підключення лежить у змінній середовища. Код читає її за назвою, у Git пароля немає.',
          code: "import os\n\nos.environ['DB_URL'] = 'postgresql://user:test@localhost/factory'  # лише для прикладу\nurl = os.environ['DB_URL']\nprint(url.split('@')[-1])\nprint(os.environ.get('NO_SUCH_NAME'))", tryIt: "Прочитай os.environ['NO_SUCH_NAME'] і подивись на помилку.", mistake: 'Надрукувати всю адресу в журнал. Разом із нею туди потрапить пароль.' },
      ],
    },
  ],
  checks: [
    ['python-16-a1', 'python-16-a2', 'python-16-a3', 'python-16-a4', 'python-16-a5', 'python-16-a6'],
    ['python-16-b1', 'python-16-b2', 'python-16-b3', 'python-16-b4', 'python-16-b5', 'python-16-b6'],
  ],
  weak: { 'python-16-a1': 1, 'python-16-a2': 2, 'python-16-a3': 1, 'python-16-a4': 2, 'python-16-a5': 2, 'python-16-a6': 1, 'python-16-b1': 1, 'python-16-b2': 1, 'python-16-b3': 1, 'python-16-b4': 2, 'python-16-b5': 2, 'python-16-b6': 3 },
}
