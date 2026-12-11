import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

const LEASE_MS = 8500
const HEARTBEAT_MS = 2500
const FIELD = /^(?:[SDT](?:[1-9]|1\d|20)|[SD]B)$/

function isLive(row) {
  return Boolean(row && Math.abs(Date.now() - Date.parse(row.updated_at)) < LEASE_MS)
}

export async function assertObsController(profileId, pairCode) {
  const { data, error } = await supabase.from('obs_profile_live').select('state,updated_at')
    .eq('user_id', profileId).eq('role', 'controller').maybeSingle()
  if (error) throw Error('Die Verbindung konnte nicht geprüft werden. Prüfe deine Internetverbindung.')
  if (!isLive(data) || data.state?.pairCode !== pairCode) {
    throw Error('Der QR-Code passt zu keinem aktiven OBS-Rechner in deinem Profil. Lass das OBS-Fenster offen und scanne erneut.')
  }
}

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
    let expiry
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
        const live = isLive(data)
        const stamp = live ? `${data.source}:${data.updated_at}` : ''
        if (stamp !== lastReceived) {
          clearTimeout(expiry)
          lastReceived = stamp
          setPeer(live ? data.state : null)
          if (live) expiry = setTimeout(() => setPeer(null), LEASE_MS - Math.abs(Date.now() - Date.parse(data.updated_at)))
        }
        setFailed(false)
      } catch {
        if (!disposed) {
          clearTimeout(expiry)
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
      clearTimeout(expiry)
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
  const { peer, failed } = useProfileLink(profileId, 'training', training)
  return { connected: Boolean(training?.pairCode && peer?.pairCode === training.pairCode), failed }
}

export function useObsPhoneStatus(profileId, pairCode) {
  const outgoing = useMemo(() => pairCode ? { pairCode } : null, [pairCode])
  return useObsProfileSender(pairCode ? profileId : null, outgoing)
}

export function useObsProfileReceiver(profileId, pairCode) {
  const outgoing = useMemo(() => ({ pairCode }), [pairCode])
  const { peer, failed } = useProfileLink(pairCode ? profileId : null, 'controller', outgoing)
  const phoneConnected = Boolean(pairCode && peer?.pairCode === pairCode)
  return {
    phoneConnected,
    training: phoneConnected ? activeTraining(peer) : null,
    status: !profileId ? '' : failed ? 'Profilverbindung fehlgeschlagen. Prüfe deine Anmeldung.'
      : phoneConnected ? 'Handy verbunden.' : 'Warte auf dein Handy.',
  }
}
