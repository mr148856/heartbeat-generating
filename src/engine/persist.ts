// 持久化：Tauri 下走 Rust 命令写 data.json；浏览器预览下退回 localStorage
export interface Settings {
  textSpeed: number   // 字/秒，0 = 瞬间
  autoDelay: number   // 自动模式下读完一句后的停顿毫秒
  bgmVol: number
  voiceVol: number
  seVol: number
  skipUnread: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  textSpeed: 40,
  autoDelay: 1200,
  bgmVol: 0.6,
  voiceVol: 0.9,
  seVol: 0.7,
  skipUnread: true,
}

const KEY = 'aozora-letter-data'

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const m = await import('@tauri-apps/api/core')
  return m.invoke<T>(cmd, args)
}

export async function loadRaw(): Promise<string> {
  if (isTauri()) {
    try { return await invoke<string>('load_data') } catch (e) { console.error('load_data', e); return '' }
  }
  return localStorage.getItem(KEY) ?? ''
}

export async function saveRaw(data: string): Promise<void> {
  if (isTauri()) {
    try { await invoke<void>('save_data', { data }) } catch (e) { console.error('save_data', e) }
    return
  }
  localStorage.setItem(KEY, data)
}

export async function openDataDir(): Promise<void> {
  if (isTauri()) { try { await invoke('open_data_dir') } catch { /* ignore */ } }
}

export async function setFullscreen(on: boolean): Promise<void> {
  if (!isTauri()) return
  try {
    const m = await import('@tauri-apps/api/window')
    const w = await m.getCurrentWindow()
    if (on) await w.setFullscreen(true); else await w.setFullscreen(false)
  } catch (e) { console.error('fullscreen', e) }
}

export async function isFullscreen(): Promise<boolean> {
  if (!isTauri()) return false
  try {
    const m = await import('@tauri-apps/api/window')
    return await (await m.getCurrentWindow()).isFullscreen()
  } catch { return false }
}

export async function minimizeWin(): Promise<void> {
  if (!isTauri()) return
  try { const m = await import('@tauri-apps/api/window'); await (await m.getCurrentWindow()).minimize() } catch { /* ignore */ }
}

export async function closeWin(): Promise<void> {
  if (!isTauri()) return
  try { const m = await import('@tauri-apps/api/window'); await (await m.getCurrentWindow()).close() } catch { /* ignore */ }
}
