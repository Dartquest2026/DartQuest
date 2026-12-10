import { aggregateCheckoutStats, calculateCheckoutRate } from './checkoutStatistics.js'

export function rivalAverageForLevel(level) {
  if (level === 1) return 25
  if (level === 2) return 30
  if (level === 3) return 35
  return 37.5 + (level - 4) * 2.5
}

export function createRivalMatch(playerName, level, startScore = 501, firstTo = 3) {
  return {
    level, targetAverage: rivalAverageForLevel(level), startScore, firstTo,
    players: [playerName || 'Spieler', `Rivale ${level}`].map((name) => ({ name, score: startScore, legs: 0, dartsThrown: 0, visits: 0, totalScored: 0, highestVisit: 0, successfulCheckouts: 0, checkoutDarts: 0, bestCheckout: 0 })),
    active: 0, startingPlayer: 0, history: [], visits: [], legVisits: [], legResults: [], currentLegCheckoutDarts: [0, 0], winner: null,
  }
}

export function createChallengeRivalMatch(playerName, challenge) {
  const startScore = challenge?.startScore ?? 101
  const level = challenge?.level ?? 1
  const match = createRivalMatch(playerName, level, startScore, 1)
  return {
    ...match,
    challengeId: challenge?.id ?? null,
    targetAverage: challenge?.targetAverage ?? rivalAverageForLevel(level),
    players: [
      { ...match.players[0], name: playerName || 'Spieler' },
      { ...match.players[1], name: challenge?.opponent || 'Herausforderer' },
    ],
  }
}

function plainSnapshot(match) {
  return structuredClone({ ...match, history: [] })
}

export function applyVisit(match, points, validCheckout = false, dartsUsed = 3, checkoutDartsForLeg = 0) {
  if (match.winner != null || !Number.isInteger(points) || points < 0 || points > 180) return match
  const history = [...match.history, plainSnapshot(match)]
  const players = match.players.map((player) => ({ ...player }))
  const player = players[match.active]
  const before = player.score
  const remainder = before - points
  const checkoutAttempt = remainder === 0
  const checkoutDarts = Math.max(1, Math.min(3, dartsUsed))
  const checkoutValid = checkoutAttempt && validCheckout && isValidCheckoutAttempt(points, checkoutDarts)
  const currentLegCheckoutDarts = Array.isArray(match.currentLegCheckoutDarts)
    ? [...match.currentLegCheckoutDarts]
    : [0, 1].map((playerIndex) => (match.legVisits ?? [])
      .filter((visit) => visit.player === playerIndex)
      .reduce((total, visit) => total + (visit.checkoutDarts ?? visit.doubleAttempts ?? 0), 0))
  const previousLegCheckoutDarts = currentLegCheckoutDarts[match.active] ?? 0
  const requestedCheckoutDarts = Number.isInteger(checkoutDartsForLeg) ? Math.max(0, checkoutDartsForLeg) : 0
  const inferredCheckoutDarts = checkoutValid ? checkoutAttemptsForFinish(before, checkoutDarts) : 0
  const legCheckoutDarts = checkoutValid
    ? Math.max(previousLegCheckoutDarts + inferredCheckoutDarts, requestedCheckoutDarts)
    : Math.max(previousLegCheckoutDarts, requestedCheckoutDarts)
  const visitCheckoutDarts = legCheckoutDarts - previousLegCheckoutDarts
  currentLegCheckoutDarts[match.active] = legCheckoutDarts
  const bust = remainder < 0 || remainder === 1 || (checkoutAttempt && !checkoutValid)
  if (!bust) player.score = remainder
  const safeDarts = checkoutValid ? checkoutDarts : 3
  player.dartsThrown += safeDarts
  player.visits += 1
  player.totalScored += bust ? 0 : points
  player.highestVisit = Math.max(player.highestVisit, bust ? 0 : points)
  player.checkoutDarts = (player.checkoutDarts ?? player.checkoutAttempts ?? 0) + visitCheckoutDarts
  if (checkoutValid) {
    player.successfulCheckouts = (player.successfulCheckouts ?? player.checkouts ?? 0) + 1
    player.bestCheckout = Math.max(player.bestCheckout, points)
  }
  const visit = { player: match.active, points, darts: safeDarts, before, rest: player.score, bust, checkout: checkoutValid, checkoutDarts: visitCheckoutDarts }
  const visits = [...match.visits, visit]
  const legVisits = [...(match.legVisits ?? []), visit]

  if (checkoutValid) {
    player.legs += 1
    const legResults = [...(match.legResults ?? []), createLegResult(match, players, legVisits, match.active)]
    if (player.legs >= (match.firstTo ?? 3)) return { ...match, players, visits, legVisits, legResults, currentLegCheckoutDarts, history, winner: match.active }
    const startingPlayer = match.startingPlayer === 0 ? 1 : 0
    players.forEach((item) => { item.score = match.startScore })
    return { ...match, players, visits, legVisits: [], legResults, currentLegCheckoutDarts: [0, 0], history, active: startingPlayer, startingPlayer }
  }
  return { ...match, players, visits, legVisits, currentLegCheckoutDarts, history, active: match.active === 0 ? 1 : 0 }
}

