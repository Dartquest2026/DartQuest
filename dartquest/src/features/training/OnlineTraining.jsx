import CustomTrainingStatistics from './CustomTrainingStatistics'
import CustomTrainingDetails from './CustomTrainingDetails'
import RoomCampaign from './RoomCampaign'
import {roomModes} from './roomModes'
import {useSocial} from './useRoomInbox'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import StandardGame from '../standardGames/StandardGame'
import OnlineDuel from '../standardGames/OnlineDuel'
import { Invitations, FriendPicker, ModePicker } from './RoomSocial'
import { supabase } from '../../lib/supabase'
import { CUSTOM_GAMES, routeLabel } from './customTrainingRules'
import { unlockTrainingAudio } from './trainingAudio'
import { useHubGame } from './obsProfileSession'
import CustomTraining from './CustomTraining'
import TrainingStartCountdown from './TrainingStartCountdown'
import './OnlineTraining.css'

function titleOf(t) {
  if(t.goal)return roomModes[t.game]+' · '+(t.coop?'Koop':'Duell')+' · '+t.goal+' ★'
  if(t.game==='lobby')return 'Online-Raum'
  const extra = t.game==='double-route'?routeLabel(t.route):t.game==='favorite-double'?'D'+t.favoriteDouble:
    t.game==='around-the-clock'?(t.includeBull?'1–20 + Bull':'1–20'):''
  return [CUSTOM_GAMES.find(g=>g.id===t.game)?.title,extra,t.minutes?t.minutes+' Min':''].filter(Boolean).join(' · ')
}

function Lineup({room, send, unit}) {
  return <div className="ot-lineup">{room.players.map(p=><div key={p.seat}>
    <div><strong>{p.name}</strong><small>{[p.me?'Du':'',p.host?'Gastgeber':''].filter(Boolean).join(' · ')}</small></div>
    <span className={p.online&&(p.ready||p.done)?'ot-green':''}>{room.begins?p.score+' '+unit+' · ':''}{p.done?'Fertig':!p.online?'Offline':room.begins?'Spielt':room.task.game==='lobby'?'Im Raum':p.ready?'✓ Bereit':'Nicht bereit'}</span>
    {room.host&&!room.duel&&!p.me&&<button aria-label={p.name+' entfernen'} onClick={()=>{if(window.confirm(p.name+' aus dem Raum entfernen? Der Raumfortschritt dieses Spielers wird gelöscht.'))send('remove',{seat:p.seat})}}>×</button>}
  </div>)}</div>
}

function Chat({room,send,pending}){
  const [msg,setMsg]=useState('')
  return <details className="ot-chat"><summary>Raumchat · {room.chat?.length||0}</summary>
    <p>Nur im Raum sichtbar · letzte 40 Nachrichten</p>
    <div>{room.chat?.slice().reverse().map(m=><p key={m.at}><strong>{m.name}</strong> {m.text}</p>)}</div>
    <form className="ot-code" onSubmit={async e=>{e.preventDefault();if(msg.trim()&&await send('chat',{text:msg}))setMsg('')}}>
     <input aria-label="Nachricht" maxLength={280} value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Nachricht …"/>
     <button disabled={pending||!msg.trim()}>Senden</button>
    </form>
  </details>
}
function TrainingReport({room,unit,storageKey,showCharts}){
  let run
  try{run=JSON.parse(localStorage.getItem(storageKey))}catch{ /* Team scores still come from the room. */ }
  const lower=room.task.game==='around-the-clock'
  const ranked=room.players.filter(p=>p.done).sort((a,b)=>lower?a.score-b.score:b.score-a.score)
  return <section className="dq-training-report">
    <h2>Trainingsauswertung</h2><p>{titleOf(room.task)}</p>
    <div className="dq-final">{ranked.map(p=><div key={p.seat}>
      <strong>{ranked.findIndex(r=>r.score===p.score)+1}. {p.name}</strong><b>{p.score} {unit}</b>
    </div>)}</div>
    {ranked.length<room.players.length&&<p>Zwischenstand · weitere Spieler trainieren noch.</p>}
    <button className="ot-primary" onClick={showCharts}>Statistik &amp; Diagramme ansehen</button>
    {run?.id===room.runId&&run.phase==='result'&&<><h3>Deine Auswertung</h3><CustomTrainingDetails run={run} showEntries/></>}
  </section>
}

