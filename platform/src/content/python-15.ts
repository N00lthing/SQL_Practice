import type { Api, Task, Topic } from './types'

const STOPS = "[{'id': 1, 'machine': 'M1', 'minutes': 12}, {'id': 2, 'machine': 'M2', 'minutes': 45}, {'id': 3, 'machine': 'M1', 'minutes': 8}, {'id': 4, 'machine': 'M4', 'minutes': 20}, {'id': 5, 'machine': 'M2', 'minutes': 5}]"
const URL = 'https://api.example.com'
/** Простої одним списком, фільтр machine. */
const list: Api = {
  about: ['GET /stops', '→ 200 [{"id": 1, "machine": "M1", "minutes": 12}, …]', 'GET /stops?machine=M1', '→ 200 лише простої M1', 'Інша адреса → 404'],
  reply: `rows = ${STOPS}
def reply(r):
    if r.url != '${URL}/stops': return 404, {'error': 'not found'}
    want = r.params.get('machine')
    return 200, [x for x in rows if want in (None, x['machine'])]`,
}
/** Два записи на сторінку, порожній список означає кінець. */
const pages: Api = {
  about: ['GET /stops?page=1', '→ 200 {"items": [2 записи], "page": 1}', 'Після останньої сторінки', '→ 200 {"items": [], "page": 4}'],
  reply: `rows = ${STOPS}
def reply(r):
    page = int(r.params.get('page', 1))
    return 200, {'items': rows[(page - 1) * 2:page * 2], 'page': page}`,
}
const cursor: Api = {
  about: ['GET /stops', '→ 200 {"items": [2 записи], "next_cursor": "c2"}', 'GET /stops?cursor=c2', '→ 200 {"items": […], "next_cursor": "c4"}', 'На останній сторінці next_cursor це null'],
  reply: `rows = ${STOPS}
def reply(r):
    at = int(r.params.get('cursor', 'c0')[1:])
    more = at + 2 < len(rows)
    return 200, {'items': rows[at:at + 2], 'next_cursor': f'c{at + 2}' if more else None}`,
}
/** Адреси з різними відповідями: ok, 401, 500 тощо. */
const codes: Api = {
  about: ['GET /machines/M1 → 200 {"id": "M1", "name": "Press"}', 'GET /machines/M9 → 404 {"error": "not found"}', 'GET /machines/M0 → 500 error'],
  reply: `def reply(r):
    names = {'M1': 'Press', 'M2': 'Lathe'}
    key = r.url.rsplit('/', 1)[-1]
    if key == 'M0': return 500, 'error'
    return (200, {'id': key, 'name': names[key]}) if key in names else (404, {'error': 'not found'})`,
}
/** /busy відповідає двічі 503, потім 200. /down завжди 503. /limit один раз 429 із Retry-After. */
const flaky: Api = {
  about: ['GET /busy → 503, 503, потім 200 {"ok": true}', 'GET /down → завжди 503', 'GET /limit → 429 і Retry-After: 7, потім 200', 'GET /gone → 404'],
  reply: `def reply(r):
    if r.url.endswith('/down'): return 503, 'busy'
    if r.url.endswith('/gone'): return 404, 'not found'
    if r.url.endswith('/limit'): return (429, 'slow down', {'Retry-After': '7'}) if r.n == 1 else (200, {'ok': True})
    return (503, 'busy') if r.n < 3 else (200, {'ok': True})`,
}
const secret: Api = {
  about: ['GET /orders без токена → 401', 'GET /orders із заголовком', 'Authorization: Bearer <токен>', '→ 200 [{"id": 101}, {"id": 102}]'],
  reply: `def reply(r):
    if r.headers.get('Authorization') != 'Bearer test-123': return 401, {'error': 'unauthorized'}
    return 200, [{'id': 101}, {'id': 102}]`,
}
const slow: Api = {
  about: ['GET /fast → 200 {"ok": true}', 'GET /slow → відповіді немає, спрацьовує timeout', 'GET /off → з’єднання немає', 'GET /gone → 404'],
  reply: `def reply(r):
    if r.url.endswith('/slow'): raise Timeout('read timed out')
    if r.url.endswith('/off'): raise ConnectionError('connection refused')
    if r.url.endswith('/gone'): return 404, 'not found'
    return 200, {'ok': True}`,
}
const save: Api = {
  about: ['POST /stops із JSON {"machine": …, "minutes": …}', '→ 201 {"id": 6}', 'Без machine → 400 {"error": "machine is required"}'],
  reply: `def reply(r):
    if r.method != 'POST': return 405, {'error': 'use POST'}
    return (201, {'id': 6}) if (r.json or {}).get('machine') else (400, {'error': 'machine is required'})`,
}
const START = `import requests\n\nURL = '${URL}'\n\n\n`
const R = "requests.calls"

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'python-15-01', kind: 'choice', title: 'Що означає код 404?', text: 'Сервер відповів кодом 404. Що сталося?',
    options: ['За цією адресою нічого немає', 'Сервер зламався', 'Дані отримано', 'Запитів забагато'],
    explain: 'Коди 4xx означають проблему в запиті: адреса, права, ліміт. Коди 5xx означають проблему на сервері, 2xx успіх.',
  },
  {
    id: 'python-15-02', kind: 'code', title: 'Перший запит', api: list, start: `${START}def load_stops():\n    `,
    text: 'Напиши load_stops(): вона читає URL + \'/stops\' і повертає список простоїв. Задай timeout=30.',
    tests: [{ name: 'п’ять записів', call: 'len(load_stops())', want: '5' }, { name: 'перший запис', call: 'load_stops()[0]', want: "{'id': 1, 'machine': 'M1', 'minutes': 12}" }, { name: 'timeout', call: `(load_stops(), ${R}[-1].timeout)[1]`, want: '30' }],
    right: [`${START}def load_stops():\n    r = requests.get(URL + '/stops', timeout=30)\n    return r.json()`],
    wrong: [`${START}def load_stops():\n    r = requests.get(URL + '/stops', timeout=30)\n    return r`, `${START}def load_stops():\n    r = requests.get(URL + '/stops')\n    return r.json()`, `${START}def load_stops():\n    r = requests.get(URL, timeout=30)\n    return r.json()`],
    hints: ['requests.get() повертає відповідь, а дані з неї ще треба дістати.', 'Метод json() відповіді перетворює текст на список або словник.'],
    explain: 'get() повертає об’єкт відповіді: код, заголовки, текст. json() розбирає текст у звичайні списки й словники.',
    then: { kind: 'line', quote: 'timeout=30', ask: 'Що може статися, якщо не вказати timeout?', options: ['Скрипт чекатиме відповіді без обмеження', 'requests сам зупиниться через 30 секунд', 'Запит не відправиться'], explain: 'Без timeout requests не обмежує очікування. Нічний скрипт може висіти до ранку й нікому про це не сказати.', proof: "__import__('inspect').signature(print).parameters.get('timeout') is None" },
  },
  {
    id: 'python-15-03', kind: 'code', title: 'Параметри запиту', api: list, start: `${START}def load_stops(machine):\n    `,
    text: 'Напиши load_stops(machine): вона повертає простої одного верстата. Назву верстата передай через params, timeout 30 секунд.',
    tests: [{ name: 'M1', call: "[x['id'] for x in load_stops('M1')]", want: '[1, 3]' }, { name: 'верстат без простоїв', call: "load_stops('M7')", want: '[]' }, { name: 'параметр machine', call: `(load_stops('M2'), ${R}[-1].params)[1]`, want: "{'machine': 'M2'}" }],
    right: [`${START}def load_stops(machine):\n    r = requests.get(URL + '/stops', params={'machine': machine}, timeout=30)\n    return r.json()`],
    wrong: [`${START}def load_stops(machine):\n    r = requests.get(URL + '/stops', timeout=30)\n    return r.json()`, `${START}def load_stops(machine):\n    r = requests.get(URL + '/stops', params={'machine': 'M1'}, timeout=30)\n    return r.json()`, `${START}def load_stops(machine):\n    r = requests.get(URL + '/stops/' + machine, timeout=30)\n    return r.json()`],
    hints: ['params приймає словник: назва параметра і значення.', "Потрібен словник {'machine': …} зі значенням із аргументу функції."],
    explain: 'requests сам додає ?machine=M1 до адреси й кодує пробіли та особливі символи.',
    then: {
      kind: 'change', title: 'Лише довгі простої', text: 'Додай другий параметр функції min_minutes зі значенням 0 за замовчуванням. Поверни лише простої, де minutes не менше за нього. Сервер такого фільтра не має.',
      tests: [{ name: 'від 10 хвилин', call: "load_stops('M1', 10)", want: "[{'id': 1, 'machine': 'M1', 'minutes': 12}]" }, { name: 'без межі', call: "len(load_stops('M1'))", want: '2' }, { name: 'рівно межа', call: "len(load_stops('M2', 45))", want: '1' }],
      explain: 'Чого не вміє API, доробляємо в Python після отримання даних.',
      right: [`${START}def load_stops(machine, min_minutes=0):\n    r = requests.get(URL + '/stops', params={'machine': machine}, timeout=30)\n    return [x for x in r.json() if x['minutes'] >= min_minutes]`],
      wrong: [`${START}def load_stops(machine, min_minutes=0):\n    r = requests.get(URL + '/stops', params={'machine': machine}, timeout=30)\n    return [x for x in r.json() if x['minutes'] > min_minutes]`],
    },
  },
  {
    id: 'python-15-04', kind: 'fill', title: 'Перевір відповідь до розбору', text: 'Код має зупинитися з помилкою, якщо сервер відповів 4xx або 5xx.',
    code: 'r = requests.get(url, [[timeout]]=30)\nr.[[raise_for_status]]()\ndata = r.[[json]]()', gaps: [['sleep', 'status_code', 'text'], ['timeout', 'ok', 'json'], ['wait', 'raise_for_status', 'loads']],
    explain: 'raise_for_status() мовчить для 2xx і піднімає HTTPError для 4xx та 5xx. Без нього скрипт спробує розібрати сторінку помилки як дані.',
  },
  {
    id: 'python-15-05', kind: 'code', title: 'Є верстат чи немає', api: codes, start: `${START}def machine_name(machine_id):\n    `,
    text: 'Напиши machine_name(machine_id) для адреси URL + \'/machines/\' + machine_id. Для коду 404 поверни None. Для інших помилок хай спрацює raise_for_status(). Інакше поверни name. Задай timeout.',
    tests: [{ name: 'є в довіднику', call: "machine_name('M1')", want: "'Press'" }, { name: '404', call: "machine_name('M9')", want: 'None' }, { name: '500 піднімає HTTPError', call: "_raises(lambda: machine_name('M0'), requests.HTTPError)", want: 'True' }],
    right: [`${START}def machine_name(machine_id):\n    r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n    if r.status_code == 404:\n        return None\n    r.raise_for_status()\n    return r.json()['name']`],
    wrong: [`${START}def machine_name(machine_id):\n    r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n    r.raise_for_status()\n    return r.json()['name']`, `${START}def machine_name(machine_id):\n    r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n    if not r.ok:\n        return None\n    return r.json()['name']`],
    hints: ['Код відповіді лежить у r.status_code.', 'Спершу окремо перевір 404, лише потім виклич raise_for_status().'],
    explain: '404 тут очікуваний випадок: верстата просто немає. Код 500 означає збій, і приховувати його як «немає» не можна.',
    then: { kind: 'line', quote: 'if r.status_code == 404', ask: 'Чому ця перевірка стоїть до raise_for_status()?', options: ['raise_for_status() зупинив би функцію на 404', 'Так код працює швидше', 'Після raise_for_status() код відповіді стирається'], explain: '404 належить до 4xx, тому raise_for_status() підняв би помилку раніше, ніж функція поверне None.', proof: '400 <= 404 < 600' },
  },
  {
    id: 'python-15-06', kind: 'bug', title: 'Де ховається збій?', text: 'Коли сервер повертає 500, звіт просто порожній, і ніхто не знає чому. Який рядок винен?',
    code: "r = requests.get(url, timeout=30)\nif r.status_code != 200:\n    rows = []\nelse:\n    rows = r.json()\nprint(len(rows))", lines: [3],
    explain: 'Порожній список видає збій за відсутність даних. Краще підняти помилку, тоді видно, що завантаження не відбулося.',
  },
  {
    id: 'python-15-07', kind: 'code', title: 'Надішли запис', api: save, start: `${START}def add_stop(machine, minutes):\n    `,
    text: 'Напиши add_stop(machine, minutes): вона надсилає POST на URL + \'/stops\' зі словником machine і minutes у форматі JSON, перевіряє код відповіді й повертає id нового запису. Задай timeout.',
    tests: [{ name: 'новий id', call: "add_stop('M3', 15)", want: '6' }, { name: 'тіло запиту', call: `(add_stop('M3', 15), ${R}[-1].json)[1]`, want: "{'machine': 'M3', 'minutes': 15}" }, { name: 'відмова 400', call: "_raises(lambda: add_stop('', 5), requests.HTTPError)", want: 'True' }],
    right: [`${START}def add_stop(machine, minutes):\n    r = requests.post(URL + '/stops', json={'machine': machine, 'minutes': minutes}, timeout=30)\n    r.raise_for_status()\n    return r.json()['id']`],
    wrong: [`${START}def add_stop(machine, minutes):\n    r = requests.get(URL + '/stops', params={'machine': machine, 'minutes': minutes}, timeout=30)\n    r.raise_for_status()\n    return r.json()['id']`, `${START}def add_stop(machine, minutes):\n    r = requests.post(URL + '/stops', json={'machine': machine, 'minutes': minutes}, timeout=30)\n    return r.json().get('id')`],
    hints: ['Для створення запису є requests.post().', 'Словник передай у параметрі json, далі raise_for_status() і поле id з відповіді.'],
    explain: 'json= перетворює словник на текст JSON і додає потрібний заголовок. Код 201 означає, що запис створено.',
    then: { kind: 'line', quote: 'requests.post(', ask: 'Чому POST небезпечно просто повторити після обриву зв’язку?', options: ['Запис міг уже створитися, і вийде дублікат', 'Сервер приймає POST лише один раз на день', 'Повторний POST завжди повертає 404'], explain: 'Обрив після відправлення не каже, чи сервер устиг записати. GET повторювати безпечно, а для POST потрібен ключ, за яким сервер упізнає повтор.', proof: "'POST' != 'GET'" },
  },
  // ---- заняття 2
  {
    id: 'python-15-08', kind: 'choice', title: 'Скільки запитів?', text: 'API віддає по 100 записів на сторінку, усього їх 250. Після останньої сторінки приходить порожній список, і лише він означає кінець. Скільки запитів зробить цикл?',
    options: ['4', '3', '2', '250'], proof: { code: '-(-250 // 100) + 1' },
    explain: 'Три сторінки з даними й четверта порожня, за якою цикл дізнається про кінець.',
  },
  {
    id: 'python-15-09', kind: 'code', title: 'Сторінка за сторінкою', api: pages, start: `${START}def load_all():\n    rows = []\n    page = 1\n    `,
    text: 'Напиши load_all(): вона читає URL + \'/stops\' з параметром page від 1 і збирає items з усіх сторінок в один список. Порожній items означає кінець. Перевіряй код відповіді, задай timeout.',
    tests: [{ name: 'усі id', call: "[x['id'] for x in load_all()]", want: '[1, 2, 3, 4, 5]' }, { name: 'сторінки по порядку', call: `(${R}.clear(), load_all(), [c.params['page'] for c in ${R}])[2]`, want: "['1', '2', '3', '4']" }],
    right: [`${START}def load_all():\n    rows = []\n    page = 1\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        r.raise_for_status()\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.extend(items)\n        page += 1`],
    wrong: [`${START}def load_all():\n    rows = []\n    page = 1\n    r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n    r.raise_for_status()\n    rows.extend(r.json()['items'])\n    return rows`, `${START}def load_all():\n    rows = []\n    page = 1\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.append(items)\n        page += 1`, `${START}def load_all():\n    rows = []\n    page = 1\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.extend(items)`],
    hints: ['Кількість сторінок невідома, тому підійде while True з виходом усередині.', 'Порядок у циклі: запит, items, вихід на порожньому, extend, наступна сторінка.'],
    explain: 'Цикл закінчується за відповіддю сервера, а не за вгаданою кількістю сторінок. extend додає самі записи, append додав би список цілком.',
    then: { kind: 'line', quote: 'page += 1', ask: 'Що станеться, якщо забути цей рядок?', options: ['Перша сторінка читатиметься без кінця', 'Прочитається лише остання сторінка', 'Python покаже помилку синтаксису'], explain: 'Номер сторінки не зміниться, items ніколи не стане порожнім. Тому в справжніх скриптах ставлять ще й межу на кількість запитів.', proof: '[p for p in [1] for _ in range(3)] == [1, 1, 1]' },
  },
  {
    id: 'python-15-10', kind: 'code', title: 'Наступна сторінка за cursor', api: cursor, start: `${START}def load_all():\n    `,
    text: 'Тут сервер сам каже, що читати далі: поле next_cursor. Напиши load_all(): перший запит без cursor, кожен наступний із params cursor. Якщо next_cursor це None, даних більше немає. Поверни список усіх items.',
    tests: [{ name: 'усі id', call: "[x['id'] for x in load_all()]", want: '[1, 2, 3, 4, 5]' }, { name: 'три запити', call: `(${R}.clear(), load_all(), len(${R}))[2]`, want: '3' }],
    right: [`${START}def load_all():\n    rows = []\n    cursor = None\n    while True:\n        r = requests.get(URL + '/stops', params={'cursor': cursor}, timeout=30)\n        r.raise_for_status()\n        page = r.json()\n        rows.extend(page['items'])\n        cursor = page['next_cursor']\n        if cursor is None:\n            return rows`],
    wrong: [`${START}def load_all():\n    rows = []\n    cursor = None\n    while True:\n        r = requests.get(URL + '/stops', params={'cursor': cursor}, timeout=30)\n        page = r.json()\n        cursor = page['next_cursor']\n        if cursor is None:\n            return rows\n        rows.extend(page['items'])`, `${START}def load_all():\n    r = requests.get(URL + '/stops', timeout=30)\n    return r.json()['items']`],
    hints: ['Змінна cursor починається з None: такий параметр requests просто не відправить.', 'Спершу додай items, потім дивись на next_cursor. Інакше загубиться остання сторінка.'],
    explain: 'Cursor надійніший за номер сторінки: якщо під час читання з’являться нові записи, нічого не зсунеться.',
    then: {
      kind: 'change', title: 'Межа на кількість запитів', text: 'Додай параметр max_pages зі значенням 100 за замовчуванням. Якщо після max_pages запитів дані ще є, підніми RuntimeError.',
      tests: [{ name: 'вистачає сторінок', call: 'len(load_all())', want: '5' }, { name: 'рівно три', call: 'len(load_all(3))', want: '5' }, { name: 'замало', call: '_raises(lambda: load_all(2), RuntimeError)', want: 'True' }],
      explain: 'for із else або помилка після циклу захищають від сервера, який завжди повертає новий cursor. Мовчки повернути частину даних було б гірше.',
      right: [`${START}def load_all(max_pages=100):\n    rows = []\n    cursor = None\n    for _ in range(max_pages):\n        r = requests.get(URL + '/stops', params={'cursor': cursor}, timeout=30)\n        r.raise_for_status()\n        page = r.json()\n        rows.extend(page['items'])\n        cursor = page['next_cursor']\n        if cursor is None:\n            return rows\n    raise RuntimeError('too many pages')`],
      wrong: [`${START}def load_all(max_pages=100):\n    rows = []\n    cursor = None\n    for _ in range(max_pages):\n        r = requests.get(URL + '/stops', params={'cursor': cursor}, timeout=30)\n        page = r.json()\n        rows.extend(page['items'])\n        cursor = page['next_cursor']\n        if cursor is None:\n            return rows\n    return rows`],
    },
  },
  {
    id: 'python-15-11', kind: 'bug', title: 'Зникає остання сторінка', text: 'Завантаження завжди губить останні записи. Який рядок стоїть не на своєму місці?',
    code: "while True:\n    page = load(cursor)\n    cursor = page['next_cursor']\n    if cursor is None:\n        break\n    rows.extend(page['items'])", lines: [6],
    explain: 'На останній сторінці next_cursor уже None, і цикл виходить раніше, ніж додасть її записи. extend має стояти до перевірки.',
  },
  {
    id: 'python-15-12', kind: 'code', title: 'Дублікати між сторінками', start: `def unique_by_id(rows):\n    `,
    text: 'Поки скрипт гортав сторінки, з’явився новий запис, і один старий прийшов двічі. Напиши unique_by_id(rows): вона повертає новий список, де від кожного id лишився перший запис. Порядок збережи.',
    tests: [{ name: 'є повтор', call: "unique_by_id([{'id': 1}, {'id': 2}, {'id': 2}, {'id': 3}])", want: "[{'id': 1}, {'id': 2}, {'id': 3}]" }, { name: 'порожньо', call: 'unique_by_id([])', want: '[]' }, { name: 'лишається перший', call: "unique_by_id([{'id': 1, 'v': 'a'}, {'id': 1, 'v': 'b'}])", want: "[{'id': 1, 'v': 'a'}]" }],
    right: [`def unique_by_id(rows):\n    seen = set()\n    out = []\n    for row in rows:\n        if row['id'] not in seen:\n            seen.add(row['id'])\n            out.append(row)\n    return out`],
    wrong: [`def unique_by_id(rows):\n    return list(set(rows))`, `def unique_by_id(rows):\n    return list({row['id']: row for row in rows}.values())`],
    hints: ['Потрібно пам’ятати, які id уже були.', 'Для цього підходить set: перевірка in у ньому швидка.'],
    explain: 'Множина зберігає побачені id, список зберігає порядок. Словники в set покласти не можна, бо вони змінні.',
    then: { kind: 'line', quote: 'seen = set()', ask: 'Чому тут set, а не список?', options: ['Перевірка in у set не сповільнюється з ростом даних', 'У список не можна класти числа', 'set сам зберігає порядок рядків'], explain: 'У списку in переглядає всі елементи. На мільйоні записів це різниця між секундами й годинами.', proof: "hasattr(set(), '__contains__') and 3 in {1, 2, 3}" },
  },
  {
    id: 'python-15-13', kind: 'order', title: 'Склади читання сторінок', text: 'Один прохід циклу: запит, перевірка, запис, наступний cursor.',
    items: ['while True:', "    r = requests.get(url, params={'cursor': cursor}, timeout=30)", '    r.raise_for_status()', '    page = r.json()', "    rows.extend(page['items'])", "    cursor = page['next_cursor']", '    if cursor is None:', '        break'],
    explain: 'Код відповіді перевіряємо до розбору, записи додаємо до перевірки на кінець.',
  },
  // ---- заняття 3
  {
    id: 'python-15-14', kind: 'choice', title: 'Що варто повторити?', text: 'Для якої відповіді повторна спроба має сенс?', options: ['503 Service Unavailable', '404 Not Found', '401 Unauthorized', '400 Bad Request'],
    explain: '503 тимчасовий. Решта трьох про сам запит: без змін він отримає ту саму відповідь.',
  },
  {
    id: 'python-15-15', kind: 'code', title: 'До трьох спроб', api: flaky, start: `import time\n${START}def get_json(path, attempts=3):\n    `,
    text: 'Напиши get_json(path, attempts=3): читає URL + path і повертає JSON. Якщо код 500 або більший, чекай time.sleep(1) і пробуй ще раз, усього не більше ніж attempts спроб. Якщо не вийшло, підніми RuntimeError. Для інших помилок хай працює raise_for_status(). Задай timeout.',
    tests: [{ name: 'третя спроба вдала', call: `(${R}.clear(), get_json('/busy'))[1]`, want: "{'ok': True}" }, { name: 'сервер лежить', call: "_raises(lambda: get_json('/down'), RuntimeError)", want: 'True' }, { name: 'рівно три спроби', call: `(${R}.clear(), _raises(lambda: get_json('/down')), len(${R}))[2]`, want: '3' }, { name: '404 без повторів', call: `(${R}.clear(), _raises(lambda: get_json('/gone'), requests.HTTPError), len(${R}))[1:]`, want: '(True, 1)' }],
    right: [`import time\n${START}def get_json(path, attempts=3):\n    for _ in range(attempts):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code >= 500:\n            time.sleep(1)\n            continue\n        r.raise_for_status()\n        return r.json()\n    raise RuntimeError('no answer')`],
    wrong: [`import time\n${START}def get_json(path, attempts=3):\n    for _ in range(attempts):\n        r = requests.get(URL + path, timeout=30)\n        if r.ok:\n            return r.json()\n        time.sleep(1)\n    raise RuntimeError('no answer')`, `import time\n${START}def get_json(path, attempts=3):\n    while True:\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code >= 500:\n            time.sleep(1)\n            continue\n        r.raise_for_status()\n        return r.json()`, `import time\n${START}def get_json(path, attempts=3):\n    r = requests.get(URL + path, timeout=30)\n    r.raise_for_status()\n    return r.json()`],
    hints: ['Кількість спроб відома, тому підійде for із range(attempts).', 'На 5xx: пауза й continue. Рядок після циклу виконається, коли спроби скінчилися.'],
    explain: 'Повторюємо лише тимчасові помилки й лише обмежену кількість разів. Якщо сервер не піднявся, скрипт має впасти помітно.',
    then: {
      kind: 'change', title: 'Пауза росте', text: 'Зміни паузу: перед другою спробою 1 секунда, перед третьою 2, далі 4 і так подвоюється.',
      tests: [{ name: 'паузи 1 і 2', call: `(${R}.clear(), requests.sleeps.clear(), get_json('/busy'), requests.sleeps[:2])[3]`, want: '[1, 2]' }, { name: 'відповідь та сама', call: `(${R}.clear(), get_json('/busy'))[1]`, want: "{'ok': True}" }],
      explain: '2 ** attempt дає 1, 2, 4, 8. Перевантажений сервер отримує час відновитися. Це називають exponential backoff.',
      right: [`import time\n${START}def get_json(path, attempts=3):\n    for attempt in range(attempts):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code >= 500:\n            time.sleep(2 ** attempt)\n            continue\n        r.raise_for_status()\n        return r.json()\n    raise RuntimeError('no answer')`],
      wrong: [`import time\n${START}def get_json(path, attempts=3):\n    for attempt in range(attempts):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code >= 500:\n            time.sleep(attempt)\n            continue\n        r.raise_for_status()\n        return r.json()\n    raise RuntimeError('no answer')`],
    },
  },
  {
    id: 'python-15-16', kind: 'code', title: 'Скільки чекати', start: 'def wait_time(headers, attempt):\n    ',
    text: 'На код 429 сервер часто додає заголовок Retry-After: скільки секунд чекати. Напиши wait_time(headers, attempt): якщо заголовок є, поверни його як ціле число, інакше 2 у степені attempt.',
    tests: [{ name: 'сервер назвав час', call: "wait_time({'Retry-After': '30'}, 1)", want: '30' }, { name: 'без заголовка', call: 'wait_time({}, 3)', want: '8' }, { name: 'нуль секунд', call: "wait_time({'Retry-After': '0'}, 2)", want: '0' }],
    right: ["def wait_time(headers, attempt):\n    return int(headers.get('Retry-After', 2 ** attempt))"],
    wrong: ["def wait_time(headers, attempt):\n    return headers.get('Retry-After', 2 ** attempt)", "def wait_time(headers, attempt):\n    return 2 ** attempt", "def wait_time(headers, attempt):\n    return int(headers.get('Retry-After', 0)) or 2 ** attempt"],
    hints: ['get() словника вміє повертати запасне значення.', 'Значення заголовка завжди текст, тому загорни результат в int().'],
    explain: 'Якщо сервер сам каже, скільки чекати, слухаємо його. Заголовки приходять текстом, тому потрібен int().',
    then: { kind: 'line', quote: 'int(', ask: 'Що сталося б у time.sleep() без int()?', options: ['TypeError, бо заголовок це текст', 'Пауза була б удвічі довшою', 'Python сам перетворив би текст на число'], explain: "Заголовок приходить як '30'. time.sleep() приймає лише числа.", proof: "_raises(lambda: __import__('time').sleep('30'), TypeError)" },
  },
  {
    id: 'python-15-17', kind: 'code', title: 'Токен із середовища', api: secret, start: `import os\n${START}os.environ['API_TOKEN'] = 'test-123'  # на роботі його задають поза кодом\n\n\ndef load_orders():\n    `,
    text: 'Напиши load_orders(): вона читає URL + \'/orders\' із заголовком Authorization, у якому слово Bearer, пробіл і токен зі змінної середовища API_TOKEN. Поверни список замовлень. Перевір код відповіді, задай timeout.',
    tests: [{ name: 'замовлення', call: 'load_orders()', want: "[{'id': 101}, {'id': 102}]" }, { name: 'інший токен дає 401', call: "(os.environ.update(API_TOKEN='x'), _raises(load_orders, requests.HTTPError), os.environ.update(API_TOKEN='test-123'))[1]", want: 'True' }],
    right: [`import os\n${START}os.environ['API_TOKEN'] = 'test-123'  # на роботі його задають поза кодом\n\n\ndef load_orders():\n    headers = {'Authorization': f"Bearer {os.environ['API_TOKEN']}"}\n    r = requests.get(URL + '/orders', headers=headers, timeout=30)\n    r.raise_for_status()\n    return r.json()`],
    wrong: [`import os\n${START}os.environ['API_TOKEN'] = 'test-123'\n\n\ndef load_orders():\n    headers = {'Authorization': 'Bearer test-123'}\n    r = requests.get(URL + '/orders', headers=headers, timeout=30)\n    r.raise_for_status()\n    return r.json()`, `import os\n${START}os.environ['API_TOKEN'] = 'test-123'\n\n\ndef load_orders():\n    headers = {'Authorization': os.environ['API_TOKEN']}\n    r = requests.get(URL + '/orders', headers=headers, timeout=30)\n    r.raise_for_status()\n    return r.json()`],
    hints: ['Змінні середовища читає словник os.environ.', "Заголовок це словник {'Authorization': …}, значення збери через f-string."],
    explain: 'Токен у коді потрапить у Git і стане відомий усім, хто має доступ до репозиторію. Код читає його із середовища, а значення задає сервер.',
    then: { kind: 'line', quote: "os.environ['API_TOKEN']}", ask: 'Що станеться, якщо змінну забули задати?', options: ['KeyError одразу на цьому рядку', 'Запит піде з порожнім токеном', 'requests сам запитає токен'], explain: 'Квадратні дужки зупиняють код одразу й називають, чого бракує. Із get() запит пішов би з None і повернув незрозумілий 401.', proof: "_raises(lambda: __import__('os').environ['NO_SUCH_TOKEN_X'], KeyError)" },
  },
  {
    id: 'python-15-18', kind: 'code', title: 'Мережа теж падає', api: slow, start: `${START}def check(path):\n    `,
    text: 'Напиши check(path): вона робить запит до URL + path із timeout=5 і повертає текст: \'ok\' для вдалої відповіді, \'timeout\' якщо сервер не відповів вчасно, \'error\' для будь-якої іншої помилки requests, зокрема коду 404.',
    tests: [{ name: 'відповів', call: "check('/fast')", want: "'ok'" }, { name: 'не встиг', call: "check('/slow')", want: "'timeout'" }, { name: 'немає зв’язку', call: "check('/off')", want: "'error'" }, { name: '404', call: "check('/gone')", want: "'error'" }],
    right: [`${START}def check(path):\n    try:\n        r = requests.get(URL + path, timeout=5)\n        r.raise_for_status()\n    except requests.Timeout:\n        return 'timeout'\n    except requests.RequestException:\n        return 'error'\n    return 'ok'`],
    wrong: [`${START}def check(path):\n    try:\n        r = requests.get(URL + path, timeout=5)\n        r.raise_for_status()\n    except requests.RequestException:\n        return 'error'\n    except requests.Timeout:\n        return 'timeout'\n    return 'ok'`, `${START}def check(path):\n    try:\n        requests.get(URL + path, timeout=5)\n    except requests.Timeout:\n        return 'timeout'\n    except requests.RequestException:\n        return 'error'\n    return 'ok'`],
    hints: ['Помилки requests ловить try/except: requests.Timeout і загальна requests.RequestException.', 'Точніша помилка має стояти першою. Код 404 перетворить на помилку raise_for_status().'],
    explain: 'Timeout це різновид RequestException. Python бере перший except, який підходить, тому загальний ставимо останнім.',
    then: { kind: 'line', quote: 'except requests.Timeout', ask: 'Чому не написати один except Exception на все?', options: ['Він сховає і власні помилки в коді', 'Він працює лише з requests', 'Він не ловить Timeout'], explain: 'Друкарська помилка в назві змінної теж перетворилася б на «error», і шукати її довелося б довго.', proof: 'issubclass(NameError, Exception)' },
  },
  // ---- перевірка А
  { id: 'python-15-a1', kind: 'code', title: 'Сума простоїв із API', api: list, start: `${START}def total_minutes(machine):\n    `, text: 'Напиши total_minutes(machine): вона читає URL + \'/stops\' з параметром machine і повертає суму minutes. Для верстата без простоїв це 0. Перевір код відповіді, задай timeout.',
    tests: [{ name: 'M1', call: "total_minutes('M1')", want: '20' }, { name: 'немає простоїв', call: "total_minutes('M7')", want: '0' }, { name: 'timeout задано', call: `(total_minutes('M2'), ${R}[-1].timeout is not None)`, want: '(50, True)' }],
    right: [`${START}def total_minutes(machine):\n    r = requests.get(URL + '/stops', params={'machine': machine}, timeout=30)\n    r.raise_for_status()\n    return sum(x['minutes'] for x in r.json())`], wrong: [`${START}def total_minutes(machine):\n    r = requests.get(URL + '/stops', timeout=30)\n    return sum(x['minutes'] for x in r.json())`, `${START}def total_minutes(machine):\n    r = requests.get(URL + '/stops', params={'machine': machine})\n    return sum(x['minutes'] for x in r.json())`], explain: 'sum() порожнього списку дає 0, тому окрема перевірка не потрібна.' },
  { id: 'python-15-a2', kind: 'choice', title: 'Скрипт отримав 401', text: 'Учора скрипт працював, сьогодні кожен запит повертає 401. Що перевірити першим?', options: ['Чи не закінчився токен', 'Чи не впав сервер', 'Чи правильний номер сторінки', 'Чи вистачає timeout'], explain: '401 означає, що сервер не впізнав, хто питає. Токени мають строк дії.' },
  { id: 'python-15-a3', kind: 'code', title: 'Полагодь читання сторінок', api: pages, start: `${START}def load_all():\n    rows = []\n    page = 0\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.append(items)\n        page += 1`, text: 'Функція має зібрати всі записи в один плаский список. Сторінки починаються з 1. Знайди й виправ дві помилки.',
    tests: [{ name: 'усі id', call: "[x['id'] for x in load_all()]", want: '[1, 2, 3, 4, 5]' }, { name: 'кількість', call: 'len(load_all())', want: '5' }],
    right: [`${START}def load_all():\n    rows = []\n    page = 1\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.extend(items)\n        page += 1`], wrong: [`${START}def load_all():\n    rows = []\n    page = 1\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.append(items)\n        page += 1`, `${START}def load_all():\n    rows = []\n    page = 0\n    while True:\n        r = requests.get(URL + '/stops', params={'page': page}, timeout=30)\n        items = r.json()['items']\n        if not items:\n            return rows\n        rows.extend(items)\n        page += 1`], explain: 'Сторінка 0 порожня, тому цикл закінчувався одразу. append додавав список сторінки цілком, потрібен extend.' },
  { id: 'python-15-a4', kind: 'code', title: 'Чи варто повторити', start: 'def should_retry(status, attempt, max_attempts):\n    ', text: 'Напиши should_retry(status, attempt, max_attempts). Поверни True, якщо код 429 або від 500 і спроби ще лишилися, тобто attempt менше за max_attempts. Інакше False.',
    tests: [{ name: '503, є спроби', call: 'should_retry(503, 1, 3)', want: 'True' }, { name: '429', call: 'should_retry(429, 2, 3)', want: 'True' }, { name: '404', call: 'should_retry(404, 1, 3)', want: 'False' }, { name: 'спроби скінчилися', call: 'should_retry(429, 3, 3)', want: 'False' }],
    right: ['def should_retry(status, attempt, max_attempts):\n    return (status == 429 or status >= 500) and attempt < max_attempts'], wrong: ['def should_retry(status, attempt, max_attempts):\n    return status == 429 or status >= 500 and attempt < max_attempts', 'def should_retry(status, attempt, max_attempts):\n    return status >= 400 and attempt < max_attempts'], explain: 'and виконується раніше за or, тому дужки тут потрібні: без них 429 повторювався б без кінця.' },
  { id: 'python-15-a5', kind: 'bug', title: 'Знайди небезпечний рядок', text: 'Код працює, але колега не пропустить його в репозиторій. Який рядок треба змінити?', code: "import requests\nURL = 'https://api.example.com/orders'\nheaders = {'Authorization': 'Bearer 9f3a77c1'}\nr = requests.get(URL, headers=headers, timeout=30)\nr.raise_for_status()", lines: [3], explain: 'Токен лежить просто в коді й потрапить в історію Git. Його читають зі змінної середовища.' },
  { id: 'python-15-a6', kind: 'code', title: 'Помилка або дані', api: codes, start: `${START}def load_many(ids):\n    `, text: 'Напиши load_many(ids): для кожного id читає URL + \'/machines/\' + id. Поверни кортеж із двох списків: назви name знайдених верстатів та id, для яких сервер відповів помилкою. Порядок як у ids. Задай timeout.',
    tests: [{ name: 'різні відповіді', call: "load_many(['M1', 'M9', 'M2', 'M0'])", want: "(['Press', 'Lathe'], ['M9', 'M0'])" }, { name: 'порожньо', call: 'load_many([])', want: '([], [])' }],
    right: [`${START}def load_many(ids):\n    names, failed = [], []\n    for machine_id in ids:\n        r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n        if r.ok:\n            names.append(r.json()['name'])\n        else:\n            failed.append(machine_id)\n    return names, failed`], wrong: [`${START}def load_many(ids):\n    names, failed = [], []\n    for machine_id in ids:\n        r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n        r.raise_for_status()\n        names.append(r.json()['name'])\n    return names, failed`, `${START}def load_many(ids):\n    names, failed = [], []\n    for machine_id in ids:\n        r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n        if r.status_code == 404:\n            failed.append(machine_id)\n        elif r.ok:\n            names.append(r.json()['name'])\n    return names, failed`], explain: 'Одна погана відповідь не зупиняє решту, але й не зникає: її id видно в другому списку.' },
  // ---- перевірка Б
  { id: 'python-15-b1', kind: 'code', title: 'Імена верстатів', api: codes, start: `${START}def names(ids):\n    `, text: 'Напиши names(ids): поверни словник id → name з URL + \'/machines/\' + id. Для коду 404 значення None. Інша помилка має зупинити функцію через HTTPError. Задай timeout.',
    tests: [{ name: 'є й немає', call: "names(['M1', 'M9'])", want: "{'M1': 'Press', 'M9': None}" }, { name: 'порожньо', call: 'names([])', want: '{}' }, { name: '500 зупиняє', call: "_raises(lambda: names(['M1', 'M0']), requests.HTTPError)", want: 'True' }],
    right: [`${START}def names(ids):\n    out = {}\n    for machine_id in ids:\n        r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n        if r.status_code == 404:\n            out[machine_id] = None\n            continue\n        r.raise_for_status()\n        out[machine_id] = r.json()['name']\n    return out`], wrong: [`${START}def names(ids):\n    out = {}\n    for machine_id in ids:\n        r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n        out[machine_id] = r.json().get('name') if r.ok else None\n    return out`, `${START}def names(ids):\n    out = {}\n    for machine_id in ids:\n        r = requests.get(URL + '/machines/' + machine_id, timeout=30)\n        r.raise_for_status()\n        out[machine_id] = r.json()['name']\n    return out`], explain: '404 це відповідь «такого немає», а 500 це збій. Їх обробляємо по-різному.' },
  { id: 'python-15-b2', kind: 'choice', title: 'Навіщо пауза, що росте?', text: 'Сервер відповідає 503. Чому паузу між спробами подвоюють?', options: ['Перевантажений сервер отримує час відновитися', 'Так запит стає легшим', 'requests не дозволяє однакових пауз', 'Щоб токен устиг оновитися'], explain: 'Якщо всі клієнти повторюють одразу, вони самі не дають серверу піднятися.' },
  { id: 'python-15-b3', kind: 'code', title: 'Усі записи за cursor', api: cursor, start: `${START}def count_rows():\n    `, text: 'Напиши count_rows(): вона проходить усі сторінки URL + \'/stops\' за next_cursor і повертає, скільки всього записів. Кінець, коли next_cursor це None. Задай timeout.',
    tests: [{ name: 'разом', call: 'count_rows()', want: '5' }, { name: 'три запити', call: `(${R}.clear(), count_rows(), len(${R}))[2]`, want: '3' }],
    right: [`${START}def count_rows():\n    total = 0\n    cursor = None\n    while True:\n        r = requests.get(URL + '/stops', params={'cursor': cursor}, timeout=30)\n        r.raise_for_status()\n        page = r.json()\n        total += len(page['items'])\n        cursor = page['next_cursor']\n        if cursor is None:\n            return total`], wrong: [`${START}def count_rows():\n    r = requests.get(URL + '/stops', timeout=30)\n    return len(r.json()['items'])`, `${START}def count_rows():\n    total = 0\n    cursor = None\n    while True:\n        r = requests.get(URL + '/stops', params={'cursor': cursor}, timeout=30)\n        page = r.json()\n        cursor = page['next_cursor']\n        if cursor is None:\n            return total\n        total += len(page['items'])`], explain: 'Кількість додаємо до перевірки на кінець, інакше остання сторінка не порахується.' },
  { id: 'python-15-b4', kind: 'bug', title: 'Знайди рядок із помилкою', text: 'Коли сервер не відповідає, скрипт висить годинами. Який рядок треба виправити?', code: "def load(url):\n    r = requests.get(url)\n    r.raise_for_status()\n    return r.json()", lines: [2], explain: 'Без timeout запит може чекати вічно. raise_for_status() не допоможе: до нього код не дійде.' },
  { id: 'python-15-b5', kind: 'code', title: 'Полагодь повтори', api: flaky, start: `import time\n${START}def get_json(path):\n    for attempt in range(3):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code >= 400:\n            time.sleep(1)\n            continue\n        return r.json()`, text: 'Функція повторює навіть 404, а після трьох невдач мовчки повертає None. Виправ: повторюй лише 429 і від 500, для інших помилок одразу HTTPError, а після трьох спроб RuntimeError.',
    tests: [{ name: 'вдалося з третьої', call: `(${R}.clear(), get_json('/busy'))[1]`, want: "{'ok': True}" }, { name: '404 одразу', call: `(${R}.clear(), _raises(lambda: get_json('/gone'), requests.HTTPError), len(${R}))[1:]`, want: '(True, 1)' }, { name: 'невдача помітна', call: "_raises(lambda: get_json('/down'), RuntimeError)", want: 'True' }, { name: '429 повторюється', call: `(${R}.clear(), get_json('/limit'))[1]`, want: "{'ok': True}" }],
    right: [`import time\n${START}def get_json(path):\n    for attempt in range(3):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code == 429 or r.status_code >= 500:\n            time.sleep(1)\n            continue\n        r.raise_for_status()\n        return r.json()\n    raise RuntimeError('no answer')`], wrong: [`import time\n${START}def get_json(path):\n    for attempt in range(3):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code >= 500:\n            time.sleep(1)\n            continue\n        r.raise_for_status()\n        return r.json()\n    raise RuntimeError('no answer')`, `import time\n${START}def get_json(path):\n    for attempt in range(3):\n        r = requests.get(URL + path, timeout=30)\n        if r.status_code == 429 or r.status_code >= 500:\n            time.sleep(1)\n            continue\n        r.raise_for_status()\n        return r.json()`], explain: 'None після невдачі виглядає як дані. Помилка після циклу чесно каже, що їх немає.' },
  { id: 'python-15-b6', kind: 'code', title: 'Лише нові записи', api: list, start: `${START}def new_stops(last_id):\n    `, text: 'Минулого разу завантажено записи до last_id включно. Напиши new_stops(last_id): вона читає URL + \'/stops\' і повертає лише записи з більшим id. Перевір код відповіді, задай timeout.',
    tests: [{ name: 'після третього', call: "[x['id'] for x in new_stops(3)]", want: '[4, 5]' }, { name: 'нічого нового', call: 'new_stops(5)', want: '[]' }, { name: 'перший запуск', call: 'len(new_stops(0))', want: '5' }],
    right: [`${START}def new_stops(last_id):\n    r = requests.get(URL + '/stops', timeout=30)\n    r.raise_for_status()\n    return [x for x in r.json() if x['id'] > last_id]`], wrong: [`${START}def new_stops(last_id):\n    r = requests.get(URL + '/stops', timeout=30)\n    return [x for x in r.json() if x['id'] >= last_id]`, `${START}def new_stops(last_id):\n    r = requests.get(URL + '/stops', timeout=30)\n    return r.json()[-2:]`], explain: 'last_id це закладка: вона дозволяє не вантажити все щоразу. На роботі її зберігають у таблиці після вдалого запису.' },
]

