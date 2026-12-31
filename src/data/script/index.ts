// 全部章节拼成一条指令流；label 在所有章节间全局唯一。
import type { Cmd } from '../../engine/types'
import { ch0 } from './ch0'
import { ch1 } from './ch1'
import { ch2 } from './ch2'
import { ch3a } from './ch3a'
import { ch3b } from './ch3b'
import { ch3n } from './ch3n'
import { ex1 } from './ex1'
import { ex2 } from './ex2'

// 番外不接在主线流末尾，由主菜单「番外」按标签进入；标签仍在同一全局表内
export const SCRIPT: Cmd[] = [...ch0, ...ch1, ...ch2, ...ch3a, ...ch3b, ...ch3n, ...ex1, ...ex2]

export const LABELS: Record<string, number> = {}
SCRIPT.forEach((c, i) => { if (c.t === 'label') LABELS[c.id] = i })

export const START_LABEL = 'ch0_start'
