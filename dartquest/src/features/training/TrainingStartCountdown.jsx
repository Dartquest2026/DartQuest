import { useHubGame } from './obsProfileSession'
import {useEffect,useRef,useState} from 'react'
import './TrainingStartCountdown.css'
export default function TrainingStartCountdown({onComplete,onCancel,profileId,startAt}) {
 const [deadline]=useState(()=>startAt ?? Date.now()+5000)
 useHubGame(profileId,{mode:'Trainingsstart',progress:new Date(deadline).toISOString()})
 const [remaining,setRemaining]=useState(5)
 const complete=useRef(onComplete)
 const delivered=useRef(false)
 useEffect(()=>{complete.current=onComplete},[onComplete])
 useEffect(()=>{
  if(remaining===0&&!delivered.current){delivered.current=true;complete.current()}
 },[remaining])
 useEffect(()=>{
  let finished=false
  const tick=()=>{
   const seconds=Math.max(0,Math.min(5,Math.ceil((deadline-Date.now())/1000)))
   setRemaining(seconds)
   if(seconds===0&&!finished){finished=true;clearInterval(timer)}
  }
  const timer=setInterval(tick,50)
  tick()
  return()=>clearInterval(timer)
 },[deadline])
 return <main className="training-start-countdown"><span>POSITION EINNEHMEN</span><strong role="timer" aria-label={`Start in ${remaining} ${remaining===1?'Sekunde':'Sekunden'}`}>{remaining||'LOS'}</strong><p>Deine Trainingszeit beginnt gleich.</p>{onCancel&&<button onClick={onCancel}>ABBRECHEN</button>}</main>
}