export const topic: Topic = {
  id: 'python-15', name: 'API', sub: 'Забирати дані з чужої системи й не губити їх при збоях.',
  can: ['отримати дані запитом і перевірити код відповіді', 'прочитати всі сторінки', 'повторити невдалий запит без шкоди'],
  atWork: 'Дані про замовлення, простої чи погоду часто живуть у чужій системі. Скрипт забирає їх щоночі, і зранку має бути видно, чи все прийшло.',
  lessons: [
    {
      id: 'python-15-1', title: 'Запит і відповідь', file: '15_requests.py',
      tasks: ['python-15-01', 'python-15-02', 'python-15-04', 'python-15-03', 'python-15-05', 'python-15-06', 'python-15-07'],
      theory: [
        { title: 'API віддає дані за адресою', text: 'Скрипт надсилає запит GET, сервер повертає код і текст. Найчастіше текст це JSON: списки й словники.', api: list,
          code: `import requests\n\nr = requests.get('${URL}/stops', timeout=30)\nprint(r.status_code)\nprint(r.json()[0])`, tryIt: 'Додай params={\'machine\': \'M2\'} і подивись на першу відповідь.', mistake: 'Друкувати саму відповідь r. Там лише код, дані дістає json().' },
        { title: 'Код відповіді перевіряємо першим', text: '2xx означає успіх, 4xx проблему в запиті, 5xx проблему на сервері. raise_for_status() перетворює 4xx і 5xx на помилку Python.', api: codes,
          code: `import requests\n\nfor name in ['M1', 'M9']:\n    r = requests.get('${URL}/machines/' + name, timeout=30)\n    print(name, r.status_code, r.ok)\n    if r.ok:\n        print(r.json()['name'])`, tryIt: 'Заміни if r.ok на r.raise_for_status() і прочитай помилку для M9.', mistake: 'Читати json() без перевірки. Для помилки там зовсім інші поля.' },
        { title: 'POST надсилає дані', text: 'GET читає, POST створює. Словник передаємо в json, сервер відповідає кодом 201 і новим id.', api: save,
          code: `import requests\n\nstop = {'machine': 'M3', 'minutes': 15}\nr = requests.post('${URL}/stops', json=stop, timeout=30)\nprint(r.status_code, r.json())`, tryIt: 'Прибери machine зі словника й подивись на код відповіді.', mistake: 'Повторити POST після обриву зв’язку. Запис міг уже створитися.' },
      ],
    },
    {
      id: 'python-15-2', title: 'Багато сторінок', file: '15_pages.py',
      tasks: ['python-15-08', 'python-15-09', 'python-15-11', 'python-15-10', 'python-15-13', 'python-15-12'],
      theory: [
        { title: 'Великий список приходить частинами', text: 'Сервер віддає сторінку, скрипт просить наступну. Скільки їх буде, наперед невідомо, тому кінець визначає відповідь.', api: pages,
          code: `import requests\n\npage = 1\nwhile True:\n    r = requests.get('${URL}/stops', params={'page': page}, timeout=30)\n    items = r.json()['items']\n    print(page, len(items))\n    if not items:\n        break\n    page += 1`, tryIt: 'Почни з page = 3 і порахуй запити.', mistake: 'Прочитати лише першу сторінку. Помилки не буде, просто бракуватиме даних.' },
        { title: 'Cursor каже, звідки читати далі', text: 'Разом із записами приходить позначка next_cursor. Її повертають у наступному запиті. Коли вона None, сторінки скінчилися.', api: cursor,
          code: `import requests\n\nr = requests.get('${URL}/stops', timeout=30)\npage = r.json()\nprint(len(page['items']), page['next_cursor'])\nr = requests.get('${URL}/stops', params={'cursor': page['next_cursor']}, timeout=30)\nprint(r.json()['next_cursor'])`, tryIt: 'Зроби третій запит з останнім cursor.', mistake: 'Вийти з циклу раніше, ніж додано записи останньої сторінки.' },
      ],
    },
    {
      id: 'python-15-3', title: 'Збої, повтори, токен', file: '15_retry.py',
      tasks: ['python-15-14', 'python-15-16', 'python-15-15', 'python-15-17', 'python-15-18'],
      theory: [
        { title: 'Повторюємо лише тимчасове', text: 'Коди 429 і 5xx можуть минути самі. Робимо кілька спроб із паузою, яка росте, і зупиняємося з помилкою.', api: flaky,
          code: `import requests, time\n\nfor attempt in range(3):\n    r = requests.get('${URL}/busy', timeout=30)\n    print('спроба', attempt + 1, r.status_code)\n    if r.ok:\n        break\n    time.sleep(2 ** attempt)`, tryIt: 'Заміни /busy на /down і подивись, чим закінчиться цикл.', mistake: 'Нескінченні повтори. Скрипт висить, а сервер отримує ще більше запитів.' },
        { title: 'Токен живе поза кодом', text: 'Сервер упізнає скрипт за токеном у заголовку. Значення читаємо зі змінної середовища, у Git воно не потрапляє.', api: secret,
          code: `import os, requests\n\nos.environ['API_TOKEN'] = 'test-123'  # лише для прикладу\nheaders = {'Authorization': f"Bearer {os.environ['API_TOKEN']}"}\nr = requests.get('${URL}/orders', headers=headers, timeout=30)\nprint(r.status_code, r.json())`, tryIt: 'Зміни токен на інший і подивись на код.', mistake: 'Вписати токен у код «на хвилинку». Він лишиться в історії Git.' },
        { title: 'Мережа може зникнути зовсім', text: 'Тоді відповіді немає, і requests піднімає помилку. Timeout і ConnectionError це різновиди RequestException.', api: slow,
          code: `import requests\n\nfor path in ['/fast', '/slow', '/off']:\n    try:\n        r = requests.get('${URL}' + path, timeout=5)\n        print(path, r.status_code)\n    except requests.RequestException as e:\n        print(path, type(e).__name__)`, tryIt: 'Додай /gone. Чому помилки немає?', mistake: 'Ловити все через except без назви й нічого не записати в журнал.' },
      ],
    },
  ],
  checks: [
    ['python-15-a1', 'python-15-a2', 'python-15-a3', 'python-15-a4', 'python-15-a5', 'python-15-a6'],
    ['python-15-b1', 'python-15-b2', 'python-15-b3', 'python-15-b4', 'python-15-b5', 'python-15-b6'],
  ],
  weak: { 'python-15-a1': 1, 'python-15-a2': 3, 'python-15-a3': 2, 'python-15-a4': 3, 'python-15-a5': 3, 'python-15-a6': 1, 'python-15-b1': 1, 'python-15-b2': 3, 'python-15-b3': 2, 'python-15-b4': 1, 'python-15-b5': 3, 'python-15-b6': 1 },
}
