import { useGame } from '../engine/runtime'
import { openDataDir } from '../engine/persist'

function Slider({ label, k, min, max, step }: { label: string; k: 'bgmVol' | 'voiceVol' | 'seVol' | 'textSpeed' | 'autoDelay'; min: number; max: number; step: number }) {
  const g = useGame()
  const v = g.settings[k]
  return (
    <label className="cfg-row">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={v}
        onChange={(e) => g.setSettings({ [k]: Number(e.target.value) } as never)} />
      <em>{k === 'textSpeed' ? (v <= 0 ? '瞬间' : v + ' 字/秒') : k === 'autoDelay' ? v + ' ms' : Math.round(v * 100) + '%'}</em>
    </label>
  )
}

export function ConfigPanel() {
  const g = useGame()
  return (
    <div className="panel narrow">
      <div className="panel-head">
        <h2>设置</h2>
        <button onClick={() => g.back()}>返回 (Esc)</button>
      </div>
      <div className="cfg">
        <Slider label="文字速度" k="textSpeed" min={0} max={80} step={5} />
        <Slider label="自动播放停顿" k="autoDelay" min={300} max={3000} step={100} />
        <Slider label="BGM 音量" k="bgmVol" min={0} max={1} step={0.05} />
        <Slider label="语音音量" k="voiceVol" min={0} max={1} step={0.05} />
        <Slider label="音效音量" k="seVol" min={0} max={1} step={0.05} />
        <label className="cfg-row">
          <span>快进未读文本</span>
          <input type="checkbox" checked={g.settings.skipUnread} onChange={(e) => g.setSettings({ skipUnread: e.target.checked })} />
        </label>
        <label className="cfg-row">
          <span>打开数据目录</span>
          <button onClick={() => void openDataDir()}>打开</button>
        </label>
        <div className="keys">
          空格 / 回车 / 点击：推进 · Ctrl：快进（松开停） · A：自动 · L：回顾 · S：设置 · Esc：菜单
        </div>
      </div>
    </div>
  )
}
