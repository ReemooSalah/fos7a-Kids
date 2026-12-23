// يبني نسخة الجوال في مجلد out/ (صفحات ثابتة تُحزم داخل تطبيق أندرويد وآيفون).
// لوحة التحكم ومسارات الخادم لا تدخل التطبيق، لذلك نبني من نسخة مؤقتة بدونها.
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = path.join(root, '.mobile-build')
const out = path.join(root, 'out')
const WEB_ONLY = ['app/admin', 'app/api']
const COPY = ['app', 'components', 'lib', 'public', 'next.config.js', 'package.json', 'postcss.config.js', 'tailwind.config.js', 'tsconfig.json', '.env', '.env.local', '.env.production', '.env.production.local']

rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp)
for (const name of COPY) {
  const from = path.join(root, name)
  if (!existsSync(from)) continue
  cpSync(from, path.join(tmp, name), {
    recursive: true,
    filter: src => !WEB_ONLY.includes(path.relative(root, src).split(path.sep).join('/')),
  })
}

const next = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next')
const { status } = spawnSync(process.execPath, [next, 'build'], {
  cwd: tmp, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_MOBILE_BUILD: '1' },
})
if (status !== 0) { rmSync(tmp, { recursive: true, force: true }); process.exit(status ?? 1) }

rmSync(out, { recursive: true, force: true })
renameSync(path.join(tmp, 'out'), out)
rmSync(tmp, { recursive: true, force: true })
console.log('\n✓ نسخة الجوال جاهزة في out/')
