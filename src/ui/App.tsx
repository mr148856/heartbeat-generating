import { useEffect, useState } from 'react'
import { useGame } from '../engine/runtime'
import { isFullscreen, closeWin, minimizeWin, setFullscreen } from '../engine/persist'
import { Stage } from './Stage'
import { DialogBox } from './DialogBox'
import { TitleScreen } from './TitleScreen'
import { Gallery } from './Gallery'
import { BgmRoom } from './BgmRoom'
import { ConfigPanel } from './ConfigPanel'
import { SaveLoad } from './SaveLoad'
import { Backlog } from './Backlog'
import { EndingScreen } from './EndingScreen'
import { ExtrasPanel } from './ExtrasPanel'

export function App() {
  const g = useGame()
  const [fs, setFs] = useState(false)

  useEffect(() => {
    void isFullscreen().then(setFs)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F11') { e.preventDefault(); void isFullscreen().then((f) => setFullscreen(!f).then(() => isFullscreen().then(setFs))); return }
      if (g.scene === 'game') {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); g.click() }
        else if (e.key === 'Control') g.skip || g.toggleSkip()
        else if (e.key === 'Escape') g.openMenu('saveload')
        else if (e.key.toLowerCase() === 'a') g.toggleAuto()
        else if (e.key.toLowerCase() === 'l') g.openMenu('backlog')
        else if (e.key.toLowerCase() === 's') g.openMenu('config')
        else if (e.key === '1' || e.key === '2' || e.key === '3') { if (g.choices) g.choose(Number(e.key) - 1) }
      } else if (e.key === 'Escape') {
        if (g.scene !== 'title') g.back()
      } else if (e.key === 'Enter' && g.scene === 'title') g.newGame()
    }
    const onKeyUp = (e: KeyboardEvent) => { if (e.key === 'Control' && g.skip) g.toggleSkip() }
    const onWheel = () => { if (g.scene === 'game') g.click() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('wheel', onWheel) }
  }, [g])

  const toggleFs = async () => { const n = !fs; await setFullscreen(n); setFs(n) }

  const overlay: Record<string, React.ReactNode> = {
    gallery: <Gallery />, bgm: <BgmRoom />, config: <ConfigPanel />, saveload: <SaveLoad />, backlog: <Backlog />, extras: <ExtrasPanel />,
  }

  return (
    <div className="app">
      <Stage />
      {(g.scene === 'game' || g.scene === 'ending') && <DialogBox />}
      {g.scene === 'title' && <TitleScreen />}
      {g.scene === 'ending' && <EndingScreen />}
      {overlay[g.scene]}
      {g.toast && <div className="toast">{g.toast}</div>}
      <div className="titlebar" data-tauri-drag-region>
        <div className="titlebar-title">心跳生成中</div>
        <div className="titlebar-btns">
          <button title="全屏 (F11)" onClick={toggleFs}>{fs ? '退出全屏' : '全屏'}</button>
          <button title="最小化" onClick={() => void minimizeWin()}>─</button>
          <button title="关闭" onClick={() => void closeWin()}>✕</button>
        </div>
      </div>
      {g.scene === 'game' && (
        <div className="hud">
          <button onClick={() => g.toggleAuto()} className={g.auto ? 'on' : ''}>自动</button>
          <button onClick={() => g.toggleSkip()} className={g.skip ? 'on' : ''}>快进</button>
          <button onClick={() => g.openMenu('backlog')}>回顾</button>
          <button onClick={() => g.openMenu('saveload')}>存档</button>
          <button onClick={() => g.openMenu('config')}>设置</button>
          <button onClick={() => g.goTitle()}>标题</button>
        </div>
      )}
    </div>
  )
}
