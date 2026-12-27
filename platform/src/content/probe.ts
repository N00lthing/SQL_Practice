type Base = { id: string; title: string; text: string; right: string[]; wrong: string[]; start?: string }
export type SqlTask = Base & { lang: 'sql'; setup: string; ordered?: boolean; probe?: string }
export type PyTask = Base & {
  lang: 'python'; stdin?: string[]; files?: Record<string, string>; api?: { reply: string }; stdout?: string
  tests?: { name: string; code: string }[]
}
export type Task = SqlTask | PyTask

const SHOP = `
CREATE TABLE customers (customer_id int PRIMARY KEY, first_name text, country text);
INSERT INTO customers VALUES (1,'Марія','Germany'),(2,'John','USA'),(3,'Georg','Germany'),(4,'Peter',NULL);
CREATE TABLE orders (order_id int PRIMARY KEY, customer_id int, order_date date, amount numeric(8,2));
INSERT INTO orders VALUES (1,1,'2026-01-05',120),(2,2,'2026-01-07',80),(3,1,'2026-01-19',200),
  (4,3,'2026-02-02',50),(5,2,'2026-02-11',80),(6,1,'2026-02-20',95);`

/** right[0] є еталоном. wrong: типові помилки, які перевірка мусить не зарахувати. */
export const TASKS: Task[] = [
  {
    id: 'probe-01', lang: 'sql', setup: SHOP, title: 'Останнє замовлення кожного клієнта',
    text: 'Виведи order_id, customer_id і order_date. Один рядок на клієнта.',
    right: [
      `SELECT order_id, customer_id, order_date FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS rn FROM orders
) t WHERE rn = 1;`,
      `SELECT DISTINCT ON (customer_id) order_id, customer_id, order_date FROM orders ORDER BY customer_id, order_date DESC`,
    ],
    wrong: [
      `SELECT order_id, customer_id, order_date FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn FROM orders
) t WHERE rn = 1;`,
      `SELECT order_id, customer_id, order_date FROM orders`,
    ],
  },
  {
    id: 'probe-02', lang: 'sql', setup: SHOP, ordered: true, title: 'Наростаюча сума',
    text: 'Виведи order_id і running_total: суму amount від першого замовлення до поточного. Порядок за order_id.',
    right: [
      `SELECT order_id, SUM(amount) OVER (ORDER BY order_id) AS running_total FROM orders ORDER BY order_id;`,
      `SELECT o.order_id, (SELECT SUM(amount) FROM orders p WHERE p.order_id <= o.order_id) AS running_total FROM orders o ORDER BY 1`,
    ],
    wrong: [
      `SELECT order_id, SUM(amount) OVER () AS running_total FROM orders ORDER BY order_id;`,
      `SELECT order_id, SUM(amount) OVER (ORDER BY order_id) AS running_total FROM orders ORDER BY order_id DESC;`,
      `SELECT order_id, SUM(amount) OVER (ORDER BY order_id) FROM orders ORDER BY order_id;`,
    ],
  },
  {
    id: 'probe-03', lang: 'sql', setup: SHOP, title: 'Ранг за сумою',
    text: 'Виведи order_id і place: місце за amount від найбільшої, без пропусків після однакових сум.',
    right: [`SELECT order_id, DENSE_RANK() OVER (ORDER BY amount DESC) AS place FROM orders;`],
    wrong: [
      `SELECT order_id, RANK() OVER (ORDER BY amount DESC) AS place FROM orders;`,
      `SELECT order_id, ROW_NUMBER() OVER (ORDER BY amount DESC, order_id) AS place FROM orders;`,
    ],
  },
  {
    id: 'probe-04', lang: 'sql', setup: SHOP, title: 'Клієнти без замовлень',
    text: 'Виведи first_name і country клієнтів, які нічого не замовили.',
    right: [
      `SELECT first_name, country FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL;`,
      `SELECT first_name, country FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)`,
    ],
    wrong: [
      `SELECT first_name, country FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id = NULL;`,
      `SELECT first_name, COALESCE(country, '') AS country FROM customers WHERE customer_id = 4;`,
    ],
  },
  {
    id: 'probe-05', lang: 'sql', setup: SHOP, title: 'Різниця з попереднім замовленням',
    text: 'Виведи order_id і diff: на скільки amount відрізняється від попереднього замовлення того самого клієнта. Для першого NULL.',
    right: [`SELECT order_id, amount - LAG(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS diff FROM orders;`],
    wrong: [
      `SELECT order_id, amount - LAG(amount) OVER (ORDER BY order_date) AS diff FROM orders;`,
      `SELECT order_id, COALESCE(amount - LAG(amount) OVER (PARTITION BY customer_id ORDER BY order_date), 0) AS diff FROM orders;`,
    ],
  },
  {
    id: 'probe-06', lang: 'sql', setup: SHOP, probe: 'SELECT * FROM orders', title: 'Знижка для одного клієнта',
    text: 'Зменш amount на 10% у всіх замовленнях клієнта 1.',
    right: [
      `UPDATE orders SET amount = amount * 0.9 WHERE customer_id = 1;`,
      `BEGIN; UPDATE orders SET amount = amount - amount / 10 WHERE customer_id = 1; COMMIT;`,
    ],
    wrong: [
      `UPDATE orders SET amount = amount * 0.9;`,
      `BEGIN; UPDATE orders SET amount = amount * 0.9 WHERE customer_id = 1;`,
      `SELECT * FROM orders WHERE customer_id = 1;`,
    ],
  },
  {
    id: 'probe-07', lang: 'python', title: 'Залиш перший запис із кожним id',
    text: 'Напиши load_unique(rows): поверни новий список без повторів id. Порядок зберігається.',
    start: 'def load_unique(rows):\n    ',
    tests: [
      { name: 'звичайний список', code: `assert load_unique([{'id': 1, 'n': 'a'}, {'id': 1, 'n': 'b'}, {'id': 2, 'n': 'c'}]) == [{'id': 1, 'n': 'a'}, {'id': 2, 'n': 'c'}]` },
      { name: 'порожній список', code: `assert load_unique([]) == []` },
      { name: 'порядок записів', code: `assert [r['id'] for r in load_unique([{'id': 3}, {'id': 1}, {'id': 3}])] == [3, 1]` },
    ],
    right: [
      `def load_unique(rows):\n    seen = set()\n    out = []\n    for r in rows:\n        if r['id'] not in seen:\n            seen.add(r['id'])\n            out.append(r)\n    return out`,
      `def load_unique(rows):\n    first = {}\n    for r in rows:\n        first.setdefault(r['id'], r)\n    return list(first.values())`,
    ],
    wrong: [
      `def load_unique(rows):\n    seen = {}\n    out = []\n    for r in rows:\n        if r['id'] not in seen:\n            seen.add(r['id'])\n            out.append(r)\n    return out`,
      `def load_unique(rows):\n    return list({r['id']: r for r in rows}.values())`,
    ],
  },
  {
    id: 'probe-08', lang: 'python', title: 'Два числа з клавіатури',
    text: 'Прочитай два рядки через input() і виведи їхню суму та добуток через пробіл. Для 8 і 1 це 9 8.',
    stdin: ['8', '1'], stdout: '9 8',
    right: [`a = int(input())\nb = int(input())\nprint(a + b, a * b)`],
    wrong: [`a = int(input())\nb = int(input())\nprint(a + b, a * b, sep='')`, `a = input()\nb = input()\nprint(a + b, 8)`],
  },
  {
    id: 'probe-09', lang: 'python', title: 'Сума з файлу',
    text: 'Файл sales.csv має стовпці city і amount. Поклади суму amount у змінну total.',
    files: { 'sales.csv': 'city,amount\nКиїв,10\nStuttgart,5\n' },
    tests: [{ name: 'сума', code: 'assert total == 15' }],
    right: [
      `import csv\nwith open('sales.csv', encoding='utf-8') as f:\n    total = sum(int(r['amount']) for r in csv.DictReader(f))`,
    ],
    wrong: [`import csv\nwith open('sales.csv', encoding='utf-8') as f:\n    total = ''.join(r['amount'] for r in csv.DictReader(f))`, `total = open('sale.csv').read()`],
  },
  {
    id: 'probe-10', lang: 'python', title: 'pandas: сума за містом',
    text: 'Є DataFrame df. Поклади в result суму amount для кожного city, як Series.',
    start: `import pandas as pd\ndf = pd.DataFrame({'city': ['A', 'B', 'A'], 'amount': [1, 2, 3]})\n`,
    tests: [{ name: 'суми', code: `assert result.to_dict() == {'A': 4, 'B': 2}` }],
    right: [`import pandas as pd\ndf = pd.DataFrame({'city': ['A', 'B', 'A'], 'amount': [1, 2, 3]})\nresult = df.groupby('city')['amount'].sum()`],
    wrong: [`import pandas as pd\ndf = pd.DataFrame({'city': ['A', 'B', 'A'], 'amount': [1, 2, 3]})\nresult = df.groupby('city')['amount'].count()`],
  },
]
