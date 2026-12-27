/** Навчальна заміна бібліотеки requests. Сервер завдання це функція reply(r), де r має method, url, params, headers, json, timeout і n (який це запит).
 *  Повертає (код, тіло) або (код, тіло, заголовки); може підняти Timeout чи ConnectionError. time.sleep не чекає, а записує паузу. */
export const REQUESTS = `
import json as _json, sys as _sys, time as _time, types as _types
from urllib.parse import parse_qsl as _qsl, urlencode as _enc

m = _types.ModuleType('requests')
class RequestException(OSError):
    def __init__(self, *args, response=None):
        super().__init__(*args)
        self.response = response
class HTTPError(RequestException): pass
class ConnectionError(RequestException): pass
class Timeout(RequestException): pass
class JSONDecodeError(RequestException, ValueError): pass
class Response:
    def __init__(self, url, status, body, headers):
        self.url, self.status_code, self.headers = url, status, headers
        self.text = body if isinstance(body, str) else _json.dumps(body, ensure_ascii=False)
        self.ok = status < 400
    def json(self):
        try: return _json.loads(self.text)
        except ValueError as e: raise JSONDecodeError(str(e)) from None
    def raise_for_status(self):
        if not self.ok: raise HTTPError(f'{self.status_code} Error for url: {self.url}', response=self)
    def __repr__(self): return f'<Response [{self.status_code}]>'

m.calls, m.sleeps = [], []
def request(method, url, *, params=None, headers=None, json=None, timeout=None):
    base, _, query = url.partition('?')
    sent = dict(_qsl(query)) | {k: str(v) for k, v in (params or {}).items() if v is not None}
    r = _types.SimpleNamespace(method=method.upper(), url=base, params=sent, headers=dict(headers or {}), json=json, timeout=timeout, n=len(m.calls) + 1)
    m.calls.append(r)
    if len(m.calls) > 50: raise RuntimeError('понад 50 запитів: перевір, чи цикл колись закінчується')
    status, body, *more = server['reply'](r)
    return Response(base + ('?' + _enc(sent) if sent else ''), status, body, more[0] if more else {})
def _verb(method):
    def call(url, params=None, **kw): return request(method, url, params=params, **kw)
    return call
class Session:
    def __init__(self): self.headers = {}
    def request(self, method, url, headers=None, **kw): return request(method, url, headers=self.headers | (headers or {}), **kw)
    def get(self, url, **kw): return self.request('GET', url, **kw)
    def post(self, url, **kw): return self.request('POST', url, **kw)
    def __enter__(self): return self
    def __exit__(self, *_): pass
m.get, m.put, m.patch, m.delete = map(_verb, ('GET', 'PUT', 'PATCH', 'DELETE'))
m.post = lambda url, json=None, **kw: request('POST', url, json=json, **kw)
m.exceptions = _types.ModuleType('requests.exceptions')
for c in (RequestException, HTTPError, ConnectionError, Timeout, JSONDecodeError):
    c.__module__ = 'requests.exceptions'
    setattr(m, c.__name__, c); setattr(m.exceptions, c.__name__, c)
m.Session, m.Response, m.request = Session, Response, request
server = {'Timeout': Timeout, 'ConnectionError': ConnectionError}
exec(reply_code, server)
_sys.modules['requests'], _sys.modules['requests.exceptions'] = m, m.exceptions
if not hasattr(_time, '_sleep'): _time._sleep = _time.sleep
_time.sleep = lambda s: m.sleeps.append(s)
`
/** Прибирає навчальний модуль, щоб наступний код без сервера його не побачив. */
export const NO_REQUESTS = `
import sys, time
for name in ('requests', 'requests.exceptions'): sys.modules.pop(name, None)
if hasattr(time, '_sleep'): time.sleep = time._sleep
`
