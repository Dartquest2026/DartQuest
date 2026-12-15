import {useState} from 'react'
import {readMatch} from './useResume'
import OnlineDuel from './OnlineDuel'
import StandardGame from './StandardGame'
import OnlineTraining from '../training/OnlineTraining'
import CustomTraining from '../training/CustomTraining'

export function Resume({profile,choices,back}){
  const [item,pick]=useState(null)
  const uid=profile.id
  const [local]=useState(()=>readMatch(uid))
  if(item?.kind==='local'&&local)return <StandardGame resume={local} quick={local.quick} localOnly={local.localOnly} initialPlayers={local.roster} activeProfile={profile} onBack={back}/>
  if(item?.kind==='duel')return <OnlineDuel roomDuel={item.id} profile={profile} back={back}/>
  if(item?.kind==='room')return <OnlineTraining activeProfile={profile} resumeRoom onBack={back}/>
  if(item?.kind==='training')return <CustomTraining activeProfile={profile} resumeSaved onBack={back}/>
  return <main className="custom-training ot-room"><section><h2>Spiel fortsetzen</h2>
    {choices.map(c=><button key={c.id??c.kind} onClick={()=>pick(c)}>{c.label}</button>)}
    {!choices.length&&<p>Kein aktives Spiel gefunden.</p>}
    <button onClick={back}>Zurück</button></section></main>
}
