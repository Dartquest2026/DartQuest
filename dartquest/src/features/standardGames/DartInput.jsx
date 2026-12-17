import { ScorerVisit } from '../scorer/Scorer.jsx'
import { useState } from 'react'
import { ScoreKeypad } from '../campaignModes/components/CampaignGameUI'
import { getAvailableCheckoutDartCounts } from '../campaignModes/rivalEngine'
import { visitRoute } from './visit'
import '../campaignModes/CampaignModes.css'

export default function DartInput({ score, onVisit, disabled = false, available = 3 }) {
  const [value, setValue] = useState('')
  const [prompt, setPrompt] = useState(false)
  const [error, setError] = useState('')
  const options = getAvailableCheckoutDartCounts(score).filter(n => n <= available)

  function submit(checkoutDarts = 0, rejected = false, entered = Number(value)) {
    if (disabled) return
    const points = checkoutDarts ? score : entered
    if (!checkoutDarts && !rejected && points === score && options.length) {
      setPrompt(true)
      return
    }
    const route = visitRoute(points, score, checkoutDarts || available, Boolean(checkoutDarts))
    if (!route) {
      setError('Diese Punktzahl ist mit der verfügbaren Dartzahl nicht möglich.')
      return
    }
    setValue('')
    setPrompt(false)
    setError('')
    onVisit(route, !checkoutDarts && points >= score - 1)
  }

  return <>
    {error && <p role="alert">{error}</p>}
    <ScorerVisit score={score} available={available} disabled={disabled || prompt || !!value} onVisit={(darts,bust)=>onVisit(darts,bust,true)} />
    <ScoreKeypad remaining={score} onScore={points=>submit(0,false,points)} fill value={value} onChange={v => { setValue(v); setError('') }}
      onConfirm={() => submit()} disabled={disabled || prompt}
      checkoutDartCounts={options} onCheckoutLongPress={submit} />
    {prompt && <div className="standard-overlay">
      <section role="dialog" aria-modal="true" aria-label="Checkout bestätigen">
        <h2>Checkout bestätigen</h2>
        <p>Mit wie vielen Darts hast du {score} Punkte ausgecheckt?</p>
        {options.map(n => <button type="button" disabled={disabled} key={n}
          onClick={() => submit(n)}>{n} {n === 1 ? 'Dart' : 'Darts'}</button>)}
        <button type="button" disabled={disabled} className="danger" onClick={() => submit(0, true)}>Bust · Kein Doppel</button>
        <button type="button" onClick={() => setPrompt(false)}>Zurück</button>
      </section>
    </div>}
  </>
}