export function undoPlayerRound(match) {
  if (!match.history.length) return match
  let index = match.history.length - 1
  while (index > 0 && match.history[index].active !== 0) index -= 1
  const restored = match.history[index]
  return { ...restored, history: match.history.slice(0, index) }
}

export const CHECKOUT_FINISH_VALUES = Object.freeze(Array.from({ length: 20 }, (_, index) => (index + 1) * 2).concat(50))
export const DARTBOARD_HIT_VALUES = Object.freeze([...new Set([
  0,
  ...Array.from({ length: 20 }, (_, index) => index + 1),
  ...Array.from({ length: 20 }, (_, index) => (index + 1) * 2),
  ...Array.from({ length: 20 }, (_, index) => (index + 1) * 3),
  25,
  50,
])])

export function findCheckoutRoute(score, dartsUsed) {
  const target = Number(score)
  if (!Number.isInteger(target) || target < 2 || target > 170 || ![1, 2, 3].includes(dartsUsed)) return null

  for (const finish of CHECKOUT_FINISH_VALUES) {
    if (dartsUsed === 1 && finish === target) return [finish]
    if (dartsUsed >= 2) {
      for (const first of DARTBOARD_HIT_VALUES) {
        if (dartsUsed === 2 && first + finish === target) return [first, finish]
        if (dartsUsed === 3) {
          for (const second of DARTBOARD_HIT_VALUES) {
            if (first + second + finish === target) return [first, second, finish]
          }
        }
      }
    }
  }
  return null
}

export function checkoutDartOptions(score) {
  return [1, 2, 3].filter((dartsUsed) => findCheckoutRoute(score, dartsUsed) !== null)
}

export function canCheckout(score) {
  return checkoutDartOptions(score).length > 0
}

export function shouldRequestCheckoutConfirmation(remainingBefore, enteredScore) {
  return Number.isInteger(remainingBefore)
    && Number.isInteger(enteredScore)
    && remainingBefore - enteredScore === 0
    && checkoutDartOptions(remainingBefore).length > 0
}

export function getMinimumCheckoutDarts(score) {
  return checkoutDartOptions(score)[0] ?? null
}

export function checkoutAttemptsForFinish(score, dartsUsed) {
  const minimumDarts = getMinimumCheckoutDarts(score)
  if (minimumDarts == null || !Number.isInteger(dartsUsed) || dartsUsed < minimumDarts || dartsUsed > 3) return 0
  return Math.max(1, dartsUsed - (minimumDarts - 1))
}

export function getAvailableCheckoutDartCounts(score) {
  const minimum = getMinimumCheckoutDarts(score)
  return minimum == null ? [] : Array.from({ length: 4 - minimum }, (_, index) => minimum + index)
}

export function canCheckoutWithDarts(score, dartCount) {
  return getAvailableCheckoutDartCounts(score).includes(dartCount)
}

// The advertised average includes the finish, not just scoring visits.
const AI_SCORING_VALUES = [...new Set(DARTBOARD_HIT_VALUES.flatMap(first =>
  DARTBOARD_HIT_VALUES.flatMap(second => DARTBOARD_HIT_VALUES.map(third => first + second + third))))].sort((a,b)=>a-b)

