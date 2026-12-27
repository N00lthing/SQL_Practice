import type { Task, Topic } from './types'

// готові частини коду, які учень бачить у start
const LOG = `import logging

logging.basicConfig(level=logging.INFO, format='%(levelname)s %(message)s')
logger = logging.getLogger(__name__)
`
const CLEAN_NAME = `def clean_name(text):
    return text.strip().lower()
`
const AVERAGE_TEST = `
def test_average():
    assert average([10, 20]) == 15
    assert average([]) is None

test_average()
print('Тести пройдено')`
const RUNNER = `def test_sum():
    assert sum([40, 2]) == 42

def test_empty():
    assert len([]) == 1

def test_crash():
    assert 10 / 0 == 0
`
const TO_HOURS = `def to_hours(minutes):
    if minutes < 0:
        raise ValueError('хвилини менші за нуль')
    return round(minutes / 60, 2)
`
const IS_LONG = `def is_long(minutes):
    return minutes is not None and minutes >= 30
`
const UNIQUE_TEST = `
def test_unique_ids():
    assert unique_ids(['M3', 'M1', 'M3']) == ['M3', 'M1']
    assert unique_ids(['M2', None]) == ['M2']
    assert unique_ids([]) == []

test_unique_ids()
print('Тести пройдено')`

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'python-12-01', kind: 'code', title: 'Число або None',
    text: 'Лічильник інколи надсилає текст замість числа. Напиши функцію to_int(raw): вона повертає текст raw, перетворений на ціле число через int(). Якщо int() дає ValueError, функція повертає None.',
    tests: [
      { name: 'звичайне число', call: "to_int('120')", want: '120' },
      { name: 'літера замість нуля', call: "to_int('12o')", want: 'None' },
      { name: 'пробіли й мінус', call: "to_int(' -3 ')", want: '-3' },
      { name: 'порожній текст', call: "to_int('')", want: 'None' },
    ],
    right: [`def to_int(raw):
    try:
        return int(raw)
    except ValueError:
        return None`, `def to_int(raw):
    value = None
    try:
        value = int(raw)
    except ValueError:
        pass
    return value`],
    wrong: [`def to_int(raw):
    return int(raw)`, `def to_int(raw):
    if raw.isdigit():
        return int(raw)
    return None`, `def to_int(raw):
    try:
        return int(raw)
    except ValueError:
        return 0`],
    hints: ['Рядок, який може впасти, стоїть у блоці try.', 'Після try потрібен блок except ValueError:, а в ньому повернення None.'],
    explain: 'int() сам знає, який текст є числом. Простіше спробувати й обробити ValueError, ніж описувати всі правильні записи.',
    then: {
      kind: 'change', title: 'Порожнє значення', text: 'Тепер raw буває None. Функція має повернути None і в цьому випадку. Решта працює, як раніше.',
      tests: [
        { name: 'звичайне число', call: "to_int('120')", want: '120' },
        { name: 'None на вході', call: 'to_int(None)', want: 'None' },
        { name: 'не число', call: "to_int('12o')", want: 'None' },
      ],
      explain: 'int(None) дає TypeError, а не ValueError. Кілька видів помилок записують у дужках через кому.',
      right: [`def to_int(raw):
    try:
        return int(raw)
    except (ValueError, TypeError):
        return None`, `def to_int(raw):
    if raw is None:
        return None
    try:
        return int(raw)
    except ValueError:
        return None`],
      wrong: [`def to_int(raw):
    try:
        return int(raw)
    except TypeError:
        return None`],
    },
  },
  {
    id: 'python-12-02', kind: 'code', title: 'Частка браку без зупинки',
    text: 'Напиши функцію rate(bad, total): вона повертає bad / total * 100, округлене до 1 знака. Якщо total дорівнює 0, функція повертає 0.0.',
    tests: [
      { name: 'звичайна зміна', call: 'rate(6, 120)', want: '5.0' },
      { name: 'деталей не було', call: 'rate(0, 0)', want: '0.0' },
      { name: 'округлення', call: 'rate(1, 3)', want: '33.3' },
    ],
    right: [`def rate(bad, total):
    try:
        return round(bad / total * 100, 1)
    except ZeroDivisionError:
        return 0.0`, `def rate(bad, total):
    if total == 0:
        return 0.0
    return round(bad / total * 100, 1)`],
    wrong: [`def rate(bad, total):
    return round(bad / total * 100, 1)`, `def rate(bad, total):
    try:
        return round(bad / total, 1)
    except ZeroDivisionError:
        return 0.0`, `def rate(bad, total):
    try:
        return round(bad / total * 100, 1)
    except ValueError:
        return 0.0`],
    hints: ['Подивись, яку помилку дає ділення на нуль.', 'Обчислення постав у try, а except має ловити ZeroDivisionError.'],
    explain: 'except спрацьовує лише для названого виду помилки. Тут підійде і звичайна умова if: обидва способи читаються легко.',
    then: {
      kind: 'line', quote: 'except ZeroDivisionError', ask: 'Що буде з цим кодом, якщо total дорівнює None?',
      options: ['TypeError зупинить код', 'Функція поверне 0.0', 'Функція поверне None'],
      explain: 'Ділення на None це TypeError. Блок except ZeroDivisionError такої помилки не ловить, тому вона йде далі.',
      proof: '_raises(lambda: 6 / None, TypeError) and not issubclass(TypeError, ZeroDivisionError)',
    },
  },
  {
    id: 'python-12-03', kind: 'code', title: 'Перевірка з підсумком',
    start: `def check(raw):
    qty = int(raw)
    print('Деталей:', qty)

check('120')
check('12o')`,
    text: 'Доповни функцію check(raw). Якщо raw перетворюється на число, вона виводить «Деталей:» і число. Якщо ні, виводить «Не число:» і raw. Рядок «Перевірку закінчено» виводиться щоразу останнім. Обидва виклики залиш.',
    stdout: 'Деталей: 120\nПеревірку закінчено\nНе число: 12o\nПеревірку закінчено',
    tests: [{ name: 'інше число', call: "_out(lambda: check('0'))", want: "'Деталей: 0\\nПеревірку закінчено'" }],
    right: [`def check(raw):
    try:
        qty = int(raw)
    except ValueError:
        print('Не число:', raw)
    else:
        print('Деталей:', qty)
    finally:
        print('Перевірку закінчено')

check('120')
check('12o')`, `def check(raw):
    try:
        print('Деталей:', int(raw))
    except ValueError:
        print('Не число:', raw)
    print('Перевірку закінчено')

check('120')
check('12o')`],
    wrong: [`def check(raw):
    try:
        qty = int(raw)
    except ValueError:
        print('Не число:', raw)
    else:
        print('Деталей:', qty)
        print('Перевірку закінчено')

check('120')
check('12o')`, `def check(raw):
    try:
        qty = int(raw)
    except ValueError:
        print('Не число:', raw)
    finally:
        print('Деталей:', qty)
        print('Перевірку закінчено')

check('120')
check('12o')`],
    hints: ['Для кожного випадку є свій блок: except, else і finally.', 'У try лиши тільки перетворення. Вивід числа належить до else, а останній рядок до finally.'],
    explain: 'else виконується, коли помилки не було, finally у будь-якому разі. У try лишається тільки рядок, який може впасти.',
    then: {
      kind: 'line', quote: 'finally:', ask: 'Чи виконається finally, якщо в except написати return?',
      options: ['Так, перед виходом із функції', 'Ні, return одразу завершує функцію', 'Так, але лише якщо помилки не було'],
      explain: 'finally виконується за будь-якого виходу з try: після return, після помилки й без неї. Тому там закривають файли та з’єднання.',
      proof: `_out(lambda: exec("def f():\\n    try:\\n        int('x')\\n    except ValueError:\\n        return 0\\n    finally:\\n        print('кінець')\\nf()")) == 'кінець'`,
    },
  },
  {
    id: 'python-12-04', kind: 'code', title: 'Помилка, яку сховали',
    start: `def load_count(path):
    try:
        with open(path, encoding='utf-8') as f:
            return int(f.read())
    except Exception:
        return 0

print(load_count('count.txt'))
print(load_count('bad.txt'))`,
    files: { 'count.txt': '340\n', 'bad.txt': '34O\n' },
    text: 'У файлі лежить кількість деталей. Якщо файлу немає, load_count(path) має повернути 0. Якщо у файлі не число, помилка ValueError має зупинити код. Зараз функція повертає 0 в обох випадках. Виправ її. Останній рядок із bad.txt прибери, щоб код дійшов до кінця.',
    tests: [
      { name: 'звичайний файл', call: "load_count('count.txt')", want: '340' },
      { name: 'файлу немає', call: "load_count('missing.txt')", want: '0' },
      { name: 'у файлі не число', call: "_raises(lambda: load_count('bad.txt'), ValueError)", want: 'True' },
    ],
    right: [`def load_count(path):
    try:
        with open(path, encoding='utf-8') as f:
            return int(f.read())
    except FileNotFoundError:
        return 0

print(load_count('count.txt'))`],
    wrong: [`def load_count(path):
    try:
        with open(path, encoding='utf-8') as f:
            return int(f.read())
    except (FileNotFoundError, ValueError):
        return 0

print(load_count('count.txt'))`, `def load_count(path):
    with open(path, encoding='utf-8') as f:
        return int(f.read())

print(load_count('count.txt'))`],
    hints: ['Exception охоплює майже всі помилки. Назви лише ту, яку справді очікуєш.', 'Відсутній файл дає FileNotFoundError.'],
    explain: 'Нуль замість зіпсованого файлу виглядає як справжні дані. Лови лише ту помилку, для якої маєш правильну відповідь.',
    then: {
      kind: 'change', title: 'Два різні випадки', text: 'Тепер код не має зупинятися. Якщо файлу немає, поверни 0. Якщо у файлі не число, поверни None.',
      tests: [
        { name: 'звичайний файл', call: "load_count('count.txt')", want: '340' },
        { name: 'файлу немає', call: "load_count('missing.txt')", want: '0' },
        { name: 'у файлі не число', call: "load_count('bad.txt')", want: 'None' },
      ],
      explain: 'Після одного try може бути кілька except, кожен зі своєю відповіддю. Так причини не змішуються.',
      right: [`def load_count(path):
    try:
        with open(path, encoding='utf-8') as f:
            return int(f.read())
    except FileNotFoundError:
        return 0
    except ValueError:
        return None`],
      wrong: [`def load_count(path):
    try:
        with open(path, encoding='utf-8') as f:
            return int(f.read())
    except (FileNotFoundError, ValueError):
        return None`],
    },
  },
  // ---- заняття 2
  {
    id: 'python-12-05', kind: 'code', title: 'Температура в межах',
    text: 'Напиши функцію check_temp(value). Якщо value від -40 до 150 включно, вона повертає value. Інакше піднімає ValueError із будь-яким зрозумілим текстом.',
    tests: [
      { name: 'звичайна температура', call: 'check_temp(71.5)', want: '71.5' },
      { name: 'межі дозволено', call: '[check_temp(-40), check_temp(150)]', want: '[-40, 150]' },
      { name: 'зависока', call: '_raises(lambda: check_temp(900), ValueError)', want: 'True' },
      { name: 'занизька', call: '_raises(lambda: check_temp(-41), ValueError)', want: 'True' },
    ],
    right: [`def check_temp(value):
    if not -40 <= value <= 150:
        raise ValueError(f'температура поза межами: {value}')
    return value`, `def check_temp(value):
    if value < -40 or value > 150:
        raise ValueError('температура поза межами')
    return value`],
    wrong: [`def check_temp(value):
    if not -40 <= value <= 150:
        return ValueError(f'температура поза межами: {value}')
    return value`, `def check_temp(value):
    if not -40 < value < 150:
        raise ValueError(f'температура поза межами: {value}')
    return value`, `def check_temp(value):
    if not -40 <= value <= 150:
        print('температура поза межами')
    return value`],
    hints: ['Спершу перевір погане значення, а добре поверни в кінці.', 'Помилку піднімає raise, після нього вид помилки з текстом у дужках.'],
    explain: 'raise зупиняє функцію й передає помилку тому, хто її викликав. У тексті корисно показати саме значення.',
    then: {
      kind: 'line', quote: 'raise ValueError', ask: 'Що буде, якщо замінити тут raise на return?',
      options: ['Функція поверне об’єкт помилки, і код піде далі', 'Нічого не зміниться', 'Python покаже SyntaxError'],
      explain: 'Без raise помилка це звичайне значення. Код, який викликав функцію, прийме його за температуру.',
      proof: "isinstance((lambda: ValueError('поза межами'))(), ValueError)",
    },
  },
  {
    id: 'python-12-06', kind: 'code', title: 'Погані рядки окремо',
    text: 'Напиши функцію parse_counts(rows), де rows це список текстів. Вона повертає два списки: числа int з правильних рядків і тексти, які не вдалося перетворити. Порядок в обох такий, як у rows.',
    tests: [
      { name: 'один поганий рядок', call: "parse_counts(['120', '12o', '95'])", want: "([120, 95], ['12o'])" },
      { name: 'порожній список', call: 'parse_counts([])', want: '([], [])' },
      { name: 'усі погані', call: "parse_counts(['', 'x'])", want: "([], ['', 'x'])" },
    ],
    right: [`def parse_counts(rows):
    good, bad = [], []
    for raw in rows:
        try:
            good.append(int(raw))
        except ValueError:
            bad.append(raw)
    return good, bad`],
    wrong: [`def parse_counts(rows):
    good, bad = [], []
    try:
        for raw in rows:
            good.append(int(raw))
    except ValueError:
        bad.append(raw)
    return good, bad`, `def parse_counts(rows):
    good, bad = [], []
    for raw in rows:
        try:
            good.append(int(raw))
        except ValueError:
            pass
    return good, bad`],
    hints: ['Один поганий рядок не має зупиняти решту. Подумай, що стоїть зовні: цикл чи try.', 'Цикл зовні, try усередині. У except додай текст до другого списку.'],
    explain: 'try всередині циклу стосується одного рядка. Поганий рядок збережено, тож його можна переглянути й виправити.',
    then: {
      kind: 'change', title: 'З номером рядка', text: 'У списку поганих рядків замість тексту має бути пара: номер рядка від 1 і сам текст.',
      tests: [
        { name: 'один поганий рядок', call: "parse_counts(['120', '12o', '95'])", want: "([120, 95], [(2, '12o')])" },
        { name: 'порожній список', call: 'parse_counts([])', want: '([], [])' },
        { name: 'два погані', call: "parse_counts(['x', '7', 'y'])", want: "([7], [(1, 'x'), (3, 'y')])" },
      ],
      explain: 'За номером рядок легко знайти у вихідному файлі.',
      right: [`def parse_counts(rows):
    good, bad = [], []
    for n, raw in enumerate(rows, start=1):
        try:
            good.append(int(raw))
        except ValueError:
            bad.append((n, raw))
    return good, bad`],
      wrong: [`def parse_counts(rows):
    good, bad = [], []
    for n, raw in enumerate(rows):
        try:
            good.append(int(raw))
        except ValueError:
            bad.append((n, raw))
    return good, bad`],
    },
  },
  {
    id: 'python-12-07', kind: 'code', title: 'Власна помилка для рядка',
    text: 'Створи власну помилку BadRow на основі ValueError. Напиши функцію parse_row(row), де row це словник із ключами id і qty. Якщо ключа id немає або id порожній, підніми BadRow. Якщо текст qty не перетворюється на int, теж підніми BadRow. Інакше поверни словник із тим самим id і qty як числом.',
    tests: [
      { name: 'правильний рядок', call: "parse_row({'id': 'M1', 'qty': '12'})", want: "{'id': 'M1', 'qty': 12}" },
      { name: 'порожній id', call: "_raises(lambda: parse_row({'id': '', 'qty': '12'}), BadRow)", want: 'True' },
      { name: 'немає id', call: "_raises(lambda: parse_row({'qty': '12'}), BadRow)", want: 'True' },
      { name: 'qty не число', call: "_raises(lambda: parse_row({'id': 'M1', 'qty': '1x'}), BadRow)", want: 'True' },
      { name: 'основа ValueError', call: 'issubclass(BadRow, ValueError)', want: 'True' },
    ],
    right: [`class BadRow(ValueError):
    pass

def parse_row(row):
    if not row.get('id'):
        raise BadRow('немає id')
    try:
        qty = int(row['qty'])
    except ValueError as exc:
        raise BadRow(f'qty не число: {exc}')
    return {'id': row['id'], 'qty': qty}`],
    wrong: [`class BadRow(ValueError):
    pass

def parse_row(row):
    if not row.get('id'):
        raise BadRow('немає id')
    return {'id': row['id'], 'qty': int(row['qty'])}`, `class BadRow(ValueError):
    pass

def parse_row(row):
    if row['id'] == '':
        raise BadRow('немає id')
    try:
        qty = int(row['qty'])
    except ValueError:
        raise BadRow('qty не число')
    return {'id': row['id'], 'qty': qty}`],
    hints: ['Власна помилка це два рядки: class із назвою основи в дужках і pass.', 'id безпечно читає row.get(). Для qty злови ValueError і в except підніми BadRow.'],
    explain: 'Одна назва помилки збирає всі причини поганого рядка. Код, який завантажує дані, ловить BadRow і не плутає його з іншими збоями.',
    then: {
      kind: 'line', quote: 'class BadRow(ValueError)', ask: 'Чи зловить except ValueError помилку BadRow?',
      options: ['Так, BadRow є різновидом ValueError', 'Ні, потрібен саме except BadRow', 'Так, але лише без тексту помилки'],
      explain: 'except ловить названу помилку й усі, що створені на її основі. Тому старий код із except ValueError працюватиме далі.',
      proof: "_raises(lambda: (_ for _ in ()).throw(type('BadRow', (ValueError,), {})('немає id')), ValueError)",
    },
  },
  {
    id: 'python-12-08', kind: 'code', title: 'Журнал завантаження',
    start: `${LOG}
def load(rows):
    total = 0
    for raw in rows:
        total += int(raw)
    return total

print(load(['120', '12o', '95']))`,
    text: 'Доповни load(rows). Рядок, який не є цілим числом, пропускай і пиши WARNING «Пропущено: » з його текстом. Після циклу пиши INFO «Рядків: 2 з 3»: скільки додано і скільки було всього. Функція й далі повертає суму. Налаштування logging не змінюй.',
    stdout: 'WARNING Пропущено: 12o\nINFO Рядків: 2 з 3\n215',
    tests: [
      { name: 'інші дані', call: "load(['5', 'x', '7'])", want: '12' },
      { name: 'порожній список', call: 'load([])', want: '0' },
    ],
    right: [`${LOG}
def load(rows):
    total = 0
    count = 0
    for raw in rows:
        try:
            total += int(raw)
            count += 1
        except ValueError:
            logger.warning('Пропущено: %s', raw)
    logger.info('Рядків: %s з %s', count, len(rows))
    return total

print(load(['120', '12o', '95']))`, `${LOG}
def load(rows):
    good = []
    for raw in rows:
        try:
            good.append(int(raw))
        except ValueError:
            logger.warning(f'Пропущено: {raw}')
    logger.info(f'Рядків: {len(good)} з {len(rows)}')
    return sum(good)

print(load(['120', '12o', '95']))`],
    wrong: [`${LOG}
def load(rows):
    total = 0
    count = 0
    for raw in rows:
        try:
            total += int(raw)
            count += 1
        except ValueError:
            logger.info('Пропущено: %s', raw)
    logger.info('Рядків: %s з %s', count, len(rows))
    return total

print(load(['120', '12o', '95']))`, `${LOG}
def load(rows):
    total = 0
    count = 0
    for raw in rows:
        try:
            count += 1
            total += int(raw)
        except ValueError:
            logger.warning('Пропущено: %s', raw)
    logger.info('Рядків: %s з %s', count, len(rows))
    return total

print(load(['120', '12o', '95']))`],
    hints: ['Для кожного рівня є своя функція: logger.warning() і logger.info().', 'try постав усередині циклу. Лічильник збільшуй після вдалого int().'],
    explain: 'Рівень показує вагу події: пропущений рядок це попередження, підсумок це звичайна інформація. За кількістю видно, чи все завантажено.',
    then: {
      kind: 'change', title: 'Лише попередження', text: 'Журнал задовгий. Зміни налаштування так, щоб INFO не виводилося, а WARNING лишилося. Виклики logger не чіпай.',
      stdout: 'WARNING Пропущено: 12o\n215',
      explain: 'level задає найнижчий рівень, який потрапляє в журнал. Код функції для цього міняти не треба.',
      right: [`${LOG.replace('logging.INFO', 'logging.WARNING')}
def load(rows):
    total = 0
    count = 0
    for raw in rows:
        try:
            total += int(raw)
            count += 1
        except ValueError:
            logger.warning('Пропущено: %s', raw)
    logger.info('Рядків: %s з %s', count, len(rows))
    return total

print(load(['120', '12o', '95']))`],
      wrong: [`${LOG.replace('logging.INFO', 'logging.ERROR')}
def load(rows):
    total = 0
    count = 0
    for raw in rows:
        try:
            total += int(raw)
            count += 1
        except ValueError:
            logger.warning('Пропущено: %s', raw)
    logger.info('Рядків: %s з %s', count, len(rows))
    return total

print(load(['120', '12o', '95']))`],
    },
  },
  // ---- заняття 3
  {
    id: 'python-12-09', kind: 'code', title: 'Перший тест', start: CLEAN_NAME,
    text: "Функція clean_name(text) уже працює, її не змінюй. Напиши для неї тест test_clean_name() з двома assert: ' M1 ' перетворюється на 'm1', а порожній текст '' лишається ''. Ми підставимо зіпсовані версії clean_name, і тест має їх помітити.",
    tests: [
      { name: 'правильна функція проходить', call: 'test_clean_name()', want: 'None' },
      { name: 'помічає зайві пробіли', call: '(globals().update(clean_name=lambda text: text.lower()), _raises(test_clean_name, AssertionError))[1]', want: 'True' },
      { name: 'помічає великі літери', call: '(globals().update(clean_name=lambda text: text.strip()), _raises(test_clean_name, AssertionError))[1]', want: 'True' },
      { name: 'помічає None замість порожнього', call: '(globals().update(clean_name=lambda text: text.strip().lower() or None), _raises(test_clean_name, AssertionError))[1]', want: 'True' },
    ],
    right: [`${CLEAN_NAME}
def test_clean_name():
    assert clean_name(' M1 ') == 'm1'
    assert clean_name('') == ''`],
    wrong: [`${CLEAN_NAME}
def test_clean_name():
    clean_name(' M1 ') == 'm1'
    clean_name('') == ''`, `${CLEAN_NAME}
def test_clean_name():
    assert clean_name(' M1 ')
    assert clean_name('') == ''`, `${CLEAN_NAME}
def test_clean_name():
    assert clean_name(' M1 ') == 'm1'`],
    hints: ['Тест це функція без параметрів. Усередині вона викликає clean_name().', 'Після assert стоїть порівняння: виклик функції == очікуваний результат.'],
    explain: 'assert мовчить, коли порівняння правдиве, і дає AssertionError, коли ні. Порівняння без assert нічого не перевіряє.',
    then: {
      kind: 'change', title: 'Пробіл усередині', text: "Додай до тесту третій assert: ' Press A ' перетворюється на 'press a', тобто пробіл усередині лишається.",
      tests: [
        { name: 'правильна функція проходить', call: 'test_clean_name()', want: 'None' },
        { name: 'помічає зниклий пробіл', call: "(globals().update(clean_name=lambda text: text.replace(' ', '').lower()), _raises(test_clean_name, AssertionError))[1]", want: 'True' },
        { name: 'помічає великі літери', call: '(globals().update(clean_name=lambda text: text.strip()), _raises(test_clean_name, AssertionError))[1]', want: 'True' },
      ],
      explain: 'Попередній тест не відрізнив би strip() від replace(). Новий випадок закриває цю прогалину.',
      right: [`${CLEAN_NAME}
def test_clean_name():
    assert clean_name(' M1 ') == 'm1'
    assert clean_name('') == ''
    assert clean_name(' Press A ') == 'press a'`],
      wrong: [`${CLEAN_NAME}
def test_clean_name():
    assert clean_name(' M1 ') == 'm1'
    assert clean_name('') == ''
    assert clean_name(' Press ') == 'press'`],
    },
  },
  {
    id: 'python-12-10', kind: 'code', title: 'Тест знайшов помилку',
    start: `def average(values):
    return sum(values) / len(values)
${AVERAGE_TEST}`,
    text: 'Запусти код: тест зупиняється. Виправ функцію average(values) так, щоб для порожнього списку вона повертала None. Тест не змінюй.',
    tests: [
      { name: 'середнє двох чисел', call: 'average([10, 20])', want: '15' },
      { name: 'порожній список', call: 'average([])', want: 'None' },
      { name: 'самі нулі', call: 'average([0, 0])', want: '0' },
    ],
    right: [`def average(values):
    if not values:
        return None
    return sum(values) / len(values)
${AVERAGE_TEST}`, `def average(values):
    try:
        return sum(values) / len(values)
    except ZeroDivisionError:
        return None
${AVERAGE_TEST}`],
    wrong: [`def average(values):
    if not values:
        return 0
    return sum(values) / len(values)
${AVERAGE_TEST}`, `def average(values):
    if not sum(values):
        return None
    return sum(values) / len(values)
${AVERAGE_TEST}`, `def average(values):
    return sum(values) / len(values)

def test_average():
    assert average([10, 20]) == 15

test_average()
print('Тести пройдено')`],
    hints: ['Подивись, чому дорівнює len() порожнього списку.', 'На початку функції перевір, чи список порожній, і поверни None.'],
    explain: 'Тест показав крайній випадок, про який легко забути. Виправляють функцію, бо очікування в тесті правильне.',
    then: {
      kind: 'line', quote: 'is None', ask: 'Чому тут is None, а не assert not average([])?',
      options: ['Умова з not пропустила б і результат 0', 'not не працює з None', 'Різниці немає, це справа смаку'],
      explain: '0 і None обидва хибні в умові. Середнє 0 і «немає даних» означають різне, тому тест має їх розрізняти.',
      proof: '(not 0) == (not None) == True and 0 != None',
    },
  },
  {
    id: 'python-12-11', kind: 'code', title: 'Перевірка, яку не вимкнути',
    start: `def load_batch(rows):
    assert rows, 'немає рядків'
    return len(rows)`,
    text: 'Функція load_batch(rows) приймає список словників із ключем id і повертає їхню кількість. assert можна вимкнути, тому заміни його. Якщо список порожній, підніми ValueError. Якщо якийсь id повторюється, теж підніми ValueError.',
    tests: [
      { name: 'два рядки', call: "load_batch([{'id': 1}, {'id': 2}])", want: '2' },
      { name: 'порожній список', call: '_raises(lambda: load_batch([]), ValueError)', want: 'True' },
      { name: 'повтор id', call: "_raises(lambda: load_batch([{'id': 1}, {'id': 2}, {'id': 1}]), ValueError)", want: 'True' },
    ],
    right: [`def load_batch(rows):
    if not rows:
        raise ValueError('немає рядків')
    ids = {row['id'] for row in rows}
    if len(ids) < len(rows):
        raise ValueError('id повторюється')
    return len(rows)`, `def load_batch(rows):
    if not rows:
        raise ValueError('немає рядків')
    seen = set()
    for row in rows:
        if row['id'] in seen:
            raise ValueError('id повторюється')
        seen.add(row['id'])
    return len(rows)`],
    wrong: [`def load_batch(rows):
    assert rows, 'немає рядків'
    ids = {row['id'] for row in rows}
    assert len(ids) == len(rows), 'id повторюється'
    return len(rows)`, `def load_batch(rows):
    if not rows:
        raise ValueError('немає рядків')
    return len(rows)`],
    hints: ['Кожна перевірка це if і raise всередині.', 'Збери всі id у множину (set) і порівняй її розмір із кількістю рядків.'],
    explain: 'Дані перевіряють через if і raise: такий код працює завжди. assert лишають для тестів і власних припущень.',
    then: {
      kind: 'change', title: 'Рядок без id', text: 'Додай ще одну перевірку: якщо в якогось рядка id дорівнює None, підніми ValueError.',
      tests: [
        { name: 'два рядки', call: "load_batch([{'id': 1}, {'id': 2}])", want: '2' },
        { name: 'id дорівнює None', call: "_raises(lambda: load_batch([{'id': 1}, {'id': None}]), ValueError)", want: 'True' },
        { name: 'id дорівнює 0', call: "load_batch([{'id': 0}, {'id': 1}])", want: '2' },
        { name: 'повтор id', call: "_raises(lambda: load_batch([{'id': 1}, {'id': 1}]), ValueError)", want: 'True' },
      ],
      explain: 'Перевіряти треба саме None. Умова not id відкинула б і правильний id 0.',
      right: [`def load_batch(rows):
    if not rows:
        raise ValueError('немає рядків')
    ids = {row['id'] for row in rows}
    if None in ids:
        raise ValueError('рядок без id')
    if len(ids) < len(rows):
        raise ValueError('id повторюється')
    return len(rows)`],
      wrong: [`def load_batch(rows):
    if not rows:
        raise ValueError('немає рядків')
    ids = {row['id'] for row in rows}
    if not all(ids):
        raise ValueError('рядок без id')
    if len(ids) < len(rows):
        raise ValueError('id повторюється')
    return len(rows)`],
    },
  },
  {
    id: 'python-12-12', kind: 'code', title: 'Запусти всі тести', start: RUNNER,
    text: "pytest запускає всі тести й показує, які не пройшли. Зроби просту версію: run_tests(tests) приймає список функцій, викликає кожну й повертає словник. passed це кількість тестів без помилок, failed це список назв тих, що зупинилися з будь-якою помилкою. Назву функції test дає test.__name__. Три готові тести не змінюй.",
    tests: [
      { name: 'один пройшов, один ні', call: 'run_tests([test_sum, test_empty])', want: "{'passed': 1, 'failed': ['test_empty']}" },
      { name: 'інша помилка теж провал', call: 'run_tests([test_crash, test_sum])', want: "{'passed': 1, 'failed': ['test_crash']}" },
      { name: 'немає тестів', call: 'run_tests([])', want: "{'passed': 0, 'failed': []}" },
    ],
    right: [`${RUNNER}
def run_tests(tests):
    passed, failed = 0, []
    for test in tests:
        try:
            test()
        except Exception:
            failed.append(test.__name__)
        else:
            passed += 1
    return {'passed': passed, 'failed': failed}`, `${RUNNER}
def run_tests(tests):
    failed = []
    for test in tests:
        try:
            test()
        except Exception:
            failed.append(test.__name__)
    return {'passed': len(tests) - len(failed), 'failed': failed}`],
    wrong: [`${RUNNER}
def run_tests(tests):
    passed, failed = 0, []
    for test in tests:
        try:
            test()
            passed += 1
        except AssertionError:
            failed.append(test.__name__)
    return {'passed': passed, 'failed': failed}`, `${RUNNER}
def run_tests(tests):
    passed, failed = 0, []
    for test in tests:
        try:
            test
            passed += 1
        except Exception:
            failed.append(test.__name__)
    return {'passed': passed, 'failed': failed}`],
    hints: ['Функцію зі списку можна викликати, як звичайну: test().', 'try усередині циклу. У except додай test.__name__ до списку, а вдалий виклик порахуй.'],
    explain: 'Один невдалий тест не заважає іншим. Тут широкий except Exception доречний: помилка не зникає, її видно у звіті.',
    then: {
      kind: 'line', quote: 'except Exception', ask: 'Що буде з test_crash, якщо ловити лише AssertionError?',
      options: ['Ділення на нуль зупинить увесь запуск', 'Тест потрапить до failed', 'Тест порахується як пройдений'],
      explain: 'ZeroDivisionError не є різновидом AssertionError, тому помилка вийде за межі циклу. Наступні тести не запустяться.',
      proof: '_raises(lambda: 10 / 0, ZeroDivisionError) and not issubclass(ZeroDivisionError, AssertionError)',
    },
  },
  // ---- перевірка А
  { id: 'python-12-a1', kind: 'code', title: 'Показ із комою', text: "Датчик пише дробові числа з комою. Напиши функцію to_float(raw): вона замінює кому на крапку й повертає число float. Якщо текст не є числом, повертає None.",
    tests: [
      { name: 'число з комою', call: "to_float('71,5')", want: '71.5' },
      { name: 'число з крапкою', call: "to_float('0.3')", want: '0.3' },
      { name: 'не число', call: "to_float('n/a')", want: 'None' },
      { name: 'порожній текст', call: "to_float('')", want: 'None' },
    ],
    right: [`def to_float(raw):
    try:
        return float(raw.replace(',', '.'))
    except ValueError:
        return None`],
    wrong: [`def to_float(raw):
    try:
        return float(raw)
    except ValueError:
        return None`, `def to_float(raw):
    return float(raw.replace(',', '.'))`],
    explain: 'float() розуміє лише крапку, тому кому замінюємо спершу. Решту непридатних текстів відсіює ValueError.' },
  { id: 'python-12-a2', kind: 'choice', text: 'Що виведе цей код?', code: `try:
    print('старт')
    print(10 / 0)
    print('далі')
except ZeroDivisionError:
    print('нуль')
else:
    print('добре')
finally:
    print('кінець')`, options: ['старт нуль кінець', 'старт далі нуль кінець', 'старт нуль добре кінець', 'нуль кінець'],
    explain: 'Після помилки решта рядків try пропускається. else не виконується, бо помилка була, а finally виконується завжди.' },
  { id: 'python-12-a3', kind: 'bug', title: 'Чому від’ємна кількість проходить?', text: 'check_qty(-5) має зупинити код, але повертає -5. У якому рядку помилка?', code: `def check_qty(qty):
    if qty < 0:
        ValueError('кількість менша за нуль')
    return qty

print(check_qty(-5))`, lines: [3],
    explain: 'Рядок лише створює об’єкт помилки. Щоб зупинити код, перед ним потрібне слово raise.' },
  { id: 'python-12-a4', kind: 'code', title: 'Показання з причиною', text: 'Напиши функцію split_readings(rows), де rows це список словників із ключами sensor і value. Вона повертає два списки. Перший містить значення float правильних рядків. Другий містить пари (sensor, причина): причина «порожнє», якщо value дорівнює None, і «не число», якщо float() не зміг перетворити текст.',
    tests: [
      { name: 'три різні рядки', call: "split_readings([{'sensor': 'S1', 'value': '71.5'}, {'sensor': 'S2', 'value': None}, {'sensor': 'S3', 'value': 'err'}])", want: "([71.5], [('S2', 'порожнє'), ('S3', 'не число')])" },
      { name: 'порожній список', call: 'split_readings([])', want: '([], [])' },
      { name: 'нуль це число', call: "split_readings([{'sensor': 'S1', 'value': '0'}, {'sensor': 'S1', 'value': ''}])", want: "([0.0], [('S1', 'не число')])" },
    ],
    right: [`def split_readings(rows):
    good, bad = [], []
    for row in rows:
        try:
            good.append(float(row['value']))
        except TypeError:
            bad.append((row['sensor'], 'порожнє'))
        except ValueError:
            bad.append((row['sensor'], 'не число'))
    return good, bad`, `def split_readings(rows):
    good, bad = [], []
    for row in rows:
        if row['value'] is None:
            bad.append((row['sensor'], 'порожнє'))
            continue
        try:
            good.append(float(row['value']))
        except ValueError:
            bad.append((row['sensor'], 'не число'))
    return good, bad`],
    wrong: [`def split_readings(rows):
    good, bad = [], []
    for row in rows:
        try:
            good.append(float(row['value']))
        except (TypeError, ValueError):
            bad.append((row['sensor'], 'не число'))
    return good, bad`, `def split_readings(rows):
    good, bad = [], []
    for row in rows:
        if not row['value']:
            bad.append((row['sensor'], 'порожнє'))
            continue
        try:
            good.append(float(row['value']))
        except ValueError:
            bad.append((row['sensor'], 'не число'))
    return good, bad`],
    explain: 'float(None) дає TypeError, а float від поганого тексту ValueError. Окремі причини показують, що саме виправляти.' },
  { id: 'python-12-a5', kind: 'code', title: 'Довгі простої в журналі',
    start: `${LOG}
def check_stops(stops):
    pass

check_stops([('M1', 12), ('M2', 45), ('M3', 30)])`,
    text: 'Допиши check_stops(stops), де stops це список пар: верстат і хвилини. Для кожного простою, довшого за 30 хвилин, пиши WARNING «Довгий простій: M2 45» зі своїм верстатом і хвилинами. Після всіх пиши INFO «Перевірено: 3» із кількістю простоїв. Останній рядок і налаштування не змінюй.',
    stdout: 'WARNING Довгий простій: M2 45\nINFO Перевірено: 3',
    right: [`${LOG}
def check_stops(stops):
    for machine, minutes in stops:
        if minutes > 30:
            logger.warning('Довгий простій: %s %s', machine, minutes)
    logger.info('Перевірено: %s', len(stops))

check_stops([('M1', 12), ('M2', 45), ('M3', 30)])`],
    wrong: [`${LOG}
def check_stops(stops):
    for machine, minutes in stops:
        if minutes >= 30:
            logger.warning('Довгий простій: %s %s', machine, minutes)
    logger.info('Перевірено: %s', len(stops))

check_stops([('M1', 12), ('M2', 45), ('M3', 30)])`, `${LOG}
def check_stops(stops):
    for machine, minutes in stops:
        if minutes > 30:
            logger.warning('Довгий простій: %s %s', machine, minutes)
    logger.debug('Перевірено: %s', len(stops))

check_stops([('M1', 12), ('M2', 45), ('M3', 30)])`],
    explain: 'Рівень WARNING позначає те, на що варто глянути. INFO підтверджує, що перевірка дійшла до кінця.' },
  { id: 'python-12-a6', kind: 'code', title: 'Тест, який чекає на помилку', start: TO_HOURS,
    text: 'Функцію to_hours(minutes) не змінюй. Напиши тест test_to_hours(): 90 хвилин дають 1.5, 0 хвилин дають 0, а для -5 функція піднімає ValueError. Якщо для -5 помилки немає, тест має зупинитися з AssertionError. Ми підставимо зіпсовані версії to_hours, і тест має їх помітити.',
    tests: [
      { name: 'правильна функція проходить', call: 'test_to_hours()', want: 'None' },
      { name: 'помічає неправильне ділення', call: '(globals().update(to_hours=lambda m: int("x") if m < 0 else m // 60), _raises(test_to_hours, AssertionError))[1]', want: 'True' },
      { name: 'помічає пропущену помилку для -5', call: '(globals().update(to_hours=lambda m: round(m / 60, 2)), _raises(test_to_hours, AssertionError))[1]', want: 'True' },
      { name: 'помічає None для нуля', call: '(globals().update(to_hours=lambda m: int("x") if m < 0 else round(m / 60, 2) or None), _raises(test_to_hours, AssertionError))[1]', want: 'True' },
    ],
    right: [`${TO_HOURS}
def test_to_hours():
    assert to_hours(90) == 1.5
    assert to_hours(0) == 0
    try:
        to_hours(-5)
    except ValueError:
        pass
    else:
        assert False, 'для -5 потрібна помилка'`, `${TO_HOURS}
def test_to_hours():
    assert to_hours(90) == 1.5
    assert to_hours(0) == 0
    failed = False
    try:
        to_hours(-5)
    except ValueError:
        failed = True
    assert failed`],
    wrong: [`${TO_HOURS}
def test_to_hours():
    assert to_hours(90) == 1.5
    assert to_hours(0) == 0
    try:
        to_hours(-5)
    except ValueError:
        pass`, `${TO_HOURS}
def test_to_hours():
    assert to_hours(90) == 1.5
    assert to_hours(0) == 0
    assert to_hours(-5) == ValueError`],
    explain: 'Тест проходить лише тоді, коли помилка справді була. Блок else ловить випадок, коли функція промовчала.' },
  // ---- перевірка Б
  { id: 'python-12-b1', kind: 'code', title: 'Значення з налаштувань', text: 'Напиши функцію config_value(text, key), де text це словник у форматі JSON. Вона повертає значення за ключем key. Якщо text не читається як JSON, повертає «не JSON». Якщо такого ключа немає, повертає «немає ключа».',
    tests: [
      { name: 'ключ є', call: `config_value('{"line": "L1", "limit": 90}', 'limit')`, want: '90' },
      { name: 'ключа немає', call: `config_value('{"line": "L1"}', 'limit')`, want: "'немає ключа'" },
      { name: 'зіпсований текст', call: `config_value('{line: L1', 'line')`, want: "'не JSON'" },
      { name: 'значення null', call: `config_value('{"limit": null}', 'limit')`, want: 'None' },
    ],
    right: [`import json

def config_value(text, key):
    try:
        return json.loads(text)[key]
    except json.JSONDecodeError:
        return 'не JSON'
    except KeyError:
        return 'немає ключа'`, `import json

def config_value(text, key):
    try:
        config = json.loads(text)
    except ValueError:
        return 'не JSON'
    if key not in config:
        return 'немає ключа'
    return config[key]`],
    wrong: [`import json

def config_value(text, key):
    try:
        return json.loads(text)[key]
    except Exception:
        return 'не JSON'`, `import json

def config_value(text, key):
    try:
        config = json.loads(text)
    except ValueError:
        return 'не JSON'
    return config.get(key) or 'немає ключа'`],
    explain: 'Дві причини мають дві різні відповіді, тому потрібні два except. JSONDecodeError є різновидом ValueError, тож підходять обидві назви.' },
  { id: 'python-12-b2', kind: 'bug', title: 'Знайди блок не на своєму місці', text: 'Для тексту 12o код має вивести «Не число», а виводить «Невідома помилка». Який рядок перехоплює помилку зарано?', code: `try:
    qty = int('12o')
except Exception:
    print('Невідома помилка')
except ValueError:
    print('Не число')`, lines: [3],
    explain: 'Python бере перший except, який підходить. Exception підходить майже для всього, тому конкретні помилки ставлять вище.' },
  { id: 'python-12-b3', kind: 'code', title: 'Забагато поганих рядків', text: 'Створи власну помилку TooManyBad на основі Exception. Напиши функцію load(rows, limit), де rows це список текстів. Вона повертає список чисел int, а рядки, які не є цілими числами, пропускає. Якщо пропущених більше за limit, вона піднімає TooManyBad.',
    tests: [
      { name: 'погані в межах ліміту', call: "load(['5', 'x', '7'], 1)", want: '[5, 7]' },
      { name: 'більше за ліміт', call: "_raises(lambda: load(['5', 'x', 'y'], 1), TooManyBad)", want: 'True' },
      { name: 'ліміт нуль, усе добре', call: "load(['5'], 0)", want: '[5]' },
      { name: 'ліміт нуль, один поганий', call: "_raises(lambda: load(['x'], 0), TooManyBad)", want: 'True' },
    ],
    right: [`class TooManyBad(Exception):
    pass

def load(rows, limit):
    good, bad = [], 0
    for raw in rows:
        try:
            good.append(int(raw))
        except ValueError:
            bad += 1
    if bad > limit:
        raise TooManyBad(f'поганих рядків: {bad}')
    return good`],
    wrong: [`class TooManyBad(Exception):
    pass

def load(rows, limit):
    good, bad = [], 0
    for raw in rows:
        try:
            good.append(int(raw))
        except ValueError:
            bad += 1
    if bad >= limit:
        raise TooManyBad(f'поганих рядків: {bad}')
    return good`, `class TooManyBad(Exception):
    pass

def load(rows, limit):
    good = []
    for raw in rows:
        try:
            good.append(int(raw))
        except ValueError:
            pass
    return good`],
    explain: 'Кілька поганих рядків можна пропустити, але велика частка означає проблему з джерелом. Тоді краще зупинитися.' },
  { id: 'python-12-b4', kind: 'choice', text: 'Що виведе цей код?', code: `import logging

logging.basicConfig(level=logging.WARNING, format='%(message)s')
logging.info('старт')
logging.warning('перегрів')
logging.error('зупинка')`, options: ['перегрів зупинка', 'старт перегрів зупинка', 'перегрів', 'зупинка'],
    explain: 'level=WARNING пропускає в журнал WARNING і все важливіше. INFO нижчий, тому перший рядок не виводиться.' },
  { id: 'python-12-b5', kind: 'code', title: 'Полагодь за тестом',
    start: `def unique_ids(ids):
    return list(set(ids))
${UNIQUE_TEST}`,
    text: 'Функція unique_ids(ids) має прибирати повтори й None, а решту повертати в порядку першої появи. Зараз тест зупиняється. Виправ функцію, тест не змінюй.',
    tests: [
      { name: 'повтор', call: "unique_ids(['M3', 'M1', 'M3'])", want: "['M3', 'M1']" },
      { name: 'є None', call: "unique_ids([None, 'M2', None])", want: "['M2']" },
      { name: 'порожній список', call: 'unique_ids([])', want: '[]' },
      { name: 'id дорівнює 0', call: 'unique_ids([4, 0, 4])', want: '[4, 0]' },
    ],
    right: [`def unique_ids(ids):
    result = []
    for x in ids:
        if x is not None and x not in result:
            result.append(x)
    return result
${UNIQUE_TEST}`, `def unique_ids(ids):
    return [x for x in dict.fromkeys(ids) if x is not None]
${UNIQUE_TEST}`],
    wrong: [`def unique_ids(ids):
    return sorted({x for x in ids if x is not None})
${UNIQUE_TEST}`, `def unique_ids(ids):
    result = []
    for x in ids:
        if x and x not in result:
            result.append(x)
    return result
${UNIQUE_TEST}`],
    explain: 'Множина прибирає повтори, але не зберігає порядку. Список із перевіркою not in робить і те, і те.' },
  { id: 'python-12-b6', kind: 'code', title: 'Тест на межі', start: IS_LONG,
    text: 'Функцію is_long(minutes) не змінюй. Напиши тест test_is_long(), який перевіряє три випадки: для 30 результат True, для 29 і для None результат False. Ми підставимо зіпсовані версії is_long, і тест має їх помітити.',
    tests: [
      { name: 'правильна функція проходить', call: 'test_is_long()', want: 'None' },
      { name: 'помічає > замість >=', call: '(globals().update(is_long=lambda m: m is not None and m > 30), _raises(test_is_long, AssertionError))[1]', want: 'True' },
      { name: 'помічає зсунуту межу', call: '(globals().update(is_long=lambda m: m is not None and m >= 29), _raises(test_is_long, AssertionError))[1]', want: 'True' },
      { name: 'помічає True для None', call: '(globals().update(is_long=lambda m: m is None or m >= 30), _raises(test_is_long, AssertionError))[1]', want: 'True' },
    ],
    right: [`${IS_LONG}
def test_is_long():
    assert is_long(30) is True
    assert is_long(29) is False
    assert is_long(None) is False`, `${IS_LONG}
def test_is_long():
    assert is_long(30)
    assert not is_long(29)
    assert not is_long(None)`],
    wrong: [`${IS_LONG}
def test_is_long():
    assert is_long(45)
    assert not is_long(10)
    assert not is_long(None)`, `${IS_LONG}
def test_is_long():
    return is_long(30) and not is_long(29) and not is_long(None)`],
    explain: 'Помилки найчастіше ховаються на межі. Числа 45 і 10 не відрізнили б > від >=.' },
]

