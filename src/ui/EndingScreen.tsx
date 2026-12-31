import { useGame } from '../engine/runtime'
import { ENDINGS, bgUrl, cgUrl } from '../engine/assets'

const END_CG: Record<string, string | null> = {
  end_ds_good: 'cg_rice', end_ds_sad: 'cg_festival_ds', end_gm_good: 'cg_stars', end_gm_sad: 'cg_festival_gm', end_normal: 'rooftop',
  end_ex1_good: 'cg_ex1_good', end_ex1_sad: 'cg_ex1_orange', end_ex2_good: 'cg_ex2_good', end_ex2_sad: 'cg_ex2_duet',
}

export function EndingScreen() {
  const g = useGame()
  const id = g.endingId ?? ''
  const name = ENDINGS.find((e) => e.id === id)?.name ?? ''
  const cg = END_CG[id]
  return (
    <div className="ending">
      {cg && <img className="ending-img" src={cg === 'rooftop' ? bgUrl('rooftop_night') : cgUrl(cg)} alt="" />}
      <div className="ending-text">
        <div className="ending-tag">END</div>
        <div className="ending-name">{name}</div>
        <div className="ending-sub">结局 {g.persist.endings.length}/{ENDINGS.length} 已收集</div>
        <div className="row">
          <button className="primary" onClick={() => g.goTitle()}>回到标题</button>
          <button onClick={() => { g.persist.saves['auto'] = null; g.flush(); g.newGame() }}>重新开始</button>
        </div>
      </div>
    </div>
  )
}
