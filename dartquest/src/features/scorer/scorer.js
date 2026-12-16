import { createDart } from '../standardGames/x01Engine.js'

export const endpoint = 'http://127.0.0.1:48731/v1/state'

export function parseScorer(data) {
  if (data?.service !== 'DartQuest Scorer' || data.version !== 1 ||
      !['idle', 'demo', 'live'].includes(data.mode) || !Array.isArray(data.darts) ||
      data.darts.length > 3 || typeof data.complete !== 'boolean' ||
      (data.mode !== 'idle' && !/^[a-f0-9]{32}$/.test(data.visitId))) {
    throw new Error('Unbekannte Scorer-Version')
  }
  const darts = data.darts.map(item => {
    if (item === null) return null
    const { segment, multiplier, points } = item
    const dart = createDart(segment === 0 ? 'miss' : segment === 25 ? 'bull' : segment, multiplier)
    if (dart.segment !== segment || dart.multiplier !== multiplier || dart.points !== points) {
      throw new Error('Ungültiger Wurf')
    }
    return dart
  })
  return { ...data, darts }
}

// Stop at bust or checkout so extra darts never reach the next player.
export function scorerRoute(state, score, available) {
  if (state?.mode !== 'live' || !state.darts.length) return null
  const darts = []
  let rest = score
  for (const dart of state.darts.slice(0, available)) {
    if (!dart) return null
    darts.push(dart)
    rest -= dart.points
    if (rest <= 1) return { darts, bust: rest !== 0 || dart.multiplier !== 2 }
  }
  if (darts.length !== available) return null
  return { darts, bust: false }
}

export function automaticRoute(state, score, available=3) {
  if (state?.mode !== 'live' || !state.complete || !state.darts.length || state.darts.includes(null)) return null
  const darts = state.darts.slice()
  while (darts.length < available) darts.push(createDart('miss'))
  return scorerRoute({ ...state, darts },score,available)
}
