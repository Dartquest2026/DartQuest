import { createDart, throwX01Dart, undoX01 } from './x01Engine.js'

// Calibrated against complete 501 legs including misses and double-out.
export const levels = [
  [30, .20, .10], [35, .28, .12], [40, .35, .14],
  [45, .42, .16], [50, .475, .185], [55, .525, .21],
  [60, .57, .24], [65, .615, .27], [70, .66, .30],
  [75, .70, .33], [80, .735, .365], [85, .77, .40],
  [90, .80, .44], [95, .835, .48], [100, .865, .52],
  [105, .895, .56],
].map(([average, accuracy, checkout]) => ({ average, accuracy, checkout }))

function computerDart(score, level, random = Math.random) {
  const bull = score === 50
  if (bull || (score <= 40 && score % 2 === 0)) {
    const target = bull ? 'bull' : score / 2
    if (random() < level.checkout * (bull ? .5 : 1)) return createDart(target, 2)
    return random() < .35 ? createDart(target) : createDart('miss')
  }
  if (score <= 60) {
    const target = score > 40 ? score - 40 : score > 32 ? score - 32 : 1
    return random() < .55 + level.accuracy / 2 ? createDart(target) : createDart('miss')
  }
  const target = score === 61 ? 19 : 20
  if (random() < level.accuracy) {
    return createDart(target, random() < level.accuracy * .65 ? 3 : 1)
  }
  return random() < .2 ? createDart('miss') : createDart(1 + Math.floor(random() * 20))
}

const throws = [createDart('miss'), createDart('bull'), createDart('bull', 2)]
for (let segment = 1; segment <= 20; segment++) {
  for (const multiplier of [1, 2, 3]) throws.push(createDart(segment, multiplier))
}

// Minimum legal double-out distance. Spare darts can always be misses.
const minimum = [0, Infinity]
for (let score = 2; score <= 501; score++) {
  minimum[score] = Math.min(...throws.map(dart => {
    if (dart.points === score && dart.multiplier === 2) return 1
    return dart.points && dart.points < score ? 1 + minimum[score - dart.points] : Infinity
  }))
}

export function planDarts(points, average, random = Math.random) {
  const ideal = 3 * points / average
  const shortest = Math.ceil(ideal / 1.1 - 1e-9)
  const longest = Math.floor(ideal / .9 + 1e-9)
  const varied = Math.round(ideal * (.92 + .16 * random()))
  // Very short legs may have no whole dart count inside the target band.
  if (shortest > longest) {
    return Math.abs(3 * points / shortest - average) < Math.abs(3 * points / longest - average)
      ? shortest : longest
  }
  return Math.max(shortest, Math.min(longest, varied))
}

export function pacedDart(score, remaining, level, random = Math.random) {
  function valid(dart) {
    const rest = score - dart.points
    return remaining === 1 ? rest === 0 && dart.multiplier === 2
      : rest >= 2 && minimum[rest] < remaining
  }
  // Prefer normal throws, adjusting the pace if scoring falls behind or runs ahead.
  const pace = (score - 32) / Math.max(1, remaining - 2)
  for (let attempt = 0; attempt < 8; attempt++) {
    const dart = computerDart(score, level, random)
    if (!valid(dart)) continue
    if (remaining > 3 && dart.points > 2 * pace + 18 && random() < .8) continue
    if (remaining > 3 && pace > level.average / 3 + 5 && dart.points < pace / 2 && random() < .8) continue
    return dart
  }
  const options = throws.filter(valid)
  return options[Math.floor(random() * options.length)]
}

export function playComputer(match, level, random = Math.random) {
  const player = match.players[1]
  const target = match.computerTarget ?? planDarts(match.startScore, level.average, random)
  const dart = pacedDart(player.score, target - player.dartsThrown, level, random)
  const next = throwX01Dart(match, dart)
  return { ...next, computerTarget: target, notice: 'Bot · ' + dart.label + ' · ' + next.notice }
}

export function undoHumanDart(match) {
  const index = match.history.findLastIndex(state => state.currentPlayerIndex === 0)
  return index < 0 ? match : undoX01({ ...match, history: match.history.slice(0, index + 1) })
}
