import {useState} from 'react'
import {CUSTOM_GAMES} from './customTrainingRules'
import { useHubGame } from './obsProfileSession'
import TrainingStartCountdown from './TrainingStartCountdown'
import {unlockTrainingAudio} from './trainingAudio'
import CustomTraining from './CustomTraining'
import './Training.css'
import './trainingMissButtons.css'

export default function Training({activeProfile,players,onBack}) {
  const [plan,setPlan]=useState([])
  const [turn,setTurn]=useState(0)
  const [phase,setPhase]=useState('list')
  const [results,setResults]=useState({})
  const [start,setStart]=useState(null)
  const multi=players?.length>1
  const index=Math.floor(turn/(players?.length||1))
  const task=plan[index]
  const current=multi?turn%players.length:0
  const unit=task?.id==='around-the-clock'?'Fehlwürfe':task?.id==='focus-switch'?'Combos':'Pkt.'
  const label=CUSTOM_GAMES.find(g=>g.id===task?.id)?.title
  const scores=players?.map((p,i)=>({name:p.name,me:current===i,score:results[index]?.[i]??0,done:results[index]?.[i]!=null,online:true,ready:true}))
  const group={title:label,stage:phase==='summary'?'Ergebnis':'Lokal',unit,scores}
  useHubGame(activeProfile?.id,task&&['handoff','summary'].includes(phase)?{mode:'Lokales Training',progress:label,group}:null)
  if(!multi||phase==='list')return <CustomTraining activeProfile={activeProfile} onBack={onBack} planner={!multi?null:{
    label:'ABWECHSELND TRAINIEREN',plan,submit:list=>{setResults({});setTurn(0);setPlan(list);setPhase('handoff')}
  }}/>
  if(phase==='count')return <TrainingStartCountdown profileId={activeProfile.id} onCancel={()=>setPhase('handoff')} onComplete={()=>{setStart(Date.now());setPhase('play')}}/>
  if(phase==='play')return <CustomTraining activeProfile={activeProfile} key={turn} online={{
    local:true,player:players[current].name,group,storageKey:'dq-local-'+start,
    initial:{id:'local-'+start,start,task:{...task,game:task.id}},
    update:(score,done)=>{if(done)setResults(old=>old[index]?.[current]===score?old:{...old,[index]:{...old[index],[current]:score}})},
    leave:()=>{if(current===players.length-1)setPhase('summary');else{setTurn(turn+1);setPhase('handoff')}}
  }} onBack={onBack}/>
  return <main className="custom-training ot-room"><section>
    <p>LOKAL · ÜBUNG {index+1} / {plan.length}</p><h1>{label}</h1>
    <h2>{phase==='summary'?'Ergebnis':players[current].name+' ist dran'}</h2>
    {scores.map((p,i)=><p key={i}>{p.name} · {p.done?p.score+' '+unit:'–'}</p>)}
    {phase==='summary'?(plan[index+1]&&<button className="ot-primary" onClick={()=>{setTurn(turn+1);setPhase('handoff')}}>Nächste Übung</button>):
    <button className="ot-primary" onClick={()=>{unlockTrainingAudio();setPhase('count')}}>Jetzt starten</button>}
    <button onClick={()=>setPhase('list')}>Zur Trainingsliste</button>
  </section></main>
}
