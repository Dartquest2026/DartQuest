import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

export function useRoomInbox(enabled=true) {
  const [items,setItems]=useState([])
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    if(!enabled)return
    let active=true,timer
    async function refresh(){
      if(!document.hidden){
        const {data,error}=await supabase.rpc('dq_training_room',{action:'inbox',pin:'',payload:{}})
        if(!active)return
        if(!error)setItems(data)
        setNotice(error?'Einladungen konnten nicht geladen werden.':'')
      }
      if(active)timer=setTimeout(refresh,6000)
    }
    refresh()
    return ()=>{active=false;clearTimeout(timer)}
  },[enabled])
  return {items,setItems,notice,setNotice}
}