function Tools({room,unit,send,pending,back,error}){
 return <details className="ot-tools"><summary>Raum · {room.players.length}</summary>
  <div className="custom-training ot-room"><Lineup room={room} send={send} unit={unit}/>
   <Chat room={room} send={send} pending={pending}/>
   {error&&<p role="alert">{error}</p>}
   {back&&<button onClick={back}>Speichern und zum Raum</button>}
  </div>
 </details>
}
export default function OnlineTraining({activeProfile,onBack,friend,resumeRoom,initialRoom=null}) {
  const {saves}=useSocial()
  const [charts,setCharts]=useState(null)
  const [planning,plan]=useState(false)
  const [inLevel,playLevel]=useState(true)
  const [duelOpen,setDuelOpen]=useState(false)
  const [archive,setArchive]=useState(false)
  const uid=activeProfile.id
  const key='dq-online:'+uid
  const [lastRoom,setLastRoom]=useState(()=>localStorage.getItem(key)||'')
  const [pin,setPin]=useState('')
  const [room,setRoom]=useState(initialRoom)
  const [error,setError]=useState('')
  const [pending,setPending]=useState(false)
  const [started,setStarted]=useState('')
  const [copied,setCopied]=useState(false)
  const requests=useRef(Promise.resolve())
  const live=useRef(initialRoom)
  const result=useRef(null)
  const [start,setStart]=useState(null)
  const unit=room?.task.goal?'★':room?.task.game==='around-the-clock'?'Fehlwürfe':room?.task.game==='focus-switch'?'Combos':'Pkt.'
  const me=room?.players.find(p=>p.me)
  const finished=room?.players.every(p=>p.done)
  const playing=room?.begins && started===room.round && !me.done && (!room.task.goal||inLevel)
  const scores=room?.players.map(p=>({name:p.name,me:p.me,score:p.score,done:p.done,online:p.online,ready:p.ready}))
  const total=room?.players.reduce((sum,p)=>sum+p.score,0)
  const group=room?{scores,unit,coop:room.task.coop,title:titleOf(room.task)+(room.task.coop?' · '+total+' ★':''),
    plan:!room.begins?room.plan?.slice(room.step,room.step+6).map((t,i)=>(room.step+i+1)+'. '+titleOf(t)):undefined,
    stage:room.winner?'Ziel erreicht':finished?'Ergebnis':room.begins?'Live':room.task.game==='lobby'?'Raum':'Bereitschaft'}:null
  useHubGame(uid,room&&charts!==room.round&&!duelOpen&&!playing&&(!room.begins||me.done||!inLevel)?{mode:'Online-Training',progress:group.title,group}:null)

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
        action:op==='syncRoom'?'sync':op,pin:previous?.code||(extra.code|| (extra.resume?lastRoom:pin.trim())).toUpperCase(),
        payload:{round:previous?.round,...(op==='score'?score:extra)}
      }).abortSignal(AbortSignal.timeout(8000))
      if(err){
        if(extra.resume && /Keine Teilnahme|Raum nicht gefunden/.test(err.message)) {
          localStorage.removeItem(key);setLastRoom('');window.dispatchEvent(new Event('dq-resume'))
        }
        if(background && /Keine Teilnahme|Raum nicht gefunden/.test(err.message)) {
          live.current=null;result.current=null;setRoom(null);setStarted('');localStorage.removeItem(key);setLastRoom('');window.dispatchEvent(new Event('dq-resume'))
          setError('Der Raum ist abgelaufen oder du bist nicht mehr dabei.')
          return
        }
        throw new Error(err.message)
      }
      if(action==='leave'){
        localStorage.removeItem(key);setLastRoom('');window.dispatchEvent(new Event('dq-resume'))
        if(previous)localStorage.removeItem(key+':'+previous.runId)
        result.current=null;live.current=null;setRoom(null);setPin('');setStarted('');setCopied(false)
        return
      }
      if(!previous||data.round!==previous.round){
        if(previous)localStorage.removeItem(key+':'+previous.runId)
        result.current=null
        plan(false);playLevel(true)
      }
      if(action==='stars')playLevel(false)
      if(data.duel&&!previous?.duel)setDuelOpen(true)
      if(!data.duel)setDuelOpen(false)
      if(data.begins&&!previous?.begins){
        const offset=Date.parse(data.serverTime)-(before+Date.now())/2
        setStart(Date.parse(data.begins)-offset)
        if(Date.parse(data.begins)<=Date.parse(data.serverTime))setStarted(data.round)
      }
      live.current=data
      localStorage.setItem(key,data.code);setLastRoom(data.code)
      setRoom(data)
      if(!previous)window.dispatchEvent(new Event("dq-resume"))
      if(!background&&['open','configure','next','accept','join','syncRoom'].includes(action))document.querySelector('.ot-room')?.scrollTo(0,0)
      if(background)setError(e=>e.startsWith('Verbindung')?'':e)
      return true
    }
    const job=requests.current.then(go).catch(e=>{
      setError(background?'Verbindung unterbrochen · erneuter Versuch …':e.message)
    }).finally(()=>{if(!background)setPending(false)})
    requests.current=job
    return job
  }
  const resumed=useRef(false)
  const resumeLast=useEffectEvent(()=>send('syncRoom',{resume:true}))
  useEffect(()=>{
    if(resumeRoom&&!resumed.current){resumed.current=true;resumeLast()}
  },[resumeRoom])
  const sync=useEffectEvent(()=>send('sync'))
  useEffect(()=>{
    if(!room?.code||duelOpen)return
    let cancelled=false,timer
    async function poll(){
      await sync()
      if(!cancelled)timer=setTimeout(poll,900)
    }
    timer=setTimeout(poll,800)
    return ()=>{cancelled=true;clearTimeout(timer)}
  },[room?.code,room?.round,duelOpen])

  if(room&&charts===room.round&&me.done&&!room.task.goal)return <CustomTrainingStatistics
    activeProfile={activeProfile} initialGame={room.task.game} initialMinutes={room.task.minutes||15}
    initialFocusSize={room.task.focusSize??3} initialIncludeBull={Boolean(room.task.includeBull)} onBack={()=>setCharts(null)}/>
  if(planning&&room?.host&&!room.begins&&!room.duel)return <CustomTraining activeProfile={activeProfile} onBack={()=>plan(false)} planner={{
    room:true,plan:room.plan.map(t=>({...t,id:t.game})),pending,error,label:'TRAININGSPLAN TEILEN',submit:list=>send('plan',{plan:list})
  }}/>
  if(room?.begins&&!me.done&&(!room.task.goal||inLevel)){

    if(!playing)return <TrainingStartCountdown key={room.round} profileId={uid} startAt={start} onComplete={()=>setStarted(room.round)}/>
    if(room.task.goal)return <>
      <RoomCampaign key={room.round+'-'+me.level} {...{activeProfile,room,group,error,pending,send}} back={()=>playLevel(false)}/>
      <Tools {...{room,send,pending,unit,error}} back={()=>playLevel(false)}/>
    </>
    const online={initial:{id:room.runId,start,task:room.task},storageKey:key+':'+room.runId,group,error,
      update:(score,done)=>{result.current={score,done,round:room.round}},
      leave:()=>send('leave')}
    return <><CustomTraining key={room.runId} activeProfile={activeProfile} online={online} onBack={online.leave}/><Tools {...{room,send,pending,unit,error}}/></>
  }
  const canStart=room?.players.length>=2&&room.players.every(p=>p.ready&&p.online)
  if(duelOpen&&room?.duel)return <OnlineDuel profile={activeProfile} roomDuel={room.duel} back={()=>setDuelOpen(false)}/>
  if(archive)return <StandardGame quick onlineOnly activeProfile={activeProfile} onBack={()=>setArchive(false)}/>
  const lobby=room?.task.game==='lobby'
  return <main className="custom-training ot-room">
    <header className="training-page-header"><button aria-label="Zurück" disabled={pending} onClick={()=>{if(room&&me.ready&&!room.begins)send('ready',{ready:false});onBack()}}>‹</button><div><span>DARTQUEST · ONLINE</span><h1>{room?'Dein Raum':'Online spielen'}</h1></div></header>
    {error&&<p role="alert">{error}</p>}
    {!room?<>{friend&&<section><h2>{friend.name} einladen</h2><p>Erstelle einen gemeinsamen Raum. Die Einladung erscheint direkt in DartQuest unter Online.</p>
      <button className="ot-primary" disabled={pending} onClick={()=>send('open',{friend:friend.profileId})}>Neuen Raum erstellen und einladen</button></section>}
      {saves.length>0&&<section><h2>Meine Online-Kampagnen</h2>{saves.map(save=><button key={save.code} onClick={()=>send('syncRoom',{code:save.code})}>{roomModes[save.game]} · {save.coop?'Koop':'Duell'} · Level {save.level} · {save.score} ★ · {save.code}</button>)}</section>}
      {lastRoom&&<section><h2>Letzter Raum</h2><button disabled={pending} onClick={()=>send('syncRoom',{resume:true})}>Zurück in den Raum · {lastRoom}</button></section>}
      <Invitations disabled={pending} accept={id=>send('accept',{id})}/>
      {!friend&&<section><h2>Gemeinsam spielen</h2><p>Erst Freunde einladen, dann Training, Kampagne oder X01 auswählen. Dein Profilname und die Ergebnisse können im Stream erscheinen.</p>
      <button className="ot-primary" disabled={pending} onClick={()=>send('open')}>Raum erstellen</button></section>}
      <section><h2>Raumcode</h2>
      <div className="ot-code"><input aria-label="Raumcode" placeholder="Code eingeben" maxLength={10} value={pin} onChange={e=>setPin(e.target.value.toUpperCase().replace(/[^0-9A-F]/g,''))}/>
      <button disabled={pending||pin.length!==10} onClick={()=>send('join')}>Beitreten</button></div></section>
      <button onClick={()=>setArchive(true)}>X01 · Meine Duelle und Einladungen</button></>:
      <>{room.begins&&me.done&&!room.task.goal&&!room.duel&&<TrainingReport showCharts={()=>setCharts(room.round)} room={room} unit={unit} storageKey={key+':'+room.runId}/>}
      <section><div className="ot-code"><strong>{room.code}</strong><button onClick={async()=>{try{await navigator.clipboard.writeText(room.code);setCopied(true)}catch{setError('Bitte den Raumcode manuell kopieren.')}}}>{copied?'Kopiert':'Code kopieren'}</button></div>
      <h2>{room.duel?'X01-Duell':lobby?'Spieler · '+room.players.length+' / 4':titleOf(room.task)}</h2>
      <Lineup room={room} send={send} unit={unit}/>
      {room.plan?.length>0&&<ol className="ot-list">{room.plan.map((t,i)=><li className={room.step===i?'ot-green':''} key={i}>{titleOf(t)}{i<room.step?' ✓':''}</li>)}</ol>}
      {room.task.goal&&<p>{room.task.coop?'Team · '+total+' Sterne':'Dein Stand · '+me.score+' Sterne'} · Level {me.level} · Fortschritt wird automatisch gespeichert.</p>}
      {room.winner&&<h2>{room.winner} hat gewonnen!</h2>}
      {room.duel?<button className="ot-primary" onClick={()=>setDuelOpen(true)}>Duell öffnen</button>:lobby?<p>{room.host?'Lade Freunde ein oder teile den Raumcode privat.':'Der Gastgeber wählt den Spielmodus.'}</p>:!room.begins?<><button className={me.ready?'':'ot-primary'} disabled={pending} onClick={()=>{unlockTrainingAudio();send('ready',{ready:!me.ready})}}>{me.ready?'Bereit zurücknehmen':'Ich bin bereit'}</button>
      {room.host?<button className="ot-primary" disabled={!canStart||pending} onClick={()=>send('start')}>{room.task.goal?'Kampagne starten':'Training starten'}</button>:<p>Der Gastgeber startet, sobald alle bereit sind.</p>}</>:
      room.task.goal&&!finished?<button className="ot-primary" onClick={()=>playLevel(true)}>Level {me.level} spielen</button>:<p>{finished?'Alle Ergebnisse liegen vor.':'Warte auf die anderen Spieler …'}</p>}
      </section>
      {room.host&&!room.begins&&!room.duel&&<>
        <FriendPicker room={room} send={send} pending={pending}/>
        <ModePicker key={room.round} room={room} send={send} pending={pending}>
          <button className="ot-primary" onClick={()=>plan(true)}>{room.plan?.length?'Trainingsplan bearbeiten':'Trainingsplan erstellen'}</button>
        </ModePicker>
      </>}
      <Chat {...{room,send,pending}}/>
      {room.host&&finished&&<section>
        {room.step+1<room.plan.length&&<button className="ot-primary" disabled={pending} onClick={()=>send('advance')}>Weiter · {titleOf(room.plan[room.step+1])}</button>}
        <button disabled={pending} onClick={()=>send('resetroom')}>Neuen Modus wählen</button>
      </section>}
      {room.task.goal&&!finished&&<button className="ot-primary" onClick={onBack}>Speichern und schließen</button>}
      <button disabled={pending} onClick={()=>{if(!room.task.goal||finished||window.confirm('Raum endgültig verlassen und deinen Fortschritt löschen?'))send('leave')}}>Raum verlassen</button></>}
  </main>
}
