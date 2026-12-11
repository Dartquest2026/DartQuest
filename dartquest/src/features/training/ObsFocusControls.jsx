import { useEffect, useRef, useState } from 'react'
import { connectObsFocus, obsFocusScene } from './obsFocus'
import ObsThrowCamera from './ObsThrowCamera'
import ObsLanPairing from './ObsLanPairing'
import './ObsFocusControls.css'

const TEST_FIELDS = ['T20', 'DB', 'D16']

export default function ObsFocusControls({ fields = TEST_FIELDS, attempt, active, preflight = false }) {
  const [port, setPort] = useState('4455')
  const [password, setPassword] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [status, setStatus] = useState({ connected: false, message: '' })
  const [camera, setCamera] = useState(false)
  const [test, setTest] = useState(false)
  const [pairing, setPairing] = useState(preflight)
  const [cameraMessage, setCameraMessage] = useState('')
  const sequence = test ? TEST_FIELDS : fields
  const sequenceId = test ? 'test' : attempt
  const [cursor, setCursor] = useState({ sequenceId, throws: 0 })
  const connection = useRef(null)
  const throws = cursor.sequenceId === sequenceId ? cursor.throws : 0
  if (cursor.sequenceId !== sequenceId) setCursor({ sequenceId, throws: 0 })
  const index = Math.min(throws, sequence.length - 1)
  const scene = obsFocusScene(sequence[index])
  const canAdvance = !preflight && active && status.connected && !camera && index < sequence.length - 1
  const readyToTest = active && status.connected && !camera

  function startTest() {
    if (!readyToTest) return
    setCameraMessage('Kamera wird gestartet …')
    setTest(true)
    setCamera(true)
  }

  function stopTest() {
    setCamera(false)
    setTest(false)
    setCameraMessage('')
  }

  useEffect(() => () => connection.current?.close(), [])

  useEffect(() => {
    if (active && status.connected && (!preflight || test)) connection.current?.focus(scene)
  }, [active, sequenceId, index, scene, status.connected, preflight, test])

  useEffect(() => {
    if (!canAdvance) return
    function onKeyDown(event) {
      if (event.key !== 'F8' || event.repeat || event.defaultPrevented ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target?.closest?.('input, textarea, select, [contenteditable]')) return
      event.preventDefault()
      setCursor({ sequenceId, throws: index + 1 })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sequenceId, canAdvance, index])

  function connect(event) {
    event.preventDefault()
    setConnecting(true)
    setStatus({ connected: false, message: 'Verbinde mit OBS …' })
    try {
      connection.current = connectObsFocus(port, password, next => {
        setConnecting(false)
        setStatus(next)
      })
    } catch {
      setConnecting(false)
      setStatus({ connected: false, message: 'OBS-Verbindung konnte nicht geöffnet werden.' })
    }
  }

  function disconnect() {
    connection.current?.close()
    connection.current = null
    stopTest()
    setConnecting(false)
    setStatus({ connected: false, message: 'OBS-Verbindung getrennt.' })
  }

  const panel = <div className="obs-focus-panel">
      {!status.connected && !connecting
        ? <form onSubmit={connect}>
          <label>OBS-Port <input type="number" min="1" max="65535" required value={port} onChange={event => setPort(event.target.value)} /></label>
          <label>OBS-Passwort <input type="password" autoComplete="off" value={password} onChange={event => setPassword(event.target.value)} /></label>
          <button type="submit" disabled={!active}>Mit OBS verbinden</button>
        </form>
        : <button type="button" onClick={disconnect}>OBS trennen</button>}
      {status.connected && <>
        {(!preflight || test) && <p>{test && 'Test · '}Pfeil {index + 1} · {sequence[index]} · {scene}</p>}
        {camera
          ? <button type="button" onClick={stopTest}>Kamera ausschalten</button>
          : <>
            {!preflight && <button type="button" disabled={!active} onClick={() => setCamera(true)}>Kamera einschalten</button>}
            <button type="button" disabled={!active} onClick={startTest}>Kameratest T20 → Bullseye → D16</button>
            {!preflight && <button type="button" disabled={!canAdvance} onClick={() => setCursor({ sequenceId, throws: index + 1 })}>Nächster Pfeil (F8)</button>}
          </>}
        {camera && <ObsThrowCamera attempt={sequenceId} active={active} finished={throws >= sequence.length}
          onStatus={setCameraMessage}
          onThrow={() => setCursor(current => ({ sequenceId, throws: Math.min(current.throws + 1, sequence.length) }))}/>}
      </>}
      {import.meta.env.MODE === 'obs-lan' && <>
        <button type="button" aria-expanded={pairing} onClick={() => setPairing(value => !value)}>
          {pairing ? 'Handy-Kopplung beenden' : 'Handy koppeln'}
        </button>
        {pairing && <ObsLanPairing
          state={{
            ready: readyToTest,
            testing: test && camera && status.connected,
            message: !status.connected ? 'Verbinde DartQuest am Rechner mit OBS.'
              : !active ? 'Das Training am Rechner ist angehalten.'
              : status.message || cameraMessage || 'Bereit für den Kameratest.',
            target: test && camera && status.connected ? `Pfeil ${index + 1} · ${sequence[index]}` : '',
          }}
          onCommand={command => {
            if (command === 'start') startTest()
            if (command === 'stop' && test) stopTest()
          }}
        />}
      </>}
      <p role="status">{status.message}</p>
    </div>
  if (preflight) return panel
  return <details className="obs-focus-controls">
    <summary aria-label="OBS-Kamerafokus">OBS</summary>
    {panel}
  </details>
}
