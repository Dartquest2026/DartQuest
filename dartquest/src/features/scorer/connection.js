import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from '../../lib/supabase'
import { pairing } from './pairing.js'
import { endpoint, parseScorer } from './scorer.js'

let profile, stop, current = { enabled:false }
const listeners = new Set()
function publish(value) {
  current = value
  for (const listener of listeners) listener()
}
export function subscribe(callback) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}
export const snapshot = () => current
export function useConnection() {
  return useSyncExternalStore(subscribe,snapshot)
}
export function connect(code) {
  stop?.()
  if (!profile) return
  const key = 'dq.scorer.'+profile
  if (!code) {
    sessionStorage.removeItem(key)
    publish({ enabled:false })
    return
  }
  sessionStorage.setItem(key,code)
  const phone = code !== 'local'
  let stopped = false, channel, timeout, timer, controller
  const send = (state,error=false) => {
    if (!stopped) publish({ enabled:true,phone,state,error })
  }
  function stale() {
    clearTimeout(timeout)
    timeout = setTimeout(()=>send(null,true),7000)
  }
  stop = () => {
    stopped = true
    clearTimeout(timeout)
    clearTimeout(timer)
    controller?.abort()
    if (channel) void supabase.removeChannel(channel)
  }
  send(null)
  if (phone) {
    stale()
    pairing(code).then(pair=>{
      if (stopped) return
      channel = supabase.channel(pair.topic)
      channel.on('broadcast',{event:'state'},async ({payload})=>{
        try {
          const message = await pair.open(payload)
          if (stopped || !message) return
          const next = parseScorer(message.state)
          void channel.send({type:'broadcast',event:'ack',payload:{tag:message.reply}}).catch(()=>{})
          if (!stopped) { stale(); send(next) }
        } catch { /* Discard malformed packets. */ }
      }).subscribe()
    }).catch(()=>send(null,true))
    return
  }
  async function poll() {
    controller = new AbortController()
    timeout = setTimeout(()=>controller.abort(),1900)
    try {
      const response = await fetch(endpoint,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'})
      if (!response.ok) throw Error()
      send(parseScorer(await response.json()))
    } catch { send(null,true) }
    finally {
      clearTimeout(timeout)
      if (!stopped) timer = setTimeout(poll,current.error ? 1800 : 300)
    }
  }
  poll()
}

export function useScorerSession(id) {
  useEffect(()=>{
    profile = id
    if (id) connect(sessionStorage.getItem('dq.scorer.'+id))
    return ()=>{
      stop?.()
      profile = null
      publish({enabled:false})
    }
  },[id])
}
