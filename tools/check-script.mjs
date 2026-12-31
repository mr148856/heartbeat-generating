// 剧本静态校验：node tools/check-script.mjs（先用 esbuild 把 index.ts 打包成 mjs）
// 加 --no-assets 可跳过资源文件存在性检查（素材还在并行生成时用）
import { pathToFileURL, fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = root + '/node_modules/.cache/script.mjs'
const r = spawnSync(process.execPath, [root + '/node_modules/.pnpm/node_modules/esbuild/bin/esbuild', 'src/data/script/index.ts', '--bundle', '--format=esm', '--outfile=' + out], { cwd: root, stdio: 'inherit' })
if (r.status !== 0) process.exit(r.status ?? 1)
const { SCRIPT } = await import(pathToFileURL(out).href)

const BGS = new Set(['black','class_day','class_dusk','corridor','rooftop_dusk','rooftop_night','school_gate','street_dusk','station','library','music_room','riverside_dusk','festival_class','festival_stage','room_night'])
const CGS = new Set(['cg_note','cg_rain','cg_meteor','cg_piano','cg_festival_ds','cg_festival_gm','cg_seaside','cg_hospital','cg_rice','cg_stars','title_ex1','cg_ex1_library','cg_ex1_cook','cg_ex1_rain','cg_ex1_orange','cg_ex1_good','title_ex2','cg_ex2_sleep','cg_ex2_rooftop','cg_ex2_book','cg_ex2_duet','cg_ex2_good'])
const BGMS = new Set(['title','daily','warm','tension','sad','night','piano','festival','ending'])
const EXPR = new Set(['normal','smile','sad','angry','shy','surprised'])
const CHARS = new Map([['deepseek', new Set(EXPR)], ['gemini', new Set(EXPR)], ['gpt', new Set(['normal','smile','sad'])], ['claude', new Set(EXPR)], ['glm', new Set(EXPR)], ['kimi', new Set(EXPR)]])
const WHO = new Set(['ds','gm','me','narr','gpt','grok','claude','kimi','glm','doubao','qwen','??'])
const SE = new Set(['bell','beat','wind','door','chime','shutter','thunder','crowd','train'])
const ENDS = new Set(['end_ds_good','end_ds_sad','end_gm_good','end_gm_sad','end_normal','end_ex1_good','end_ex1_sad','end_ex2_good','end_ex2_sad'])
const ROOTS = ['ch0_start', 'ex1_start', 'ex2_start']

const errors = []
const labels = new Map()
const voices = new Map()
let say = 0
SCRIPT.forEach((c, i) => {
  const at = `#${i}`
  if (c.t === 'label') { if (labels.has(c.id)) errors.push(`重复标签 ${c.id}`); labels.set(c.id, i) }
  if (c.t === 'say') {
    say++
    if (!WHO.has(c.who)) errors.push(`${at} 非法 who ${c.who}`)
    if ([...c.text].length > 60) errors.push(`${at} 台词过长 ${[...c.text].length}`)
    if (c.voice) { if (voices.has(c.voice)) errors.push(`${at} 重复语音 ${c.voice}`); voices.set(c.voice, c.text) }
    if (c.expr) { const cid = { ds: 'deepseek', gm: 'gemini', gpt: 'gpt', claude: 'claude', glm: 'glm', kimi: 'kimi' }[c.who]; if (!EXPR.has(c.expr)) errors.push(`${at} 非法表情`); else if (cid && !CHARS.get(cid).has(c.expr)) errors.push(`${at} ${c.who} 没有表情 ${c.expr}`) }
  }
  if (c.t === 'bg' && !BGS.has(c.id)) errors.push(`${at} 非法背景 ${c.id}`)
  if (c.t === 'cg' && c.id !== null && !CGS.has(c.id)) errors.push(`${at} 非法 CG ${c.id}`)
  if (c.t === 'bgm' && c.id !== null && !BGMS.has(c.id)) errors.push(`${at} 非法 BGM ${c.id}`)
  if (c.t === 'se' && !SE.has(c.id)) errors.push(`${at} 非法 SE ${c.id}`)
  if (c.t === 'ch') { if (!EXPR.has(c.expr)) errors.push(`${at} 非法表情`); if (!CHARS.has(c.id) || !CHARS.get(c.id).has(c.expr)) errors.push(`${at} 非法立绘 ${c.id}/${c.expr}`) }
  if (c.t === 'chExpr') { if (!CHARS.has(c.id) || !CHARS.get(c.id).has(c.expr)) errors.push(`${at} 非法立绘 ${c.id}/${c.expr}`) }
  if (c.t === 'end' && !ENDS.has(c.id)) errors.push(`${at} 非法结局 ${c.id}`)
  if (c.t === 'jump' && !labels.has(c.to) && !SCRIPT.some((x) => x.t === 'label' && x.id === c.to)) errors.push(`${at} jump 目标不存在 ${c.to}`)
  if (c.t === 'if') { for (const t of [c.then, c.else]) if (t && !SCRIPT.some((x) => x.t === 'label' && x.id === t)) errors.push(`${at} if 目标不存在 ${t}`) }
  if (c.t === 'choice') for (const o of c.options) if (!SCRIPT.some((x) => x.t === 'label' && x.id === o.to)) errors.push(`${at} choice 目标不存在 ${o.to}`)
})

// 可达性 DFS：从各入口（主线 + 番外）沿顺序流 + 跳转
const seen = new Set()
const stack = ROOTS.map((r) => labels.get(r)).filter((i) => i !== undefined)
while (stack.length) {
  let i = stack.pop()
  while (i < SCRIPT.length && !seen.has(i)) {
    seen.add(i)
    const c = SCRIPT[i]
    if (c.t === 'jump') { stack.push(labels.get(c.to)); break }
    if (c.t === 'choice') { c.options.forEach((o) => stack.push(labels.get(o.to))); break }
    if (c.t === 'if') { stack.push(labels.get(c.then)); if (c.else !== undefined) stack.push(labels.get(c.else)); break }
    if (c.t === 'end') break
    i++
  }
}
for (const [id, i] of labels) if (!seen.has(i)) errors.push(`标签不可达 ${id}`)
for (let i = 0; i < SCRIPT.length; i++) if (!seen.has(i) && SCRIPT[i].t === 'end') errors.push(`结局不可达 ${SCRIPT[i].id}`)

const checkAssets = !process.argv.includes('--no-assets')
// 语音文件存在性（允许 .wav / .mp3，允许暂时缺失）
const missingVoice = checkAssets ? [...voices.keys()].filter((v) => !existsSync(`${root}/public/voice/${v}.wav`) && !existsSync(`${root}/public/voice/${v}.mp3`)) : []
// 资源文件存在性
if (checkAssets) {
  for (const b of BGS) if (b !== 'black' && !existsSync(`${root}/public/bg/${b}.jpg`)) errors.push(`缺背景文件 ${b}`)
  for (const c of CGS) if (!existsSync(`${root}/public/cg/${c}.jpg`)) errors.push(`缺 CG 文件 ${c}`)
  for (const b of BGMS) if (!existsSync(`${root}/public/bgm/${b}.m4a`)) errors.push(`缺 BGM 文件 ${b}`)
  for (const [ch, ex] of CHARS) for (const e of ex) if (!existsSync(`${root}/public/characters/${ch}/${e}.png`)) errors.push(`缺立绘 ${ch}/${e}`)
}

const perChapter = {}
for (const [id] of voices) { const k = id.slice(0, 4); perChapter[k] = (perChapter[k] ?? 0) + 1 }
console.log(JSON.stringify({ cmd: SCRIPT.length, say, labels: labels.size, voices: voices.size, voicesPerChapter: perChapter, reachable: seen.size, missingVoice, errors }, null, 2))
process.exit(errors.length ? 1 : 0)
