import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { GIT } from '../src/content/git'

// окрема тека й окремі налаштування: справжній Git користувача не змінюється
let box: string, cwd: string, env: NodeJS.ProcessEnv
beforeAll(() => {
  box = cwd = mkdtempSync(join(tmpdir(), 'de-git-'))
  env = { ...process.env, GIT_CONFIG_GLOBAL: join(box, 'config'), GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' }
})
afterAll(() => rmSync(box, { recursive: true, force: true }))

const git = (args: string[]) => {
  try { return execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }) } catch (e) {
    const x = e as { stdout: string; stderr: string }
    return `FAIL ${x.stdout}${x.stderr}`
  }
}
const write = (name: string, text: string) => writeFileSync(join(cwd, name), text)
const read = (name: string) => readFileSync(join(cwd, name), 'utf8')
/** Кнопка Merge на GitHub: звичайний merge commit у спільному репозиторії. */
const mergeOnGitHub = (branch: string) => {
  const mine = cwd, other = mkdtempSync(join(box, 'web-'))
  git(['clone', join(box, 'hub.git'), other])
  cwd = other
  expect(git(['merge', '--no-ff', '-m', 'Merge pull request', `origin/${branch}`])).not.toContain('FAIL')
  expect(git(['push'])).not.toContain('FAIL')
  cwd = mine
}
// що робить людина на місці рядка з #; порядок такий самий, як у темах
const HAND: [string, () => void][] = [
  ['встанови Git', () => {}],
  ['створи README.md', () => write('README.md', '# Data training\n')],
  ['створи .env з', () => write('.env', 'DB_PASSWORD=test\n')],
  ['створи .gitignore', () => write('.gitignore', '.env\n')],
  ['додай у README.md рядок', () => write('README.md', `${read('README.md')}SQL and Python practice\n`)],
  ['зітри в README.md', () => write('README.md', '')],
  ['на github.com створи порожній', () => git(['init', '--bare', '-b', 'main', join(box, 'hub.git')])],
  ['зміни перший рядок README.md на', () => write('README.md', read('README.md').replace(/^.*/, '# Data training: SQL and Python'))],
  ['зміни перший рядок README.md інакше', () => write('README.md', read('README.md').replace(/^.*/, '# My data training'))],
  ['у README.md лиши', () => { expect(read('README.md')).toContain('<<<<<<<'); write('README.md', '# Data training: SQL and Python\nSQL and Python practice\n') }],
  ['на GitHub натисни Compare', () => {}],
  ['на GitHub натисни Merge', () => mergeOnGitHub('feature/readme')],
  ['поклади завантажений', () => write('sql/01.sql', 'SELECT 1;\n')],
  ['допиши в .gitignore', () => write('.gitignore', '.env\ndata/\n.venv/\n__pycache__/\n*.log\n')],
  ['створи data/test.csv', () => write('data/test.csv', 'a\n')],
  ['створи .env.example', () => write('.env.example', 'DB_HOST=\nDB_USER=\nDB_PASSWORD=\n')],
  ['створи requirements.txt', () => write('requirements.txt', 'pandas==2.3.3\n')],
  ['додай у README.md розділи', () => write('README.md', `${read('README.md')}\n## Як запустити\n`)],
  ['на GitHub створи pull request', () => mergeOnGitHub('feature/structure')],
]
function run(code: string) {
  let out = ''
  for (const line of code.split('\n')) {
    if (line.startsWith('# ')) { HAND.find(([s]) => line.slice(2).startsWith(s))![1](); continue }
    // кожна команда мусить працювати й у старій PowerShell, де немає &&
    expect(line).not.toMatch(/&&|>/)
    const [cmd, ...args] = [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2])
    if (cmd === 'mkdir') mkdirSync(join(cwd, args[0]))
    else if (cmd === 'cd') cwd = join(cwd, args[0])
    else out = git(args.map((a) => a.replace('https://github.com/your-name/data-training.git', join(box, 'hub.git')))) || out
    if (cmd === 'git' && !line.startsWith('git merge main')) expect(out, line).not.toContain('FAIL')
  }
  return out
}
const SEE: Record<string, () => void> = {
  'git-01 1': () => expect(git(['config', 'user.name'])).toBe('Your Name\n'),
  'git-01 2': () => expect(git(['log', '--oneline']).trim().split('\n')).toHaveLength(1),
  'git-01 3': () => expect(git(['status'])).not.toContain('.env'),
  'git-01 4': () => expect(git(['show'])).toContain('+SQL and Python practice'),
  'git-01 5': () => expect(git(['status'])).toContain('nothing to commit, working tree clean'),
  'git-01 6': () => expect(git(['rev-list', '--count', 'origin/main']).trim()).toBe('3'),
  'git-02 1': () => expect(git(['status'])).toContain('On branch feature/readme'),
  'git-02 2': () => expect(git(['log', '--oneline']).split('\n')[0]).toContain('Describe project in README'),
  'git-02 3': () => expect(git(['status'])).toContain('both modified:   README.md'),
  'git-02 4': () => expect(git(['status'])).toContain('nothing to commit, working tree clean'),
  'git-02 5': () => expect(git(['branch', '-r'])).toContain('origin/feature/readme'),
  'git-02 6': () => expect(git(['branch'])).toBe('* main\n'),
  'git-03 1': () => expect(['src', 'sql', 'tests', 'data'].every((d) => existsSync(join(cwd, d)))).toBe(true),
  'git-03 2': () => expect(git(['ls-files'])).toContain('sql/'),
  'git-03 3': () => expect(git(['check-ignore', 'data/test.csv', '.env'])).toBe('data/test.csv\n.env\n'),
  'git-03 4': () => expect(git(['ls-files'])).toContain('.env.example'),
  'git-03 5': () => expect(git(['ls-files'])).toContain('requirements.txt'),
  'git-03 6': () => expect(read('README.md')).toContain('## Як запустити'),
}

// кроки йдуть один за одним в одному репозиторії
test.each(GIT.flatMap((t) => t.steps.map((s, i) => [`${t.id} ${i + 1}`, s] as const)))('%s: команди дають описаний результат', (name, s) => {
  const out = run(s.code)
  if (name === 'git-02 3') expect(out).toContain('CONFLICT (content): Merge conflict in README.md')
  SEE[name]()
}, 20_000)

test('у кожній темі 6 кроків, три поради й два різні питання', () => {
  for (const t of GIT) {
    expect(t.steps).toHaveLength(6)
    expect(t.trouble).toHaveLength(3)
    expect(new Set(t.review.map((q) => q.id)).size).toBe(2)
    for (const q of t.review) if (q.kind === 'choice') expect(new Set(q.options).size).toBe(4)
  }
})
