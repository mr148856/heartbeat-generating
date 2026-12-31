import { useGame } from '../engine/runtime'
import { CHAR_ID, bgUrl, cgUrl, chUrl } from '../engine/assets'
import type { Slot } from '../engine/types'

export function Stage() {
  const g = useGame()
  const speaker = g.line?.who ?? ''
  return (
    <div className={'stage' + (g.shakeKey ? ' shake-' + (g.shakeKey % 2) : '')} key={'s' + g.shakeKey}>
      {g.bgLayers.map((l, i) => (
        <div key={l.key} className="layer bg" style={{ zIndex: i, background: l.id === 'black' ? '#000' : undefined }}>
          {l.id !== 'black' && <img src={bgUrl(l.id)} alt="" draggable={false} />}
        </div>
      ))}
      {g.cgLayers.map((l, i) => (
        <div key={l.key} className="layer cg" style={{ zIndex: 10 + i }}>
          <img src={cgUrl(l.id)} alt="" draggable={false} />
        </div>
      ))}
      {g.cgLayers.length === 0 && (['l', 'c', 'r'] as Slot[]).map((s) => {
        const c = g.chars[s]
        if (!c) return null
        const whoOf = Object.keys(CHAR_ID).find((w) => CHAR_ID[w] === c.id)
        const dim = whoOf !== undefined && speaker !== whoOf && (CHAR_ID[speaker] !== undefined)
        return (
          <div key={s + c.id} className={'char slot-' + s + (dim ? ' dim' : '')}>
            <img src={chUrl(c.id, c.expr)} alt="" draggable={false} />
          </div>
        )
      })}
      {g.flashKey > 0 && <div key={'f' + g.flashKey} className="flash" />}
    </div>
  )
}
