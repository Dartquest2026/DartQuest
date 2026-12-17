import Career from '../profile/Career'
import {useEffect,useRef,useState} from 'react'
import {useSocial} from './useRoomInbox'
import {supabase} from '../../lib/supabase'
import {CUSTOM_GAMES} from './customTrainingRules'

export default function Incoming({open}){
 const {items,duels}=useSocial()
 const [skip,setSkip]=useState([])
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const ref=useRef(null)
 const item=[...items,...duels].find(x=>!skip.includes(x.id))
 useEffect(()=>{
  if(!item?.id)return
  const el=ref.current
  el.showModal()
  return ()=>el.close()
 },[item?.id])
 if(!item)return null
 const later=()=>{setSkip(s=>[...s,item.id]);setError('')}
 async function respond(accept){
  setBusy(true)
  try{
   if(item.points){
    const {data,error}=await supabase.from('quick_duels').update({action:accept?'accept':'close'}).eq('id',item.id).eq('status','waiting').select('id').single()
    if(error||!data)throw Error('Das Duell ist nicht mehr offen.')
    if(accept)open({duel:item.id})
   }else{
    const {data,error}=await supabase.rpc('dq_training_room',{action:accept?'accept':'decline',pin:'',payload:{id:item.id}})
    if(error)throw error
    if(accept)open({room:data})
   }
   later()
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <dialog className="dq-notify" ref={ref} onCancel={e=>{e.preventDefault();if(!busy)later()}}>
  <small>ONLINE · EINLADUNG</small>
  <h2>{item.name} lädt dich ein</h2>
  <Career invitation={String(item.id)} identity/>
  <p>{item.points?'X01 · '+item.points:CUSTOM_GAMES.find(g=>g.id===item.game)?.title || 'Gemeinsamer Spielraum'}</p>
  <p>Beim Annehmen wechselst du den Bildschirm. Ungespeicherte Eingaben können verloren gehen. Profilname und Ergebnisse können im Stream erscheinen.</p>
  {error&&<p role="alert">{error}</p>}
  <button disabled={busy} onClick={()=>respond(true)}>Annehmen</button>
  <button disabled={busy} onClick={()=>respond(false)}>Ablehnen</button>
  <button disabled={busy} onClick={later}>Später</button>
 </dialog>
}
