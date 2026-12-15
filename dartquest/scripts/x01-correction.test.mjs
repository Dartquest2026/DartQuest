import test from 'node:test'
import assert from 'node:assert/strict'
import {correctLocal,correctRival} from '../src/features/standardGames/correction.js'
import {createX01Match,undoX01} from '../src/features/standardGames/x01Engine.js'
import {recordVisit,visitRoute} from '../src/features/standardGames/visit.js'
import {completedLeg} from '../src/features/standardGames/matchStats.js'
import {createRivalMatch,applyVisit} from '../src/features/campaignModes/rivalEngine.js'

test('Local correction preserves turn, following rests, averages and undo',()=>{
  let m=createX01Match({names:['A','B']})
  for(const v of [100,60,85])m=recordVisit(m,visitRoute(v,501))
  const log=completedLeg(m).visits
  const fixed=correctLocal(m,log,0,60)
  assert.deepEqual(completedLeg(fixed).visits.map(v=>v.rest),[441,441,356])
  assert.equal(fixed.players[0].highestVisit,85)
  assert.equal(fixed.players[0].totalScored,145)
  assert.equal(fixed.currentPlayerIndex,1)
  assert.equal(undoX01(fixed).visitStartScore,441)
  assert.throws(()=>correctLocal(m,log,0,179))
})
test('Rival correction keeps computer scores and rejects retroactive finishes',()=>{
  let m=createRivalMatch('A',1,301)
  for(const v of [100,60,140,100])m=applyVisit(m,v)
  assert.throws(()=>correctRival(m,0,160))
  const fixed=correctRival(m,0,60)
  assert.deepEqual(fixed.players.map(p=>p.score),[101,141])
  assert.equal(fixed.visits.length,4)
  assert.equal(fixed.history[2].players[0].score,241)
})
