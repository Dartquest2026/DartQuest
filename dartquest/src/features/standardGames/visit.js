import { createDart, throwX01Dart } from './x01Engine.js'
import { findCheckoutRoute } from '../campaignModes/rivalEngine.js'

const hits = [createDart('miss'), createDart('bull'), createDart('bull', 2)]
for (let i = 1; i <= 20; i++) {
  for (const multiplier of [1, 2, 3]) hits.push(createDart(i, multiplier))
}

// Translate the total into a legal scoring sequence for the existing dart engine.
const routes = [new Map([[0, []]])]
for (let count = 1; count <= 3; count++) {
  const sums = new Map()
  for (const [points, previous] of routes[count - 1]) {
    for (const hit of hits) {
      if (!sums.has(points + hit.points)) sums.set(points + hit.points, [...previous, hit])
    }
  }
  routes.push(sums)
}

export function visitRoute(points, remaining, darts = 3, checkout = false) {
  if (checkout) {
    return findCheckoutRoute(remaining, darts)?.map((value, i) =>
      hits.find(hit => hit.points === value && (i < darts - 1 || hit.multiplier === 2)))
  }
  if (!routes[darts].has(points)) return null
  if (points >= remaining - 1) return routes[darts].get(0)
  return routes[darts].get(points)
}

export function recordVisit(match, darts, bust) {
  const player = match.players[match.currentPlayerIndex]
  const next = darts.reduce(throwX01Dart, match)
  const total = darts.reduce((sum, dart) => sum + dart.points, 0)
  return {
    ...next,
    history: next.history.slice(0, match.history.length + 1),
    notice: player.name + ' · ' + (bust ? 'Bust' : total + ' Punkte') + ' · ' + next.notice,
  }
}
