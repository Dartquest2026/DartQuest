import { useEffect, useRef, useState } from 'react'
import ObsQrScanner from '../training/ObsQrScanner'
import ObsConnectionStatus from '../training/ObsConnectionStatus'
import { connect, useConnection } from './connection.js'
import { useScorerFeed } from './useScorerFeed.js'
import { automaticRoute } from './scorer.js'

const labels = state => state.darts.map(dart => dart?.label ?? '?').join(' · ')
const readCode = value => /^DQS1:[A-F0-9]{24}$/i.test(value.trim()) ? value.trim().slice(5).toUpperCase() : null

export function ScorerSettings() {
  const { enabled, state, error, phone, message } = useConnection()
  const [open, setOpen] = useState(false)
  const [scan, setScan] = useState(false)
  const [code, setCode] = useState('')
  const dialog = useRef(null)
  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])
  function pair(value) {
    setScan(false)
    setCode('')
    connect(value)
  }
  const status = state ? (phone ? 'Mit dem Scorer verbunden.' : 'Mit dem Scorer auf diesem PC verbunden.')
    : message || (enabled ? 'Verbindung wird geprüft …' : 'Kein Scorer gekoppelt.')
  return <section className="settings-section">
    <div className="settings-section-heading"><span aria-hidden="true">◎</span><div><h2>DartQuest Scorer</h2></div></div>
    <p className="streamhub-hint">Für die automatische Wertung brauchst du DartQuest Scorer auf dem Kamera-PC.</p>
    <button className="obs-training-launch" type="button" onClick={()=>setOpen(true)}>Mit dem Scorer verbinden</button>
    {enabled && !open && <ObsConnectionStatus connected={!!state}>{status}</ObsConnectionStatus>}
    {open && <dialog className="obs-training-dialog" ref={dialog} onClose={()=>{setOpen(false);setScan(false);setCode('')}} aria-labelledby="scorer-pair-title">
      <header>
        <h2 id="scorer-pair-title">Mit dem Scorer verbinden</h2>
        <button type="button" onClick={()=>dialog.current.close()}>Schließen</button>
      </header>
      <p>Öffne im DartQuest Scorer am PC „Handy koppeln“ und wähle „Kopplung starten“. Scanne den QR-Code mit diesem Handy.</p>
      <ObsConnectionStatus connected={!!state}>{status}</ObsConnectionStatus>
      {state && <p>{[{demo:'Simulation',live:'Live',idle:'Bereit · Treffer testen öffnen'}[state.mode],labels(state),state.complete && 'Aufnahme beendet'].filter(Boolean).join(' · ')}</p>}
      {scan ? <ObsQrScanner scorer readCode={readCode} onCancel={()=>setScan(false)} onScan={pair} /> :
        <>
          <button type="button" onClick={()=>setScan(true)}>{enabled ? 'QR-Code erneut scannen' : 'QR-Code scannen'}</button>
          {enabled && <button type="button" onClick={()=>pair(null)}>{error ? 'Verbindung zurücksetzen' : 'Kopplung entfernen'}</button>}
          {!state && <details><summary>Code von Hand eingeben</summary>
            <form onSubmit={event=>{event.preventDefault();if(readCode('DQS1:'+code))pair(code)}}>
              <label>Kopplungscode<input autoComplete="off" value={code} onChange={event=>setCode(event.target.value.toUpperCase().replace(/[\s-]/g,''))} maxLength={24}/></label>
              <button type="submit" disabled={!readCode('DQS1:'+code)}>Koppeln</button>
            </form>
          </details>}
          {!state && !/Android|iPhone|iPad/i.test(navigator.userAgent) && <button type="button" onClick={()=>pair('local')}>Auf diesem PC verbinden</button>}
        </>}
    </dialog>}
  </section>
}

export function ScorerVisit({ score, available=3, disabled, onVisit }) {
  const { enabled, state, error } = useConnection()
  useScorerFeed(!disabled, next => {
    const route = automaticRoute(next,score,available)
    if (!route || sessionStorage.getItem('dq.lastScored') === next.visitId) return
    sessionStorage.setItem('dq.lastScored',next.visitId)
    onVisit(route.darts,route.bust)
  })
  if (!enabled || disabled) return null
  return <small role="status">{error ? 'Scorer offline' : state?.mode !== 'live' ? 'Scorer · Warte auf Livebetrieb' :
    state.darts.includes(null) ? 'Unklarer Wurf · im Scorer prüfen' : 'Scorer · '+(labels(state)||'Bereit')}</small>
}
