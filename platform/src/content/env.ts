import type { WorkTopic } from './types'

/** Python 18. Сценарій daily.py виконує tests/env.test.ts у справжньому Python. */
export const ENV: WorkTopic = {
  id: 'python-18', name: 'Середовище й розклад', short: 'середовище й розклад', about: '.venv, .env, журнал, Task Scheduler',
  result: 'Скрипт, який щодня запускається сам і пише в журнал, що зробив.',
  steps: [
    { title: 'Створи середовище проєкту', see: 'Останній рядок закінчується на data-training\\.venv',
      why: 'У .venv лежать бібліотеки лише цього проєкту, тому оновлення в одному не зламає інший. У Git папка не потрапляє: на іншому комп’ютері її створюють заново. Activate.ps1 вмикає середовище в цьому терміналі, на початку рядка з’явиться (.venv).',
      code: '# встанови Python із python.org, якщо команда py не працює\ncd data-training\npy -m venv .venv\n.venv\\Scripts\\Activate.ps1\npython -c "import sys; print(sys.prefix)"' },
    { title: 'Встанови бібліотеки й запиши версії', see: 'У requirements.txt кожна бібліотека має точну версію',
      why: 'pip freeze перелічує все, що встановлено в .venv, разом із тим, від чого залежать твої бібліотеки. Старий рядок із pandas заміниться на версію, з якою код справді працює. Відтворити середовище можна командою python -m pip install -r requirements.txt.',
      code: 'python -m pip install pandas python-dotenv\npython -m pip freeze | Out-File -Encoding ascii requirements.txt\nGet-Content requirements.txt' },
    { title: 'Винеси шлях до файлу в .env', see: 'У .env є SOURCE_FILE=data/stops.csv, а в .env.example лише SOURCE_FILE=',
      why: 'На твоєму комп’ютері й на сервері шляхи та паролі різні, а код той самий. Тому такі значення читають із .env, а в Git ідуть лише їхні назви.',
      code: '# створи data/stops.csv з трьома рядками: machine,minutes  M1,12  M2,35\n# допиши в .env рядок: SOURCE_FILE=data/stops.csv\n# допиши в .env.example рядок: SOURCE_FILE=\nGet-Content .env.example' },
    { title: 'Напиши скрипт із журналом', see: 'У daily.log є рядок з INFO: Рядків: 2, хвилин: 47',
      why: 'Коли скрипт запускає розклад, екрана ніхто не бачить, тому все важливе йде в журнал. Час у ньому записано в UTC, на це вказує Z: улітку й узимку години не плутаються. ROOT рахується від самого файлу, тож скрипт знайде дані з будь-якої папки.',
      code: '# створи src/daily.py з кодом нижче\npython src/daily.py\nGet-Content daily.log -Encoding utf8',
      file: { name: 'src/daily.py', text: `import csv
import logging
import os
import sys
import time
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / '.env')

logging.Formatter.converter = time.gmtime
logging.basicConfig(
    filename=ROOT / 'daily.log',
    encoding='utf-8',
    level=logging.INFO,
    format='%(asctime)s %(levelname)s %(message)s',
    datefmt='%Y-%m-%dT%H:%M:%SZ',
)


def main():
    source = ROOT / os.environ['SOURCE_FILE']
    with open(source, newline='', encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    minutes = sum(int(row['minutes']) for row in rows)
    logging.info('Рядків: %s, хвилин: %s', len(rows), minutes)


if __name__ == '__main__':
    try:
        main()
    except Exception:
        logging.exception('Запуск не вдався')
        sys.exit(1)` } },
    { title: 'Запусти з іншої папки й зламай навмисно', see: 'Перший запуск дає код 0, другий 1, а в daily.log є ERROR',
      why: 'Розклад стартує не з твоєї папки й не вмикає .venv, тому python.exe беруть за повним шляхом. Код завершення 0 означає успіх, будь-який інший помилку: саме на нього дивиться планувальник.',
      code: 'cd ..\ndata-training\\.venv\\Scripts\\python.exe data-training\\src\\daily.py\n$LASTEXITCODE\n# у .env зміни шлях на data/none.csv\ndata-training\\.venv\\Scripts\\python.exe data-training\\src\\daily.py\n$LASTEXITCODE\n# поверни в .env шлях data/stops.csv\ncd data-training\nGet-Content daily.log -Encoding utf8' },
    { title: 'Постав скрипт на розклад', see: 'LastTaskResult дорівнює 0, а в daily.log з’явився новий рядок',
      why: 'Task Scheduler запускає скрипт щодня о 06:30 за місцевим часом, поки комп’ютер увімкнено й ти в системі. Не став час між 02:00 і 03:00: у ніч переведення годинника ця година зникає або повторюється. На сервері з Linux те саме робить cron, рядок 30 6 * * *.',
      code: '$action = New-ScheduledTaskAction -Execute "$PWD\\.venv\\Scripts\\python.exe" -Argument "src\\daily.py" -WorkingDirectory "$PWD"\n$trigger = New-ScheduledTaskTrigger -Daily -At 06:30\nRegister-ScheduledTask -TaskName "data-training-daily" -Action $action -Trigger $trigger\nStart-ScheduledTask -TaskName "data-training-daily"\nStart-Sleep 5\nGet-ScheduledTaskInfo -TaskName "data-training-daily"\ngit add requirements.txt .env.example src/daily.py\ngit commit -m "Add daily script with log"\ngit push' },
  ],
  link: { label: 'Посилання на скрипт у репозиторії', example: 'https://github.com/your-name/data-training/blob/main/src/daily.py' },
  ask: 'Чому планувальнику дають python.exe саме з .venv',
  trouble: [
    { title: 'Activate.ps1 не запускається', text: 'PowerShell не дозволяє скрипти. Команда нижче дозволить їх лише в цьому вікні. Можна й без активації: пиши .venv\\Scripts\\python.exe замість python.', code: 'Set-ExecutionPolicy -Scope Process RemoteSigned' },
    { title: 'No module named dotenv', text: 'Працює інший Python, не той, що в .venv. Увімкни середовище й перевір шлях. Пакет називається python-dotenv, а в коді пишуть dotenv.', code: 'python -c "import sys; print(sys.executable)"' },
    { title: 'LastTaskResult не 0', text: '267009 означає, що скрипт ще працює: зачекай і повтори команду. 1 означає помилку в самому скрипті, причина в daily.log. Якщо нового запису немає, перевір шляхи в завданні. Ноутбук без зарядки Windows типово теж пропускає.' },
    { title: 'Розклад більше не потрібен', text: 'Прибери завдання, сам скрипт лишиться.', code: 'Unregister-ScheduledTask -TaskName "data-training-daily"' },
  ],
  review: [
    { id: 'python-18-r1', kind: 'choice', text: 'У терміналі скрипт працює, а за розкладом зупиняється: `No module named pandas`. Де причина?',
      options: ['Планувальник запускає інший Python, не з .venv', 'pandas не працює без екрана', 'requirements.txt не потрапив у Git', 'Скрипт запущено о 06:30, коли pandas недоступний'],
      explain: 'Активація діє лише в тому терміналі, де її виконано. Планувальнику дають повний шлях до `.venv\\Scripts\\python.exe`.' },
    { id: 'python-18-r2', kind: 'choice', text: 'Чому в журналі й базі час зберігають в UTC?',
      options: ['Немає переходу на літній час, тож години не зникають і не повторюються', 'Так файл займає менше місця', 'Python не вміє працювати з місцевим часом', 'UTC збігається з німецьким часом'],
      explain: 'У Німеччині різниця з UTC узимку 1 година, влітку 2. У місцевий час переводять лише для показу людині.' },
  ],
}
