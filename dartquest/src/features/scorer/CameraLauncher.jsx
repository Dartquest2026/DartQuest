import { connect, useConnection } from './connection.js'

export default function CameraLauncher({ signedIn = false }) {
  const { enabled, phone, state, error } = useConnection()
  if (location.hostname !== 'dartquest.example' || !window.chrome?.webview) return null
  const local = enabled && !phone
  const label = local && state ? { idle: 'Verbunden', live: 'Live', demo: 'Simulation' }[state.mode] :
    local ? (error ? 'Kein Signal' : 'Verbinde …') : 'USB-Kameras'
  return <section className="pc-camera">
    <button type="button" onClick={() => {
      window.chrome.webview.postMessage('scorer')
      if (signedIn && !enabled) connect('local')
    }}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/>
      </svg>
      <span>Kameras kalibrieren<small>{label}</small></span>
    </button>
    {signedIn && local && <button type="button" onClick={() => connect(null)}>Trennen</button>}
  </section>
}
