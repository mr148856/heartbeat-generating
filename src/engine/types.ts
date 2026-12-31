// 《心跳生成中》剧本指令类型 —— 所有章节脚本都导出 Cmd[]
// 详见 docs/脚本格式.md

export type Expr = 'normal' | 'smile' | 'sad' | 'angry' | 'shy' | 'surprised'
export type CharId = 'deepseek' | 'gemini' | 'gpt' | 'claude' | 'glm' | 'kimi'
export type Slot = 'l' | 'c' | 'r'
export type BgFx = 'fade' | 'cut' | 'black'
export type SeId = 'bell' | 'beat' | 'wind' | 'door' | 'chime' | 'shutter' | 'thunder' | 'crowd' | 'train'

export type Value = number | boolean | string

/** 条件：flag 的值与 v 比较（默认 op 为 '=='；v 省略时为真值判断） */
export interface Cond {
  flag: string
  op?: '==' | '!=' | '>=' | '<=' | '>' | '<'
  v?: Value
}

export type Cmd =
  // ---- 画面 ----
  | { t: 'bg'; id: string; fx?: BgFx }                 // 切背景，默认 fade
  | { t: 'cg'; id: string | null; fx?: 'fade' | 'cut' } // 显示 CG（自动解锁鉴赏）/ null 关闭
  | { t: 'ch'; id: CharId; expr: Expr; slot?: Slot; fx?: 'fade' | 'cut' } // 立绘登场（默认 slot c、fade）
  | { t: 'chExpr'; id: CharId; expr: Expr }            // 换表情（不重登场）
  | { t: 'chOff'; slot: Slot }
  | { t: 'shake' }                                      // 画面震动
  | { t: 'flash' }                                      // 白闪
  // ---- 文字 ----
  // who: 'ds' DeepSeek 娘(小鲸) | 'gm' Gemini 娘(哈基米) | 'me' 林一 | 'narr' 旁白(无名框) | 'gpt' GPT 学姐 | 'grok' Grok 娘 | 其他配角见 WHO_NAMES | '??' 未知
  // expr 若给出，说话时自动把该角色表情切过去（仅对有立绘且说话者是 ds/gm 时有效）
  // voice: 语音文件名（不含扩展名），如 'c1_xm_03' -> /voice/c1_xm_03.mp3
  | { t: 'say'; who: string; text: string; voice?: string; expr?: Expr }
  | { t: 'title'; text: string; sub?: string }          // 章节标题卡
  | { t: 'wait'; ms: number }                           // 配合 bg black 的停顿
  // ---- 声音 ----
  | { t: 'bgm'; id: string | null; fade?: number }      // 换 BGM（null 停止），fade 毫秒
  | { t: 'se'; id: SeId }
  // ---- 流程 ----
  | { t: 'label'; id: string }
  | { t: 'jump'; to: string }
  | { t: 'choice'; options: ChoiceOption[] }            // 选项，to 为标签名
  | { t: 'set'; k: string; v: Value; add?: boolean }     // 写变量（add=true 时 v 为增量）
  | { t: 'if'; cond: Cond; then: string; else?: string } // 条件跳转
  | { t: 'end'; id: string; name: string }               // 结局：记录并回标题

export interface ChoiceOption {
  text: string
  to: string
  set?: Record<string, Value>      // 选中后写入的变量（数值默认相加）
  hint?: string                    // 选过一次后显示的小提示（可省）
}

export const ALL_EXPRS: Expr[] = ['normal', 'smile', 'sad', 'angry', 'shy', 'surprised']
