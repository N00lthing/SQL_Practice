import type { PyCode, PyTest } from '../content/types'
import type { PyTask } from '../content/probe'

/** Помічники для тестів. _main запускає весь код ще раз з іншим введенням, _out ловить вивід функції,
 *  _vars підставляє інші початкові значення змінних і повертає вираз: так видно, що відповідь не вписано руками. */
export const HELPERS = `
import contextlib as _ctx, io as _io, sys as _sys
def _raises(f, error=Exception):
    try: f()
    except error: return True
    return False
def _out(f):
    with _ctx.redirect_stdout(_io.StringIO()) as s: f()
    return s.getvalue().rstrip()
def _main(lines=()):
    keep, _sys.stdin = _sys.stdin, _io.StringIO(''.join(f'{x}\\n' for x in lines))
    try: return _out(lambda: exec(compile(_source, 'main.py', 'exec'), {'__name__': '__main__'}))
    finally: _sys.stdin = keep
def _vars(new, want):
    import ast
    tree, left = ast.parse(_source, 'main.py'), dict(new)
    for x in tree.body:
        name = x.targets[0].id if isinstance(x, ast.Assign) and isinstance(x.targets[0], ast.Name) else None
        if name in left: x.value = ast.copy_location(ast.parse(repr(left.pop(name)), mode='eval').body, x.value)
    if left: raise AssertionError(f'не знайдено змінну {next(iter(left))}, вона потрібна для перевірки')
    space = {'__name__': '__main__'}
    with _ctx.redirect_stdout(_io.StringIO()): exec(compile(ast.fix_missing_locations(tree), 'main.py', 'exec'), space)
    return eval(want, space)
def _read(name):
    with open(name, encoding='utf-8') as f: return f.read()
def _same(a, b):
    plain = isinstance(a, (int, float)) and isinstance(b, (int, float))
    if plain and isinstance(a, bool) != isinstance(b, bool): return False
    if isinstance(a, float) and isinstance(b, (int, float)): return a == b or abs(a - b) < 1e-9
    return type(a) == type(b) and len(a) == len(b) and all(map(_same, a, b)) if isinstance(b, (list, tuple)) else bool(a == b)
`
const code = ({ call, want }: PyTest) => `${HELPERS}
_got, _want = (${call}), (${want})
if not _same(_got, _want):
    raise AssertionError(f'отримано {_got!r:.200}, а потрібно {_want!r:.200}.' + (' Функція нічого не повернула, перевір return.' if _got is None else ''))
`
export const pyTask = (t: PyCode): PyTask => ({ ...t, lang: 'python', tests: t.tests?.map((x) => ({ name: x.name, code: code(x) })) })
/** Приклад для екрана: перший тест без помічників. */
export const sample = (t: Pick<PyCode, 'tests' | 'stdout'>) => (t.stdout === undefined ? t.tests?.find((x) => !x.call.includes('_main(') && !/^_/.test(x.call)) : undefined)
