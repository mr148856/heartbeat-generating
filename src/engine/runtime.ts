// 游戏运行时：一条指令流 + 一个指针，遇到 say/choice/title/wait/end 停下等玩家
import { useSyncExternalStore } from 'react'
import type { CharId, ChoiceOption, Expr, Slot, Value } from './types'
import { CHAR_ID, WHO_NAMES, CGS } from './assets'
import { LABELS, SCRIPT, START_LABEL } from '../data/script'
import { audio, playSe } from './audio'
import { DEFAULT_SETTINGS, loadRaw, saveRaw, type Settings } from './persist'

export interface CharState { id: CharId; expr: Expr }
export interface SlotState { l: CharState | null; c: CharState | null; r: CharState | null }
export interface HistoryItem { name: string; text: string; who?: string }
export interface Line { name: string; text: string; voice?: string; who: string }
export interface SaveSlot {
  time: string
  chapter: string
  bg: string
  cg: string | null
  chars: SlotState
  bgm: string | null
  flags: Record<string, Value>
  pc: number
  history: HistoryItem[]
}
export interface Persistent {
  saves: Record<string, SaveSlot | null>
  settings: Settings
  unlockedCG: string[]
  heardBgm: string[]
  endings: string[]
}
export type Scene = 'title' | 'game' | 'gallery' | 'bgm' | 'config' | 'saveload' | 'backlog' | 'ending' | 'extras'

const emptySlots = (): SlotState => ({ l: null, c: null, r: null })
const MAX_HISTORY = 200

function emptyPersistent(): Persistent {
  return { saves: {}, settings: { ...DEFAULT_SETTINGS }, unlockedCG: [], heardBgm: [], endings: [] }
}

class Game {
  scene: Scene = 'title'
  saveMode: 'save' | 'load' = 'save'
  returnScene: Scene = 'title'
  bgLayers: { id: string; key: number }[] = [{ id: 'black', key: 0 }]
  cgLayers: { id: string; key: number }[] = []
  chars: SlotState = emptySlots()
  bgm: string | null = null
  line: Line | null = null
  shown = 0
  choices: ChoiceOption[] | null = null
  chosenHints: Record<string, number> = {}
  titleCard: { text: string; sub?: string } | null = null
  flags: Record<string, Value> = {}
  pc = 0
  chapter = ''
  history: HistoryItem[] = []
  auto = false
  skip = false
  endingId: string | null = null
  endingName = ''
  toast: string | null = null
  persist: Persistent = emptyPersistent()
  shakeKey = 0
  flashKey = 0
  listeners = new Set<() => void>()
  typing = false
  private typeTimer: number | null = null
  private autoTimer: number | null = null
  private waitTimer: number | null = null
  private saveTimer: number | null = null

  constructor() {
    void this.boot()
  }

  private async boot() {
    const raw = await loadRaw()
    if (raw) {
      try {
        const p = JSON.parse(raw) as Partial<Persistent>
        this.persist = {
          ...emptyPersistent(),
          ...p,
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
          unlockedCG: p.unlockedCG ?? [],
          heardBgm: p.heardBgm ?? [],
          endings: p.endings ?? [],
          saves: p.saves ?? {},
        }
      } catch (e) { console.error('存档解析失败', e) }
    }
    audio.setBgmVol(this.persist.settings.bgmVol)
    audio.setVoiceVol(this.persist.settings.voiceVol)
    this.emit()
  }

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  emit = () => { this.rev++; this.listeners.forEach((f) => f()) }

  get settings() { return this.persist.settings }
  get s(): Settings { return this.persist.settings }

  // ---------- 持久化 ----------
  flush() {
    if (this.saveTimer) clearTimeout(this.saveTimer)
    this.saveTimer = window.setTimeout(() => { void saveRaw(JSON.stringify(this.persist)) }, 300)
  }
  setSettings(patch: Partial<Settings>) {
    Object.assign(this.persist.settings, patch)
    audio.setBgmVol(this.settings.bgmVol)
    audio.setVoiceVol(this.settings.voiceVol)
    this.flush()
    this.emit()
  }
  showToast(msg: string) {
    this.toast = msg
    this.emit()
    window.setTimeout(() => { if (this.toast === msg) { this.toast = null; this.emit() } }, 1800)
  }

