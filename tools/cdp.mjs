// 通过 WebView2 远程调试端口驱动游戏：先设 WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9222 再启动 exe
// 用法：node tools/cdp.mjs key space [n] [delayMs] | shot <out.jpg> | eval "<js>" | click <selector>
const [cmd, a1, a2, a3] = process.argv.slice(2)
const port = process.env.CDP_PORT ?? '9222'
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const page = list.find((t) => t.type === 'page')
if (!page) { console.error('no page', list); process.exit(1) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id) } }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const KEYS = { space: { key: ' ', code: 'Space', vk: 32, text: ' ' }, enter: { key: 'Enter', code: 'Enter', vk: 13, text: '\r' }, esc: { key: 'Escape', code: 'Escape', vk: 27 } }

if (cmd === 'key') {
  const n = Number(a2 ?? 1), delay = Number(a3 ?? 250)
  const k = KEYS[a1]
  for (let i = 0; i < n; i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k.key, code: k.code, windowsVirtualKeyCode: k.vk, text: k.text })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k.key, code: k.code, windowsVirtualKeyCode: k.vk })
    await new Promise((r) => setTimeout(r, delay))
  }
  console.log(`sent ${n} x ${a1}`)
} else if (cmd === 'shot') {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
  const { writeFileSync } = await import('node:fs')
  writeFileSync(a1, Buffer.from(r.result.data, 'base64'))
  console.log('saved', a1)
} else if (cmd === 'eval') {
  const r = await send('Runtime.evaluate', { expression: a1, returnByValue: true, awaitPromise: true })
  console.log(JSON.stringify(r.result?.result?.value ?? r.result ?? r))
} else if (cmd === 'click') {
  const r = await send('Runtime.evaluate', { expression: `(()=>{const e=document.querySelector(${JSON.stringify(a1)}); if(!e) return 'no element'; const b=e.getBoundingClientRect(); return [b.x+b.width/2, b.y+b.height/2]})()`, returnByValue: true })
  const [x, y] = r.result.result.value
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  console.log('clicked', a1, x, y)
}
ws.close()
