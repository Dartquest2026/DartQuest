import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

const LEASE_MS = 8500
const HEARTBEAT_MS = 2500
const FIELD = /^(?:[SDT](?:[1-9]|1\d|20)|[SD]B)$/
const CONTROLLER = {}

function activeTraining(value) {
  if (typeof value?.runId !== 'string' || !Number.isInteger(value.attempt) ||
      !Array.isArray(value.fields) || value.fields.length < 2 || value.fields.length > 3 ||
      !value.fields.every(field => typeof field === 'string' && FIELD.test(field))) return null
  return value
}

function useProfileLink(profileId, role, outgoing) {
  const [peer, setPeer] = useState(null)
  const [failed, setFailed] = useState(false)
  const latest = useEffectEvent(() => outgoing)
  const wake = useRef(null)

  useEffect(() => {
    if (!profileId) return
    const source = crypto.randomUUID()
    const opposite = role === 'training' ? 'controller' : 'training'
    let disposed = false
    let timer
    let inFlight
    let lastSent = 0
    let lastState
    let lastReceived

    async function sync() {
      try {
        const state = latest()
        if (state && (state !== lastState || Date.now() - lastSent >= HEARTBEAT_MS)) {
          const { error } = await supabase.from('obs_profile_live').upsert({ user_id: profileId, role, source, state })
          if (error) throw error
          lastState = state
          lastSent = Date.now()
        }
        if (disposed) return
        const { data, error } = await supabase.from('obs_profile_live')
          .select('source,state,updated_at').eq('user_id', profileId).eq('role', opposite).maybeSingle()
        if (disposed) return
        if (error) throw error
        const live = data && Math.abs(Date.now() - Date.parse(data.updated_at)) < LEASE_MS
        const stamp = live ? `${data.source}:${data.updated_at}` : ''
        if (stamp !== lastReceived) {
          lastReceived = stamp
          setPeer(live ? data.state : null)
        }
        setFailed(false)
      } catch {
        if (!disposed) {
          lastReceived = ''
          setPeer(null)
          setFailed(true)
        }
      }
    }

    function poll() {
      if (disposed || inFlight) return
      clearTimeout(timer)
      inFlight = sync().finally(() => {
        inFlight = null
        if (!disposed) timer = setTimeout(poll, 700)
      })
    }
    wake.current = poll
    poll()

    return () => {
      disposed = true
      clearTimeout(timer)
      wake.current = null
      void Promise.resolve(inFlight).then(async () => {
        if (lastSent) await supabase.from('obs_profile_live').delete()
          .eq('user_id', profileId).eq('role', role).eq('source', source)
      }).catch(() => {})
    }
  }, [profileId, role])

  useEffect(() => { wake.current?.() }, [outgoing])
  return { peer: profileId ? peer : null, failed }
}

export function useObsProfileSender(profileId, training) {
  return Boolean(useProfileLink(profileId, 'training', training).peer)
}

export function useObsProfileReceiver(profileId) {
  const { peer, failed } = useProfileLink(profileId, 'controller', CONTROLLER)
  return {
    training: activeTraining(peer),
    status: !profileId ? '' : failed ? 'Profilverbindung fehlgeschlagen. Prüfe deine Anmeldung.'
      : 'Warte auf Fokuswechsel von deinem Profil.',
  }
}
