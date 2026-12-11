import { useEffect, useRef, useState } from 'react'
import qrcode from 'qrcode-generator'
import { connectObsFocus, obsFocusScene } from './obsFocus'
import ObsThrowCamera from './ObsThrowCamera'
import ObsSourceThrowCamera from './ObsSourceThrowCamera'
import ObsLanPairing from './ObsLanPairing'
import ObsConnectionStatus from './ObsConnectionStatus'
import ObsImpactMic from './ObsImpactMic'
import { useObsProfileReceiver } from './obsProfileSession'
import { obsQrText } from './obsPreference'
import { animateObsZoom, calibrateObsZoom, obsZoomTransform, ZOOM_SCENE } from './obsBoardZoom'
import './ObsFocusControls.css'

const TEST_FIELDS = ['T20', 'DB', 'D16']
const ZOOM_STORAGE = 'dartquest.obsBoardZoom'
const FRAMING_STORAGE = 'dartquest.obsZoomFraming'

function storedZoom() {
  try { return JSON.parse(localStorage.getItem(ZOOM_STORAGE)) } catch { return null }
}

export default function ObsFocusControls({ fields = TEST_FIELDS, attempt, active, preflight = false, profileId, pairCode }) {
  const [port, setPort] = useState('4455')
  const [password, setPassword] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [status, setStatus] = useState({ connected: false, message: '' })
  const [camera, setCamera] = useState(false)
  const [microphone, setMicrophone] = useState(false)
  const [test, setTest] = useState(false)
  const [testVisit, setTestVisit] = useState(0)
  const [pairing, setPairing] = useState(preflight)
  const [cameraMessage, setCameraMessage] = useState('')
  const [cameraRevision, setCameraRevision] = useState(0)
  const [zoom, setZoom] = useState(storedZoom)
  const [zoomSources, setZoomSources] = useState([])
  const [zoomSource, setZoomSource] = useState('')
  const [zoomBusy, setZoomBusy] = useState(false)
  const [zoomMessage, setZoomMessage] = useState('')
  const [framing, setFraming] = useState(() => localStorage.getItem(FRAMING_STORAGE) === 'sector' ? 'sector' : 'board')
  const { training, status: profileStatus, phoneConnected } = useObsProfileReceiver(status.connected ? profileId : null, pairCode)
  const phone = test ? null : training
  const sequence = test ? TEST_FIELDS : phone?.fields ?? fields
  const sequenceId = test ? `test:${testVisit}` : phone ? `${phone.runId}:${phone.attempt}` : attempt
  const [cursor, setCursor] = useState({ sequenceId, throws: 0 })
  const connection = useRef(null)
  const lastImpact = useRef(null)
  const zoomMotion = useRef(null)
  const lastZoomFrame = useRef(null)
  const throws = cursor.sequenceId === sequenceId ? cursor.throws : 0
  if (cursor.sequenceId !== sequenceId) setCursor({ sequenceId, throws: 0 })
  const index = cursor.sequenceId === sequenceId && cursor.cleared ? 0 : Math.min(throws, sequence.length - 1)
  const field = sequence[index]
  const scene = zoom ? ZOOM_SCENE : obsFocusScene(field)
  const canAdvance = !preflight && active && status.connected && !camera && index < sequence.length - 1
  const readyToTest = active && status.connected && !camera && !phone
  const focusActive = active && !phone?.paused && (!preflight || test || Boolean(phone))
  const cameraEnabled = camera || Boolean(phone)
  const ThrowCamera = zoom ? ObsSourceThrowCamera : ObsThrowCamera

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
    if (!preflight || import.meta.env.MODE !== 'obs-lan') return
    const controller = new AbortController()
    void fetch('/__obs-lan/board-zoom', { signal: controller.signal }).then(response => response.json()).then(profile => {
      if (!profile || controller.signal.aborted) return
      setZoom(profile)
      try { localStorage.setItem(ZOOM_STORAGE, JSON.stringify(profile)) } catch { /* Optional persistence. */ }
    }).catch(() => {})
    return () => controller.abort()
  }, [preflight])

  useEffect(() => {
    if (!focusActive || !status.connected || !connection.current) return
    const obs = connection.current
    if (!zoom) {
      obs.focus(scene)
      return
    }
    const motion = new AbortController()
    const previous = zoomMotion.current
    async function focusZoom() {
      try {
        await previous
        if (motion.signal.aborted) return
        const from = lastZoomFrame.current?.zoom === zoom ? lastZoomFrame.current.transform : null
        if (from) obs.focus(scene)
        await animateObsZoom(from, obsZoomTransform(zoom, field, framing), async transform => {
          await obs.request('SetSceneItemTransform', {
            sceneName: scene, sceneItemId: zoom.sceneItemId, sceneItemTransform: transform,
          })
          lastZoomFrame.current = { zoom, transform }
        }, motion.signal)
        if (!from && !motion.signal.aborted) obs.focus(scene)
      } catch (error) {
        if (!motion.signal.aborted) setZoomMessage(`Boardzoom fehlgeschlagen: ${error.message}`)
      }
    }
    zoomMotion.current = focusZoom()
    return () => motion.abort()
  }, [focusActive, sequenceId, index, field, scene, status.connected, zoom, framing])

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
    setMicrophone(false)
    lastImpact.current = null
    setConnecting(false)
    setStatus({ connected: false, message: 'OBS-Verbindung getrennt.' })
  }

  async function loadZoomSources() {
    try {
      const { inputs } = await connection.current.request('GetInputList')
      const sources = inputs.filter(({ inputKind }) => /^(dshow_input|v4l2_input|av_capture_input)/.test(inputKind))
      setZoomSources(sources)
      setZoomSource(zoom?.sourceName ?? (sources.length === 1 ? sources[0].inputName : ''))
      setZoomMessage(sources.length ? '' : 'OBS meldet keine Kameraquelle.')
    } catch (error) {
      setZoomMessage(error.message)
    }
  }

  async function configureZoom() {
    setZoomBusy(true)
    setZoomMessage('Board wird im OBS-Kamerabild gesucht …')
    try {
      const next = await calibrateObsZoom(connection.current, zoomSource)
      setZoom(next)
      try { localStorage.setItem(ZOOM_STORAGE, JSON.stringify(next)) } catch { /* Zoom works for this session. */ }
      if (import.meta.env.MODE === 'obs-lan') {
        void fetch('/__obs-lan/board-zoom', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next),
        }).catch(() => {})
      }
      setZoomMessage(`${next.sourceName} kalibriert.`)
    } catch (error) {
      setZoomMessage(error.message)
    } finally {
      setZoomBusy(false)
    }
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
        {preflight && <>
          <button type="button" aria-expanded={microphone} onClick={() => {
            lastImpact.current = null
            setMicrophone(value => !value)
          }}>
            {microphone ? 'Mikrofonhilfe ausschalten' : 'Mikrofonhilfe einschalten'}
          </button>
          {microphone && <ObsImpactMic onImpact={time => {
            if (focusActive && cameraEnabled && throws < sequence.length) lastImpact.current = { sequenceId, time }
          }} />}
        </>}
        {pairCode && <ObsPairingQr code={pairCode} />}
        {preflight && <section aria-label="OBS-Boardzoom">
          {!zoomSources.length && <button type="button" disabled={cameraEnabled} onClick={loadZoomSources}>OBS-Kamera für Boardzoom wählen</button>}
          {zoomSources.length > 0 && <>
            <label>OBS-Boardkamera
              <select disabled={zoomBusy || cameraEnabled} value={zoomSource} onChange={event => setZoomSource(event.target.value)}>
                <option value="">Quelle auswählen</option>
                {zoomSources.map(({ inputName }) => <option key={inputName}>{inputName}</option>)}
              </select>
            </label>
            <button type="button" disabled={!zoomSource || zoomBusy || cameraEnabled} onClick={configureZoom}>OBS-Boardzoom kalibrieren</button>
          </>}
          {zoom && <>
            <p>Boardzoom · {zoom.sourceName}</p>
            <label>Bildausschnitt
              <select value={framing} onChange={event => {
                const next = event.target.value
                setFraming(next)
                try { localStorage.setItem(FRAMING_STORAGE, next) } catch { /* Optional persistence. */ }
              }}>
                <option value="board">Ganzes Board</option>
                <option value="sector">Ganzer Zielsektor</option>
              </select>
            </label>
          </>}
          {zoomMessage && <p role="status">{zoomMessage}</p>}
        </section>}
        {(!preflight || test || phone) && <p>{test ? 'Test · ' : phone ? 'Handytraining · ' : ''}Pfeil {index + 1} · {sequence[index]} · {scene}</p>}
        {!phone && (camera
          ? <button type="button" onClick={stopTest}>Kamera ausschalten</button>
          : <>
            {!preflight && <button type="button" disabled={!active} onClick={() => setCamera(true)}>Kamera einschalten</button>}
            <button type="button" disabled={!active} onClick={startTest}>Kameratest T20 → Bullseye → D16</button>
            {!preflight && <button type="button" disabled={!canAdvance} onClick={() => setCursor({ sequenceId, throws: index + 1 })}>Nächster Pfeil (F8)</button>}
          </>)}
        {phone && <button type="button" onClick={() => setCameraRevision(value => value + 1)}>Boardkamera neu starten</button>}
        {cameraEnabled && <ThrowCamera key={cameraRevision} connection={connection} profile={zoom} attempt={sequenceId} active={focusActive} finished={throws >= sequence.length}
          hasRecentImpact={() => {
            const impact = lastImpact.current
            return microphone && impact && impact.sequenceId === sequenceId && performance.now() - impact.time < 2200
          }}
          onStatus={setCameraMessage}
          onClear={() => {
            if (test) setTestVisit(visit => visit + 1)
            else setCursor(current => ({ ...current, cleared: true }))
          }}
          onThrow={() => {
            lastImpact.current = null
            setCursor(current => ({ sequenceId, throws: Math.min(current.throws + 1, sequence.length) }))
          }}/>}
        {zoom && cameraEnabled && <p role="status">{cameraMessage}</p>}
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
              : !active || phone?.paused ? 'Das Training ist angehalten.'
              : status.message || (cameraEnabled ? cameraMessage : '') || profileStatus || 'Bereit für den Kameratest.',
            target: (test || phone) && cameraEnabled && status.connected ? `Pfeil ${index + 1} · ${sequence[index]}` : '',
          }}
          onCommand={command => {
            if (command === 'start') startTest()
            if (command === 'stop' && test) stopTest()
          }}
        />}
      </>}
      {profileId && <ObsConnectionStatus connected={phoneConnected}>
        {phone ? 'Handytraining verbunden.' : profileStatus || 'OBS noch nicht verbunden.'}
      </ObsConnectionStatus>}
      <p role="status">{status.message}</p>
    </div>
  if (preflight) return panel
  return <details className="obs-focus-controls">
    <summary aria-label="OBS-Kamerafokus">OBS</summary>
    {panel}
  </details>
}

function ObsPairingQr({ code }) {
  const [image] = useState(() => {
    const qr = qrcode(0, 'M')
    qr.addData(obsQrText(code))
    qr.make()
    return qr.createDataURL(7, 28)
  })
  return <section aria-label="Handy mit OBS koppeln">
    <img className="obs-settings-qr" src={image} alt="OBS-Kopplungscode für die DartQuest-App" width="216" height="216" />
    <p>Öffne in der DartQuest-App am Handy die OBS-Einstellungen und wähle „QR-Code scannen“.</p>
  </section>
}
