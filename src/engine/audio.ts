// 声音：BGM / 语音用 HTMLAudio，音效用 Web Audio 现场合成（不依赖音效文件）
import { bgmUrl } from './assets'

const synth = { ctx: null as AudioContext | null }

function ctx(): AudioContext | null {
  if (!synth.ctx) {
    try { synth.ctx = new AudioContext() } catch { return null }
  }
  if (synth.ctx.state === 'suspended') void synth.ctx.resume()
  return synth.ctx
}

function noiseBuffer(c: AudioContext, sec: number) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return buf
}

function tone(c: AudioContext, f: number, t0: number, dur: number, gain = 0.2, type: OscillatorType = 'sine') {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = f
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g).connect(c.destination)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

function noise(c: AudioContext, t0: number, dur: number, gain: number, filterHz: number, type: BiquadFilterType = 'lowpass') {
  const s = c.createBufferSource()
  s.buffer = noiseBuffer(c, dur)
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = filterHz
  const g = c.createGain()
  g.gain.setValueAtTime(gain, t0)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  s.connect(f).connect(g).connect(c.destination)
  s.start(t0)
  s.stop(t0 + dur)
}

export type SeId = 'bell' | 'beat' | 'wind' | 'door' | 'chime' | 'shutter' | 'thunder' | 'crowd' | 'train'

export function playSe(id: SeId, vol: number) {
  const c = ctx()
  if (!c || vol <= 0) return
  const t = c.currentTime
  switch (id) {
    case 'bell': {
      // 放学铃：四个下行音符
      ;[880, 784, 659, 523].forEach((f, i) => {
        tone(c, f, t + i * 0.55, 1.2, 0.12 * vol)
        tone(c, f * 2, t + i * 0.55, 0.6, 0.04 * vol)
      })
      break
    }
    case 'chime':
      tone(c, 1568, t, 0.9, 0.12 * vol)
      tone(c, 2093, t + 0.05, 0.7, 0.06 * vol)
      break
    case 'beat':
      tone(c, 60, t, 0.25, 0.5 * vol)
      tone(c, 55, t + 0.28, 0.25, 0.4 * vol)
      break
    case 'wind':
      noise(c, t, 2.5, 0.12 * vol, 700)
      break
    case 'door':
      noise(c, t, 0.35, 0.25 * vol, 500)
      tone(c, 120, t, 0.2, 0.15 * vol, 'triangle')
      break
    case 'shutter':
      noise(c, t, 0.06, 0.3 * vol, 4000, 'highpass')
      break
    case 'thunder':
      noise(c, t, 2.2, 0.5 * vol, 180)
      break
    case 'crowd':
      noise(c, t, 2.0, 0.15 * vol, 900, 'bandpass')
      break
    case 'train':
      noise(c, t, 3.0, 0.2 * vol, 300)
      break
  }
}

class AudioEngine {
  private bgm: HTMLAudioElement | null = null
  private bgmId: string | null = null
  private voice: HTMLAudioElement | null = null
  bgmVol = 0.6
  voiceVol = 0.9

  playBgm(id: string | null, fade = 800) {
    if (id === this.bgmId) return
    this.bgmId = id
    const old = this.bgm
    this.bgm = null
    if (old) {
      const el = old
      const step = el.volume / (fade / 50)
      const iv = setInterval(() => {
        el.volume = Math.max(0, el.volume - step)
        if (el.volume <= 0.001) { clearInterval(iv); el.pause() }
      }, 50)
      setTimeout(() => clearInterval(iv), fade + 100)
    }
    if (!id) return
    const el = new Audio(bgmUrl(id))
    el.loop = true
    el.volume = 0
    this.bgm = el
    void el.play().then(() => {
      const target = this.bgmVol
      const step = target / (fade / 50)
      const iv = setInterval(() => {
        el.volume = Math.min(target, el.volume + step)
        if (el.volume >= target) clearInterval(iv)
      }, 50)
    }).catch(() => { /* 文件缺失时静默 */ })
  }

  playVoice(id: string) {
    this.stopVoice()
    // 语音文件可能是 mp3 或 wav（TTS 产出为 wav），先试 mp3，失败再试 wav
    const tryPlay = (ext: string) => {
      const el = new Audio(`/voice/${id}.${ext}`)
      el.volume = this.voiceVol
      this.voice = el
      void el.play().catch(() => {
        if (this.voice === el) this.voice = null
        if (ext === 'mp3') tryPlay('wav')
      })
    }
    tryPlay('mp3')
  }

  stopVoice() {
    if (this.voice) { this.voice.pause(); this.voice = null }
  }

  setBgmVol(v: number) {
    this.bgmVol = v
    if (this.bgm && this.bgm.volume > 0) this.bgm.volume = v
  }
  setVoiceVol(v: number) { this.voiceVol = v; if (this.voice) this.voice.volume = v }
}

export const audio = new AudioEngine()
