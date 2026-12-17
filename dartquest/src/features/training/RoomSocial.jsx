import Career from '../profile/Career'
import {CampaignSetup} from "./RoomCampaign"
import { useRoomInbox, useSocial } from './useRoomInbox'
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { getFriends } from '../community/communityStorage'
import { CUSTOM_GAMES } from './customTrainingRules'
import PlayerAvatar from '../../shared/components/PlayerAvatar'

export function Invitations({accept,disabled}) {
  const {items,setItems,notice,setNotice}=useRoomInbox()
  async function decline(id){
    const {error}=await supabase.rpc('dq_training_room',{action:'decline',pin:'',payload:{id}})
    if(error)setNotice('Ablehnen fehlgeschlagen. Bitte erneut versuchen.')
    else setItems(list=>list.filter(i=>i.id!==id))
  }
  return <section className="oi-inbox"><h2>Einladungen {items.length>0&&'· '+items.length}</h2>
    {notice?<p role="alert">{notice}</p>:!items.length&&<p>Keine offenen Raumeinladungen.</p>}
    {items.map(i=><div key={i.id} className="oi-invite">
      <strong>{i.name}</strong><p>{CUSTOM_GAMES.find(g=>g.id===i.game)?.title||'Gemeinsamer Raum'} · Profilname und Ergebnisse können im Stream erscheinen.</p>
      <div className="oi-actions"><button disabled={disabled} onClick={()=>accept(i.id)}>Annehmen</button><button disabled={disabled} onClick={()=>decline(i.id)}>Ablehnen</button></div>
    </div>)}
  </section>
}

export function FriendPicker({room,send,pending}){
  const {online,notice}=useSocial()
  const [friends,setFriends]=useState(null)
  const [error,setError]=useState(false)
  useEffect(()=>{
    let active=true
    getFriends().then(list=>{if(active)setFriends(list)}).catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[])
  return <section><h2>Freunde einladen</h2>
    {error?<p>Freundesliste konnte nicht geladen werden.</p>:!friends?<p>Freunde werden geladen …</p>:!friends.length?<p>Unter Community › Freunde kannst du Spieler hinzufügen.</p>:
    <><p>Deine Freunde finden die Einladung unter Online. Sie ist 15 Minuten gültig.</p>
    <div className="oi-friends">{friends.map(f=>{
      const invited=room.invites.find(i=>i.friend===f.profileId)
      const joined=room.players.some(p=>p.friendId===f.profileId)
      return <div key={f.profileId} className="oi-person">
        <PlayerAvatar name={f.name} avatarPath={f.avatarPath} className="oi-avatar"/>
        <div><strong>{f.name}</strong><small>{joined?'Im Raum':invited?invited.declined?'Abgelehnt':'Eingeladen':notice?'Unbekannt':online.includes(f.profileId)?'🟢 Online':'Offline'}</small></div>
        {!joined&&(invited?<button disabled={pending} onClick={()=>send('cancel',{id:invited.id})}>{invited.declined?'Entfernen':'Zurückziehen'}</button>:
          <button disabled={pending||room.players.length>=4} onClick={()=>send('invite',{friend:f.profileId})}>Einladen</button>)}
        <Career id={f.profileId}/>
      </div>
    })}</div></>}
  </section>
}

export function ModePicker({room,send,pending,children}){
  const [mode,setMode]=useState('')
  const [points,setPoints]=useState(501)
  const [legs,setLegs]=useState(3)
  const [sets,setSets]=useState(0)
  const pair=room.players.length===2
  return <section><h2>Spielmodus wählen</h2>
    <div className="oi-actions">{[['training','Training','2–4 Spieler'],['duel','X01-Duell','2 Spieler'],['campaign','Kampagne','2–4 Spieler']].map(([key,label,info])=>
      <button key={key} aria-pressed={mode===key} onClick={()=>setMode(mode===key?'':key)}>{label}<small>{info}</small></button>)}</div>
    {mode==='training'&&children}
    {mode==='campaign'&&<CampaignSetup send={send} pending={pending}/>}
    {mode==='duel'&&<div className="ot-settings">
      <label>Startpunkte<select value={points} onChange={e=>setPoints(Number(e.target.value))}>{[101,170,201,301,501].map(n=><option key={n}>{n}</option>)}</select></label>
      <div className="oi-actions">{[['Gewinnlegs',legs,setLegs,1],['Gewinnsets',sets,setSets,0]].map(([label,n,update,min])=>
        <label key={label}>{label}<input type="number" min={min} max="99" value={n} onChange={e=>update(e.target.value)}/></label>)}</div>
      {!pair&&<p>Für ein Duell müssen genau zwei Spieler im Raum sein.</p>}
      <button className="ot-primary" disabled={pending||!pair||![legs,sets].every(n=>n!==''&&Number.isInteger(+n)&&n>=0&&n<=99)||legs<1} onClick={()=>send('duel',{points,legs:+legs,sets:+sets})}>Zum Duell einladen</button>
    </div>}
  </section>
}
