import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { game } from './engine/runtime'
import './ui/game.css'

;(window as unknown as { __game: typeof game }).__game = game

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
