import assert from 'node:assert/strict'
import {createX01Match,createDart,throwX01Dart,nextLeg,seriesResult} from '../src/features/standardGames/x01Engine.js'
for (const startScore of [101,170,201,301,501]) {
  const match = createX01Match({names:['A'],startScore})
  assert.equal(match.players[0].score,startScore)
}
let match = {...createX01Match({names:['A','B'], startScore:101}), legs:[0,0], sets:[0,0]}
for(let leg=0; leg<4; leg++){
  assert.equal(match.currentPlayerIndex,leg%2)
  if(leg%2) for(let d=0;d<3;d++) match=throwX01Dart(match,createDart('miss'))
  for(const dart of [createDart(20,3),createDart(1),createDart(20,2)]) match=throwX01Dart(match,dart)
  const result=seriesResult(match,2,2)
  assert.equal(result.finished,leg===3)
  assert.equal(result.sets[0],Math.floor((leg+1)/2))
  assert.equal(seriesResult(match,2,0).finished,leg%2===1)
  match=nextLeg(match,result)
}

let duel = { ...createX01Match({ names: ['A', 'B'] }), legs: [0, 0], sets: [0, 0] }
for (let leg = 0; leg < 5; leg++) {
  assert.deepEqual(duel.players.map(player => player.score), [501, 501])
  for (const visit of [[60,60,60], [60,60,60], [60,57,24]]) {
    for (const points of visit) {
      duel = throwX01Dart(duel, points === 24 ? createDart(12,2) : createDart(points / 3,3))
    }
    if (duel.winnerIndex == null) {
      for (let i = 0; i < 3; i++) duel = throwX01Dart(duel,createDart('miss'))
    }
  }
  const result = seriesResult(duel,3,0)
  assert.equal(result.finished, leg === 4)
  if (result.finished) assert.deepEqual(result.legs,[3,2])
  else duel = nextLeg(duel,result)
}
