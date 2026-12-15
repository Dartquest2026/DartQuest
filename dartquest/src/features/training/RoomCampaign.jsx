import { useState,useRef,useEffect } from 'react'
import {getLevelsByDifficulty} from '../campaign/data/levels'
import LevelModal from '../campaign/LevelModal'
import CheckoutCampaign from '../campaignModes/CheckoutCampaign'
import RivalCampaign from '../campaignModes/RivalCampaign'
import {timeChallenges,formatTrainingTime} from '../timeChallenge/timeChallenges'
import {useHubGame} from './obsProfileSession'
import {roomModes} from './roomModes'

export function CampaignSetup({send,pending}){
 const [game,setGame]=useState('standard')
 const [goal,setGoal]=useState(50)
 const [coop,setCoop]=useState(false)
 const [difficulty,setDifficulty]=useState(1)
 return <div className="ot-settings">
  <label>Kampagne<select value={game} onChange={e=>setGame(e.target.value)}>{Object.entries(roomModes).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
  {game==='standard'&&<label>Schwierigkeit<select value={difficulty} onChange={e=>setDifficulty(+e.target.value)}>{['Anfänger','Leicht','Mittel','Schwer','Profi'].map((v,i)=><option key={v} value={i+1}>{v}</option>)}</select></label>}
  <div className="oi-actions"><button aria-pressed={!coop} onClick={()=>setCoop(false)}>Gegeneinander</button><button aria-pressed={coop} onClick={()=>setCoop(true)}>Koop</button></div>
  <label>Sternziel (1–300)<input type="number" value={goal} min="1" max="300" onChange={e=>setGoal(e.target.value)}/></label>
  <p>{coop?'Alle sammeln gemeinsam Sterne.':'Wer das Ziel zuerst erreicht, gewinnt.'} Jeder spielt an seinem Gerät. Abgeschlossene Level werden im Raum gespeichert.</p>
  <button className="ot-primary" disabled={pending||!Number.isInteger(+goal)||goal<1||goal>300} onClick={()=>send('campaign',{game,coop,goal:+goal,difficulty})}>Kampagne festlegen</button>
 </div>
}

function Timer({task,level,award,back}){
 const [time,set]=useState(0)
 const [stars,finish]=useState(0)
 const start=useRef(0)
 const target=task.defaultTargetTimeSeconds
 useEffect(()=>{
  if(stars)return
  start.current=Date.now()
  const t=setInterval(()=>set(Math.floor((Date.now()-start.current)/1000)),250)
  return ()=>clearInterval(t)
 },[stars])
 return <main className="custom-training ot-room"><section><p>TIME CHALLENGE · LEVEL {level}</p><h1>{task.title}</h1>
   <p>{task.focus} · Zielzeit {formatTrainingTime(target)}</p><h1>{formatTrainingTime(time)}</h1>
   <p>Bis zur Zielzeit 4 Sterne, bis 125 % 3, bis 150 % 2, danach 1 Stern.</p>
   {stars?<button className="ot-primary" onClick={()=>award(stars)}>{stars} ★ übernehmen</button>:<button className="ot-primary" onClick={()=>finish(time<=target?4:time<=target*1.25?3:time<=target*1.5?2:1)}>Aufgabe geschafft</button>}
   <button onClick={back}>Zum Raum</button></section></main>
}

export default function RoomCampaign({room,activeProfile,group,send,back,error,pending}){
 const {game,difficulty}=room.task
 const me=room.players.find(p=>p.me)
 const all=getLevelsByDifficulty(difficulty)
 const level=all[(me.level-1)%all.length]
 const clock=timeChallenges[(me.level-1)%timeChallenges.length]
 const [earned,setEarned]=useState(0)
 const [retry,setRetry]=useState(0)
 const [help,setHelp]=useState(false)
 const award=stars=>{if(!pending)send('stars',{stars,level:me.level})}
 const mode=roomModes[game]
 useHubGame(activeProfile.id,game==='standard'||game==='clock'?{
   mode:'Online · '+mode,group,phase:'Level '+me.level,progress:game==='clock'?clock.title:level.description||level.task||level.title||'Level '+me.level,
   metrics:{Level:me.level,Sterne:me.score,Ziel:room.task.goal}
 }:null)
 const props={activeProfile,onBack:back,roomGame:{level:game==='checkout'?1+(me.level-1)%169:1+(me.level-1)%100,award,group}}
 return <>
  {game==='checkout'?<CheckoutCampaign {...props}/>:game==='rival'||game==='camera'?<RivalCampaign {...props} cameraTest={game==='camera'}/>:game==='clock'?<Timer task={clock} level={me.level} back={back} award={award}/>:
  <LevelModal key={retry} level={level} difficulty={difficulty} profileId={activeProfile.id} attemptKey={level.id}
   onClose={back} onPlayNext={back} onOpenSettings={()=>setHelp(true)} onExitCampaign={back}
   onComplete={(_,res)=>{if(res.stars>0){setEarned(res.stars);award(res.stars)}else setRetry(i=>i+1)}}/>}
  {help&&<div className="dq-top"><button onClick={()=>setHelp(false)}>Einstellungen sind über die Startseite verfügbar · Zurück</button></div>}
  {error&&<div className="dq-top">{error}{earned>0&&<button disabled={pending} onClick={()=>award(earned)}>Erneut speichern</button>}<button onClick={back}>Zum Raum</button></div>}
 </>
}