  // ---------- 场景切换 ----------
  goTitle() {
    this.stopTimers()
    this.scene = 'title'
    this.line = null
    this.choices = null
    this.titleCard = null
    this.endingId = null
    this.chars = emptySlots()
    this.cgLayers = []
    this.bgm = 'title'
    audio.playBgm('title')
    this.emit()
  }
  /** 开始新游戏；传 label 则从该标签开始（番外入口） */
  newGame(label: string = START_LABEL) {
    this.stopTimers()
    this.flags = {}
    this.history = []
    this.chosenHints = {}
    this.pc = LABELS[label] ?? 0
    this.chars = emptySlots()
    this.cgLayers = []
    this.bgLayers = [{ id: 'black', key: 0 }]
    this.chapter = ''
    this.auto = false
    this.skip = false
    this.scene = 'game'
    this.line = null
    this.choices = null
    this.titleCard = null
    this.bgm = null
    audio.playBgm(null, 300)
    this.emit()
    this.run()
  }
  /** 通关任一主线 Good End 后解锁番外 */
  get extrasUnlocked(): boolean {
    return this.persist.endings.includes('end_ds_good') || this.persist.endings.includes('end_gm_good')
  }
  openMenu(scene: Scene) {
    if (this.scene === 'game') this.returnScene = 'game'
    this.saveMode = scene === 'saveload' ? 'save' : this.saveMode
    this.scene = scene
    this.emit()
  }
  back() {
    this.scene = this.returnScene === 'game' ? 'game' : 'title'
    this.emit()
    if (this.scene === 'game') this.run()
  }

  // ---------- 主循环 ----------
  private stopTimers() {
    for (const k of ['typeTimer', 'autoTimer', 'waitTimer'] as const) {
      if (this[k] !== null) { clearInterval(this[k] as number); clearTimeout(this[k] as number); this[k] = null }
    }
    this.typing = false
  }

  run() {
    if (this.scene !== 'game') return
    let guard = 0
    while (guard++ < 10000) {
      const c = SCRIPT[this.pc]
      if (!c) { console.warn('脚本跑完了'); this.goTitle(); return }
      switch (c.t) {
        case 'label': this.pc++; break
        case 'bg': this.setBg(c.id, c.fx ?? 'fade'); this.pc++; break
        case 'cg': this.setCg(c.id); this.pc++; break
        case 'ch': this.setChar(c.id, c.expr, c.slot ?? 'c'); this.pc++; break
        case 'chExpr': this.setCharExpr(c.id, c.expr); this.pc++; break
        case 'chOff': this.chars[c.slot] = null; this.pc++; break
        case 'shake': this.shakeKey++; this.pc++; break
        case 'flash': this.flashKey++; this.pc++; break
        case 'bgm': this.setBgm(c.id, c.fade); this.pc++; break
        case 'se': playSe(c.id, this.s.seVol); this.pc++; break
        case 'set': {
          const cur = this.flags[c.k]
          if (c.add && typeof cur === 'number' && typeof c.v === 'number') this.flags[c.k] = cur + c.v
          else this.flags[c.k] = c.v
          this.pc++
          break
        }
        case 'jump': this.pc = this.label(c.to); break
        case 'if': {
          const ok = this.test(c.cond.flag, c.cond.op ?? '==', c.cond.v)
          if (ok) this.pc = this.label(c.then)
          else if (c.else !== undefined) this.pc = this.label(c.else)
          else this.pc++
          break
        }
        case 'title': this.chapter = c.text; this.titleCard = { text: c.text, sub: c.sub }; this.autosave(); this.pc++; this.emit(); return
        case 'say': this.say(c.who, c.text, c.voice, c.expr); this.pc++; return
        case 'choice': this.choices = c.options; this.autosave(); this.emit(); return
        case 'wait': {
          this.emit()
          this.waitTimer = window.setTimeout(() => { this.waitTimer = null; this.pc++; this.run() }, c.ms)
          this.pc++
          return
        }
        case 'end': this.finishEnding(c.id, c.name); return
        default: this.pc++
      }
    }
  }

