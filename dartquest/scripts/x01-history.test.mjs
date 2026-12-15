import test from 'node:test'
import assert from 'node:assert/strict'
import {localReport,onlineReport,timeline} from '../src/features/statistics/historyModel.js'
import {createX01Match,createDart,seriesResult} from '../src/features/standardGames/x01Engine.js'
import {recordVisit} from '../src/features/standardGames/visit.js'

test('local report keeps a finished leg across a rematch, ordered by finish',()=>{
 const first={...createX01Match({names:['A','B'],startScore:101}),legs:[0,0],sets:[0,0]}
 const end={...recordVisit(first,[createDart(17,3),createDart('bull',2)],false),ended:2000}
 const report=localReport(end,[],1000,seriesResult(end,1,0),0)
 assert.deepEqual(report.score,[1,0])
 assert.equal(report.legs[0].visits[0].darts,2)
 const next={...report,id:'2',ended:3000}
 assert.deepEqual(timeline([report,next,{...report}],'Alle'),[next,report])
})
test('online sets, earlier legs and partial reports stay separate from local games',()=>{
 const duel={id:'1',names:['A','B'],turn_no:2,sets_needed:2,sets:[0,2],starter:1,previous_legs:[{}],leg_log:[{player:1,rest:0}],changed:100}
 const game=onlineReport(duel)
 assert.deepEqual(game.sets,[0,2])
 assert.equal(game.legs.length,2)
 assert.equal(game.partial,true)
 const local={...game,source:'Lokal'}
 assert.equal(timeline([local,game],'Alle').length,2)
 assert.deepEqual(timeline([local,game],'Online'),[game])
 assert.deepEqual(timeline([local,game],'Lokal'),[local])
})
