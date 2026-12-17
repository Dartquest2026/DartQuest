import './features/boardDisplay/keyboard'
import { CameraFeed } from './features/boardDisplay/DisplayControl'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.jsx'
import './app/Tablet.css'
import './features/standardGames/X01Keypad.css'
import './app/Theme.css'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CameraFeed />
    <App />
  </StrictMode>,
)
import './app/Desktop.css'
import './app/Computer.css'
