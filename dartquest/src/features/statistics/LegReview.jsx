import {useState} from 'react'

export default function LegReview({legs,names,start}){
  const [legIndex,setLeg]=useState(0)
  const [position,setPosition]=useState(0)
  const leg=legs[legIndex]
  const visits=leg.visits
  const visit=visits[position-1]
  const rest=names.map(()=>start)
  for(const entry of visits.slice(0,position))rest[entry.player]=entry.rest
  return <section className="dq-review">
    <div><h3>Spielverlauf</h3>
      <select aria-label="Leg auswählen" value={legIndex} onChange={event=>{setLeg(+event.target.value);setPosition(0)}}>
        {legs.map((_,i)=><option value={i} key={i}>Leg {i+1}</option>)}
      </select>
    </div>
    <div className="dq-final">{names.map((name,i)=><div key={i}><strong>{name}</strong><b>{rest[i]} Rest</b></div>)}</div>
    <p aria-live="polite">{visit?names[visit.player]+' · '+(visit.bust?'Bust':visit.points+' Punkte')+' · '+visit.darts+' '+(visit.darts===1?'Dart':'Darts')+(visit.rest===0?' · Leg gewonnen':''):names[leg.starter]+' beginnt'}</p>
    <input type="range" min="0" max={visits.length} value={position} aria-label="Aufnahme" onChange={event=>setPosition(+event.target.value)}/>
    <div><button disabled={!position} onClick={()=>setPosition(position-1)}>‹ Zurück</button>
      <small>{position} / {visits.length}</small>
      <button disabled={position===visits.length} onClick={()=>setPosition(position+1)}>Weiter ›</button></div>
    <details><summary>Alle Aufnahmen dieses Legs</summary>
      <div className="dq-table-scroll"><table><thead><tr><th>Spieler</th><th>Punkte</th><th>Darts</th><th>Rest</th></tr></thead>
        <tbody>{visits.map((v,i)=><tr key={i} className={position===i+1?'won':''}><th scope="row">{names[v.player]}</th><td>{v.bust?'Bust':v.points}</td><td>{v.darts}</td><td>{v.rest}</td></tr>)}</tbody>
      </table></div>
    </details>
  </section>
}
