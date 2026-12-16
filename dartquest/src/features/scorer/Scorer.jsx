import { useState } from 'react'
import ObsQrScanner from '../training/ObsQrScanner'
import { connect, useConnection } from './connection.js'
import { useScorerFeed } from './useScorerFeed.js'
import { automaticRoute } from './scorer.js'

const labels = state => state.darts.map(dart => dart?.label ?? '?').join(' · ')
const readCode = value => /^DQS1:[A-F0-9]{24}$/.test(value) ? value.slice(5) : null

export function ScorerSettings() {
  const { enabled, state, error, phone } = useConnection()
  const [scan,setScan] = useState(false)
  const [code,setCode] = useState('')
  let status = enabled ? 'Suche Scorer …' : 'Am PC „Handy koppeln“ öffnen. Livewürfe werden automatisch gewertet, auch im Online-Duell.'
  if (error) status = 'Kein Signal. Scorer und Verbindung prüfen, bei Bedarf neu koppeln.'
  if (state) status = ['Verbunden',phone?'Handy':'PC',{demo:'Simulation',live:'Live',idle:'Bereit'}[state.mode],labels(state),state.complete && 'Aufnahme beendet'].filter(Boolean).join(' · ')
  return <section className="settings-section">
    <div className="settings-section-heading"><span aria-hidden="true">◎</span><div><p>AUTOMATISCHE WERTUNG</p><h2>DartQuest Scorer</h2></div></div>
    <div className="settings-list">
      <div className="settings-row"><span><strong role="status">{status}</strong><small>Nur dein eigener Scorer. Kamerabilder bleiben auf dem PC.</small></span></div>
      {enabled ? <button type="button" onClick={()=>connect(null)}>Verbindung trennen</button> : <>
        <button type="button" onClick={()=>setScan(true)}>Scorer-QR scannen</button>
        {scan && <ObsQrScanner scorer readCode={readCode} onCancel={()=>setScan(false)} onScan={value=>{setScan(false);connect(value)}} />}
        <details><summary>Code von Hand eingeben</summary>
          <input aria-label="Kopplungscode" value={code} onChange={event=>setCode(event.target.value.toUpperCase().replace(/\s/g,''))} maxLength={24}/>
          <button type="button" disabled={!readCode('DQS1:'+code)} onClick={()=>{connect(code);setCode('');setScan(false)}}>Koppeln</button>
        </details>
        <button type="button" onClick={()=>{setScan(false);connect('local')}}>Mit DartQuest Scorer verbinden · gleicher PC</button>
      </>}
    </div>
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
