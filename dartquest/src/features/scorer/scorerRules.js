import { rememberVisit, isPaused, flushVisit } from '../training/trainingVisits.js'
import { enterFocusResult } from '../training/focusSwitchRules.js'
import { finishAroundClock, favoriteDoubleEntry, validCombo } from '../training/customTrainingRules.js'
import { nextVisit, registerTargetHit, isAttemptComplete } from '../campaign/utils/levelAttempt.js'

export function fieldMatches(field, dart) {
  if (!dart || dart.miss) return false
  const label = String(field).trim().toUpperCase()
  if (dart.segment === 25) return label === 'BULL' ||
    (dart.multiplier === 2 ? ['DB','DBULL','D25','50'] : ['SB','SBULL','S25','25']).includes(label)
  return label === dart.label || label === String(dart.segment)
}

export function targetAttempt(attempt, darts) {
  let next = attempt
  for (const dart of darts) {
    if (!dart || isAttemptComplete(next)) break
    const target = next.targets.find(item =>
      (!next.ordered || item.id === next.sequence[next.sequenceIndex]) &&
      next.hitCounters[item.id] < item.requiredHits &&
      (item.targetType === 'number' ? !dart.miss && dart.segment === item.number : fieldMatches(item.label, dart)))
    next = target ? registerTargetHit(next, target.id) : nextVisit(next)
    if (next.totalDarts % 3 === 0) break
  }
  return next
}

function bulls(run, state) {
  const prior = run.scorerBull?.id === state.visitId ? run.scorerBull : null
  const singleBull = state.darts.filter(d => d?.segment === 25 && d.multiplier === 1).length
  const doubleBull = state.darts.filter(d => d?.segment === 25 && d.multiplier === 2).length
  const visits = [...(run.visits ?? [])]
  let index = prior?.index ?? -1
  const done = state.complete || state.darts.length === 3
  if (index >= 0 && !visits[index]) return run
  if (index < 0 && done && state.darts.length && !state.darts.includes(null)) index = visits.length
  if (index >= 0) {
    if (!state.darts.length) { visits.splice(index, 1); index = -1 }
    else visits[index] = { singleBull, doubleBull }
  }
  const next = { ...run, visits,
    singleBull: Math.max(0,run.singleBull + singleBull - (prior?.singleBull ?? 0)),
    doubleBull: Math.max(0,run.doubleBull + doubleBull - (prior?.doubleBull ?? 0)),
    scorerBull: { id: state.visitId, singleBull, doubleBull, index },
  }
  return prior ? next : rememberVisit(run,next)
}

export function trainingResult(run, state, now = Date.now()) {
  if (!run || state.mode !== 'live' || !state.visitId || isPaused(run) ||
      run.phase !== 'playing' || (run.endAt != null && now >= run.endAt)) return run
  const darts = state.darts
  if (run.game === 'bulls-warm-up') {
    if (!darts.length && run.scorerBull?.id !== state.visitId) return run
    return bulls(flushVisit(run, now, true), state)
  }
  if (!darts.length || darts.includes(null) || run.scorerVisit === state.visitId) return run
  if (run.game === 'around-the-clock') {
    let target = run.scorerTarget ?? 1, misses = run.misses ?? 0
    const start = run.scorerClockId === state.visitId ? run.scorerCount : 0
    for (const dart of darts.slice(start)) {
      if (dart.segment === (target === 21 ? 25 : target)) target++
      else misses++
      if (target > (run.includeBull ? 21 : 20)) return finishAroundClock({ ...run, misses }, now)
    }
    return { ...run, misses, scorerTarget: target, scorerClockId: state.visitId, scorerCount: darts.length }
  }
  if (!state.complete && darts.length < 3) return run
  if (run.score || run.choosing || run.favoriteComboCount || run.pendingVisit) return run
  const base = { ...run, scorerVisit: state.visitId }
  if (run.game === 'focus-switch' && run.focusTask) {
    const mask = run.focusTask.fields.map((field,i) => fieldMatches(field,darts[i]))
    return enterFocusResult(base,mask,now)
  }
  let visit, next = base
  if (run.game === 'double-route') {
    const throws = run.route.map((target,i) => ({ target, hit:fieldMatches('D'+target,darts[i]) }))
    visit = { hits:throws.filter(t=>t.hit).map(t=>t.target) }
    next = { ...base, routeThrows:[...(run.routeThrows ?? []), ...throws] }
  } else if (run.game === 'favorite-double') {
    const target = run.favoriteDouble ?? 16
    let count = 0
    for (const dart of darts) {
      if (!fieldMatches('D'+target,dart)) break
      count++
    }
    visit = { successful:count ? 1 : 0, failed:count ? 0 : 1 }
    if (count) next = { ...base, entries:[...run.entries, favoriteDoubleEntry(count*2*target,target)] }
  } else if (['t20-combo','triple-20-19-18-combo'].includes(run.game)) {
    const points = darts.reduce((sum,d)=>sum+d.points,0)
    const success = run.game === 't20-combo' ? fieldMatches('T20',darts[0]) :
      darts.length === 3 && darts.every((d,i)=>d.segment === 20-i) && darts.some(d=>d.multiplier === 3)
    const valid = success && validCombo(points,1,run.game)
    visit = { successful:valid ? 1 : 0, failed:valid ? 0 : 1 }
    if (valid) next = { ...base, entries:[...run.entries,{ points,count:1 }] }
  } else return run
  return rememberVisit(run,{ ...next, visits:[...(run.visits ?? []),visit] })
}
