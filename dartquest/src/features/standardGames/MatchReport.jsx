import LegReview from '../statistics/LegReview'
import {matchStats} from './matchStats'
import './MatchReport.css'

function Grid({heading,columns,rows,values}){
  return <section><h3>{heading}</h3><div className="dq-table-scroll"><table aria-label={heading}>
    <thead><tr><th>Spieler</th>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r,i)=><tr key={i}><th scope="row">{r.name}</th>
      {values(r).map((value,k)=><td key={k}>{value}</td>)}</tr>)}</tbody>
  </table></div></section>
}
export default function MatchReport({names,start,legs,sets,started,ended,partial,score}){
  const valid=legs.filter(l=>l.visits?.length)
  const rows=matchStats(names,valid,start)
  const seconds=Math.round((new Date(ended)-new Date(started))/1000)
  const columns=valid.map((_,n)=>n+1)
  const perLeg=(heading,key)=><Grid {...{heading,columns,rows}} values={r=>r.detail.map(v=>
    <span className={v.won?'won':''} key={key}>{v.isBreak?<u>{v[key]}</u>:v[key]??'–'}</span>)}/>
  return <div className="dq-report">
    <h2>Matchauswertung</h2>
    <div className="dq-final">{rows.map((r,i)=><div key={i}><strong>{r.name}</strong><b>{sets?sets[i]+(sets[i]===1?' Set · ':' Sets · '):''}{score?.[i]??r.wins} {(score?.[i]??r.wins)===1?'Leg':'Legs'}</b></div>)}</div>
    <p>{start} · Double Out · {new Date(ended).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})}
      {started&&seconds>=0?' · '+Math.floor(seconds/60)+' Min '+seconds%60+' Sek':''}</p>
    {partial&&<p>Für dieses Match sind nur die zuletzt gespeicherten Legs verfügbar.</p>}
    {!!valid.length&&<>
      <LegReview names={names} start={start} legs={valid}/>
      <Grid heading="Scoring" rows={rows} columns={['60–79','80–99','100–139','140–179','180']} values={r=>r.scores}/>
      <Grid heading="Averages" rows={rows} columns={['Ø','First 9','First 12','First 15','First 18']} values={r=>r.avgs}/>
      {perLeg('Darts je Leg','darts')}
      {perLeg('Average je Leg','avg')}
      {perLeg('Checkout je Leg','checkout')}
      {perLeg('Restpunkte je Leg','rest')}
      <p>Grün markiert das gewonnene Leg. Unterstrichene Werte zeigen ein Break.</p>
    </>}
  </div>
}
