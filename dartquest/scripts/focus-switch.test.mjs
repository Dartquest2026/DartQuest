import {FOCUS_CHECKOUT_ROUTES} from '../src/features/training/focusCheckoutRoutes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createFocusTask,focusFieldPoints,focusStats,enterFocusResult,normalizeFocusRun,focusPositionStats} from '../src/features/training/focusSwitchRules.js'
import {undoVisit,toggleTrainingPause,visitStatistics} from '../src/features/training/trainingVisits.js'
const run=(size=2)=>({id:'focus',game:'focus-switch',focusSize:size,focusTask:createFocusTask(size),focusAttempts:[],visits:[],visitVersion:1,phase:'playing',endAt:900000,entries:[]})
test('focus tasks are varied, mathematically correct with simple build-ups and double finishes',()=>{for(const size of [2,3]){let previous;const seen=new Set();for(let i=0;i<5000;i++){const task=createFocusTask(size,previous);assert.equal(task.fields.length,size);if(task.kind==='checkout')assert.ok(task.rest>=41&&task.rest<=170);assert.ok(task.fields.every(field=>!/^T[1-9]$/.test(field)));assert.equal(task.kind,'checkout');assert.match(task.fields.at(-1),/^D([1-9]|1[0-9]|20|B)$/);if(task.difficulty==='easy'){assert.ok(task.fields.slice(0,-1).every(f=>/^S[0-9]+$/.test(f)));assert.notEqual(previous?.difficulty,'easy')}assert.equal(task.rest,task.fields.reduce((sum,label)=>sum+focusFieldPoints(label),0));if(previous)assert.notDeepEqual(task.fields,previous.fields);seen.add(task.fields.join('|'));previous=task}assert.ok(seen.size>30)}})
test('identical random draws still avoid a direct repeat',()=>{const first=createFocusTask(2,null,()=>0);assert.notDeepEqual(createFocusTask(2,first,()=>0).fields,first.fields)})
test('each result counts as one task, records partial progress without a five-second input lock',()=>{let r=run(3);for(let hits=0;hits<=3;hits++)r=enterFocusResult(r,hits,hits*5000);assert.deepEqual(focusStats(r),{size:3,total:4,counts:[1,1,1,1],complete:1,accuracy:25});assert.equal(visitStatistics(r).total,4);assert.equal(r.visitBlockedUntil,null);const previousTask=r.focusAttempts.at(-1).fields;r=undoVisit(r,16000);assert.deepEqual(r.focusTask.fields,previousTask);assert.equal(r.focusAttempts.length,3);assert.equal(r.visits.length,3)})
test('pause freezes input, final entry allows exactly one more task, undo permits correction',()=>{let r=run();r=toggleTrainingPause(r,1000);assert.equal(enterFocusResult(r,2,2000),r);r=toggleTrainingPause(r,6000);assert.equal(r.endAt,905000);r=enterFocusResult(r,1,905000);assert.equal(r.phase,'final-entry');assert.equal(r.focusAttempts.length,1);assert.equal(enterFocusResult(r,2,910001),r);r=undoVisit(r,910002);r=enterFocusResult(r,2,910003);assert.equal(focusStats(r).complete,1);assert.equal(r.visits.length,1)})

test('successive focus tasks can be entered immediately and old active random tasks are refreshed',()=>{let r=run();r=enterFocusResult(r,1,100);r=enterFocusResult(r,2,101);assert.equal(r.focusAttempts.length,2);assert.equal(visitStatistics(r).total,2);assert.equal(r.visitBlockedUntil,null);const old={...run(),focusTask:{fields:['T1','D4'],rest:11},visitBlockedUntil:99999};const restored=normalizeFocusRun(old);assert.ok(restored.focusTask.rest>=41);assert.equal(restored.visitBlockedUntil,null);assert.deepEqual(restored.focusAttempts,old.focusAttempts)})

test('simple build-ups appear about once in five, survive resume, and can be undone across task types',()=>{let seed=123456;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};let previous=null,singles=0;for(let i=0;i<10000;i++){const next=createFocusTask(3,previous,random);if(next.difficulty==='easy')singles++;previous=next}assert.ok(singles>1800&&singles<2200);let r={...run(3),focusTask:createFocusTask(3,null,()=>0)};const task=r.focusTask;assert.equal(task.difficulty,'easy');r=normalizeFocusRun(r);assert.deepEqual(r.focusTask,task);r=enterFocusResult(r,3,1,()=>0);assert.equal(r.focusTask.kind,'checkout');assert.equal(r.focusAttempts[0].difficulty,'easy');assert.equal(focusStats(r).complete,1);r=undoVisit(r,2);assert.deepEqual(r.focusTask,task);assert.equal(r.focusAttempts.length,0)})

test('exact target masks distinguish second-only hits and two of three targets, preserving undo',()=>{let r=run(3);r=enterFocusResult(r,[false,true,true],100);assert.equal(r.focusAttempts[0].hits,2);assert.deepEqual(r.focusAttempts[0].targetHits,[false,true,true]);const stats=focusPositionStats(r);assert.deepEqual(stats.positions,[{hits:0,total:1},{hits:1,total:1},{hits:1,total:1}]);assert.equal(stats.unknown,0);r=undoVisit(r,200);assert.equal(r.focusAttempts.length,0);assert.equal(enterFocusResult(r,[true],200),r);assert.equal(enterFocusResult(r,[true,1,false],200),r)})
test('ambiguous historic partial hits are excluded from position rates, and 99 uses T19 first',()=>{const stats=focusPositionStats({focusSize:2,focusAttempts:[{fields:['S11','S14'],hits:1},{fields:['S11','S14'],hits:2},{fields:['S11','S14'],hits:0}]});assert.ok(FOCUS_CHECKOUT_ROUTES.filter(task=>task.rest===99).every(task=>task.fields[0]==='T19'));assert.ok(FOCUS_CHECKOUT_ROUTES.some(task=>task.rest===99&&task.fields.join(',')==='T19,S10,D16'));assert.equal(stats.unknown,1);assert.deepEqual(stats.positions,[{hits:1,total:2},{hits:1,total:2}])})

test('requested bull, single recovery, repeated triples and Shanghai routes have correct double-out totals',()=>{
 const examples=[
  [65,['SB','D20']],
  [68,['S3','SB','D20']],
  [68,['SB','S3','D20']],
  [80,['S20','S20','D20']],
  [144,['T18','T18','D18']],
  [120,['S20','T20','D20']],
  [120,['T20','S20','D20']],
 ]
 for(const [rest,fields] of examples)assert.ok(FOCUS_CHECKOUT_ROUTES.some(route=>route.rest===rest&&route.fields.join('|')===fields.join('|')),fields.join(' → '))
 const seen=new Set()
 for(const route of FOCUS_CHECKOUT_ROUTES){
  assert.equal(route.rest,route.fields.reduce((sum,field)=>sum+focusFieldPoints(field),0))
  assert.match(route.fields.at(-1),/^D([1-9]|1[0-9]|20|B)$/)
  assert.ok(!route.fields.includes('T1'))
  assert.ok(route.rest>=41&&route.rest<=170)
  const key=route.fields.join('|')
  assert.ok(!seen.has(key))
  seen.add(key)
 }
})
