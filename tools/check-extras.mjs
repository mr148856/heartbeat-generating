// 番外解锁校验：node tools/check-extras.mjs  （需 exe 已以 CDP 端口启动，$env:CDP_PORT）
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

const out = {}
// 1. 无存档：主菜单「番外」按钮应为锁定态
out.scene = await ev('__game.scene')
out.extrasUnlocked_before = await ev('__game.extrasUnlocked')
out.titleBtn = await ev("[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>t.includes('番外'))[0] ?? null")
// 2. 打开番外面板，检查两张卡片 disabled
await ev("__game.openMenu('extras'); 'ok'")
await new Promise((r) => setTimeout(r, 300))
out.cardsLocked = await ev("[...document.querySelectorAll('.extra-card')].map(b=>b.disabled)")
out.mutedHint = await ev("document.querySelector('.panel .muted')?.textContent ?? null")
out.cardImgsLocked = await ev("[...document.querySelectorAll('.extra-card img')].map(i=>i.src.split('/').pop()+':'+i.naturalWidth)")
await ev("__game.back(); 'ok'")
// 3. 注入主线 Good 结局 → 应解锁
await ev("__game.persist.endings = ['end_ds_good']; 'ok'")
out.extrasUnlocked_afterGood = await ev('__game.extrasUnlocked')
await ev("__game.openMenu('extras'); 'ok'")
await new Promise((r) => setTimeout(r, 300))
out.cardsUnlocked = await ev("[...document.querySelectorAll('.extra-card')].map(b=>b.disabled)")
out.cardImgs = await ev("[...document.querySelectorAll('.extra-card img')].map(i=>i.src.split('/').pop()+':'+i.naturalWidth)")
await ev("__game.back(); 'ok'")
out.titleBtnAfter = await ev("[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>t.includes('番外'))[0] ?? null")
// 4. 仅主线普通结局不解锁
await ev("__game.persist.endings = ['end_ds_sad','end_gm_normal']; 'ok'")
out.extrasUnlocked_onlySad = await ev('__game.extrasUnlocked')
// 还原为已解锁，便于后续 playtest
await ev("__game.persist.endings = ['end_ds_good']; 'ok'")
console.log(JSON.stringify(out, null, 2))
ws.close()
