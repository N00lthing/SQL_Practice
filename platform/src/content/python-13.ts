import type { Task, Topic } from './types'

// готові частини коду, які учень бачить у start
const SOURCE = `from dataclasses import dataclass

@dataclass
class Config:
    sensor: str
    limit: float

class ListClient:
    def __init__(self, rows):
        self.rows = rows

    def fetch(self):
        return self.rows
`
const LOGS = `class StopLog:
    def __init__(self, machine, stops):
        self.machine = machine
        self.stops = stops

    def total(self):
        return sum(self.stops)
`
const STEPS = `def strip_names(rows):
    return [name.strip() for name in rows]

def drop_empty(rows):
    return [name for name in rows if name]
`

export const tasks: Task[] = [
  // ---- заняття 1
  {
    id: 'python-13-01', kind: 'code', title: 'Клас верстата',
    text: 'Створи клас Machine. Під час створення об’єкта він приймає name і line та зберігає їх в атрибутах із такими самими назвами.',
    tests: [
      { name: 'назва', call: "Machine('M1', 'L1').name", want: "'M1'" },
      { name: 'лінія', call: "Machine('M1', 'L1').line", want: "'L1'" },
      { name: 'два різні об’єкти', call: "[m.name for m in [Machine('M2', 'L1'), Machine('M3', 'L2')]]", want: "['M2', 'M3']" },
    ],
    right: [`class Machine:
    def __init__(self, name, line):
        self.name = name
        self.line = line`],
    wrong: [`class Machine:
    def __init__(self, name, line):
        name = name
        line = line`, `class Machine:
    def __init__(name, line):
        self.name = name
        self.line = line`, `class Machine:
    def init(self, name, line):
        self.name = name
        self.line = line`],
    hints: ['Значення під час створення об’єкта приймає метод __init__. Перший параметр у ньому self.', 'Атрибут створює присвоєння з self і крапкою ліворуч.'],
    explain: '__init__ запускається сам, коли пишеш Machine(...). Усе, що записано в self, лишається в цьому об’єкті.',
    then: {
      kind: 'line', quote: 'self.name = name', ask: 'Що буде, якщо написати name = name без self?',
      options: ['Об’єкт не матиме атрибута name', 'Нічого не зміниться', 'Python одразу покаже помилку в цьому рядку'],
      explain: 'Без self це звичайна змінна всередині функції. Вона зникає, щойно __init__ завершиться. Помилка з’явиться пізніше, під час читання атрибута.',
      proof: `(ns := {}, exec('class M:\\n    def __init__(self, name):\\n        name = name', ns), hasattr(ns['M']('M1'), 'name'))[2] is False`,
    },
  },
  {
    id: 'python-13-02', kind: 'code', title: 'Лічильник зміни',
    text: 'Створи клас Shift. Він приймає name, зберігає його в атрибуті name і починає атрибут total з 0. Метод add(qty) додає qty до total і повертає нове значення total.',
    tests: [
      { name: 'перше додавання', call: "Shift('A').add(40)", want: '40' },
      { name: 'накопичення', call: "(s := Shift('A'), s.add(40), s.add(2), s.total)[3]", want: '42' },
      { name: 'зміни не впливають одна на одну', call: "(a := Shift('A'), b := Shift('B'), a.add(5), b.total)[3]", want: '0' },
      { name: 'назва збережена', call: "Shift('B').name", want: "'B'" },
    ],
    right: [`class Shift:
    def __init__(self, name):
        self.name = name
        self.total = 0

    def add(self, qty):
        self.total += qty
        return self.total`],
    wrong: [`class Shift:
    def __init__(self, name):
        self.name = name
        self.total = 0

    def add(self, qty):
        self.total = qty
        return self.total`, `class Shift:
    def __init__(self, name):
        self.name = name
        self.total = 0

    def add(self, qty):
        total = self.total + qty
        return total`, `class Shift:
    def __init__(self, name):
        self.name = name
        self.total = 0

    def add(self, qty):
        self.total += qty`],
    hints: ['total не приходить ззовні, тому серед параметрів його немає. Початкове значення дає __init__.', 'У add зміни self.total через +=, а потім поверни його.'],
    explain: 'Об’єкт пам’ятає свій стан між викликами методів. Кожна зміна має власний total.',
    then: {
      kind: 'change', title: 'Від’ємна кількість', text: 'Додай перевірку: якщо qty менше за 0, add піднімає ValueError, а total не змінюється.',
      tests: [
        { name: 'звичайне додавання', call: "Shift('A').add(40)", want: '40' },
        { name: 'від’ємна кількість', call: "_raises(lambda: Shift('A').add(-1), ValueError)", want: 'True' },
        { name: 'total не змінився', call: "(s := Shift('A'), s.add(10), _raises(lambda: s.add(-3), ValueError), s.total)[3]", want: '10' },
        { name: 'нуль дозволено', call: "Shift('A').add(0)", want: '0' },
      ],
      explain: 'Перевірка стоїть до зміни атрибута. Так об’єкт ніколи не опиняється в неправильному стані.',
      right: [`class Shift:
    def __init__(self, name):
        self.name = name
        self.total = 0

    def add(self, qty):
        if qty < 0:
            raise ValueError('кількість менша за нуль')
        self.total += qty
        return self.total`],
      wrong: [`class Shift:
    def __init__(self, name):
        self.name = name
        self.total = 0

    def add(self, qty):
        self.total += qty
        if qty < 0:
            raise ValueError('кількість менша за нуль')
        return self.total`],
    },
  },
  {
    id: 'python-13-03', kind: 'code', title: 'Чужі простої в журналі',
    start: `class StopLog:
    stops = []

    def __init__(self, machine):
        self.machine = machine

    def add(self, minutes):
        self.stops.append(minutes)

    def total(self):
        return sum(self.stops)

press = StopLog('M1')
lathe = StopLog('M2')
press.add(12)
print(lathe.total())`,
    text: 'Простій додали лише верстату M1, але журнал M2 теж показує 12. Виправ клас StopLog так, щоб кожен об’єкт мав власний список stops. Назви методів і код під класом не змінюй.',
    stdout: '0',
    tests: [
      { name: 'сума двох простоїв', call: "(a := StopLog('M1'), a.add(12), a.add(8), a.total())[3]", want: '20' },
      { name: 'другий журнал порожній', call: "(a := StopLog('M1'), b := StopLog('M2'), a.add(12), b.total())[3]", want: '0' },
    ],
    right: [`class StopLog:
    def __init__(self, machine):
        self.machine = machine
        self.stops = []

    def add(self, minutes):
        self.stops.append(minutes)

    def total(self):
        return sum(self.stops)

press = StopLog('M1')
lathe = StopLog('M2')
press.add(12)
print(lathe.total())`],
    wrong: [`class StopLog:
    def __init__(self, machine):
        self.machine = machine

    def add(self, minutes):
        self.stops = []
        self.stops.append(minutes)

    def total(self):
        return sum(self.stops)

press = StopLog('M1')
lathe = StopLog('M2')
press.add(12)
print(lathe.total())`, `class StopLog:
    def __init__(self, machine):
        self.machine = machine
        stops = []

    def add(self, minutes):
        self.stops.append(minutes)

    def total(self):
        return sum(self.stops)

press = StopLog('M1')
lathe = StopLog('M2')
press.add(12)
print(lathe.total())`],
    hints: ['Рядок під class виконується один раз, тому список там один на всіх.', 'Створи порожній список у __init__ через self.'],
    explain: 'Атрибут класу спільний для всіх об’єктів. Те, що належить одному об’єкту, створюють у __init__.',
    then: {
      kind: 'line', quote: 'self.stops = []', ask: 'Скільки списків stops буде у трьох об’єктів із цим рядком у __init__?',
      options: ['Три, у кожного свій', 'Один спільний', 'Жодного, доки не викликано add'],
      explain: '__init__ виконується для кожного об’єкта, тож і новий список створюється щоразу.',
      proof: `(ns := {}, exec('class L:\\n    def __init__(self):\\n        self.stops = []', ns), len({id(x.stops) for x in [ns['L'](), ns['L'](), ns['L']()]}))[2] == 3`,
    },
  },
  {
    id: 'python-13-04', kind: 'code', title: 'Показання, яке видно',
    text: 'Створи клас Reading з атрибутами sensor і value. Метод is_high(limit) повертає True, якщо value більше за limit, інакше False. Метод __repr__ повертає текст на зразок «Reading(S1, 71.5)».',
    tests: [
      { name: 'вигляд об’єкта', call: "repr(Reading('S1', 71.5))", want: "'Reading(S1, 71.5)'" },
      { name: 'вигляд у списку', call: "str([Reading('S2', 3)])", want: "'[Reading(S2, 3)]'" },
      { name: 'вище за межу', call: "Reading('S1', 71.5).is_high(70)", want: 'True' },
      { name: 'рівно на межі', call: "Reading('S1', 70).is_high(70)", want: 'False' },
    ],
    right: [`class Reading:
    def __init__(self, sensor, value):
        self.sensor = sensor
        self.value = value

    def is_high(self, limit):
        return self.value > limit

    def __repr__(self):
        return f'Reading({self.sensor}, {self.value})'`],
    wrong: [`class Reading:
    def __init__(self, sensor, value):
        self.sensor = sensor
        self.value = value

    def is_high(self, limit):
        return self.value > limit

    def __repr__(self):
        print(f'Reading({self.sensor}, {self.value})')`, `class Reading:
    def __init__(self, sensor, value):
        self.sensor = sensor
        self.value = value

    def is_high(self, limit):
        return self.value > limit

    def __str__(self):
        return f'Reading({self.sensor}, {self.value})'`, `class Reading:
    def __init__(self, sensor, value):
        self.sensor = sensor
        self.value = value

    def is_high(self, limit):
        return self.value >= limit

    def __repr__(self):
        return f'Reading({self.sensor}, {self.value})'`],
    hints: ['__repr__ це звичайний метод без інших параметрів, крім self. Він повертає текст.', 'Збери текст через f-string зі self.sensor і self.value.'],
    explain: 'Без __repr__ у списку чи журналі видно лише назву класу й адресу в пам’яті. З ним одразу зрозуміло, що це за об’єкт.',
    then: {
      kind: 'change', title: 'Одиниця виміру', text: "Додай третій параметр unit зі значенням 'C' за замовчуванням і однойменний атрибут. __repr__ тепер повертає «Reading(S1, 71.5 C)».",
      tests: [
        { name: 'одиниця за замовчуванням', call: "repr(Reading('S1', 71.5))", want: "'Reading(S1, 71.5 C)'" },
        { name: 'інша одиниця', call: "repr(Reading('S2', 3, 'bar'))", want: "'Reading(S2, 3 bar)'" },
        { name: 'атрибут unit', call: "Reading('S2', 3, 'bar').unit", want: "'bar'" },
      ],
      explain: '__init__ приймає значення за замовчуванням, як будь-яка функція. Старий код із двома аргументами працює далі.',
      right: [`class Reading:
    def __init__(self, sensor, value, unit='C'):
        self.sensor = sensor
        self.value = value
        self.unit = unit

    def is_high(self, limit):
        return self.value > limit

    def __repr__(self):
        return f'Reading({self.sensor}, {self.value} {self.unit})'`],
      wrong: [`class Reading:
    def __init__(self, sensor, value, unit='C'):
        self.sensor = sensor
        self.value = value
        self.unit = 'C'

    def is_high(self, limit):
        return self.value > limit

    def __repr__(self):
        return f'Reading({self.sensor}, {self.value} {self.unit})'`],
    },
  },
  // ---- заняття 2
  {
    id: 'python-13-05', kind: 'code', title: 'Верстат як dataclass',
    text: 'Створи dataclass Machine з полями в такому порядку: name (str), line (str) і speed (int) зі значенням 100 за замовчуванням.',
    tests: [
      { name: 'вигляд об’єкта', call: "str(Machine('M1', 'L1'))", want: `"Machine(name='M1', line='L1', speed=100)"` },
      { name: 'своя швидкість', call: "Machine('M2', 'L1', 80).speed", want: '80' },
      { name: 'однакові об’єкти рівні', call: "Machine('M1', 'L1') == Machine('M1', 'L1')", want: 'True' },
    ],
    right: [`from dataclasses import dataclass

@dataclass
class Machine:
    name: str
    line: str
    speed: int = 100`],
    wrong: [`class Machine:
    name: str
    line: str
    speed: int = 100`, `from dataclasses import dataclass

@dataclass
class Machine:
    name: str
    line: str
    speed = 100`, `class Machine:
    def __init__(self, name, line, speed=100):
        self.name = name
        self.line = line
        self.speed = speed`],
    hints: ['Імпортуй dataclass із модуля dataclasses і постав @dataclass над класом.', 'Кожне поле це окремий рядок: назва, двокрапка, тип. Значення за замовчуванням пишуть після =.'],
    explain: '@dataclass сам створює __init__, __repr__ і порівняння за полями. Лишається описати, які дані має об’єкт.',
    then: {
      kind: 'line', quote: '@dataclass', ask: 'Що дало б порівняння == двох звичайних об’єктів з однаковими атрибутами, якщо в класі немає @dataclass?',
      options: ['False, бо це два різні об’єкти', 'True, бо атрибути однакові', 'Помилку TypeError'],
      explain: 'Звичайний клас не знає, які атрибути порівнювати, тому кожен об’єкт дорівнює лише самому собі.',
      proof: `(ns := {}, exec('class M:\\n    def __init__(self, name):\\n        self.name = name', ns), ns['M']('M1') == ns['M']('M1'))[2] is False`,
    },
  },
  {
    id: 'python-13-06', kind: 'code', title: 'Список за замовчуванням',
    start: `from dataclasses import dataclass

@dataclass
class Shift:
    name: str
    parts: list = []

    def total(self):
        return sum(self.parts)`,
    text: 'Код не запускається. Виправ поле parts: якщо список не передали, кожна зміна має отримати власний порожній список. Метод total не змінюй.',
    tests: [
      { name: 'список передали', call: "Shift('A', [40, 2]).total()", want: '42' },
      { name: 'список не передали', call: "Shift('A').total()", want: '0' },
      { name: 'списки окремі', call: "(a := Shift('A'), b := Shift('B'), a.parts.append(5), b.parts)[3]", want: '[]' },
    ],
    right: [`from dataclasses import dataclass, field

@dataclass
class Shift:
    name: str
    parts: list = field(default_factory=list)

    def total(self):
        return sum(self.parts)`],
    wrong: [`from dataclasses import dataclass

@dataclass
class Shift:
    name: str
    parts: list = None

    def total(self):
        return sum(self.parts)`, `from dataclasses import dataclass

@dataclass
class Shift:
    name: str
    parts: list = list

    def total(self):
        return sum(self.parts)`, `from dataclasses import dataclass, field

@dataclass
class Shift:
    name: str
    parts: list = field(default_factory=[])

    def total(self):
        return sum(self.parts)`],
    hints: ['Прочитай кінець повідомлення про помилку: там названо потрібний параметр.', 'Імпортуй field. Значення поля це field(default_factory=...), де вказано функцію list без дужок.'],
    explain: 'default_factory це функція, яку dataclass викликає для кожного нового об’єкта. Тому списки не спільні.',
    then: {
      kind: 'change', title: 'Ще й простої', text: 'Додай третє поле stops, теж список із власним порожнім значенням за замовчуванням. Додай метод summary(), який повертає пару: сума parts і кількість елементів у stops.',
      tests: [
        { name: 'деталі й простої', call: "Shift('A', [40, 2], [12]).summary()", want: '(42, 1)' },
        { name: 'порожня зміна', call: "Shift('B').summary()", want: '(0, 0)' },
        { name: 'списки окремі', call: "(a := Shift('A'), b := Shift('B'), a.stops.append(5), b.stops, a.parts)[3:]", want: '([], [])' },
      ],
      explain: 'Метод у dataclass пишуть так само, як у звичайному класі. Кожне поле-список потребує свого default_factory.',
      right: [`from dataclasses import dataclass, field

@dataclass
class Shift:
    name: str
    parts: list = field(default_factory=list)
    stops: list = field(default_factory=list)

    def total(self):
        return sum(self.parts)

    def summary(self):
        return self.total(), len(self.stops)`],
      wrong: [`from dataclasses import dataclass, field

@dataclass
class Shift:
    name: str
    parts: list = field(default_factory=list)
    stops: list = field(default_factory=list)

    def total(self):
        return sum(self.parts)

    def summary(self):
        return self.total(), sum(self.stops)`],
    },
  },
  {
    id: 'python-13-07', kind: 'code', title: 'Pipeline із частин', start: SOURCE,
    text: 'Config і ListClient готові, не змінюй їх. Створи клас Pipeline, який приймає config і client та зберігає їх в однойменних атрибутах. Метод run() бере рядки через client.fetch() і повертає список value тих рядків, де sensor такий, як у config, а value не більше за config.limit. Кожен рядок це словник із ключами sensor і value.',
    tests: [
      { name: 'один датчик', call: "Pipeline(Config('S1', 100), ListClient([{'sensor': 'S1', 'value': 71}, {'sensor': 'S2', 'value': 68}])).run()", want: '[71]' },
      { name: 'значення на межі й вище', call: "Pipeline(Config('S1', 100), ListClient([{'sensor': 'S1', 'value': 100}, {'sensor': 'S1', 'value': 140}])).run()", want: '[100]' },
      { name: 'немає рядків', call: "Pipeline(Config('S1', 100), ListClient([])).run()", want: '[]' },
      { name: 'інші налаштування', call: "Pipeline(Config('S2', 50), ListClient([{'sensor': 'S1', 'value': 1}, {'sensor': 'S2', 'value': 50}])).run()", want: '[50]' },
    ],
    right: [`${SOURCE}
class Pipeline:
    def __init__(self, config, client):
        self.config = config
        self.client = client

    def run(self):
        result = []
        for row in self.client.fetch():
            if row['sensor'] == self.config.sensor and row['value'] <= self.config.limit:
                result.append(row['value'])
        return result`, `${SOURCE}
class Pipeline:
    def __init__(self, config, client):
        self.config = config
        self.client = client

    def run(self):
        rows = self.client.fetch()
        return [r['value'] for r in rows if r['sensor'] == self.config.sensor and r['value'] <= self.config.limit]`],
    wrong: [`${SOURCE}
class Pipeline:
    def __init__(self, config, client):
        self.config = config
        self.client = client

    def run(self):
        rows = self.client.fetch()
        return [r['value'] for r in rows if r['value'] <= self.config.limit]`, `${SOURCE}
class Pipeline:
    def __init__(self, config, client):
        self.config = config
        self.client = client

    def run(self):
        rows = client.fetch()
        return [r['value'] for r in rows if r['sensor'] == config.sensor and r['value'] <= config.limit]`, `${SOURCE}
class Pipeline:
    def __init__(self, config, client):
        self.config = config
        self.client = client

    def run(self):
        rows = self.client.fetch()
        return [r['value'] for r in rows if r['sensor'] == self.config.sensor and r['value'] < self.config.limit]`],
    hints: ['Pipeline зберігає два готові об’єкти, а всередині run звертається до них через self.', 'Рядки дає self.client.fetch(). Для кожного перевір дві умови зі значеннями self.config.'],
    explain: 'Це композиція (composition): один об’єкт користується іншими. Джерело чи налаштування можна замінити, не чіпаючи Pipeline.',
    then: {
      kind: 'line', quote: 'self.client = client', ask: 'Коли стане видно, що передано client без методу fetch?',
      options: ['Під час run(): буде AttributeError', 'Одразу під час створення Pipeline', 'Ніколи, run() поверне порожній список'],
      explain: '__init__ лише зберігає об’єкт. Метод шукається тоді, коли його викликають.',
      proof: `(ns := {}, exec('class P:\\n    def __init__(self, client):\\n        self.client = client\\n    def run(self):\\n        return self.client.fetch()', ns), p := ns['P'](object()), _raises(p.run, AttributeError))[3]`,
    },
  },
  {
    id: 'python-13-08', kind: 'code', title: 'Клас, який не потрібен',
    start: `class BadRate:
    def __init__(self, bad, total):
        self.bad = bad
        self.total = total

    def calculate(self):
        return round(self.bad / self.total * 100, 1)

print(BadRate(6, 120).calculate())`,
    text: 'Клас BadRate лише рахує одне число. Заміни його функцією bad_rate(bad, total) з тим самим розрахунком. Якщо total дорівнює 0, функція повертає 0.0. В останньому рядку виклич її для 6 і 120.',
    stdout: '5.0',
    tests: [
      { name: 'інші дані', call: 'bad_rate(1, 3)', want: '33.3' },
      { name: 'деталей не було', call: 'bad_rate(0, 0)', want: '0.0' },
    ],
    right: [`def bad_rate(bad, total):
    if total == 0:
        return 0.0
    return round(bad / total * 100, 1)

print(bad_rate(6, 120))`],
    wrong: [`def bad_rate(bad, total):
    return round(bad / total * 100, 1)

print(bad_rate(6, 120))`, `class BadRate:
    def __init__(self, bad, total):
        self.bad = bad
        self.total = total

    def bad_rate(self):
        if self.total == 0:
            return 0.0
        return round(self.bad / self.total * 100, 1)

print(BadRate(6, 120).bad_rate())`],
    hints: ['Параметри __init__ стають параметрами функції, а self більше не потрібен.', 'Спершу перевір total, потім поверни той самий round(...).'],
    explain: 'Клас корисний, коли є стан, який змінюється або потрібен кільком методам. Для одного розрахунку вистачає функції.',
    then: {
      kind: 'change', title: 'Точність за вибором', text: 'Додай третій параметр digits зі значенням 1 за замовчуванням: скільки знаків лишити після крапки. Останній рядок не змінюй.',
      stdout: '5.0',
      tests: [
        { name: 'два знаки', call: 'bad_rate(1, 3, 2)', want: '33.33' },
        { name: 'за замовчуванням один', call: 'bad_rate(1, 3)', want: '33.3' },
        { name: 'деталей не було', call: 'bad_rate(0, 0, 2)', want: '0.0' },
      ],
      explain: 'Функцію легко розширити параметром. Старі виклики працюють без змін.',
      right: [`def bad_rate(bad, total, digits=1):
    if total == 0:
        return 0.0
    return round(bad / total * 100, digits)

print(bad_rate(6, 120))`],
      wrong: [`def bad_rate(bad, total, digits):
    if total == 0:
        return 0.0
    return round(bad / total * 100, digits)

print(bad_rate(6, 120, 1))`],
    },
  },
  // ---- заняття 3
  {
    id: 'python-13-09', kind: 'code', title: 'Числа по одному',
    text: 'Напиши генератор numbers(rows), де rows це список текстів. Він по черзі віддає через yield числа int, а порожні тексти пропускає. Усі непорожні тексти є цілими числами.',
    tests: [
      { name: 'є порожній текст', call: "list(numbers(['120', '', '95']))", want: '[120, 95]' },
      { name: 'порожній список', call: 'list(numbers([]))', want: '[]' },
      { name: 'це генератор', call: "next(numbers(['5', '6']))", want: '5' },
      { name: 'текст із нулем', call: "list(numbers(['0', '7']))", want: '[0, 7]' },
    ],
    right: [`def numbers(rows):
    for raw in rows:
        if raw:
            yield int(raw)`, `def numbers(rows):
    for raw in rows:
        if raw == '':
            continue
        yield int(raw)`],
    wrong: [`def numbers(rows):
    for raw in rows:
        if raw:
            return int(raw)`, `def numbers(rows):
    return [int(raw) for raw in rows if raw]`, `def numbers(rows):
    for raw in rows:
        yield int(raw)`],
    hints: ['Це звичайний цикл із умовою, але список збирати не потрібно.', 'Там, де ставили б append, постав yield із числом.'],
    explain: 'yield віддає одне значення й ставить функцію на паузу. Наступне значення рахується лише тоді, коли його попросять.',
    then: {
      kind: 'line', quote: 'yield int(raw)', ask: "Що станеться в момент виклику numbers(['5', 'x']), якщо результат ще ніхто не читає?",
      options: ['Створиться генератор, код функції ще не почнеться', 'Буде ValueError через x', 'Повернеться число 5'],
      explain: 'Код генератора починає працювати з першого next() або циклу. Тому й помилка з’явиться лише під час читання.',
      proof: `(ns := {}, exec("def f(rows):\\n    for raw in rows:\\n        yield int(raw)", ns), type(ns['f'](['x'])).__name__ == 'generator' and _raises(lambda: next(ns['f'](['x'])), ValueError))[2]`,
    },
  },
  {
    id: 'python-13-10', kind: 'code', title: 'Чому сума нуль',
    start: `def summary(rows):
    good = (x for x in rows if x is not None)
    return len(list(good)), sum(good)

print(summary([4, None, 6]))`,
    text: 'Функція summary(rows) має повернути пару: кількість значень, які не дорівнюють None, та їхню суму. Зараз сума завжди 0. Виправ функцію, останній рядок не змінюй.',
    stdout: '(2, 10)',
    tests: [
      { name: 'нуль теж значення', call: 'summary([0, None])', want: '(1, 0)' },
      { name: 'порожній список', call: 'summary([])', want: '(0, 0)' },
    ],
    right: [`def summary(rows):
    good = [x for x in rows if x is not None]
    return len(good), sum(good)

print(summary([4, None, 6]))`, `def summary(rows):
    count = total = 0
    for x in rows:
        if x is not None:
            count += 1
            total += x
    return count, total

print(summary([4, None, 6]))`],
    wrong: [`def summary(rows):
    good = [x for x in rows if x]
    return len(good), sum(good)

print(summary([4, None, 6]))`, `def summary(rows):
    good = (x for x in rows if x is not None)
    total = sum(good)
    return len(list(good)), total

print(summary([4, None, 6]))`],
    hints: ['Порахуй, скільки разів код читає good.', 'Круглі дужки створюють генератор, а квадратні список. Список можна читати скільки завгодно.'],
    explain: 'list(good) забрав усі значення, і для sum() нічого не лишилося. Якщо дані потрібні двічі, збери список.',
    then: {
      kind: 'line', quote: 'good = [', ask: 'Чому тут потрібен список, а не генератор?',
      options: ['Дані читаються двічі, а генератор проходять лише раз', 'Генератор не вміє пропускати None', 'sum() не приймає генератори'],
      explain: 'Для одного проходу генератора вистачило б, і sum() його приймає. Другий прохід уже порожній.',
      proof: '(g := (x for x in [4, None, 6] if x is not None), sum(g), sum(g))[1:] == (10, 0)',
    },
  },
  {
    id: 'python-13-11', kind: 'code', title: 'Файл рядок за рядком',
    files: { 'sensors.csv': 'sensor;value\nS1;71.5\nS2;68\n\nS1;140.2\n', 'empty.csv': 'sensor;value\n' },
    text: 'У файлі показання датчиків: перший рядок це заголовок sensor;value, далі дані через крапку з комою. Трапляються порожні рядки. Напиши генератор read_values(path): він пропускає заголовок і порожні рядки та віддає value кожного рядка як float. Увесь файл у пам’ять не завантажуй.',
    tests: [
      { name: 'усі значення', call: "list(read_values('sensors.csv'))", want: '[71.5, 68.0, 140.2]' },
      { name: 'це генератор', call: "next(read_values('sensors.csv'))", want: '71.5' },
      { name: 'лише заголовок', call: "list(read_values('empty.csv'))", want: '[]' },
    ],
    right: [`def read_values(path):
    with open(path, encoding='utf-8') as f:
        next(f)
        for line in f:
            if line.strip():
                yield float(line.split(';')[1])`, `import csv

def read_values(path):
    with open(path, encoding='utf-8', newline='') as f:
        for row in csv.DictReader(f, delimiter=';'):
            yield float(row['value'])`],
    wrong: [`def read_values(path):
    with open(path, encoding='utf-8') as f:
        for line in f:
            if line.strip():
                yield float(line.split(';')[1])`, `def read_values(path):
    with open(path, encoding='utf-8') as f:
        next(f)
        return [float(line.split(';')[1]) for line in f if line.strip()]`, `def read_values(path):
    with open(path, encoding='utf-8') as f:
        next(f)
        for line in f:
            yield float(line.split(';')[1])`],
    hints: ['Файл можна читати циклом for, рядок за рядком. Один рядок наперед забирає next(f).', 'У циклі перевір line.strip(), розділи рядок за ; і віддай друге поле через yield.'],
    explain: 'У пам’яті одночасно лише один рядок, тому розмір файлу не має значення. Файл лишається відкритим, доки генератор читають.',
    then: {
      kind: 'change', title: 'Лише один датчик', text: 'Додай другий параметр sensor. Генератор має віддавати значення лише цього датчика.',
      tests: [
        { name: 'датчик S1', call: "list(read_values('sensors.csv', 'S1'))", want: '[71.5, 140.2]' },
        { name: 'датчик S2', call: "next(read_values('sensors.csv', 'S2'))", want: '68.0' },
        { name: 'такого датчика немає', call: "list(read_values('sensors.csv', 'S9'))", want: '[]' },
      ],
      explain: 'Зайві рядки відсіюються ще під час читання й далі не потрапляють.',
      right: [`def read_values(path, sensor):
    with open(path, encoding='utf-8') as f:
        next(f)
        for line in f:
            if line.strip():
                name, value = line.split(';')
                if name == sensor:
                    yield float(value)`],
      wrong: [`def read_values(path, sensor):
    with open(path, encoding='utf-8') as f:
        next(f)
        for line in f:
            if line.strip():
                name, value = line.split(';')
                if name != sensor:
                    return
                yield float(value)`],
    },
  },
  {
    id: 'python-13-12', kind: 'code', title: 'Батчі з потоку',
    text: 'Базу зручно наповнювати порціями. Напиши генератор batches(rows, size), який віддає списки по size елементів. Останній список може бути коротшим, але не порожнім. rows може бути генератором, тому len() і зрізи для нього не працюють.',
    tests: [
      { name: 'останній коротший', call: 'list(batches([1, 2, 3, 4, 5], 2))', want: '[[1, 2], [3, 4], [5]]' },
      { name: 'на вході генератор', call: 'list(batches((x for x in [1, 2, 3]), 2))', want: '[[1, 2], [3]]' },
      { name: 'ділиться націло', call: 'list(batches([1, 2, 3, 4], 2))', want: '[[1, 2], [3, 4]]' },
      { name: 'немає рядків', call: 'list(batches([], 3))', want: '[]' },
    ],
    right: [`def batches(rows, size):
    batch = []
    for row in rows:
        batch.append(row)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch`],
    wrong: [`def batches(rows, size):
    batch = []
    for row in rows:
        batch.append(row)
        if len(batch) == size:
            yield batch
            batch = []`, `def batches(rows, size):
    for i in range(0, len(rows), size):
        yield rows[i:i + size]`, `def batches(rows, size):
    batch = []
    for row in rows:
        batch.append(row)
        if len(batch) == size:
            yield batch
            batch.clear()
    if batch:
        yield batch`],
    hints: ['Накопичуй елементи в списку й віддавай його, коли набралося size.', 'Після yield почни новий список. Після циклу перевір, чи щось лишилося.'],
    explain: 'У пам’яті лежить одна порція, хоч би скільки було рядків. Новий список замість clear() потрібен, щоб уже віддана порція не змінилася.',
    then: {
      kind: 'change', title: 'Номер порції', text: 'Для журналу потрібен номер. Віддавай пару: номер порції від 1 і сам список.',
      tests: [
        { name: 'три порції', call: 'list(batches([1, 2, 3, 4, 5], 2))', want: '[(1, [1, 2]), (2, [3, 4]), (3, [5])]' },
        { name: 'на вході генератор', call: 'list(batches((x for x in [7, 8]), 2))', want: '[(1, [7, 8])]' },
        { name: 'немає рядків', call: 'list(batches([], 3))', want: '[]' },
      ],
      explain: 'Змінні генератора зберігаються між yield, тому лічильник живе просто всередині функції.',
      right: [`def batches(rows, size):
    n, batch = 1, []
    for row in rows:
        batch.append(row)
        if len(batch) == size:
            yield n, batch
            n, batch = n + 1, []
    if batch:
        yield n, batch`],
      wrong: [`def batches(rows, size):
    n, batch = 1, []
    for row in rows:
        batch.append(row)
        if len(batch) == size:
            yield n, batch
            batch = []
    if batch:
        yield n, batch`],
    },
  },
  // ---- перевірка А
  { id: 'python-13-a1', kind: 'code', title: 'Залишок на складі', text: 'Створи клас Stock з атрибутами name і qty, які передають під час створення. Метод take(n) зменшує qty на n і повертає новий залишок. Якщо n більше за qty, він піднімає ValueError, а qty не змінюється.',
    tests: [
      { name: 'взяти частину', call: "Stock('Bolt', 100).take(30)", want: '70' },
      { name: 'взяти двічі', call: "(s := Stock('Bolt', 100), s.take(30), s.take(20), s.qty)[3]", want: '50' },
      { name: 'взяти все', call: "Stock('Bolt', 5).take(5)", want: '0' },
      { name: 'забагато', call: "(s := Stock('Bolt', 5), _raises(lambda: s.take(6), ValueError), s.qty)[1:]", want: '(True, 5)' },
      { name: 'назва збережена', call: "Stock('Grease', 1).name", want: "'Grease'" },
    ],
    right: [`class Stock:
    def __init__(self, name, qty):
        self.name = name
        self.qty = qty

    def take(self, n):
        if n > self.qty:
            raise ValueError(f'{self.name}: є лише {self.qty}')
        self.qty -= n
        return self.qty`],
    wrong: [`class Stock:
    def __init__(self, name, qty):
        self.name = name
        self.qty = qty

    def take(self, n):
        return self.qty - n`, `class Stock:
    def __init__(self, name, qty):
        self.name = name
        self.qty = qty

    def take(self, n):
        self.qty -= n
        if self.qty < 0:
            raise ValueError('забагато')
        return self.qty`],
    explain: 'Об’єкт зберігає залишок між викликами. Перевірка стоїть до віднімання, тому невдала спроба нічого не псує.' },
  { id: 'python-13-a2', kind: 'choice', text: 'Що виведе цей код?', code: `class Counter:
    def __init__(self):
        self.n = 0

    def add(self):
        self.n += 1

a = Counter()
b = Counter()
c = a
a.add()
c.add()
print(a.n, b.n, c.n)`, options: ['2 0 2', '1 0 1', '2 2 2', '1 0 2'],
    explain: 'c = a не створює нового об’єкта, це друга назва того самого. b створено окремо, тому його лічильник не змінився.' },
  { id: 'python-13-a3', kind: 'code', title: 'Замовлення з підписом', text: 'Створи dataclass Order з полями id (int), product (str) і qty (int) зі значенням 1 за замовчуванням. Метод label() повертає текст на зразок «101: Frame x 1».',
    tests: [
      { name: 'кількість за замовчуванням', call: "Order(101, 'Frame').label()", want: "'101: Frame x 1'" },
      { name: 'своя кількість', call: "Order(102, 'Door', 40).label()", want: "'102: Door x 40'" },
      { name: 'однакові замовлення рівні', call: "Order(1, 'Frame', 2) == Order(1, 'Frame', 2)", want: 'True' },
    ],
    right: [`from dataclasses import dataclass

@dataclass
class Order:
    id: int
    product: str
    qty: int = 1

    def label(self):
        return f'{self.id}: {self.product} x {self.qty}'`],
    wrong: [`class Order:
    def __init__(self, id, product, qty=1):
        self.id = id
        self.product = product
        self.qty = qty

    def label(self):
        return f'{self.id}: {self.product} x {self.qty}'`, `from dataclasses import dataclass

@dataclass
class Order:
    id: int
    product: str
    qty: int = 1

    def label():
        return f'{id}: {product} x {qty}'`],
    explain: 'dataclass створює __init__ і порівняння, а метод дописують, як у звичайному класі: з self.' },
  { id: 'python-13-a4', kind: 'bug', title: 'Клас не створюється', text: 'Python показав: ValueError: mutable default. Який рядок треба змінити?', code: `from dataclasses import dataclass

@dataclass
class Line:
    name: str
    machines: list = []
    active: bool = True`, lines: [6],
    explain: 'Список за замовчуванням був би спільним, тому dataclass його забороняє. Потрібно field(default_factory=list).' },
  { id: 'python-13-a5', kind: 'code', title: 'Наростаюча сума', text: 'Напиши генератор running_total(values): після кожного числа він віддає суму всіх чисел від початку до нього включно.',
    tests: [
      { name: 'три числа', call: 'list(running_total([10, 20, 5]))', want: '[10, 30, 35]' },
      { name: 'порожній список', call: 'list(running_total([]))', want: '[]' },
      { name: 'це генератор', call: 'next(running_total([7, 1]))', want: '7' },
      { name: 'на вході генератор', call: 'list(running_total(x for x in [1, 1, 1]))', want: '[1, 2, 3]' },
    ],
    right: [`def running_total(values):
    total = 0
    for value in values:
        total += value
        yield total`],
    wrong: [`def running_total(values):
    total = 0
    for value in values:
        total += value
    yield total`, `def running_total(values):
    result, total = [], 0
    for value in values:
        total += value
        result.append(total)
    return result`, `def running_total(values):
    total = 0
    for value in values:
        yield total
        total += value`],
    explain: 'Змінна total зберігається між yield. Після циклу yield спрацював би лише раз.' },
  { id: 'python-13-a6', kind: 'code', title: 'Найгірший верстат', start: LOGS, text: 'Клас StopLog готовий, не змінюй його. Створи клас Report, який приймає список об’єктів StopLog і зберігає його в атрибуті logs. Метод worst() повертає назву верстата з найбільшою сумою простоїв. Якщо список порожній, повертає None. Якщо суми однакові, повертає першого.',
    tests: [
      { name: 'два верстати', call: "Report([StopLog('M1', [12, 8]), StopLog('M2', [45])]).worst()", want: "'M2'" },
      { name: 'багато коротких простоїв', call: "Report([StopLog('M1', [20, 20, 20]), StopLog('M2', [45])]).worst()", want: "'M1'" },
      { name: 'порожній список', call: 'Report([]).worst()', want: 'None' },
      { name: 'однакові суми', call: "Report([StopLog('M3', [5]), StopLog('M1', [5])]).worst()", want: "'M3'" },
    ],
    right: [`${LOGS}
class Report:
    def __init__(self, logs):
        self.logs = logs

    def worst(self):
        if not self.logs:
            return None
        return max(self.logs, key=lambda log: log.total()).machine`, `${LOGS}
class Report:
    def __init__(self, logs):
        self.logs = logs

    def worst(self):
        best = None
        for log in self.logs:
            if best is None or log.total() > best.total():
                best = log
        return best.machine if best else None`],
    wrong: [`${LOGS}
class Report:
    def __init__(self, logs):
        self.logs = logs

    def worst(self):
        return max(self.logs, key=lambda log: log.total()).machine`, `${LOGS}
class Report:
    def __init__(self, logs):
        self.logs = logs

    def worst(self):
        if not self.logs:
            return None
        return max(self.logs, key=lambda log: max(log.stops)).machine`],
    explain: 'Report не рахує простої сам, а питає кожен журнал через total(). Це і є композиція.' },
  // ---- перевірка Б
  { id: 'python-13-b1', kind: 'code', title: 'Полагодь клас датчика',
    start: `class Sensor:
    def __init__(self, name, limit):
        self.name = name
        limit = limit

    def is_ok(value):
        return value <= self.limit`,
    text: 'У класі дві помилки. Виправ їх. Метод is_ok(value) повертає True, якщо value не більше за limit датчика, інакше False.',
    tests: [
      { name: 'у межах норми', call: "Sensor('S1', 90).is_ok(71.5)", want: 'True' },
      { name: 'рівно на межі', call: "Sensor('S1', 90).is_ok(90)", want: 'True' },
      { name: 'вище за межу', call: "Sensor('S2', 50).is_ok(71.5)", want: 'False' },
    ],
    right: [`class Sensor:
    def __init__(self, name, limit):
        self.name = name
        self.limit = limit

    def is_ok(self, value):
        return value <= self.limit`],
    wrong: [`class Sensor:
    def __init__(self, name, limit):
        self.name = name
        limit = limit

    def is_ok(self, value):
        return value <= self.limit`, `class Sensor:
    def __init__(self, name, limit):
        self.name = name
        self.limit = limit

    def is_ok(value):
        return value <= self.limit`],
    explain: 'Щоб значення лишилося в об’єкті, його записують у self. Кожен метод отримує об’єкт першим параметром.' },
  { id: 'python-13-b2', kind: 'choice', text: 'Що виведе цей код?', code: `def parts():
    yield 'Frame'
    yield 'Door'
    yield 'Panel'

gen = parts()
print(next(gen))
print(len(list(gen)))
print(len(list(gen)))`, options: ['Frame 2 0', 'Frame 3 3', 'Frame 2 2', 'Frame 3 0'],
    explain: 'next() забрав перше значення, list() решту два. Після цього генератор порожній.' },
  { id: 'python-13-b3', kind: 'code', title: 'Партія вимірів', text: 'Створи dataclass Batch з полями id (int) і values (список, за замовчуванням власний порожній). Метод add(value) додає вимір до values. Метод average() повертає середнє, а якщо вимірів немає, None.',
    tests: [
      { name: 'середнє двох вимірів', call: 'Batch(7, [10, 20]).average()', want: '15' },
      { name: 'вимірів немає', call: 'Batch(7).average()', want: 'None' },
      { name: 'додавання', call: '(b := Batch(7), b.add(4), b.add(6), b.average())[3]', want: '5' },
      { name: 'партії окремі', call: '(a := Batch(1), b := Batch(2), a.add(4), b.values)[3]', want: '[]' },
      { name: 'однакові партії рівні', call: 'Batch(1, [5]) == Batch(1, [5])', want: 'True' },
    ],
    right: [`from dataclasses import dataclass, field

@dataclass
class Batch:
    id: int
    values: list = field(default_factory=list)

    def add(self, value):
        self.values.append(value)

    def average(self):
        if not self.values:
            return None
        return sum(self.values) / len(self.values)`],
    wrong: [`from dataclasses import dataclass, field

@dataclass
class Batch:
    id: int
    values: list = field(default_factory=list)

    def add(self, value):
        self.values.append(value)

    def average(self):
        return sum(self.values) / len(self.values)`, `class Batch:
    def __init__(self, id, values=[]):
        self.id = id
        self.values = values

    def add(self, value):
        self.values.append(value)

    def average(self):
        if not self.values:
            return None
        return sum(self.values) / len(self.values)`],
    explain: 'default_factory=list дає кожній партії новий список. Без перевірки порожня партія зупинила б код діленням на нуль.' },
  { id: 'python-13-b4', kind: 'bug', title: 'Генератор, який ним не є', text: 'Код має вивести [1, 2], але зупиняється: int object is not iterable. Який рядок треба виправити?', code: `def read_ids(rows):
    for row in rows:
        return row['id']

rows = [{'id': 1}, {'id': 2}]
print(list(read_ids(rows)))`, lines: [3],
    explain: 'return завершує функцію на першому рядку й повертає число. yield віддав би всі id по черзі.' },
  { id: 'python-13-b5', kind: 'code', title: 'Помилки з журналу',
    files: { 'run.log': 'INFO старт\nERROR датчик S2 мовчить\nWARNING тиск низький\nERROR файл порожній\n', 'ok.log': 'INFO старт\nINFO без ERROR\n' },
    text: 'Напиши генератор error_lines(path). Він читає файл журналу рядок за рядком і для кожного рядка, що починається з ERROR, віддає пару: номер рядка від 1 і текст рядка без переходу на новий рядок у кінці.',
    tests: [
      { name: 'дві помилки', call: "list(error_lines('run.log'))", want: "[(2, 'ERROR датчик S2 мовчить'), (4, 'ERROR файл порожній')]" },
      { name: 'це генератор', call: "next(error_lines('run.log'))", want: "(2, 'ERROR датчик S2 мовчить')" },
      { name: 'помилок немає', call: "list(error_lines('ok.log'))", want: '[]' },
    ],
    right: [`def error_lines(path):
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, start=1):
            if line.startswith('ERROR'):
                yield n, line.strip()`],
    wrong: [`def error_lines(path):
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, start=1):
            if line.startswith('ERROR'):
                yield n, line`, `def error_lines(path):
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, start=1):
            if 'ERROR' in line:
                yield n, line.strip()`, `def error_lines(path):
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f):
            if line.startswith('ERROR'):
                yield n, line.strip()`],
    explain: 'enumerate працює і з файлом, не завантажуючи його цілком. Навіть великий журнал читається по одному рядку.' },
  { id: 'python-13-b6', kind: 'code', title: 'Кроки по черзі', start: STEPS, text: 'Дві функції кроків готові, не змінюй їх. Створи клас Pipeline, який приймає список функцій і зберігає його в атрибуті steps. Метод run(rows) передає rows першій функції, її результат другій і так далі, а потім повертає останній результат. Якщо кроків немає, повертає rows.',
    tests: [
      { name: 'два кроки', call: "Pipeline([strip_names, drop_empty]).run([' M1 ', '  ', 'M2'])", want: "['M1', 'M2']" },
      { name: 'порядок кроків важливий', call: "Pipeline([drop_empty, strip_names]).run([' M1 ', '  '])", want: "['M1', '']" },
      { name: 'кроків немає', call: "Pipeline([]).run(['M1'])", want: "['M1']" },
    ],
    right: [`${STEPS}
class Pipeline:
    def __init__(self, steps):
        self.steps = steps

    def run(self, rows):
        for step in self.steps:
            rows = step(rows)
        return rows`],
    wrong: [`${STEPS}
class Pipeline:
    def __init__(self, steps):
        self.steps = steps

    def run(self, rows):
        for step in self.steps:
            result = step(rows)
        return result`, `${STEPS}
class Pipeline:
    def __init__(self, steps):
        self.steps = steps

    def run(self, rows):
        for step in self.steps:
            rows = step(rows)
            return rows`],
    explain: 'Pipeline лише запускає кроки, а сама обробка лишається у функціях. Новий крок додають до списку, клас не змінюється.' },
]