  private label(id: string): number {
    const i = LABELS[id]
    if (i === undefined) { console.error('找不到标签：' + id); this.showToast('脚本错误：找不到标签 ' + id); return SCRIPT.length }
    return i
  }

  private test(flag: string, op: string, v: Value | undefined): boolean {
    const cur = this.flags[flag]
    if (v === undefined) return !!cur
    switch (op) {
      case '!=': return cur !== v
      case '>=': return Number(cur) >= Number(v)
      case '<=': return Number(cur) <= Number(v)
      case '>': return Number(cur) > Number(v)
      case '<': return Number(cur) < Number(v)
      default: return cur === v || (cur === undefined && (v === 0 || v === false))
    }
  }

  // ---------- 画面 ----------
  private nextKey = 1
  private setBg(id: string, fx: 'fade' | 'cut' | 'black') {
    const last = this.bgLayers[this.bgLayers.length - 1]
    if (last && last.id === id) return
    if (fx === 'black') {
      // 黑场压在最上面，保留上一张便于淡出
      this.bgLayers = [...this.bgLayers.slice(-1), { id: 'black', key: this.nextKey++ }]
      this.emit()
      return
    }
    if (fx === 'cut') this.bgLayers = [{ id, key: this.nextKey++ }]
    else this.bgLayers = [...this.bgLayers.slice(-1), { id, key: this.nextKey++ }]
    this.emit()
  }
  private setCg(id: string | null) {
    if (id === null) this.cgLayers = []
    else {
      const last = this.cgLayers[this.cgLayers.length - 1]
      if (last && last.id === id) return
      this.cgLayers = [...this.cgLayers.slice(-1), { id, key: this.nextKey++ }]
      if (!this.persist.unlockedCG.includes(id)) { this.persist.unlockedCG.push(id); this.flush() }
    }
    this.emit()
  }
  private setChar(id: CharId, expr: Expr, slot: Slot) {
    this.chars[slot] = { id, expr }
    this.emit()
  }
  private setCharExpr(id: CharId, expr: Expr) {
    (Object.keys(this.chars) as Slot[]).forEach((s) => {
      const c = this.chars[s]
      if (c && c.id === id) this.chars[s] = { ...c, expr }
    })
    this.emit()
  }
  private setBgm(id: string | null, fade?: number) {
    if (id === this.bgm) return
    this.bgm = id
    if (id && !this.persist.heardBgm.includes(id)) { this.persist.heardBgm.push(id); this.flush() }
    audio.playBgm(id, fade)
    this.emit()
  }

  // ---------- 台词 ----------
  private say(who: string, text: string, voice?: string, expr?: Expr) {
    if (expr && CHAR_ID[who]) this.setCharExpr(CHAR_ID[who], expr)
    const name = WHO_NAMES[who] ?? who
    this.line = { name, text, voice, who }
    this.shown = 0
    this.history.push({ name, text, who })
    if (this.history.length > MAX_HISTORY) this.history.shift()
    if (voice) audio.playVoice(voice)
    this.emit()
    const speed = this.s.textSpeed
    if (speed <= 0 || this.skip) { this.shown = text.length; this.emit(); this.afterLine(); return }
    this.typing = true
    let last = performance.now()
    const per = 1000 / speed
    this.typeTimer = window.setInterval(() => {
      const now = performance.now()
      const n = Math.max(1, Math.floor((now - last) / per))
      last = now
      this.shown = Math.min(text.length, this.shown + n)
      this.emit()
      if (this.shown >= text.length) this.finishTyping()
    }, 16)
  }
  private finishTyping() {
    if (this.typeTimer) { clearInterval(this.typeTimer); this.typeTimer = null }
    this.typing = false
    this.afterLine()
  }
  private afterLine() {
    if (this.auto || this.skip) {
      const delay = this.skip ? 60 : this.s.autoDelay
      this.autoTimer = window.setTimeout(() => { this.autoTimer = null; this.advance() }, delay)
    }
  }

