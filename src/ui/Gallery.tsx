import { useGame } from '../engine/runtime'
import { CGS, bgUrl, cgUrl, BGS } from '../engine/assets'

export function Gallery() {
  const g = useGame()
  const unlocked = g.persist.unlockedCG
  const total = CGS.length + 1
  const isUnlocked = (id: string) => id === 'title' || unlocked.includes(id)
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>CG 鉴赏 <small>{CGS.filter((c) => unlocked.includes(c.id)).length + 1}/{total}</small></h2>
        <button onClick={() => g.back()}>返回 (Esc)</button>
      </div>
      <div className="grid">
        <div className={'card' + (isUnlocked('title') ? '' : ' locked')}>
          <img src={cgUrl('title')} alt="" loading="lazy" />
          <div className="cap">标题</div>
        </div>
        {CGS.map((c) => (
          <div key={c.id} className={'card' + (unlocked.includes(c.id) ? '' : ' locked')}>
            <img src={cgUrl(c.id)} alt="" loading="lazy" />
            <div className="cap">{unlocked.includes(c.id) ? c.name : '？？？'}</div>
          </div>
        ))}
      </div>
      <h2 className="sub">场景回忆 <small>{BGS.length}</small></h2>
      <div className="grid small">
        {BGS.map((b) => (
          <div key={b.id} className="card">
            <img src={bgUrl(b.id)} alt="" loading="lazy" />
            <div className="cap">{b.name}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