export function createAiVisit(match, random = Math.random) {
  const score = match.players[1].score
  const center = Math.max(1, Math.min(180, match.targetAverage))
  const visits = (match.legVisits ?? []).filter(visit => visit.player === 1)
  const darts = visits.reduce((total, visit) => total + visit.darts, 0)
  // The opening visit establishes a small, stable leg-to-leg variation. It does
  // not depend on the human's score, and survives reload and undo via history.
  const opening = visits[0]
  const variation = opening ? Math.max(-.06, Math.min(.06, (opening.points-center)/center*.15)) : 0
  const legAverage = center * (1 + variation)
  const plannedDarts = Math.max(3, Math.round(match.startScore * 3 / legAverage))
  const left = plannedDarts - darts
  const options = getAvailableCheckoutDartCounts(score)
  if (left <= 3 && options.length) {
    const dartsUsed = options.reduce((best,count) => Math.abs(count-left)<Math.abs(best-left)?count:best,options[0])
    return { points: score, validCheckout: true, dartsUsed }
  }
  // Correct cumulative scoring gently, leaving room for natural visit variation.
  const scored = match.startScore - score
  const spread = 12 + center * .15
  const desired = legAverage * (darts+3)/3 - scored + (random()+random()-1)*spread
  let candidates = AI_SCORING_VALUES.filter(points => points <= 180 && score-points >= 2)
  // Set up a legal finish with the number of darts remaining in the final visit.
  if (left <= 6) {
    const finalDarts = Math.max(1, Math.min(3, left-3))
    const setups = candidates.filter(points => canCheckoutWithDarts(score-points,finalDarts))
    if (setups.length) candidates = setups
  }
  const points = candidates.reduce((best,value) => Math.abs(value-desired)<Math.abs(best-desired)?value:best,0)
  return { points, validCheckout: false, dartsUsed: 3 }
}

export function playerMatchStats(player) {
  const successfulCheckouts = player.successfulCheckouts ?? player.checkouts ?? 0
  const checkoutDarts = player.checkoutDarts ?? player.checkoutAttempts ?? 0
  const checkout = calculateCheckoutRate(successfulCheckouts, checkoutDarts)
  return {
    average: player.dartsThrown ? (player.totalScored / player.dartsThrown) * 3 : 0,
    darts: player.dartsThrown,
    visits: player.visits,
    highestVisit: player.highestVisit,
    bestCheckout: player.bestCheckout || null,
    checkoutDarts,
    checkoutDartsReliable: true,
    successfulCheckouts,
    checkoutRate: checkout?.percentage ?? null,
  }
}

export function currentLegStats(match, playerIndex) {
  const visits = (match?.legVisits ?? []).filter((visit) => visit.player === playerIndex)
  const darts = visits.reduce((total, visit) => total + visit.darts, 0)
  const points = visits.reduce((total, visit) => total + (visit.bust ? 0 : visit.points), 0)
  return { points, darts, average: darts ? (points / darts) * 3 : null }
}

function createLegResult(match, players, visits, winner) {
  const humanVisits = visits.filter((visit) => visit.player === 0)
  const darts = humanVisits.reduce((total, visit) => total + visit.darts, 0)
  const scored = humanVisits.reduce((total, visit) => total + (visit.bust ? 0 : visit.points), 0)
  const checkoutDarts = humanVisits.reduce((total, visit) => total + (visit.checkoutDarts ?? visit.doubleAttempts ?? 0), 0)
  const successfulCheckouts = winner === 0 ? 1 : 0
  return {
    number: (match.legResults?.length ?? 0) + 1,
    winner,
    average: darts ? (scored / darts) * 3 : 0,
    checkoutDarts,
    checkoutDartsReliable: true,
    successfulCheckouts,
    darts: winner === 0 ? darts : null,
    remaining: winner === 1 ? players[0].score : null,
  }
}

export function rivalMatchResult(match) {
  const human = match.players[0]
  const opponent = match.players[1]
  const stats = playerMatchStats(human)
  const legs = Array.isArray(match.legResults) ? match.legResults.map((leg) => ({ ...leg })) : null
  const totals = legs ? aggregateCheckoutStats(legs) : {
    successfulCheckouts: stats.successfulCheckouts,
    checkoutDarts: stats.checkoutDarts,
  }
  const checkout = calculateCheckoutRate(totals.successfulCheckouts, totals.checkoutDarts)
  const checkoutDartsReliable = Array.isArray(legs) && legs.length > 0 && legs.every((leg) => leg.checkoutDartsReliable === true)
  return {
    won: match.winner === 0,
    playerLegs: human.legs,
    opponentLegs: opponent.legs,
    average: stats.average,
    checkoutDarts: totals.checkoutDarts,
    checkoutDartsReliable,
    successfulCheckouts: totals.successfulCheckouts,
    checkoutRate: checkout?.percentage ?? null,
    darts: stats.darts,
    visits: stats.visits,
    highestVisit: stats.highestVisit,
    bestCheckout: stats.bestCheckout,
    legs,
  }
}

export function isValidCheckoutAttempt(score, dartsUsed) {
  return checkoutDartOptions(score).includes(dartsUsed)
}
