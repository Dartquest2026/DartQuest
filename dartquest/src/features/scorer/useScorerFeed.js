import { useEffect, useEffectEvent, useRef } from 'react'
import { subscribe, snapshot } from './connection.js'
import { fieldMatches } from './scorerRules.js'

export function useScorerFeed(active, receive) {
  const deliver = useEffectEvent(receive)
  useEffect(() => {
    if (!active) return
    let baseline = snapshot().state
    let signature = ''
    return subscribe(()=>{
      const { state } = snapshot()
      if (!state) { baseline = null; return }
      if (!baseline || state.mode !== 'live') { baseline = state; return }
      if (baseline.visitId === state.visitId && baseline.darts.length) return
      const next = JSON.stringify(state)
      if (next === signature) return
      signature = next
      deliver(state)
    })
  },[active])
}

export function useScorerDarts(active, receive) {
  const cursor = useRef({})
  useEffect(() => { cursor.current = {} }, [active])
  useScorerFeed(active, state => {
    const start = cursor.current.id === state.visitId ? cursor.current.count : 0
    const fresh = []
    for (const dart of state.darts.slice(start)) {
      if (!dart) break
      fresh.push(dart)
    }
    cursor.current = { id:state.visitId, count:start+fresh.length }
    if (fresh.length) receive(fresh)
  })
}

export function useScorerClock(active, resetKey, labels, finish) {
  const step = useRef(0)
  useEffect(() => { step.current = 0 }, [resetKey])
  useScorerDarts(active, darts => {
    for (const dart of darts) {
      if (!fieldMatches(labels[step.current], dart)) continue
      step.current++
      if (step.current === labels.length) { finish(); break }
    }
  })
}
