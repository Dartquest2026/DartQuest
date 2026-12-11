import {FOCUS_CHECKOUT_ROUTES} from '../src/features/training/focusCheckoutRoutes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createFocusTask,focusFieldPoints,focusStats,enterFocusResult,normalizeFocusRun,focusPositionStats,focusAdaptation} from '../src/features/training/focusSwitchRules.js'
import {undoVisit,toggleTrainingPause,visitStatistics} from '../src/features/training/trainingVisits.js'
import {createObsThrowDetector, createObsVisitDetector} from '../src/features/training/obsThrowDetection.js'
import {obsZoomTransform} from '../src/features/training/obsBoardZoom.js'
import {createObsImpactDetector} from '../src/features/training/obsImpactDetection.js'

test('microphone detects isolated impact sounds and suppresses repeated and sustained sounds', () => {
 const detect = createObsImpactDetector()
 const tap = new Float32Array(1024)
 tap.fill(0.35, 40, 52)
 assert.equal(detect(tap, 1000), true)
 assert.equal(detect(tap, 1300), false)
 assert.equal(detect(Float32Array.from(tap, (_, n) => 0.15 * Math.sin(n / 5)), 1600), false)
 assert.equal(detect(tap, 1900), true)
 assert.equal(detect(new Float32Array(1024), 2600), false)
 const thud = Float32Array.from(tap, (_, n) => 0.10 * Math.sin(n / 5))
 assert.equal(detect(thud, 2700), false)
 assert.equal(detect(new Float32Array(1024), 2740), true)
})

test('an impact helps recognize a faint dart, while a sound with an unchanged board is ignored', () => {
 const size = 160
 const empty = { size, pixels: new Uint8Array(size * size).fill(60) }
 const weak = { size, pixels: empty.pixels.slice() }
 for (let y = 55; y < 59; y++) weak.pixels.fill(95, y * size + 65, y * size + 94)
 const detector = createObsThrowDetector(empty)
 const repeat = (frame, impact) => Array.from({ length: 5 }, () => detector.sample(frame, false, impact)).filter(Boolean)

 assert.deepEqual(repeat(empty, true), [])
 assert.deepEqual(repeat(weak, false), [])
 assert.deepEqual(repeat(weak, true), ['throw'])
 assert.deepEqual(repeat(weak, true), [])
})

test('a dark dart on a black segment needs a persistent change after the impact', () => {
 const size = 240
 const empty = { size, pixels: new Uint8Array(size * size).fill(30) }
 const dart = { size, pixels: empty.pixels.slice() }
 const shadow = { size, pixels: empty.pixels.slice() }
 for (let y = 104; y < 107; y++) dart.pixels.fill(15, y * size + 96, y * size + 135)
 for (let y = 92; y < 132; y++) shadow.pixels.fill(14, y * size + 84, y * size + 154)
 const detector = createObsThrowDetector(empty)
 const events = (frame, sound) => Array.from({ length: 5 }, () => detector.sample(frame, false, sound)).filter(Boolean)

 assert.equal(detector.sample(dart, false, true), null)
 assert.deepEqual(events(empty, true), [])
 assert.deepEqual(events(shadow, true), [])
 assert.deepEqual(events(dart, false), [])
 assert.deepEqual(events(dart, true), ['throw'])
})

test('whole-board zoom preserves the scoring edge and offers a narrower full-sector view', () => {
 const profile = {width: 960, height: 720, baseWidth: 1920, baseHeight: 1080,
  sampleWidth: 960, sampleHeight: 720, transform: [1, 0, 220, 0, 1, 100, 0, 0, 1]}
 for (const field of ['T20', 'DB', 'D16']) {
  const whole = obsZoomTransform(profile, field)
  const sector = obsZoomTransform(profile, field, 'sector')
  assert.ok(whole.cropLeft <= 256 && profile.width - whole.cropRight >= 696)
  assert.ok(whole.cropTop <= 136 && profile.height - whole.cropBottom >= 576)
  assert.ok(sector.scaleX > whole.scaleX)
  assert.equal(whole.scaleX, whole.scaleY)
 }
})

test('OBS camera counts stable additions once and waits for an empty board between visits', () => {
 const size = 160
 const empty = { size, pixels: new Uint8Array(size * size) }
 const detector = createObsThrowDetector(empty)
 const dart = { size, pixels: empty.pixels.slice() }
 for (let y = 55; y < 59; y++) dart.pixels.fill(200, y * size + 65, y * size + 94)
 const repeat = (frame, clearing = false) => Array.from({ length: 5 }, () => {
  const event = detector.sample(frame, clearing)
  if (event === 'clear') clearing = false
  return event
 }).filter(Boolean)

 assert.equal(detector.sample(dart, false), null)
 assert.deepEqual(repeat(empty), [])
 assert.deepEqual(repeat(dart), ['throw'])
 assert.deepEqual(repeat(dart), [])
 assert.deepEqual(repeat(dart, true), [])
 assert.deepEqual(repeat(empty), [])
 assert.deepEqual(repeat(empty, true), ['clear'])
 assert.deepEqual(repeat(dart), ['throw'])
})

