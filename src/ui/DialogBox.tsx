import { useGame } from '../engine/runtime'

export function DialogBox() {
  const g = useGame()
  const line = g.line
  const hasVoice = !!line?.voice
  return (
    <div className="dialog-area" onClick={() => g.click()}>
      {g.titleCard && (
        <div className="title-card">
          <div className="title-card-main">{g.titleCard.text}</div>
          {g.titleCard.sub && <div className="title-card-sub">{g.titleCard.sub}</div>}
        </div>
      )}
      {line && (
        <div className="dialog-box">
          {line.name && <div className={'nameplate' + (line.who === 'narr' ? ' narr' : '')}>{line.name}</div>}
          {hasVoice && <span className="voice-mark" title="语音">♪</span>}
          <div className="dialog-text">
            {line.text.slice(0, g.shown)}
            <span className="caret" />
          </div>
          {!g.typing && !g.choices && !g.auto && <span className="next-arrow" />}
        </div>
      )}
      {g.choices && (
        <div className="choices" onClick={(e) => e.stopPropagation()}>
          {g.choices.map((o, i) => (
            <button key={i} className="choice" onClick={() => g.choose(i)}>
              <span className="choice-num">{i + 1}</span>{o.text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
