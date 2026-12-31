// 自动通关测试：node tools/playtest.mjs [maxSteps] [choicePolicy] [startLabel]
// choicePolicy: 0 总选第一项 / 'alternate' 轮流 / 'last' 总选最后一项 / '1,0,0' 按序号
// startLabel: 入口标签，默认主线 ch0_start；番外用 ex1_start / ex2_start
import { writeFileSync } from 'node:fs'

const maxSteps = Number(process.argv[2] ?? 600)
const policy = process.argv[3] ?? '0'
const startLabel = process.argv[4] ?? 'ch0_start'
const port = process.env.CDP_PORT ?? '9333'
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const page = list.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
const events = []
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id) } else if (d.method === 'Runtime.exceptionThrown' || d.method === 'Log.entryAdded') events.push(d) }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result?.result?.value }
await send('Runtime.enable'); await send('Log.enable')

await ev(`__game.newGame(${JSON.stringify(startLabel)}); __game.setSettings({textSpeed:0}); 'ok'`)
const log = []
let lastChapter = ''
let seenBgs = new Set(), seenCgs = new Set(), seenBgm = new Set()
let choiceCount = 0
for (let step = 0; step < maxSteps; step++) {
  const s = JSON.parse(await ev("JSON.stringify({scene:__game.scene, pc:__game.pc, ch:__game.chapter, bg:__game.bgLayers.at(-1)?.id, cg:__game.cgLayers.at(-1)?.id, bgm:__game.bgm, choices:__game.choices?.map(o=>o.text), line:__game.line?.text, ending:__game.endingId, chars:Object.values(__game.chars).filter(Boolean).map(c=>c.id+':'+c.expr)})"))
  if (s.scene === 'ending' || s.scene === 'title') { log.push(`END at step ${step}: scene=${s.scene} ending=${s.ending}`); break }
  if (s.ch !== lastChapter) { lastChapter = s.ch; log.push(`-- 章节: ${s.ch} (step ${step})`) }
  if (s.bg) seenBgs.add(s.bg); if (s.cg) seenCgs.add(s.cg); if (s.bgm) seenBgm.add(s.bgm)
  if (s.choices) {
    choiceCount++
    const idx = policy === 'alternate' ? choiceCount % s.choices.length : policy === 'last' ? s.choices.length - 1 : policy.includes(',') ? Number((policy.split(',')[choiceCount - 1] ?? '0')) : Number(policy)
    if (policy.includes(',') && choiceCount > policy.split(',').length) { log.push('   选择策略用尽，停止'); break }
    log.push(`   choice#${choiceCount} [${s.choices.join(' | ')}] -> ${idx}`)
    await ev(`__game.choose(${idx})`)
  } else {
    await ev('__game.click()')
  }
  // 图片加载检查（每 25 步）
  if (step % 25 === 0) {
    const bad = await ev("[...document.images].filter(i=>i.complete && i.naturalWidth===0).map(i=>i.src)")
    if (bad && bad.length) log.push('   !! 图片加载失败: ' + JSON.stringify(bad))
  }
}
// 立绘/背景缺失检查：所有当前显示 img 均应有 naturalWidth
const broken = await ev("[...document.images].filter(i=>i.complete && i.naturalWidth===0).map(i=>i.src)")
const flags = await ev("JSON.stringify(__game.flags)")
const persist = await ev("JSON.stringify({cg:__game.persist.unlockedCG, bgm:__game.persist.heardBgm, endings:__game.persist.endings, saves:Object.keys(__game.persist.saves)})")
console.log(log.join('\n'))
console.log('bgs:', [...seenBgs].join(',')); console.log('cgs:', [...seenCgs].join(',')); console.log('bgm:', [...seenBgm].join(','))
console.log('flags:', flags); console.log('persist:', persist); console.log('broken imgs:', JSON.stringify(broken))
console.log('console/log events:', events.length, events.slice(0, 5).map((e) => JSON.stringify(e.params).slice(0, 300)).join('\n'))
writeFileSync('shots/playtest.log', log.join('\n') + '\n' + `flags ${flags}\npersist ${persist}\nevents ${JSON.stringify(events.slice(0, 20))}`)
ws.close()
