// 导出全部语音标记：node tools/dump-voices.mjs -> tools/voices.json（[{id, who, text}]）
import { pathToFileURL, fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = root + '/node_modules/.cache/script.mjs'
const r = spawnSync(process.execPath, [root + '/node_modules/.pnpm/node_modules/esbuild/bin/esbuild', 'src/data/script/index.ts', '--bundle', '--format=esm', '--outfile=' + out], { cwd: root, stdio: 'inherit' })
if (r.status !== 0) process.exit(r.status ?? 1)
const { SCRIPT } = await import(pathToFileURL(out).href)
const voices = SCRIPT.filter((c) => c.t === 'say' && c.voice).map((c) => ({ id: c.voice, who: c.who, text: c.text }))
writeFileSync(root + '/tools/voices.json', JSON.stringify(voices, null, 2))
console.log(voices.length, voices.filter((v) => v.id.includes('_ds_')).length, voices.filter((v) => v.id.includes('_gm_')).length)