test('OBS rearms for a second visit after the darts are removed under changed lighting', () => {
 const size = 160
 const board = brightness => ({ size, pixels: new Uint8Array(size * size).fill(brightness) })
 const empty = board(65)
 const darker = board(18)
 const addDart = (frame, x, y) => {
  const pixels = frame.pixels.slice()
  for (let row = y; row < y + 3; row++) pixels.fill(200, row * size + x, row * size + x + 24)
  return { size, pixels }
 }
 const visit = createObsVisitDetector()
 const events = (frame, attempt, finished = false) => Array.from({ length: 5 }, () =>
  visit.sample(frame, { attempt, finished }).event).filter(Boolean)

 assert.deepEqual(events(empty, 0), [])
 const first = addDart(empty, 65, 50)
 const second = addDart(first, 65, 75)
 const third = addDart(second, 65, 100)
 for (const frame of [first, second, third]) assert.deepEqual(events(frame, 0), ['throw'])
 assert.deepEqual(events(third, 1), [])
 assert.deepEqual(events(darker, 1), ['clear'])
 assert.deepEqual(events(addDart(darker, 70, 50), 1), ['throw'])
})
const run=(size=2)=>({id:'focus',game:'focus-switch',focusSize:size,focusTask:createFocusTask(size),focusAttempts:[],visits:[],visitVersion:1,phase:'playing',endAt:900000,entries:[]})
test('focus tasks are varied, mathematically correct with simple build-ups and double finishes',()=>{for(const size of [2,3]){let previous;const seen=new Set();for(let i=0;i<5000;i++){const task=createFocusTask(size,previous);assert.equal(task.fields.length,size);if(task.kind==='checkout')assert.ok(task.rest>=41&&task.rest<=170);assert.ok(task.fields.every(field=>!/^T[1-9]$/.test(field)));assert.equal(task.kind,'checkout');assert.match(task.fields.at(-1),/^D([1-9]|1[0-9]|20|B)$/);if(task.difficulty==='easy'){assert.ok(task.fields.slice(0,-1).every(f=>/^S[0-9]+$/.test(f)));assert.ok(task.rest>=41)}assert.equal(task.rest,task.fields.reduce((sum,label)=>sum+focusFieldPoints(label),0));if(previous)assert.notDeepEqual(task.fields,previous.fields);seen.add(task.fields.join('|'));previous=task}assert.ok(seen.size>30)}})
test('identical random draws still avoid a direct repeat',()=>{const first=createFocusTask(2,null,()=>0);assert.notDeepEqual(createFocusTask(2,first,()=>0).fields,first.fields)})
test('each result counts as one task, records partial progress without a five-second input lock',()=>{let r=run(3);for(let hits=0;hits<=3;hits++)r=enterFocusResult(r,hits,hits*5000);assert.deepEqual(focusStats(r),{size:3,total:4,counts:[1,1,1,1],complete:1,accuracy:25});assert.equal(visitStatistics(r).total,4);assert.equal(r.visitBlockedUntil,null);const previousTask=r.focusAttempts.at(-1).fields;r=undoVisit(r,16000);assert.deepEqual(r.focusTask.fields,previousTask);assert.equal(r.focusAttempts.length,3);assert.equal(r.visits.length,3)})
test('pause freezes input, final entry allows exactly one more task, undo permits correction',()=>{let r=run();r=toggleTrainingPause(r,1000);assert.equal(enterFocusResult(r,2,2000),r);r=toggleTrainingPause(r,6000);assert.equal(r.endAt,905000);r=enterFocusResult(r,1,905000);assert.equal(r.phase,'final-entry');assert.equal(r.focusAttempts.length,1);assert.equal(enterFocusResult(r,2,910001),r);r=undoVisit(r,910002);r=enterFocusResult(r,2,910003);assert.equal(focusStats(r).complete,1);assert.equal(r.visits.length,1)})

