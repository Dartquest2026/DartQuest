import { focusPositionStats } from './focusSwitchRules.js'
import { routeMetrics, summary } from './customTrainingRules.js'
import { isPaused, visitStatistics } from './trainingVisits.js'

function format(metrics) {
  const clean = Object.fromEntries(Object.entries(metrics).filter(([, value]) => value != null))
  return { metrics: clean, progress: Object.entries(clean).map(([label, value]) => label + ' ' + value).join(' · ') }
}

export function customHubGame(run, mode, seconds) {
  if (!run) return null
  const base = { mode, seconds, phase: isPaused(run) && run.phase === 'playing' ? 'paused' : run.phase }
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
      const route = routeMetrics(run)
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

export function standardHubGame(task, live, phase, seconds) {
  if (!task || !live) return null
  const base = { mode: task.type === '201' ? '201 Training' : task.title || task.type, phase, seconds }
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