export const gaps = {
  p087: [['try', 'finally', 'as', 'except'], ['if', 'except', 'as', 'else'], ['try', 'except', 'in', 'finally']],
  p092: [['return', 'ValueError'], ['raise', 'logging'], ['except', 'ValueError']],
  p093: [['config', 'getLogger'], ['basicConfig', 'newLogger']],
  p097: [['check_', 'assert'], ['test_', 'return'], ['test_', 'print']],
  p099: [['pause'], ['debug'], ['stop']],
}

export const outs: Record<string, string[]> = {
  p089: ['bad', 'done', 'done bad'],
  p090: ['bad', 'ok', 'bad ok 5'],
}

export const topic: Topic = {
  id: 'python-12', name: 'Exceptions, logging, тести', sub: 'Обробляти помилки, писати журнал і перевіряти код тестами.',
  can: ['обробити очікувану помилку й не сховати решту', 'відкласти погані рядки окремо й записати це в журнал', 'написати тест на звичайний і крайній випадок'],
  atWork: 'Уночі завантаження натрапляє на зіпсований рядок. Код відкладає його, пише причину в журнал, а решту даних завантажує.',
  lessons: [
    {
      id: 'python-12-1', title: 'try і except', file: '12_errors.py',
      tasks: ['python-12-01', 'p088', 'python-12-02', 'p090', 'p089', 'p087', 'python-12-03', 'p091', 'python-12-04'],
      theory: [
        { title: 'Очікувану помилку можна обробити', text: 'Рядок, який може впасти, ставлять у try. Якщо виникла названа помилка (exception), Python переходить до except, і код працює далі.',
          code: `raw = '12o'
try:
    qty = int(raw)
except ValueError as exc:
    qty = None
    print('Не число:', exc)
print('Результат:', qty)`, tryIt: "Зміни '12o' на '120' і запусти ще раз.", mistake: 'Ловити не той вид помилки. Подивись на перше слово в повідомленні: саме його пишуть після except.' },
        { title: 'else для успіху, finally для завершення', text: 'else виконується, коли помилки не було. finally виконується завжди: там закривають файли й з’єднання.',
          code: `for raw in ['5', 'x']:
    try:
        n = int(raw)
    except ValueError:
        print('погано:', raw)
    else:
        print('добре:', n)
    finally:
        print('перевірено')`, tryIt: 'Прибери try і except та подивись, на якому значенні код зупиниться.', mistake: 'Забагато рядків у try. Тоді не видно, який із них дав помилку.' },
        { title: 'Схована помилка гірша за зупинку', text: 'Лови лише те, для чого знаєш правильну відповідь. Порожній except ховає і друкарські помилки, і зіпсовані дані.',
          code: `def read_qty(row):
    try:
        return int(row['qty'])
    except ValueError:
        return None

print(read_qty({'qty': '12o'}))
print(read_qty({'qty': '40'}))`, tryIt: "Додай виклик read_qty({'count': '40'}). KeyError зупинить код і покаже неправильний ключ.", mistake: 'except: pass. Код начебто працює, але частина даних зникла без сліду.' },
      ],
    },
    {
      id: 'python-12-2', title: 'raise, погані рядки, logging', file: '12_logging.py',
      tasks: ['p092', 'python-12-05', 'python-12-06', 'p094', 'python-12-07', 'p093', 'p096', 'python-12-08', 'p095'],
      theory: [
        { title: 'raise зупиняє погані дані', text: 'Функція сама піднімає помилку, коли значення неприйнятне. Власний вид помилки створюють двома рядками, а в дужках указують основу.',
          code: `class BadRow(ValueError):
    pass

def check(qty):
    if qty < 0:
        raise BadRow(f'кількість менша за нуль: {qty}')
    return qty

try:
    check(-5)
except BadRow as exc:
    print('Відхилено:', exc)`, tryIt: 'Зміни -5 на 5. Вивід зникне, бо помилки немає.', mistake: 'return ValueError(...) замість raise. Функція поверне помилку як звичайне значення.' },
        { title: 'Поганий рядок відкладають', text: 'Один зіпсований рядок не має зупиняти тисячу добрих. Збережи його окремо разом із причиною, щоб потім виправити.',
          code: `good, bad = [], []
for raw in ['120', '12o', '95']:
    try:
        good.append(int(raw))
    except ValueError as exc:
        bad.append((raw, str(exc)))
print(good)
print(bad)`, tryIt: 'Додай порожній текст до списку. Куди він потрапить?', mistake: 'try навколо всього циклу. Після першої помилки решта рядків не обробиться.' },
        { title: 'Журнал замість print()', text: 'logging додає до повідомлення рівень, від найнижчого: DEBUG, INFO, WARNING, ERROR, CRITICAL. Пиши джерело, кількість рядків і причину помилки. Паролів у журналі бути не може.',
          code: `import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
logger.debug('цей рядок не виведеться')
logger.info('Завантажено рядків: %s', 340)
logger.warning('Порожній файл: %s', 'stops.csv')`, tryIt: 'Зміни logging.INFO на logging.DEBUG і порівняй вивід.', mistake: 'Забути basicConfig. Тоді INFO не видно: без налаштувань виводиться лише WARNING і вище.' },
      ],
    },
    {
      id: 'python-12-3', title: 'assert і тести', file: '12_tests.py',
      tasks: ['p097', 'python-12-09', 'p100', 'python-12-10', 'p099', 'p098', 'python-12-11', 'python-12-12'],
      theory: [
        { title: 'Тест це звичайна функція', text: 'Назва починається з test_, а всередині стоїть assert із порівнянням. У проєкті такі функції сам знаходить і запускає pytest, тут їх викликаємо самі.',
          code: `def to_kg(grams):
    return grams / 1000

def test_to_kg():
    assert to_kg(1500) == 1.5
    assert to_kg(0) == 0

test_to_kg()
print('Тест пройдено')`, tryIt: 'Зміни 1000 на 100 і запусти. Тест покаже рядок із помилкою.', mistake: 'Порівняння без assert. Воно обчислюється, але результат ніхто не перевіряє.' },
        { title: 'Крайні випадки важливіші за звичайні', text: 'Порожній список, None, нуль, повтори й межа діапазону ламають код найчастіше. Для кожного вистачає одного assert.',
          code: `def longest(stops):
    return max(stops, default=0)

def test_longest():
    assert longest([12, 45]) == 45
    assert longest([]) == 0
    assert longest([7, 7]) == 7

test_longest()
print('Три випадки пройдено')`, tryIt: 'Прибери default=0 і подивись, який випадок зупинить тест.', mistake: 'Підганяти очікуваний результат під те, що повернула функція. Спершу порахуй відповідь самостійно.' },
        { title: 'Помилку теж перевіряють', text: 'Якщо функція має підняти помилку, тест повинен упасти, коли її немає. Для цього після except ставлять else з assert False. Для перевірки робочих даних assert не підходить: його можна вимкнути під час запуску.',
          code: `def check(qty):
    if qty < 0:
        raise ValueError('менше нуля')

def test_check():
    try:
        check(-1)
    except ValueError:
        pass
    else:
        assert False, 'помилки не було'

test_check()
print('Помилка є, тест пройдено')`, tryIt: 'Зміни умову у check на qty < -10. Тепер тест зупиниться.', mistake: 'Лишити except ValueError: pass без else. Такий тест пройде, навіть якщо функція промовчить.' },
      ],
    },
  ],
  checks: [
    ['python-12-a1', 'python-12-a2', 'python-12-a3', 'python-12-a4', 'python-12-a5', 'python-12-a6'],
    ['python-12-b1', 'python-12-b2', 'python-12-b3', 'python-12-b4', 'python-12-b5', 'python-12-b6'],
  ],
  weak: { 'python-12-a1': 1, 'python-12-a2': 1, 'python-12-a3': 2, 'python-12-a4': 2, 'python-12-a5': 2, 'python-12-a6': 3, 'python-12-b1': 1, 'python-12-b2': 1, 'python-12-b3': 2, 'python-12-b4': 2, 'python-12-b5': 3, 'python-12-b6': 3 },
}
