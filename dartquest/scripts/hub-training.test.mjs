import assert from 'node:assert/strict'
import test from 'node:test'
import { CUSTOM_GAMES } from '../src/features/training/customTrainingRules.js'
import { customHubGame, standardHubGame } from '../src/features/training/hubTraining.js'
import { create201State, record201Visit } from '../src/features/training/trainingGames/game201.js'
import { createBullFinisherState, recordBullFinisherVisit } from '../src/features/training/trainingGames/bullFinisher.js'
import { createRandomCheckoutState } from '../src/features/training/trainingGames/randomCheckout.js'

const cases = {
  'bulls-warm-up': [{ singleBull: 2, doubleBull: 1 }, '100 Punkte'],
  't20-combo': [{ entries: [{points: 121, count: 2}] }, '121 Punkte'],
  'triple-20-19-18-combo': [{entries: [{points:171,count:1},{points:342,count:2}]}, 'Punkte 513 · Zuletzt 342 · Erfolge 3 · Combo 2'],
  'favorite-double': [{entries:[{points:96,count:3}],favoriteDouble:16}, 'Treffer 3 · Combo 3 · Ziel D16'],
  'double-route': [{routeThrows:[{hit:true},{hit:false}]}, 'Punkte 1 · Würfe 2 · Fehlwürfe 1'],
  'around-the-clock': [{misses:4,completed:true,includeBull:true}, 'Fehlwürfe 4 · Ziele 21 · Darts 25'],
  'focus-switch': [{focusSize:2,focusAttempts:[{hits:2},{hits:1}]}, 'Combos 1 · Treffer 3 · Fehlwürfe 1 · Aufnahmen 2'],
}
for (const {id,title} of CUSTOM_GAMES) test(title,()=>{
  const [values,expected]=cases[id]
  const game=customHubGame({game:id,phase:'playing',...values},title,61)
  assert.ok(game.progress.includes(expected),game.progress)
  assert.equal(game.seconds,61)
  assert.ok(Buffer.byteLength(JSON.stringify(game))<700)
})
test('miss and undo preserve confirmed results',()=>{
  const run={game:'triple-20-19-18-combo',entries:[{points:171,count:1}],visitVersion:1,visits:[{successful:1,failed:1}]}
  const before=customHubGame(run,'Triple',0)
  const after=customHubGame({...run,visits:[...run.visits,{successful:0,failed:1}]},'Triple',0)
  assert.deepEqual(after.metrics,{...before.metrics,Aufnahmen:3})
  assert.equal(customHubGame({...run,entries:[],visits:[]},'Triple',0).metrics.Punkte,0)
})
test('201',()=>assert.equal(standardHubGame({type:'201'},record201Visit(create201State(),{score:60})).metrics.Rest,141))
test('Bull Finisher',()=>assert.equal(standardHubGame({type:'bullFinisher'},recordBullFinisherVisit(createBullFinisherState(),'direct')).metrics.Punkte,'3/10'))
test('Random Checkout',()=>assert.equal(standardHubGame({type:'randomCheckout'},createRandomCheckoutState()).metrics.Erfolge,0))

test('focus positions, current misses and totals remain distinct',()=>{
  const fields=['S20','D20','T13']
  const run={game:'focus-switch',phase:'playing',focusSize:3,focusTask:{fields,misses:[2,0,1]},focusAttempts:[
    {fields,hits:1,targetHits:[false,false,true]},
    {fields,hits:1,targetHits:[false,true,false]},
  ]}
  const game=customHubGame(run,'Fokuswechsel',705)
  assert.deepEqual(game.slots,[[2,0,2],[0,1,2],[1,1,2]])
  assert.deepEqual(game.metrics,{Combos:0,Treffer:2,Fehlwürfe:4,Aufnahmen:2})
  assert.ok(Buffer.byteLength(JSON.stringify({game,fields,runId:'x'.repeat(36),pairCode:'x'.repeat(36),attempt:2,paused:false}))<850)
})