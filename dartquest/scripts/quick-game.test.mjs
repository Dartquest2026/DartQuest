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