test('successive focus tasks can be entered immediately and old active random tasks are refreshed',()=>{let r=run();r=enterFocusResult(r,1,100);r=enterFocusResult(r,2,101);assert.equal(r.focusAttempts.length,2);assert.equal(visitStatistics(r).total,2);assert.equal(r.visitBlockedUntil,null);const old={...run(),focusTask:{fields:['T1','D4'],rest:11},visitBlockedUntil:99999};const restored=normalizeFocusRun(old);assert.ok(restored.focusTask.rest>=41);assert.equal(restored.visitBlockedUntil,null);assert.deepEqual(restored.focusAttempts,old.focusAttempts)})

test('simple build-ups remain available, survive resume, and can be undone across task types',()=>{let seed=123456;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};let previous=null,singles=0;for(let i=0;i<10000;i++){const next=createFocusTask(3,previous,random);if(next.difficulty==='easy')singles++;previous=next}assert.ok(singles>3500&&singles<4500);let r={...run(3),focusTask:createFocusTask(3,null,()=>0)};const task=r.focusTask;assert.equal(task.difficulty,'easy');r=normalizeFocusRun(r);assert.deepEqual(r.focusTask,task);r=enterFocusResult(r,3,1,()=>0);assert.equal(r.focusTask.kind,'checkout');assert.equal(r.focusAttempts[0].difficulty,'easy');assert.equal(focusStats(r).complete,1);r=undoVisit(r,2);assert.deepEqual(r.focusTask,task);assert.equal(r.focusAttempts.length,0)})

test('exact target masks distinguish second-only hits and two of three targets, preserving undo',()=>{let r=run(3);r=enterFocusResult(r,[false,true,true],100);assert.equal(r.focusAttempts[0].hits,2);assert.deepEqual(r.focusAttempts[0].targetHits,[false,true,true]);const stats=focusPositionStats(r);assert.deepEqual(stats.positions,[{hits:0,total:1},{hits:1,total:1},{hits:1,total:1}]);assert.equal(stats.unknown,0);r=undoVisit(r,200);assert.equal(r.focusAttempts.length,0);assert.equal(enterFocusResult(r,[true],200),r);assert.equal(enterFocusResult(r,[true,1,false],200),r)})
test('ambiguous historic partial hits are excluded from position rates, and 99 uses T19 first',()=>{const stats=focusPositionStats({focusSize:2,focusAttempts:[{fields:['S11','S14'],hits:1},{fields:['S11','S14'],hits:2},{fields:['S11','S14'],hits:0}]});assert.ok(FOCUS_CHECKOUT_ROUTES.filter(task=>task.rest===99).every(task=>task.fields[0]==='T19'));assert.ok(FOCUS_CHECKOUT_ROUTES.some(task=>task.rest===99&&task.fields.join(',')==='T19,S10,D16'));assert.equal(stats.unknown,1);assert.deepEqual(stats.positions,[{hits:1,total:2},{hits:1,total:2}])})

