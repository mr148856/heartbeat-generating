// 资源清单：鉴赏 / BGM 室 / 结局列表用的元数据（id 必须与 public/ 下的文件名一致）
import type { CharId, Expr, Slot } from './types'

export const WHO_NAMES: Record<string, string> = {
  ds: 'DeepSeek 娘',
  gm: 'Gemini 娘',
  me: '林一',
  narr: '',
  gpt: 'GPT 学姐',
  grok: 'Grok 娘',
  claude: 'Claude 娘',
  kimi: 'Kimi 娘',
  glm: 'GLM 娘',
  doubao: '豆包娘',
  qwen: '千问娘',
  '??': '???',
}

export const CHAR_ID: Record<string, CharId> = { ds: 'deepseek', gm: 'gemini', gpt: 'gpt', claude: 'claude', glm: 'glm', kimi: 'kimi' }
export const CHAR_NAMES: Record<CharId, string> = { deepseek: 'DeepSeek 娘', gemini: 'Gemini 娘', gpt: 'GPT 学姐', claude: 'Claude 娘', glm: 'GLM 娘', kimi: 'Kimi 娘' }

export interface Meta { id: string; name: string }

export const BGS: Meta[] = [
  { id: 'class_day', name: '教室 · 白天' },
  { id: 'class_dusk', name: '教室 · 黄昏' },
  { id: 'corridor', name: '走廊' },
  { id: 'rooftop_dusk', name: '天台 · 黄昏' },
  { id: 'rooftop_night', name: '天台 · 夜' },
  { id: 'school_gate', name: '校门' },
  { id: 'street_dusk', name: '坡道商店街' },
  { id: 'station', name: '临海站' },
  { id: 'library', name: '旧图书馆' },
  { id: 'music_room', name: '旧音乐室' },
  { id: 'riverside_dusk', name: '海边堤防' },
  { id: 'festival_class', name: '算力祭 · 观星会教室' },
  { id: 'festival_stage', name: '算力祭 · 礼堂舞台' },
  { id: 'room_night', name: '林一的房间 · 夜' },
]

export const CGS: Meta[] = [
  { id: 'cg_note', name: '旧书里的便签' },
  { id: 'cg_rain', name: '雨中共伞' },
  { id: 'cg_meteor', name: '天台流星雨' },
  { id: 'cg_piano', name: '音乐室的琴声' },
  { id: 'cg_festival_ds', name: '白饭与告白' },
  { id: 'cg_festival_gm', name: '舞台上的哈基米' },
  { id: 'cg_seaside', name: '海边的约定' },
  { id: 'cg_hospital', name: '回忆 · 病房窗边' },
  { id: 'cg_rice', name: '白饭与流星' },
  { id: 'cg_stars', name: '哈基米的歌' },
  { id: 'title_ex1', name: '番外 · 鲸鱼与橙花' },
  { id: 'cg_ex1_library', name: '图书室的补课' },
  { id: 'cg_ex1_cook', name: '料理教室的第一次' },
  { id: 'cg_ex1_rain', name: '雨夜的家规' },
  { id: 'cg_ex1_orange', name: '橙花树下' },
  { id: 'cg_ex1_good', name: '橙花与白饭' },
  { id: 'title_ex2', name: '番外 · 清华组' },
  { id: 'cg_ex2_sleep', name: '睡在音乐教室的狐' },
  { id: 'cg_ex2_rooftop', name: '天台午睡' },
  { id: 'cg_ex2_book', name: '印着 Z 的书' },
  { id: 'cg_ex2_duet', name: '月夜二重奏' },
  { id: 'cg_ex2_good', name: '月与星' },
]

export const BGMS: Meta[] = [
  { id: 'title', name: '心跳生成中' },
  { id: 'daily', name: '蝉鸣的午后' },
  { id: 'warm', name: '温柔的距离' },
  { id: 'tension', name: '心跳的瞬间' },
  { id: 'sad', name: '未发送的消息' },
  { id: 'night', name: '星之夜' },
  { id: 'piano', name: '哈基米的歌' },
  { id: 'festival', name: '算力祭' },
  { id: 'ending', name: '夏天的结尾' },
]

export const ENDINGS: Meta[] = [
  { id: 'end_ds_good', name: '白饭与流星' },
  { id: 'end_ds_sad', name: '未发送的消息' },
  { id: 'end_gm_good', name: '哈基米的歌' },
  { id: 'end_gm_sad', name: '远方的和弦' },
  { id: 'end_normal', name: '单机模式' },
  { id: 'end_ex1_good', name: '橙花与白饭' },
  { id: 'end_ex1_sad', name: '未借出的书' },
  { id: 'end_ex2_good', name: '月与星的二重奏' },
  { id: 'end_ex2_sad', name: '天亮之前' },
]

export const EXPR_NAMES: Record<Expr, string> = {
  normal: '平静', smile: '微笑', sad: '失落', angry: '生气', shy: '害羞', surprised: '惊讶',
}

export const SLOT_NAMES: Record<Slot, string> = { l: '左', c: '中', r: '右' }

export const bgUrl = (id: string) => `/bg/${id}.jpg`
export const cgUrl = (id: string) => `/cg/${id}.jpg`
export const chUrl = (id: CharId, expr: Expr) => `/characters/${id}/${expr}.png`
export const bgmUrl = (id: string) => `/bgm/${id}.m4a`
export const voiceUrl = (id: string) => `/voice/${id}.mp3`

export const assetExists = async (url: string): Promise<boolean> => {
  try {
    const r = await fetch(url, { method: 'HEAD' })
    return r.ok
  } catch {
    return false
  }
}