export const gaps = {
  p106: [['@property', '='], ['@dataclass', ':']],
  p101: [['def', '__init__', 'self'], ['class', 'init', 'self'], ['class', '__init__', 'name']],
  p117: [['return'], ['print'], ['append']],
}

export const outs: Record<string, string[]> = {
  p102: ['Job', 'name', 'self.name'],
  p107: ["Config('api', 1000)", "Config(source='api')", 'Config'],
  p118: ['3 3', '0 3', '3 2'],
  p119: ['[[1, 2], [3, 4]]', '[[1, 2], [3, 4], [5, None]]', '[1, 2, 3, 4, 5]'],
}

export const topic: Topic = {
  id: 'python-13', name: 'ООП і генератори', sub: 'Збирати дані й дії в клас та читати великі дані частинами.',
  can: ['написати клас з атрибутами й методами', 'описати налаштування через dataclass', 'обробити великий файл генератором, порціями'],
  atWork: 'Джерело й налаштування лежать в окремих об’єктах, а файл на мільйони рядків іде в базу порціями й не займає всю пам’ять.',
  lessons: [
    {
      id: 'python-13-1', title: 'Клас, об’єкт, self', file: '13_class.py',
      tasks: ['p101', 'p105', 'python-13-01', 'p103', 'python-13-02', 'p102', 'p104', 'python-13-03', 'python-13-04'],
      theory: [
        { title: 'Клас це шаблон, об’єкт це екземпляр', text: '__init__ запускається під час створення об’єкта. self означає саме цей об’єкт, а все, що записано через self, лишається в ньому.',
          code: `class Machine:
    def __init__(self, name, line):
        self.name = name
        self.line = line

press = Machine('M1', 'L1')
mill = Machine('M3', 'L2')
print(press.name, press.line)
print(mill.name, mill.line)`, tryIt: 'Додай рядок press.line = \'L2\' перед першим print(). Чи змінився mill?', mistake: 'Забути self. перед назвою. Тоді це звичайна змінна, яка зникне після __init__.' },
        { title: 'Метод працює зі станом об’єкта', text: 'Метод це функція всередині класу. Перший параметр self Python передає сам, тому у виклику його не пишуть.',
          code: `class Shift:
    def __init__(self):
        self.total = 0

    def add(self, qty):
        self.total += qty

shift = Shift()
shift.add(40)
shift.add(2)
print(shift.total)`, tryIt: 'Створи другу зміну й виведи її total.', mistake: 'def add(qty): без self. Виклик дасть TypeError про кількість аргументів.' },
        { title: '__repr__ показує об’єкт людині', text: 'Без нього print() виводить назву класу й адресу в пам’яті. __repr__ повертає текст, який видно у виводі, списку й журналі.',
          code: `class Reading:
    def __init__(self, sensor, value):
        self.sensor = sensor
        self.value = value

    def __repr__(self):
        return f'Reading({self.sensor}, {self.value})'

print(Reading('S1', 71.5))
print([Reading('S2', 68)])`, tryIt: 'Закоментуй два рядки методу __repr__ і порівняй вивід.', mistake: 'print() усередині __repr__ замість return. Метод має повернути текст.' },
      ],
    },
    {
      id: 'python-13-2', title: 'dataclass і композиція', file: '13_dataclass.py',
      tasks: ['p107', 'p108', 'p106', 'python-13-05', 'p109', 'python-13-06', 'p110', 'python-13-07', 'p111', 'python-13-08'],
      theory: [
        { title: 'dataclass для даних', text: '@dataclass над класом сам створює __init__, __repr__ і порівняння. Поле це назва й тип, а значення за замовчуванням ставлять після =.',
          code: `from dataclasses import dataclass

@dataclass
class Config:
    source: str
    batch_size: int = 1000

config = Config('api')
print(config)
print(config == Config('api', 1000))`, tryIt: 'Передай другим аргументом 500 і подивись на обидва рядки.', mistake: 'Поле без значення після поля зі значенням. Обов’язкові поля мають стояти першими.' },
        { title: 'Списку потрібен default_factory', text: 'Список змінний, тому один список на всі об’єкти небезпечний. field(default_factory=list) створює новий список для кожного об’єкта.',
          code: `from dataclasses import dataclass, field

@dataclass
class Line:
    name: str
    machines: list = field(default_factory=list)

first, second = Line('L1'), Line('L2')
first.machines.append('M1')
print(first)
print(second)`, tryIt: 'Заміни field(default_factory=list) на [] і прочитай помилку.', mistake: 'default_factory=[] або list() з дужками. Потрібна сама функція list, без виклику.' },
        { title: 'Об’єкт користується іншими об’єктами', text: 'Композиція (composition) означає, що один об’єкт містить інші й викликає їх. Для pipeline це простіше за складну ієрархію класів. А якщо треба лише один розрахунок, вистачить функції.',
          code: `class Client:
    def fetch(self):
        return [71, 140, 68]

class Pipeline:
    def __init__(self, client, limit):
        self.client = client
        self.limit = limit

    def run(self):
        return [x for x in self.client.fetch() if x <= self.limit]

print(Pipeline(Client(), 100).run())`, tryIt: 'Зміни 100 на 70.', mistake: 'Клас з одним методом і без стану. Функція робить те саме коротше.' },
      ],
    },
    {
      id: 'python-13-3', title: 'Генератори й порції', file: '13_generators.py',
      tasks: ['p117', 'python-13-09', 'p118', 'python-13-10', 'p120', 'python-13-11', 'p119', 'python-13-12'],
      theory: [
        { title: 'yield віддає значення по одному', text: 'Функція з yield це генератор. Вона віддає значення, стає на паузу й продовжує з того самого місця, коли попросять наступне.',
          code: `def readings():
    print('читаю перше')
    yield 71
    print('читаю друге')
    yield 68

for value in readings():
    print('отримано', value)`, tryIt: 'Заміни цикл на print(next(readings())). Скільки разів відбудеться читання?', mistake: 'Чекати результату одразу після виклику. readings() лише створює генератор, код почне працювати під час читання.' },
        { title: 'Генератор проходять один раз', text: 'Після першого проходу він порожній. Якщо дані потрібні двічі, збери їх у список через list().',
          code: `parts = [40, 0, 95]
gen = (x for x in parts if x > 0)
print(sum(gen))
print(sum(gen))

saved = [x for x in parts if x > 0]
print(sum(saved), len(saved))`, tryIt: 'Заміни круглі дужки в gen на квадратні й порівняй другий рядок.', mistake: 'Вивести list(gen) для перевірки, а потім читати gen у циклі. Цикл нічого не отримає.' },
        { title: 'Великий файл читають частинами', text: 'Файл у циклі for дає рядок за рядком. Генератор передає їх далі, тож у пам’яті ніколи не лежить увесь файл.',
          files: { 'log.txt': '120\n95\n\n140\n' },
          code: `def read_numbers(path):
    with open(path, encoding='utf-8') as f:
        for line in f:
            if line.strip():
                yield int(line)

total = 0
for n in read_numbers('log.txt'):
    total += n
print('Сума:', total)`, tryIt: 'Прибери цикл і запиши те саме через sum(read_numbers(\'log.txt\')).', mistake: 'f.readlines() або f.read() на файлі в кілька гігабайтів. Уся пам’ять піде на один список.' },
      ],
    },
  ],
  checks: [
    ['python-13-a1', 'python-13-a2', 'python-13-a3', 'python-13-a4', 'python-13-a5', 'python-13-a6'],
    ['python-13-b1', 'python-13-b2', 'python-13-b3', 'python-13-b4', 'python-13-b5', 'python-13-b6'],
  ],
  weak: { 'python-13-a1': 1, 'python-13-a2': 1, 'python-13-a3': 2, 'python-13-a4': 2, 'python-13-a5': 3, 'python-13-a6': 2, 'python-13-b1': 1, 'python-13-b2': 3, 'python-13-b3': 2, 'python-13-b4': 3, 'python-13-b5': 3, 'python-13-b6': 2 },
}
