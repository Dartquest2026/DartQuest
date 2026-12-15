import test from 'node:test'
import assert from 'node:assert/strict'
import {matchStats,completedLeg} from '../src/features/standardGames/matchStats.js'
import {createX01Match,createDart,throwX01Dart} from '../src/features/standardGames/x01Engine.js'
import {recordVisit} from '../src/features/standardGames/visit.js'

test('mixed visit and dart input including bust and two dart finish',()=>{
 const game=createX01Match({names:['A','B'],startScore:101})
 const next=recordVisit(game,[createDart(20,3),createDart(20,3)],true)
 const end=throwX01Dart(throwX01Dart(next,createDart(17,3)),createDart('bull',2))
 const leg=completedLeg(end)
 const [a,b]=matchStats(['A','B'],[leg],101)
 assert.equal(a.detail[0].rest,101)
 assert.equal(a.avgs[0],'0,0')
 assert.equal(b.detail[0].checkout,101)
 assert.equal(b.detail[0].darts,2)
 assert.equal(b.detail[0].isBreak,true)
 assert.equal(b.avgs[0],'151,5')
})
test('weighted across legs and exclusive score ranges',()=>{
 const legs=[[180,140,100,81],[60,41]].map(points=>({starter:0,winner:0,visits:points.map((points,i,a)=>({points,player:0,darts:i===a.length-1?2:3}))}))
 const [r]=matchStats(['A'],legs,501)
 assert.deepEqual(r.scores,[1,1,1,1,1])
 assert.equal(r.avgs[0],'112,9')
 assert.equal(r.avgs[1],'111,6')
 assert.equal(r.wins,2)
})
