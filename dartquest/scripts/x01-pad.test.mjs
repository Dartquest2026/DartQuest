import test from 'node:test'
import assert from 'node:assert/strict'
import {scoreFromRest} from '../src/features/standardGames/scoreFromRest.js'
import {matchFeed,liveStats} from '../src/features/standardGames/liveStats.js'

test('rest supports 3 digit target, legal checkout and no score',()=>{
 assert.equal(scoreFromRest(501,'441',[]).points,60)
 assert.equal(scoreFromRest(92,'32',[2,3]).points,60)
 assert.equal(scoreFromRest(32,'0',[1,2,3]).points,32)
 assert.equal(scoreFromRest(32,'32',[1]).points,0)
 for(const x of ['1','502','32','322',''])assert.ok(scoreFromRest(501,x,[]).error)
 assert.ok(scoreFromRest(169,'0',[]).error)
})
test('stream totals separate score ranges and compute best winning leg only',()=>{
 const v=(points,rest,darts=3,player=0)=>({player,points,rest,darts})
 const first=[v(180,321),v(100,401,3,1),v(140,181),v(121,60),v(60,0,2)]
 const current=[v(180,501,3,1),v(60,441)]
 const r=matchFeed([{visits:first}],current,0)
 assert.deepEqual(r,{tons:1,big:1,max:1,best:11,out:60,matchAvg:120.21,legAvg:60})
 assert.equal(liveStats([...first,{...v(180,501),bust:true}],0).max,1)
 assert.equal(matchFeed([{visits:first}],[],0).legAvg,null)
 assert.equal(matchFeed([{visits:first}],[],1).best,0)
})