test('practical Bull and recovery routes have correct double-out totals',()=>{
 const examples=[
  [65,['SB','D20']],
  [68,['S3','SB','D20']],
  [68,['SB','S3','D20']],
  [80,['S20','S20','D20']],
  [110,['T20','S18','D16']],
  [62,['S10','S20','D16']],
  [110,['T20','DB']],
  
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


test('difficulty responds to misses, setup recovery and confident triples',()=>{
 const misses=Array.from({length:5},()=>({fields:['T20','S18','D16'],hits:0,targetHits:[false,false,false]}))
 assert.equal(focusAdaptation(misses).level,'build-up')
 const recovery=Array.from({length:4},()=>({fields:['S20','S18','D16'],hits:2,targetHits:[true,true,false]}))
 assert.equal(focusAdaptation([...misses,...recovery]).level,'recovered')
 const confident=misses.map(a=>({...a,hits:1,targetHits:[true,false,false]}))
 assert.equal(focusAdaptation(confident).level,'confident')
 assert.equal(focusAdaptation(misses.map(a=>({...a,targetHits:undefined,hits:1}))).level,'balanced')
})
test('live progression covers all preferred finishes and Bull evenly, including undo',()=>{
 for(const size of [2,3]){
  let r=run(size)
  for(let n=0;n<36;n++)r=enterFocusResult(r,Array(size).fill(false),n+1,()=>.5)
  const counts=new Map()
  for(const a of r.focusAttempts)counts.set(a.fields.at(-1),(counts.get(a.fields.at(-1))??0)+1)
  for(const d of ['D20','D16','D18','D12','D10','D8','D6','D4','D3','DB'])assert.ok(counts.has(d),d)
  assert.ok(Math.max(...counts.values())-Math.min(...counts.values())<=1)
  const before=r.focusAttempts.length
  r=undoVisit(r,100)
  assert.equal(r.focusAttempts.length,before-1)
 }
})
test('struggling players get more simple setups and no novelty Shanghai or double triples',()=>{
 let seed=73
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 let r=run(3),easy=0
 for(let n=0;n<100;n++){
  r=enterFocusResult(r,[false,false,false],n+1,random)
  if(n>10&&r.focusTask.difficulty==='easy')easy++
 }
 assert.ok(easy>65)
 for(const task of FOCUS_CHECKOUT_ROUTES){
  assert.ok(task.fields.filter(field=>field.startsWith('T')).length<=1)
  if(task.fields.length===3&&task.fields.some(field=>field.startsWith('T'))&&new Set(task.fields.map(field=>field.slice(1))).size===1)assert.deepEqual(task.fields,['T20','S20','D20'])
 }
})


test('preferred table routes include every requested setup field and correct Bull finishes',()=>{
 const expected=[
 [120,'T20,S20,D20'],[118,'T20,S18,D20'],[117,'T20,S17,D20'],
 [116,'T20,S16,D20'],[115,'T20,S15,D20'],[114,'T20,S14,D20'],
 [113,'T20,S13,D20'],[112,'T20,S20,D16'],[111,'T19,S14,D20'],
 [110,'T20,DB'],[109,'T20,S17,D16'],[108,'T20,S16,D16'],
 [107,'T20,S15,D16'],[106,'T20,S14,D16'],[105,'T20,S13,D16'],
 [104,'T20,S12,D16'],[103,'T20,S11,D16'],[102,'T20,S10,D16'],
 [101,'T20,S9,D16'],[99,'T19,S10,D16'],
 [135,'SB,T20,DB'],[132,'SB,T19,DB']]
 for(const [rest,key] of expected){
  const route=FOCUS_CHECKOUT_ROUTES.find(route=>route.rest===rest&&route.fields.join(',')===key)
  assert.ok(route?.preferred,key)
  assert.equal(route.fields.reduce((sum,field)=>sum+focusFieldPoints(field),0),rest)
 }
 for(const route of FOCUS_CHECKOUT_ROUTES.filter(route=>route.rest>=101&&route.rest<=120&&route.fields.length===3))assert.ok(route.preferred)
 assert.ok(FOCUS_CHECKOUT_ROUTES.some(route=>route.preferred&&route.fields.join(',')==='S1,S20,D20'))
})


test('persistent targets keep misses, replace hits and rotate after exactly three misses',async()=>{
 const {nextPersistentTargets}=await import('../src/features/training/focusPersistentTargets.js')
 const task={kind:'switch',fields:['T19','S20','D6'],misses:[0,0,0]}
 let r={...run(3),focusVersion:2,focusTask:task}
 r=enterFocusResult(r,[true,true,false],1,()=>.5)
 assert.notEqual(r.focusTask.fields[0],'T19');assert.notEqual(r.focusTask.fields[1],'S20')
 assert.equal(r.focusTask.fields[2],'D6');assert.equal(r.focusTask.misses[2],1)
 r=enterFocusResult(r,[false,false,false],2,()=>.5)
 assert.equal(r.focusTask.fields[2],'D6');assert.equal(r.focusTask.misses[2],2)
 const before=r.focusTask
 r=enterFocusResult(r,[false,false,false],3,()=>.5)
 assert.notEqual(r.focusTask.fields[2],'D6');assert.equal(r.focusTask.misses[2],0)
 r=undoVisit(r,4);assert.deepEqual(r.focusTask,before)
 assert.deepEqual(normalizeFocusRun(r).focusTask,before)
 assert.equal(nextPersistentTargets().fields.length,3)
})
test('persistent variant balance and double positions respect retained fields',async()=>{
 const {nextPersistentTargets,focusPattern}=await import('../src/features/training/focusPersistentTargets.js')
 let seed=8123;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const attempts=[],counts={single:0,mixed:0,'two-triples':0},positions=new Set()
 let task=nextPersistentTargets(null,null,attempts,random)
 for(let n=0;n<600;n++){
  const type=focusPattern(task.fields);counts[type]++
  const doubles=task.fields.filter(f=>f.startsWith('D'))
  assert.ok(doubles.length<=1)
  if(doubles.length)positions.add(task.fields.findIndex(f=>f.startsWith('D')))
  const mask=Array(3).fill(true)
  attempts.push({...task,targetHits:mask})
  task=nextPersistentTargets(task,mask,attempts,random)
 }
 assert.equal(positions.size,3)
 assert.ok(Math.max(...Object.values(counts))-Math.min(...Object.values(counts))<=1)
 const history=Array.from({length:10},()=>({fields:['S20','S20','S20'],targetHits:[true,true,true]}))
 for(let n=0;n<30;n++)assert.ok(!nextPersistentTargets(null,null,history,random).fields.includes('S20'))
})
