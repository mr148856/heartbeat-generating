import { useState } from 'react'
import { useGame } from '../engine/runtime'
import { bgUrl, cgUrl } from '../engine/assets'

const SLOTS = ['1', '2', '3', '4', '5', '6']

export function SaveLoad() {
  const g = useGame()
  const [mode, setMode] = useState<'save' | 'load'>(g.returnScene === 'game' ? 'save' : 'load')
  const inGame = g.returnScene === 'game'
  const canSave = inGame && mode === 'save'
  const render = (id: string, label: string) => {
    const s = g.persist.saves[id]
    return (
      <div key={id} className={'slot' + (s ? '' : ' empty')}>
        <div className="slot-thumb">
          {s && <img src={s.cg ? cgUrl(s.cg) : bgUrl(s.bg)} alt="" />}
        </div>
        <div className="slot-info">
          <b>{label}</b>
          {s ? (<>
            <div>{s.chapter || '序章'}</div>
            <small>{s.time}</small>
          </>) : <div className="muted">空</div>}
        </div>
        <div className="slot-btns">
          {mode === 'save' && id !== 'auto' && <button disabled={!canSave || !s && false} onClick={() => g.saveTo(id)}>保存</button>}
          <button disabled={!s} onClick={() => g.loadFrom(id)}>读取</button>
          {s && id !== 'auto' && <button onClick={() => g.deleteSlot(id)}>删除</button>}
        </div>
      </div>
    )
  }
  return (
    <div className="panel narrow">
      <div className="panel-head">
        <h2>{mode === 'save' ? '存档' : '读档'}</h2>
        <div className="seg">
          <button className={mode === 'save' ? 'on' : ''} onClick={() => setMode('save')} disabled={!inGame}>保存</button>
          <button className={mode === 'load' ? 'on' : ''} onClick={() => setMode('load')}>读取</button>
        </div>
        <button onClick={() => g.back()}>返回 (Esc)</button>
      </div>
      {!inGame && <div className="muted" style={{ marginBottom: 8 }}>标题画面只能读取；进入游戏后可保存。</div>}
      <div className="slots">
        {render('auto', '自动存档')}
        {SLOTS.map((s) => render(s, '存档 ' + s))}
      </div>
    </div>
  )
}
