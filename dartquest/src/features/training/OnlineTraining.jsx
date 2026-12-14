import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { CUSTOM_GAMES, DOUBLE_ROUTES, FAVORITE_DOUBLES, routeLabel } from './customTrainingRules'
import { unlockTrainingAudio } from './trainingAudio'
import { useHubGame } from './obsProfileSession'
import CustomTraining from './CustomTraining'
import TrainingStartCountdown from './TrainingStartCountdown'
import './OnlineTraining.css'

function Setup({task, change}) {
  const update = patch => change({...task,...patch})
  return <div className="ot-settings">
    <label>Übung<select value={task.game} onChange={e=>update({game:e.target.value})}>
      {CUSTOM_GAMES.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}
    </select></label>
    {task.game==='around-the-clock' ?
      <label><input type="checkbox" checked={task.includeBull} onChange={e=>update({includeBull:e.target.checked})}/> Mit Bull</label> :
      <label>Dauer<select value={task.minutes} onChange={e=>update({minutes:Number(e.target.value)})}>{[5,10,15].map(m=><option key={m} value={m}>{m} Minuten</option>)}</select></label>}
    {task.game==='double-route' && <label>Doppelweg<select value={task.route.join()} onChange={e=>update({route:e.target.value.split(',').map(Number)})}>{DOUBLE_ROUTES.map(r=><option key={r.join()} value={r.join()}>{routeLabel(r)}</option>)}</select></label>}
    {task.game==='favorite-double' && <label>Zielfeld<select value={task.favoriteDouble} onChange={e=>update({favoriteDouble:Number(e.target.value)})}>{FAVORITE_DOUBLES.map(d=><option key={d} value={d}>D{d}</option>)}</select></label>}
  </div>
}

function titleOf(t) {
  const extra = t.game==='double-route'?routeLabel(t.route):t.game==='favorite-double'?'D'+t.favoriteDouble:
    t.game==='around-the-clock'?(t.includeBull?'1–20 + Bull':'1–20'):''
  return [CUSTOM_GAMES.find(g=>g.id===t.game)?.title,extra,t.minutes?t.minutes+' Min':''].filter(Boolean).join(' · ')
}

function Lineup({room, send, unit}) {
  return <div className="ot-lineup">{room.players.map(p=><div key={p.seat}>
    <div><strong>{p.name}</strong><small>{[p.me?'Du':'',p.host?'Gastgeber':''].filter(Boolean).join(' · ')}</small></div>
    <span className={p.online&&(p.ready||p.done)?'ot-green':''}>{room.begins?p.score+' '+unit+' · ':''}{p.done?'Fertig':!p.online?'Offline':room.begins?'Spielt':p.ready?'Bereit':'Wartet'}</span>
    {room.host&&!p.me&&(!room.begins||p.stale)&&<button aria-label={p.name+' entfernen'} onClick={()=>send('remove',{seat:p.seat})}>×</button>}
  </div>)}</div>
}

