import assert from 'node:assert/strict'
import { visitRoute, recordVisit } from '../src/features/standardGames/visit.js'
import { createX01Match, undoX01 } from '../src/features/standardGames/x01Engine.js'
import { levels, playComputer, undoHumanDart } from '../src/features/standardGames/computer.js'
const game = createX01Match({names:['A','B'], startScore:101})
assert.equal(visitRoute(179,501), null)
const next = recordVisit(game,visitRoute(60,101))
assert.equal(next.players[0].score,41)
assert.equal(next.players[0].dartsThrown,3)
assert.equal(next.currentPlayerIndex,1)
assert.equal(undoX01(next).players[0].score,101)
let pc=next
while(pc.currentPlayerIndex===1 && pc.winnerIndex==null) pc=playComputer(pc,levels[0])
assert.equal(undoHumanDart(pc).players[0].score,101)
for(const points of [100,101,120]) assert.equal(recordVisit(game,visitRoute(points,101),true).players[0].score,101)
for (const [score,count] of [[40,1],[101,2],[170,3]]) {
  const match=createX01Match({names:['A'],startScore:score})
  const won=recordVisit(match,visitRoute(score,score,count,true))
  assert.equal(won.winnerIndex,0)
  assert.equal(won.players[0].dartsThrown,count)
}
