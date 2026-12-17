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
  const phone = code !== 'local'
  let stopped = false, channel, timeout, timer, controller, last = 0
  const pending = new Map()
  function status(message,error=false) {
    if (!stopped) publish({ enabled:true,phone,state:null,error,message })
  }
  function wait() {
    clearTimeout(timeout)
    timeout = setTimeout(()=> {
      pending.clear()
      status('Kein Signal. Prüfe den Scorer am PC und scanne bei Bedarf erneut.',true)
    },8500)
  }
  function accept(state) {
    if (stopped) return
    if (phone) wait()
    sessionStorage.setItem(key,code)
    publish({ enabled:true,phone,state,error:false })
  }
  function visible() {
    if (document.visibilityState === 'visible' && phone && !stopped && current.error) connect(code)
  }
  stop = () => {
    stopped = true
    clearTimeout(timeout)
    clearTimeout(timer)
    controller?.abort()
    document.removeEventListener('visibilitychange',visible)
    if (channel) void supabase.removeChannel(channel)
  }
  status('Verbindung wird geprüft …')
  if (phone) {
    document.addEventListener('visibilitychange',visible)
    wait()
    pairing(code).then(pair=>{
      if (stopped) return
      channel = supabase.channel(pair.topic,{config:{broadcast:{ack:true}}})
      channel.on('broadcast',{event:'confirmed'},({payload})=>{
        if (stopped) return
        const packet = pending.get(payload?.proof)
        if (!packet || packet.stamp <= last) return
        last = packet.stamp
        pending.delete(payload.proof)
        accept(packet.state)
      })
      channel.on('broadcast',{event:'state'},async ({payload})=>{
        try {
          const message = await pair.open(payload)
          if (stopped || !message) return
          const next = parseScorer(message.state)
          const { reply, nonce, proof, challenge } = message
          if (proof) {
            pending.set(proof,{state:next,stamp:Number(nonce.slice(0,13))})
            if (pending.size>12) pending.delete(pending.keys().next().value)
          }
          const result = await channel.send({type:'broadcast',event:'ack',payload:{tag:reply,nonce,challenge}})
          if (!proof && result==='ok') accept(next)
        } catch (e) {
          if (e.message==='clock') status('Uhrzeit von Handy und PC prüfen oder Scorer aktualisieren.',true)
        }
      }).subscribe(event=>{
        if (stopped) return
        if (event === 'SUBSCRIBED') { status('Warte auf die Bestätigung vom Scorer …'); wait() }
        else if (['TIMED_OUT','CHANNEL_ERROR','CLOSED'].includes(event)) {
          pending.clear()
          status('Verbindung unterbrochen. Prüfe deine Internetverbindung.',true)
        }
      })
    }).catch(()=>{clearTimeout(timeout);status('Kopplung nicht möglich. Öffne DartQuest per HTTPS und prüfe den Code.',true)})
    return
  }
  async function poll() {
    controller = new AbortController()
    timeout = setTimeout(()=>controller.abort(),1900)
    try {
      const response = await fetch(endpoint,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'})
      if (!response.ok) throw Error()
      accept(parseScorer(await response.json()))
    } catch { status('Kein Signal. Starte den Scorer auf diesem PC.',true) }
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
