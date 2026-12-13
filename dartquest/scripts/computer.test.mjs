import assert from 'node:assert/strict'
import { levels, planDarts, pacedDart, playComputer, undoHumanDart } from '../src/features/standardGames/computer.js'
import { createDart, createX01Match, throwX01Dart } from '../src/features/standardGames/x01Engine.js'

assert.deepEqual(levels.map(level => level.average), Array.from({length:16}, (_, i) => 30 + i * 5))
let seed = 123
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
for (const level of levels) {
  for (const startScore of [101,170,201,301,501]) {
    const averages = []
    for (let leg = 0; leg < 2000; leg++) {
      let score = startScore
      const darts = planDarts(score, level.average, random)
      for (let left = darts; left > 0; left--) {
        const dart = pacedDart(score, left, level, random)
        score -= dart.points
        if (left === 1) {
          assert.equal(dart.multiplier, 2)
          assert.equal(score, 0)
        } else assert.ok(score >= 2)
      }
      const average = 3 * startScore / darts
      averages.push(average)
      const ideal = 3 * startScore / level.average
      const nearestError = Math.min(...[Math.floor(ideal),Math.ceil(ideal)].map(n => Math.abs(3 * startScore / n - level.average)))
      assert.ok(Math.abs(average - level.average) <= Math.max(nearestError, level.average * .1) + 1e-8)
    }
    if (startScore === 501) {
      assert.ok(new Set(averages).size > 1)
      assert.ok(Math.abs(averages.reduce((a,b) => a+b, 0) / averages.length - level.average) < 2)
      if (level.average === 50) console.log('50er-PC', Math.min(...averages), Math.max(...averages))
    }
    let game = createX01Match({ names:['A','PC'], startScore })
    for(let i=0; i<3; i++) game=throwX01Dart(game,createDart('miss'))
    const restored=undoHumanDart(playComputer(game,level,random))
    assert.equal(restored.currentVisit.length,2)
    assert.equal(restored.players[1].dartsThrown,0)
    while(game.winnerIndex == null && game.history.length < 1000) {
      game = game.currentPlayerIndex ? playComputer(game, level, random) : throwX01Dart(game,createDart('miss'))
    }
    assert.equal(game.winnerIndex,1)
    assert.equal(game.currentVisit.at(-1).multiplier,2)
  }
}
