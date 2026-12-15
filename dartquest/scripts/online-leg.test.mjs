import test from 'node:test'
import assert from 'node:assert/strict'
import {legStats} from '../src/features/standardGames/onlineStats.js'

test('missing history never fabricates an average',()=>{
  assert.equal(legStats({leg_log:null},0).avg,'–')
})
test('leg average counts busts, isolates players and stops First 9 after three visits',()=>{
  const visit=(points,darts=3,player=0)=>({points,darts,player})
  const g={leg_log:[visit(100),visit(180,3,1),visit(0),visit(50),visit(40,2)]}
  const p=legStats(g,0)
  assert.equal(p.darts,11)
  assert.equal(p.avg,'51.82')
  assert.equal(p.first,'50.00')
  assert.equal(legStats(g,1).avg,'180.00')
})