  click() {
    if (this.scene !== 'game') return
    if (this.choices) return
    if (this.titleCard) { this.titleCard = null; this.emit(); this.run(); return } // title 指令已自增 pc
    if (!this.line) { this.run(); return }
    if (this.typing) { this.shown = this.line.text.length; this.finishTyping(); this.emit(); return }
    this.advance()
  }
  private advance() {
    audio.stopVoice()
    this.line = null
    this.emit()
    this.run()
  }
  choose(i: number) {
    const opt = this.choices?.[i]
    if (!opt) return
    this.choices = null
    if (opt.set) {
      for (const [k, v] of Object.entries(opt.set)) {
        const cur = this.flags[k]
        if (typeof v === 'number' && (typeof cur === 'number' || cur === undefined)) this.flags[k] = (typeof cur === 'number' ? cur : 0) + v
        else this.flags[k] = v
      }
    }
    if (opt.hint) this.chosenHints[opt.hint] = 1
    this.pc = this.label(opt.to)
    this.emit()
    this.run()
  }
  toggleAuto() { this.auto = !this.auto; this.skip = false; if (this.auto && this.line && !this.typing) this.afterLine(); this.emit() }
  toggleSkip() { this.skip = !this.skip; this.auto = false; if (this.skip && this.line && !this.typing) this.afterLine(); this.emit() }

  // ---------- 存档 ----------
  snapshot(): SaveSlot {
    return {
      time: new Date().toLocaleString('zh-CN'),
      chapter: this.chapter,
      bg: this.bgLayers[this.bgLayers.length - 1]?.id ?? 'black',
      cg: this.cgLayers[this.cgLayers.length - 1]?.id ?? null,
      chars: JSON.parse(JSON.stringify(this.chars)),
      bgm: this.bgm,
      flags: { ...this.flags },
      pc: Math.max(0, this.pc - (this.line ? 1 : 0)), // 存在台词上时回退到该句
      history: this.history.slice(-60),
    }
  }
  autosave() { this.persist.saves['auto'] = this.snapshot(); this.flush() }
  saveTo(slot: string) {
    if (this.scene !== 'saveload' || this.returnScene !== 'game') { this.showToast('只能在游戏中存档'); return }
    this.persist.saves[slot] = this.snapshot()
    this.flush(); this.emit(); this.showToast('已保存到 ' + (slot === 'auto' ? '自动存档' : '存档 ' + slot))
  }
  loadFrom(slot: string) {
    const s = this.persist.saves[slot]
    if (!s) { this.showToast('存档为空'); return }
    this.stopTimers()
    this.flags = { ...s.flags }
    this.history = [...s.history]
    this.chapter = s.chapter
    this.chars = JSON.parse(JSON.stringify(s.chars))
    this.bgLayers = [{ id: s.bg, key: this.nextKey++ }]
    this.cgLayers = s.cg ? [{ id: s.cg, key: this.nextKey++ }] : []
    this.bgm = null
    this.setBgm(s.bgm, 300)
    this.pc = s.pc
    this.line = null
    this.choices = null
    this.titleCard = null
    this.scene = 'game'
    this.auto = false
    this.skip = false
    this.emit()
    this.run()
  }
  deleteSlot(slot: string) { delete this.persist.saves[slot]; this.flush(); this.emit() }

  private finishEnding(id: string, name: string) {
    if (!this.persist.endings.includes(id)) this.persist.endings.push(id)
    this.endingId = id
    this.endingName = name
    this.scene = 'ending'
    this.line = null
    this.choices = null
    this.chars = emptySlots()
    this.persist.saves['auto'] = null
    this.flush()
    void saveRaw(JSON.stringify(this.persist))
    this.emit()
  }
  cgName(id: string) { return CGS.find((c) => c.id === id)?.name ?? id }
  rev = 0
}

export const game = new Game()

export function useGame(): Game {
  useSyncExternalStore(game.subscribe, () => game.rev, () => 0)
  return game
}
