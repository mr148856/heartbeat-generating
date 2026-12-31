// 番外画面截图：node tools/shot-extras.mjs  （需 exe 已以 CDP 端口启动）
// 输出 shots/ex1_preview.png 与 shots/ex2_preview.png
import { writeFileSync } from 'node:fs'
const port = process.env.CDP_PORT ?? '9333'
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const page = list.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id) } }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result?.result?.value }
await send('Runtime.enable')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function shot(label, clicks, out) {
  await ev(`__game.newGame(${JSON.stringify(label)}); __game.setSettings({textSpeed:0}); 'ok'`)
  await sleep(500)
  for (let i = 0; i < clicks; i++) { await ev('__game.click()'); await sleep(20) }
  await sleep(800)
  const state = await ev("JSON.stringify({scene:__game.scene, chars:Object.values(__game.chars).filter(Boolean).map(c=>c.id+':'+c.expr), cg:__game.cgLayers.at(-1)?.id, choices:__game.choices?.length})")
  const r = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(out, Buffer.from(r.result.data, 'base64'))
  console.log(out, state)
}
await shot('ex1_start', 12, 'shots/ex1_preview.png')
await shot('ex2_start', 12, 'shots/ex2_preview.png')
ws.close()
