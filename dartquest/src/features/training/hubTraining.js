import { focusPositionStats } from './focusSwitchRules.js'
import { DEFAULT_ROUTE, routeMetrics, summary } from './customTrainingRules.js'
import { isPaused, visitStatistics } from './trainingVisits.js'

function format(metrics) {
  const clean = Object.fromEntries(Object.entries(metrics).filter(([, value]) => value != null))
  return { metrics: clean, progress: Object.entries(clean).map(([label, value]) => label + ' ' + value).join(' · ') }
}

export function customRecord(run, history) {
  if (!run) return null
  const rows = history.filter(row => row.game === run.game && row.id !== run.id && row.payload &&
    (run.game === 'around-the-clock' || row.minutes === run.minutes)).map(row => row.payload)
    .filter(p => {
      switch (run.game) {
        case 'around-the-clock': return p.completed && Boolean(p.includeBull) === Boolean(run.includeBull)
        case 'double-route': return String(p.route ?? DEFAULT_ROUTE) === String(run.route ?? DEFAULT_ROUTE)
        case 'favorite-double': return (p.favoriteDouble ?? 16) === (run.favoriteDouble ?? 16)
        case 'focus-switch': return (p.focusSize ?? 2) === (run.focusSize ?? 2)
        default: return true
      }
    })
  if (!rows.length) return null
  const best = fn => rows.reduce((max, p) => Math.max(max, fn(p) ?? 0), 0)
  switch (run.game) {
    case 'around-the-clock': return Math.min(...rows.map(p => p.misses ?? 0)) + ' Fehlwürfe'
    case 'bulls-warm-up': return best(p => p.singleBull) + ' Single · ' + best(p => p.doubleBull) + ' Double'
    case 'focus-switch': {
      const n = best(p => (p.focusAttempts ?? []).filter(a => a.hits === (p.focusSize ?? 2)).length)
      return n + (n === 1 ? ' Combo' : ' Combos')
    }
    case 'double-route': return best(p => (p.routeThrows ?? []).filter(d => d.hit).length) + ' Treffer'
    default: return 'Combo ' + best(p => summary(p).longest)
  }
}

export function standardRecord(task, history, excludeId) {
  if (!task) return null
  const rows = history.filter(row => row.mode === 'solo' && row.id !== excludeId && row.plan?.[0]?.type === task.type &&
    Object.entries(task.configuration ?? {}).every(([k,v]) => JSON.stringify(row.plan[0].configuration?.[k]) === JSON.stringify(v)))
    .map(row => row.player_results?.[0]?.rawData).filter(Boolean)
  if (task.type === '201') {
    const scores = rows.filter(r => r.totalDarts > 0).map(r => r.totalPointsScored * 3 / r.totalDarts)
    return scores.length ? 'Ø ' + Math.max(...scores).toFixed(2).replace('.', ',') : null
  }
  if (task.type === 'bullFinisher') {
    const visits = rows.filter(r => r.points >= r.pointsGoal && r.totalVisits > 0).map(r => r.totalVisits)
    return visits.length ? Math.min(...visits) + ' Aufnahmen' : null
  }
  return rows.length ? Math.max(...rows.map(r => r.successes ?? 0)) + ' Checkouts' : null
}

export function customHubGame(run, mode, seconds, record = null) {
  if (!run) return null
  const base = { mode, record, seconds, phase: isPaused(run) && run.phase === 'playing' ? 'paused' : run.phase }
  const { points, longest } = summary(run)
  const entries = run.entries ?? []
  const hits = entries.reduce((sum, entry) => sum + entry.count, 0)
  const visits = visitStatistics(run)?.total
  switch (run.game) {
    case 'bulls-warm-up':
      return { ...base, points, singleBull: run.singleBull, doubleBull: run.doubleBull, visits,
        progress: points + ' Punkte · ' + run.singleBull + ' Single · ' + run.doubleBull + ' Double' + (visits != null ? ' · ' + visits + ' Aufnahmen' : '') }
    case 't20-combo':
      return { ...base, points, t20: hits, longest, progress: points + ' Punkte · ' + hits + ' T20 · Combo ' + longest }
    case 'triple-20-19-18-combo':
      return { ...base, ...format({ Punkte: points, Zuletzt: entries.at(-1)?.points ?? '–', Erfolge: hits, Combo: longest, Aufnahmen: visits }) }
    case 'favorite-double':
      return { ...base, ...format({ Punkte: points, Treffer: hits, Combo: longest, Ziel: 'D' + (run.favoriteDouble ?? 16), Aufnahmen: visits }) }
    case 'double-route': {
      const route = routeMetrics(run).map(t => ({ ...t, hits: t.hits + Number(run.pendingVisit?.hits?.includes(t.target) ?? false) }))
      const throws = run.routeThrows?.length ?? 0
      return { ...base, fields: route.map(({ target }) => 'D' + target),
        ...format({ Erstes: route[0].hits, Zweites: route[1].hits, Drittes: route[2].hits,
          Fehlwürfe: throws - points, Aufnahmen: visits ?? Math.ceil(throws / 3) }) }
    }
    case 'around-the-clock': {
      const total = run.includeBull ? 21 : 20
      return { ...base, ...format({ Fehlwürfe: run.misses ?? 0, Ziele: total,
        Darts: run.completed ? total + (run.misses ?? 0) : undefined, Aufnahmen: visits }) }
    }
    case 'focus-switch': {
      const attempts = run.focusAttempts ?? []
      const fields = run.focusTask?.fields
      const { positions } = focusPositionStats(run)
      const slots = fields?.map((_, i) => [
        run.focusTask.misses?.[i] ?? null, positions[i]?.hits ?? null, positions[i]?.total ?? null,
      ])
      const hits = attempts.reduce((sum, attempt) => sum + attempt.hits, 0)
      const misses = attempts.reduce((sum, attempt) => sum + (attempt.fields?.length ?? run.focusSize ?? 2) - attempt.hits, 0)
      return { ...base, fields, slots, ...format({ Combos: points, Treffer: hits, Fehlwürfe: misses, Aufnahmen: attempts.length }) }
    }
    default:
      return { ...base, ...format({ Punkte: points }) }
  }
}

export function standardHubGame(task, live, phase, seconds, record = null) {
  if (!task || !live) return null
  const base = { record, mode: task.type === '201' ? '201 Training' : task.title || task.type, phase, seconds }
  switch (task.type) {
    case '201':
      return { ...base, ...format({ Rest: live.remaining, Punkte: live.totalPointsScored, Erfolge: live.successes,
        Darts: live.dartsThisRound + '/' + live.config.dartLimit, Zuletzt: live.visits.at(-1)?.score ?? '–' }) }
    case 'bullFinisher':
      return { ...base, ...format({ Punkte: live.points + '/' + live.pointsGoal, Aufnahmen: live.totalVisits,
        Darts: live.totalDarts, Zuletzt: live.visits.at(-1)?.points ?? '–' }) }
    case 'randomCheckout':
      return { ...base, ...format({ Ziel: live.currentTarget, Erfolge: live.successes, Perfekt: live.perfectCheckouts,
        Versuche: live.attempts.length, Aufnahme: live.currentVisit }) }
    default:
      return base
  }
}
