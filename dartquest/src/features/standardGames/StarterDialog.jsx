import {useEffect,useRef} from 'react'
import {createPortal} from 'react-dom'

export default function StarterDialog({names,onChoose,onBack,busy=false,error,waiting=false}){
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return createPortal(<dialog className="starter-dialog" ref={ref} aria-labelledby="starter-title"
    onCancel={e=>{e.preventDefault();if(!busy)onBack()}}>
    <div className="bull-heading">
      <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
        <circle cx="32" cy="32" r="31" fill="#0c141c" stroke="#435764"/>
        <circle cx="32" cy="32" r="25" fill="#20875e" stroke="#91bdae" strokeWidth="1.5"/>
        <circle cx="32" cy="32" r="10" fill="#db4956" stroke="#e6c6c2" strokeWidth="1.5"/>
      </svg>
      <div><small>ERSTES LEG</small><h2 id="starter-title">Ausbullen</h2></div>
    </div>
    <p>Wer näher an der Mitte ist, beginnt.</p>
    <div className="bull-tie">
      <span>Beide Grün</span> oder <span>beide Rot</span>?
      <strong>Noch einmal werfen.</strong>
    </div>
    {!waiting&&<small>WER BEGINNT?</small>}
    {waiting?<p role="status">{names[0]} wählt den Startspieler …</p>:
      names.map((name,i)=><button type="button" key={i} disabled={busy} onClick={()=>onChoose(i)}>
        <span>{i+1}</span><strong>{name}</strong><b aria-hidden="true">›</b>
      </button>)}
    {error&&<p role="alert">{error}</p>}
    <button className="starter-back" type="button" disabled={busy} onClick={onBack}>Zurück</button>
  </dialog>,document.body)
}
