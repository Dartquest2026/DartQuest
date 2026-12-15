import {createContext, useContext, useEffect, useState} from 'react'
import {supabase} from '../../lib/supabase'

export const SocialContext=createContext(null)
export function useSocial(){
 return useContext(SocialContext) || {online:[],saves:[],items:[],duels:[]}
}
export function useRoomInbox(){
 return useSocial()
}
export function useSocialSession(uid){
 const [state,set]=useState({items:[],online:[],saves:[],duels:[]})
 const [notice,setNotice]=useState('')
 useEffect(()=>{
  if(!uid)return
  let active=true, timer,loading=false
  async function refresh(){
   if(!active||document.hidden||loading)return
   clearTimeout(timer)
   loading=true
   try{
    const {data,error}=await supabase.rpc('dq_training_room',{action:'social',pin:'',payload:{}}).abortSignal(AbortSignal.timeout(7000))
    if(!active)return
    if(error)throw error
    set(old=>{const next={...data,uid,items:data.invites};return JSON.stringify(old)===JSON.stringify(next)?old:next})
    setNotice('')
   }catch{if(active)setNotice('Online-Status vorübergehend nicht verfügbar.')}
   finally{loading=false;if(active)timer=setTimeout(refresh,3000)}
  }
  refresh()
  document.addEventListener('visibilitychange',refresh)
  return ()=>{active=false;clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
 },[uid])
 return {...(state.uid===uid?state:{items:[],online:[],saves:[],duels:[]}),notice,setNotice,setItems:update=>set(s=>({...s,items:update(s.items)}))}
}
