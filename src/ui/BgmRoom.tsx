import { useState } from 'react'
import { useGame } from '../engine/runtime'
import { BGMS } from '../engine/assets'
import { audio } from '../engine/audio'

export function BgmRoom() {
  const g = useGame()
  const heard = g.persist.heardBgm
  const [playing, setPlaying] = useState('')
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>BGM 室 <small>{heard.length}/{BGMS.length} 已解锁</small></h2>
        <button onClick={() => { audio.playBgm(g.scene === 'title' ? 'title' : g.bgm); g.back() }}>返回 (Esc)</button>
      </div>
      <div className="list">
        {BGMS.map((b) => {
          const ok = heard.includes(b.id) || b.id === 'title'
          return (
            <button key={b.id} className={'row-item' + (playing === b.id ? ' playing' : '') + (ok ? '' : ' locked')}
              disabled={!ok}
              onClick={() => { audio.playBgm(b.id, 200); setPlaying(b.id) }}>
              <span className="play">{playing === b.id ? '♪' : '▶'}</span>
              <span>{ok ? b.name : '？？？'}</span>
              <small>{ok ? b.id : '游戏中听到后解锁'}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
