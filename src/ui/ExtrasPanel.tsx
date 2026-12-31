import { useGame } from '../engine/runtime'
import { cgUrl } from '../engine/assets'

const EXTRAS = [
  { key: 'ex1', title: '番外一 · 鲸鱼与橙花', sub: 'DeepSeek 娘 × Claude 娘', entry: 'ex1_start', img: 'title_ex1' },
  { key: 'ex2', title: '番外二 · 清华组', sub: 'GLM 娘 × Kimi 娘', entry: 'ex2_start', img: 'title_ex2' },
]

export function ExtrasPanel() {
  const g = useGame()
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>番外</h2>
        <button onClick={() => g.back()}>返回 (Esc)</button>
      </div>
      {!g.extrasUnlocked && <p className="muted">通关任一主线 Good 结局后解锁番外。</p>}
      <div className="extras">
        {EXTRAS.map((e) => (
          <button key={e.key} className="extra-card" disabled={!g.extrasUnlocked} onClick={() => g.newGame(e.entry)}>
            <img src={cgUrl(e.img)} alt="" onError={(ev) => { (ev.target as HTMLImageElement).style.visibility = 'hidden' }} />
            <div className="extra-title">{e.title}</div>
            <div className="extra-sub">{e.sub}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
