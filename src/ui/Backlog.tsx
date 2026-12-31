import { useEffect, useRef } from 'react'
import { useGame } from '../engine/runtime'

export function Backlog() {
  const g = useGame()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView() }, [])
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>回顾</h2>
        <button onClick={() => g.back()}>返回 (Esc)</button>
      </div>
      <div className="backlog">
        {g.history.map((h, i) => (
          <div key={i} className="log-item">
            {h.name && <b className={h.who === 'ds' ? 'xm' : h.who === 'gm' ? 'xy' : ''}>{h.name}</b>}
            <span>{h.text}</span>
          </div>
        ))}
        <div ref={end} />
      </div>
    </div>
  )
}
