import './ExitGame.css'

export default function ExitGame() {
  if (location.hostname !== 'dartquest.example' || !window.chrome?.webview) return null
  return (
    <button className="desktop-exit" type="button" onClick={() => window.chrome.webview.postMessage('exit')}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 2v10M6 5a9 9 0 1 0 12 0"/>
      </svg>
      Spiel verlassen
    </button>
  )
}
