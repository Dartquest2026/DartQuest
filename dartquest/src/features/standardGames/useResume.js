import {useEffect,useMemo,useState} from 'react'
import {loadCustomRun} from '../training/customTrainingStorage'
import {supabase} from '../../lib/supabase'
export function readMatch(uid){
  try{
    const s=JSON.parse(localStorage.getItem('dq-x01:'+uid))
    return s?.match?.version===1&&s.match.players?.length?s:null
  }catch{return null}
}

export function useResume(uid,page){
  const [tick,refresh]=useState(0)
  useEffect(()=>{
    const change=()=>refresh(t=>t+1)
    window.addEventListener('dq-resume',change)
    window.addEventListener('storage',change)
    return ()=>{window.removeEventListener('dq-resume',change);window.removeEventListener('storage',change)}
  },[])
  const [games,setGames]=useState(null)
  const [revision,reload]=useState(0)
  useEffect(()=>{
    const sync=()=>reload(r=>r+1)
    window.addEventListener('online',sync)
    return ()=>window.removeEventListener('online',sync)
  },[])
  const choices=useMemo(()=>{
    if(!uid)return []
    const local=readMatch(uid)
    const training=loadCustomRun(uid)
    const room=localStorage.getItem('dq-online:'+uid)
    const choices=[]
    if(local)choices.push({kind:'local',label:local.startScore+' · '+local.match.players.map(p=>p.name).join(' / ')})
    if(training)choices.push({kind:'training',label:'Lokales Training'})
    if(room)choices.push({kind:'room',label:'Letzter Online-Raum'})

    return choices
  },[uid,page,tick])
  useEffect(()=>{
    if(!uid)return
    let stale=false
    supabase.from('quick_duels').select('id,names,points').eq('status','playing')
      .gte('changed',new Date(Date.now()-86400000).toISOString()).order('changed',{ascending:false})
      .then(({data})=>{
        if(!stale&&data)setGames({uid,choices:data.map(d=>({kind:'duel',id:d.id,label:d.points+' · '+d.names.join(' / ')}))})
      })
    return ()=>{stale=true}
  },[uid,page,tick,revision])
  return uid&&games?.uid===uid?[...games.choices,...choices]:choices
}
