import { useDisplay } from '../boardDisplay/display'
import { useSyncExternalStore, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

import { readObsPreference } from './obsPreference'

const HEARTBEAT_MS = 2500
const FIELD = /^(?:[SDT](?:[1-9]|1\d|20)|[SD]B)$/

export async function assertObsController(pairCode) {
  const { data, error } = await supabase.rpc('read_obs_profile_peer', { peer_role: 'controller' })
  if (error) throw Error('Die Verbindung konnte nicht geprüft werden. Prüfe deine Internetverbindung.')
  if (!data || data.state?.pairCode !== pairCode) {
    throw Error('Der QR-Code passt zu keinem aktiven Hub in deinem Profil. Lass StreamHub offen und scanne erneut.')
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
    let lastSent = null
    let lastState
    let lastAcknowledged
    let lastReceived

    async function sync() {
      try {
        const { data, error: readError } = await supabase.rpc('read_obs_profile_peer', { peer_role: opposite })
        if (disposed) return
        if (readError) throw readError
        const state = latest()
        const acknowledgedSource = role === 'controller' && state?.pairCode && state.pairCode === data?.state?.pairCode
          ? data.source : null
        if (state && (lastSent === null || state !== lastState || acknowledgedSource !== lastAcknowledged ||
            performance.now() - lastSent >= HEARTBEAT_MS)) {
          const outbound = role === 'controller' ? { ...state, acknowledgedSource } : state
          const { error } = await supabase.from('obs_profile_live').upsert({ user_id: profileId, role, source, state: outbound })
          if (error) throw error
          lastState = state
          lastAcknowledged = acknowledgedSource
          lastSent = performance.now()
        }
        if (disposed) return
        const stamp = data ? `${data.source}:${data.updated_at}` : ''
        if (stamp !== lastReceived) {
          clearTimeout(expiry)
          lastReceived = stamp
          setPeer(data ? { state: data.state, localSource: source } : null)
          if (data) expiry = setTimeout(() => setPeer(null), data.lease_ms)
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
        if (lastSent !== null) await supabase.from('obs_profile_live').delete()
          .eq('user_id', profileId).eq('role', role).eq('source', source)
      }).catch(() => {})
    }
  }, [profileId, role])

  useEffect(() => { wake.current?.() }, [outgoing])
  return { peer: profileId ? peer : null, failed }
}

// The database allows a single training row per profile. Use the existing
// settings / focus sender while mounted and suspend the idle heartbeat.
const owners = new Set()
const listeners = new Set()
const subscribe = callback => { listeners.add(callback); return () => listeners.delete(callback) }
const busy = () => owners.size > 0
function notify() { for (const listener of listeners) listener() }

export function useObsProfileSender(profileId, training) {
  useEffect(() => {
    if (!profileId) return
    const owner = Symbol()
    owners.add(owner)
    notify()
    return () => { owners.delete(owner); notify() }
  }, [profileId])
  return useSender(profileId, training)
}

function useSender(profileId, training) {
  const { peer, failed } = useProfileLink(profileId, 'training', training)
  const connected = Boolean(training?.pairCode && peer?.state.pairCode === training.pairCode &&
    peer.state.acknowledgedSource === peer.localSource)
  return { connected, failed }
}

export function useHubIdle(profileId, page) {
  const claimed = useSyncExternalStore(subscribe, busy)
  const pairCode = readObsPreference(profileId)
  const outgoing = useMemo(() => pairCode ? { pairCode, game: { page } } : null, [pairCode, page])
  useSender(!claimed && pairCode ? profileId : null, outgoing)
}

export function useHubGame(profileId, game, focus = null) {
  const pairCode = readObsPreference(profileId)
  useDisplay('game',game)
  const payload = pairCode && game ? JSON.stringify({ ...focus, pairCode, game }) : null
  const outgoing = useMemo(() => payload ? JSON.parse(payload) : null, [payload])
  useObsProfileSender(outgoing ? profileId : null, outgoing)
}

export function useObsPhoneStatus(profileId, pairCode) {
  const outgoing = useMemo(() => pairCode ? { pairCode } : null, [pairCode])
  return useObsProfileSender(pairCode ? profileId : null, outgoing)
}

export function useObsProfileReceiver(profileId, pairCode) {
  const outgoing = useMemo(() => ({ pairCode }), [pairCode])
  const { peer, failed } = useProfileLink(pairCode ? profileId : null, 'controller', outgoing)
  const phoneConnected = Boolean(pairCode && peer?.state.pairCode === pairCode)
  return {
    phoneConnected,
    training: phoneConnected ? activeTraining(peer.state) : null,
    status: !profileId ? '' : failed ? 'Profilverbindung fehlgeschlagen. Prüfe deine Anmeldung.'
      : phoneConnected ? 'Handy verbunden.' : 'Warte auf dein Handy.',
  }
}
