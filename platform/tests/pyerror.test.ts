import { describe, expect, it } from 'vitest'
import { explain } from '../src/check/pyerror'

const cases: [string, string][] = [
  ["AttributeError: 'dict' object has no attribute 'add'", 'словник'],
  ["AttributeError: 'NoneType' object has no attribute 'append'", 'None'],
  ["TypeError: 'NoneType' object is not subscriptable", 'None'],
  ["TypeError: 'NoneType' object is not iterable", 'None'],
  ["AttributeError: 'int' object has no attribute 'lower'", 'атрибута'],
  ["NameError: name 'total' is not defined", 'total'],
  ["UnboundLocalError: cannot access local variable 'x' where it is not associated with a value", 'область видимості'],
  ["IndentationError: expected an indented block after 'if' statement on line 1", 'двокрапкою'],
  ['IndentationError: unexpected indent', 'зайвий відступ'],
  ['IndentationError: unindent does not match any outer indentation level', 'попередніх рівнів'],
  ['TabError: inconsistent use of tabs and spaces in indentation', 'табуляцію'],
  ["SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?", 'порівняння'],
  ["SyntaxError: expected ':'", 'двокрапки'],
  ["SyntaxError: '(' was never closed", '('],
  ['SyntaxError: unterminated string literal (detected at line 1)', 'лапок'],
  ['SyntaxError: invalid syntax', 'розібрати'],
  ['TypeError: can only concatenate str (not "int") to str', 'склеювати'],
  ["TypeError: unsupported operand type(s) for +: 'int' and 'str'", 'операнди'],
  ["TypeError: greet() missing 1 required positional argument: 'name'", '1'],
  ['TypeError: greet() takes 1 positional argument but 2 were given', 'забагато'],
  ["TypeError: 'int' object is not callable", 'int'],
  ["TypeError: unhashable type: 'list'", 'list'],
  ["TypeError: 'str' object does not support item assignment", 'Рядки'],
  ["TypeError: 'tuple' object does not support item assignment", 'Кортежі'],
  ['TypeError: len() takes exactly one argument (0 given)', 'невідповідного типу'],
  ["ValueError: invalid literal for int() with base 10: 'abc'", 'ціле число'],
  ["ValueError: could not convert string to float: '1,5'", 'крапкою'],
  ['ValueError: not enough values to unpack (expected 3, got 2)', 'збігається'],
  ['ValueError: too many values to unpack (expected 2)', 'збігається'],
  ["KeyError: 'email'", 'email'],
  ['IndexError: list index out of range', 'Індекс'],
  ['ZeroDivisionError: division by zero', 'нуль'],
  ["FileNotFoundError: [Errno 2] No such file or directory: 'data.csv'", 'файл'],
  ["ModuleNotFoundError: No module named 'pandas'", 'модуля'],
  ['RecursionError: maximum recursion depth exceeded', 'рекурсії'],
  ['json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)', 'JSON'],
  ['EOFError: EOF when reading a line', 'input()'],
]

describe('explain', () => {
  it.each(cases)('%s -> contains %s', (message, word) => {
    expect(explain(message)).toContain(word)
  })

  it('returns undefined for unknown error', () => {
    expect(explain('RuntimeError: something unexpected')).toBeUndefined()
  })
})