export default function OnlineTraining({activeProfile,onBack}) {
  const uid=activeProfile.id
  const key='dq-online:'+uid
  const [pin,setPin]=useState(()=>localStorage.getItem(key)||'')
  const [room,setRoom]=useState(null)
  const [task,setTask]=useState({game:'bulls-warm-up',minutes:10,route:[16,8,4],favoriteDouble:16,includeBull:false})
  const [error,setError]=useState('')
  const [pending,setPending]=useState(false)
  const [started,setStarted]=useState('')
  const [copied,setCopied]=useState(false)
  const requests=useRef(Promise.resolve())
  const live=useRef(null)
  const result=useRef(null)
  const [start,setStart]=useState(null)
  const unit=room?.task.game==='around-the-clock'?'Fehlwürfe':room?.task.game==='focus-switch'?'Combos':'Pkt.'
  const me=room?.players.find(p=>p.me)
  const finished=room?.players.every(p=>p.done)
  const playing=room?.begins && started===room.round && !me.done
  const scores=room?.players.map(p=>({name:p.name,me:p.me,score:p.score,done:p.done,online:p.online,ready:p.ready}))
  const group=room?{scores,unit,title:titleOf(room.task),stage:finished?'Ergebnis':room.begins?'Live':'Bereitschaft'}:null
  useHubGame(uid,room&&!playing&&(!room.begins||me.done)?{mode:'Online-Training',progress:group.title,group}:null)

  function send(action,extra={}) {
    const background=action==='sync'
    if(!background){setPending(true);setError('')}
    const expected=live.current
    const go=async()=>{
      if(expected!==live.current && expected?.round!==live.current?.round)return
      const previous=live.current
      const score=result.current
      const op=background&&score?.round===previous?.round&&score&&!me?.done?'score':action
      const before=Date.now()
      const {data,error:err}=await supabase.rpc('dq_training_room',{
        action:op,pin:previous?.code||pin.trim().toUpperCase(),
        payload:{round:previous?.round,...(op==='score'?score:extra)}
      }).abortSignal(AbortSignal.timeout(8000))
      if(err){
        if(background && /Keine Teilnahme|Raum nicht gefunden/.test(err.message)) {
          live.current=null;result.current=null;setRoom(null);setStarted('');localStorage.removeItem(key)
          setError('Der Raum ist abgelaufen oder du bist nicht mehr dabei.')
          return
        }
        throw new Error(err.message)
      }
      if(action==='leave'){
        localStorage.removeItem(key)
        if(previous)localStorage.removeItem(key+':'+previous.runId)
        result.current=null;live.current=null;setRoom(null);setPin('');setStarted('');setCopied(false)
        return
      }
      if(!previous||data.round!==previous.round){
        if(previous)localStorage.removeItem(key+':'+previous.runId)
        result.current=null
        setTask({...data.task,minutes:data.task.minutes||10})
      }
      if(data.begins&&!previous?.begins){
        const offset=Date.parse(data.serverTime)-(before+Date.now())/2
        setStart(Date.parse(data.begins)-offset)
      }
      live.current=data
      localStorage.setItem(key,data.code)
      setRoom(data)
      if(background)setError(e=>e.startsWith('Verbindung')?'':e)
    }
    const job=requests.current.then(go).catch(e=>{
      setError(background?'Verbindung unterbrochen · erneuter Versuch …':e.message)
    }).finally(()=>{if(!background)setPending(false)})
    requests.current=job
    return job
  }
  const sync=useEffectEvent(()=>send('sync'))
  useEffect(()=>{
    if(!room?.code)return
    let cancelled=false,timer
    async function poll(){
      await sync()
      if(!cancelled)timer=setTimeout(poll,900)
    }
    timer=setTimeout(poll,800)
    return ()=>{cancelled=true;clearTimeout(timer)}
  },[room?.code,room?.round])

  if(room?.begins&&!me.done){

    if(!playing)return <TrainingStartCountdown key={room.round} profileId={uid} startAt={start} onComplete={()=>setStarted(room.round)}/>
    const online={initial:{id:room.runId,start,task:room.task},storageKey:key+':'+room.runId,group,error,
      update:(score,done)=>{result.current={score,done,round:room.round}},
      leave:()=>send('leave')}
    return <CustomTraining key={room.runId} activeProfile={activeProfile} online={online} onBack={online.leave}/>
  }
  const canStart=room?.players.length>=2&&room.players.every(p=>p.ready&&p.online)
  return <main className="custom-training ot-room">
    <header className="training-page-header"><button aria-label="Zurück" onClick={()=>{if(room&&me.ready&&!room.begins)send('ready',{ready:false});onBack()}}>‹</button><div><span>DARTQUEST · 2–4 SPIELER</span><h1>Online-Training</h1></div></header>
    {error&&<p role="alert">{error}</p>}
    {!room?<><section><h2>Raum beitreten</h2>
      <p>Teile deinen Profilnamen und deine Ergebnisse mit der Gruppe. Sie können im Stream erscheinen.</p>
      <div className="ot-code"><input aria-label="Raumcode" placeholder="Raumcode" maxLength={10} value={pin} onChange={e=>setPin(e.target.value.toUpperCase().replace(/[^0-9A-F]/g,''))}/>
      <button disabled={pending||pin.length!==10} onClick={()=>send('join')}>Beitreten</button></div></section>
      <section><h2>Eigenes Training</h2><Setup task={task} change={setTask}/>
      <button className="ot-primary" disabled={pending} onClick={()=>send('create',task)}>Raum erstellen</button></section></>:
      <><section><div className="ot-code"><strong>{room.code}</strong><button onClick={async()=>{try{await navigator.clipboard.writeText(room.code);setCopied(true)}catch{setError('Bitte den Raumcode manuell kopieren.')}}}>{copied?'Kopiert':'Code kopieren'}</button></div>
      <p>Raumcode privat teilen. Jedes Profil tritt am eigenen Handy bei.</p>
      <h2>{titleOf(room.task)}</h2>
      <Lineup room={room} send={send} unit={unit}/>
      {!room.begins?<><button className={me.ready?'':'ot-primary'} disabled={pending} onClick={()=>{unlockTrainingAudio();send('ready',{ready:!me.ready})}}>{me.ready?'Bereit zurücknehmen':'Ich bin bereit'}</button>
      {room.host?<button className="ot-primary" disabled={!canStart||pending} onClick={()=>send('start')}>Training starten</button>:<p>Der Gastgeber startet, sobald alle bereit sind.</p>}</>:
      <p>{finished?'Alle Ergebnisse liegen vor.':'Warte auf die anderen Spieler …'}</p>}
      </section>
      {room.host&&finished&&<section><h2>Nächste Runde</h2><Setup task={task} change={setTask}/><button className="ot-primary" disabled={pending} onClick={()=>send('next',task)}>Übung auswählen</button></section>}
      <button disabled={pending} onClick={()=>send('leave')}>Raum verlassen</button></>}
  </main>
}
