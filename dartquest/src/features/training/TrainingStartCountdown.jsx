import {useEffect,useRef,useState} from 'react'
import './TrainingStartCountdown.css'
export default function TrainingStartCountdown({onComplete,onCancel}) {
 const [remaining,setRemaining]=useState(5)
 const complete=useRef(onComplete)
 const delivered=useRef(false)
 useEffect(()=>{complete.current=onComplete},[onComplete])
 useEffect(()=>{
  if(remaining===0&&!delivered.current){delivered.current=true;complete.current()}
 },[remaining])
 useEffect(()=>{
  const deadline=Date.now()+5000
  let finished=false
  const tick=()=>{
   const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000))
   setRemaining(seconds)
   if(seconds===0&&!finished){finished=true;clearInterval(timer)}
  }
  const timer=setInterval(tick,50)
  return()=>clearInterval(timer)
 },[])
 return <main className="training-start-countdown"><span>POSITION EINNEHMEN</span><strong role="timer" aria-label={`Start in ${remaining} ${remaining===1?'Sekunde':'Sekunden'}`}>{remaining||'LOS'}</strong><p>Deine Trainingszeit beginnt gleich.</p><button onClick={onCancel}>ABBRECHEN</button></main>
}
