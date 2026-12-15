import {createPortal} from 'react-dom'
import {useRef,useState} from 'react'
import {checkCorrection} from './correction'

export default function VisitScore({visits,visit,name,edit,disabled,children}){
  const dialog=useRef(null)
  const [value,setValue]=useState('')
  if(!visit||!edit)return <span className="rival-visit-score">{children}</span>
  const index=visits.indexOf(visit)
  const points=Number(value)
  const error=checkCorrection(visits,index,points)
  return <>
    <button className="rival-visit-score edit-score" type="button" disabled={disabled}
      aria-label={name+' · '+(visit.bust?'Bust':visit.points)+' korrigieren'}
      onClick={()=>{setValue(String(visit.bust?0:visit.points));dialog.current.showModal();dialog.current.querySelector('input').select()}}>{children}</button>
    {createPortal(<dialog ref={dialog} className="edit-visit" aria-label="Aufnahme ändern">
      <form onSubmit={e=>{e.preventDefault();if(!value||error||disabled)return;dialog.current.close();edit(index,points)}}>
        <small>{name} · {visit.bust?'Bust':visit.points+' Punkte'}</small>
        <label>Aufnahme ändern<input inputMode="numeric" autoComplete="off" maxLength={3} value={value}
          onChange={e=>setValue(e.target.value.replace(/[^0-9]/g,''))}/></label>
        <p aria-live="polite">{value&&(error||'Rest nach der Aufnahme · '+(visit.rest+(visit.bust?0:visit.points)-points))}</p>
        <footer><button type="button" onClick={()=>dialog.current.close()}>Abbrechen</button>
        <button disabled={!value||!!error||disabled}>Speichern</button></footer>
      </form>
    </dialog>,document.body)}
  </>
}
