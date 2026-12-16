import test from 'node:test'
import assert from 'node:assert/strict'
import { parseScorer, scorerRoute } from '../src/features/scorer/scorer.js'
import { recordVisit } from '../src/features/standardGames/visit.js'
import { createX01Match } from '../src/features/standardGames/x01Engine.js'
const visit = { service:'DartQuest Scorer', version:1, mode:'live', complete:true, visitId:'a'.repeat(32),
  darts:[{segment:20,multiplier:3,points:60},{segment:0,multiplier:0,points:0},{segment:18,multiplier:2,points:36}] }
test('real segments, miss, checkout and premature bust', () => {
  const state = parseScorer(visit)
  const route = scorerRoute(state,501,3)
  assert.deepEqual(route.darts.map(d=>d.label),['T20','Miss','D18'])
  assert.equal(recordVisit(createX01Match({names:['A']}),route.darts,false).players[0].score,405)
  assert.equal(scorerRoute(state,96,3).bust,false)
  assert.equal(scorerRoute(state,60,3).bust,true)
  assert.equal(scorerRoute(state,60,3).darts.length,1)
})
test('no demo, incomplete visit, unknown or invalid dart', () => {
  for (const change of [{mode:'demo'}, {darts:[null]}, {darts:visit.darts.slice(0,1)}])
    assert.equal(scorerRoute(parseScorer({...visit,...change}),501,3), null)
  assert.throws(()=>parseScorer({...visit,darts:[{segment:25,multiplier:3,points:75}]}))
})

import { automaticRoute } from '../src/features/scorer/scorer.js'
import { trainingResult, targetAttempt } from '../src/features/scorer/scorerRules.js'
import { createDart } from '../src/features/standardGames/x01Engine.js'
import { createLevelAttempt } from '../src/features/campaign/utils/levelAttempt.js'
import { summary } from '../src/features/training/customTrainingRules.js'

const sb=createDart('bull'),db=createDart('bull',2),miss=createDart('miss'),triple=createDart(20,3)
const live=(darts,complete=false,visitId='a')=>({darts,complete,visitId,mode:'live'})
const run=game=>({game,phase:'playing',id:'run1',singleBull:0,doubleBull:0,visitVersion:1,visits:[],entries:[],endAt:Date.now()+60000})
test('Bulls: 25, correction to 50, zero visit, early pull and no duplicate',()=>{
  let session=trainingResult(run('bulls-warm-up'),live([sb]))
  assert.equal(summary(session).points,25)
  session=trainingResult(session,live([db]))
  assert.equal(summary(session).points,50)
  session=trainingResult(session,live([db,sb,miss]))
  session=trainingResult(session,live([db,sb,miss],true))
  assert.equal(summary(session).points,75)
  assert.equal(session.visits.length,1)
  session=trainingResult(session,live([miss],true,'b'))
  session=trainingResult(session,live([db],true,'c'))
  assert.equal(summary(session).points,125)
  assert.equal(session.visits.length,3)
  assert.equal(trainingResult({...session,pausedAt:1},live([db],true,'d')).doubleBull,2)
  assert.equal(trainingResult(session,{...live([db]),mode:'demo'}),session)
})
test('target training and combos use the actual segment',()=>{
  const apply=(game,darts,extra)=>trainingResult({...run(game),...extra},live(darts,true))
  assert.equal(summary(apply('t20-combo',[triple,miss,miss])).points,60)
  assert.equal(summary(apply('t20-combo',[miss,triple,miss])).points,0)
  assert.equal(summary(apply('triple-20-19-18-combo',[triple,createDart(19),createDart(18)])).points,97)
  assert.equal(summary(apply('favorite-double',[createDart(16,2),miss,miss])).points,32)
  assert.equal(summary(apply('double-route',[createDart(16,2),miss,createDart(4,2)],{route:[16,8,4]})).points,2)
  const round=apply('around-the-clock',[createDart(1),miss,createDart(2)])
  assert.equal(round.misses,1)
  assert.equal(round.scorerTarget,3)
  const focus=apply('focus-switch',[triple,db,miss],{focusSize:3,focusTask:{fields:['T20','DB','S1']},focusAttempts:[]})
  assert.deepEqual(focus.focusAttempts[0].targetHits,[true,true,false])
})
test('auto X01 waits for removal, excludes unknowns and stops at early checkout',()=>{
  assert.equal(automaticRoute(live([db]),50),null)
  assert.equal(automaticRoute(live([null],true),50),null)
  assert.equal(automaticRoute(live([db],true),50).darts.length,1)
  assert.equal(automaticRoute(live([triple],true),501).darts.length,3)
  assert.equal(automaticRoute(live([triple],true),60).bust,true)
  const game=createX01Match({names:['A','B']})
  const route=automaticRoute(live([triple,miss,db],true),501)
  const after=recordVisit(game,route.darts,route.bust)
  assert.deepEqual(after.players.map(p=>p.score),[391,501])
  assert.equal(after.currentPlayerIndex,1)
})
test('campaign respects order, misses and bull fields',()=>{
 const attempt=createLevelAttempt({targets:[{label:'T20'},{label:'DBULL'}],orderedTargets:true})
 const next=targetAttempt(attempt,[db,triple,db])
 assert.equal(next.hitHistory[0].miss,true)
 assert.equal(next.sequenceIndex,2)
})
