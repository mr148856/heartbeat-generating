import { useGame } from '../engine/runtime'
import { ENDINGS, cgUrl } from '../engine/assets'

export function TitleScreen() {
  const g = useGame()
  const hasAuto = !!g.persist.saves['auto'] && g.persist.saves['auto']?.chapter !== undefined && g.persist.saves['auto'] !== null
  const auto = g.persist.saves['auto']
  const n = g.persist.endings.length
  return (
    <div className="title-screen">
      <img className="title-kv" src={cgUrl('title')} alt="" draggable={false} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
      <div className="title-logo">
        <div className="title-cn">心跳生成中</div>
        <div className="title-en">GENERATING HEARTBEAT</div>
      </div>
      <div className="title-menu">
        <button className="primary" onClick={() => g.newGame()}>开始游戏</button>
        <button disabled={!hasAuto} onClick={() => g.loadFrom('auto')}>
          {auto ? `继续 · ${auto.chapter || '序章'}${auto.time ? ' · ' + auto.time : ''}` : '继续（无存档）'}
        </button>
        <div className="row">
          <button onClick={() => g.openMenu('saveload')}>读档</button>
          <button onClick={() => g.openMenu('gallery')}>CG 鉴赏</button>
          <button onClick={() => g.openMenu('bgm')}>BGM 室</button>
          <button onClick={() => g.openMenu('config')}>设置</button>
          <button className={g.extrasUnlocked ? 'extra-btn' : 'locked'} onClick={() => g.openMenu('extras')}>番外{g.extrasUnlocked ? '' : ' 🔒'}</button>
        </div>
        <div className="title-foot">结局 {n}/{ENDINGS.length} · 空格/回车/点击 推进 · Ctrl 快进 · A 自动</div>
      </div>
    </div>
  )
}
