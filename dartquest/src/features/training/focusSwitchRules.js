import {nextPersistentTargets} from './focusPersistentTargets.js'
import {FOCUS_CHECKOUT_ROUTES} from './focusCheckoutRoutes.js'
import { beginTimedFinalEntry, remainingSeconds } from './customTrainingRules.js'
import { isPaused, rememberVisit } from './trainingVisits.js'
export const FOCUS_GAME = 'focus-switch'
export const focusVariant = size => size === 3 ? 'Dreier-Folge' : 'Zweier-Folge'
export function focusFieldPoints(label) {
 if(label==='SB')return 25
 if(label==='DB')return 50
 if(!/^[SDT]([1-9]|1[0-9]|20)$/.test(label))return undefined
 return Number(label.slice(1))*({S:1,D:2,T:3}[label[0]])
}
// Use only unambiguous per-field results; old partial totals must not imply misses.
export function focusAdaptation(attempts=[]) {
 const recent=attempts.slice(-10).flatMap(attempt=>{
  const mask=attempt.targetHits??(attempt.hits===0||attempt.hits===attempt.fields.length?attempt.fields.map(()=>attempt.hits>0):null)
  return mask?attempt.fields.slice(0,-1).map((field,index)=>({field,hit:mask[index]})):[]
 })
 const triples=recent.filter(result=>result.field.startsWith('T'))
 const rate=rows=>rows.length?rows.filter(row=>row.hit).length/rows.length:0
 const lastFour=attempts.slice(-4)
 const recovered=lastFour.length===4&&lastFour.every(attempt=>attempt.targetHits?.slice(0,-1).every(Boolean))
 if(recovered)return {easyChance:.35,level:'recovered'}
 if((triples.length>=4&&rate(triples)<.3)||(recent.length>=8&&rate(recent)<.35))return {easyChance:.9,level:'build-up'}
 if(triples.length>=4&&rate(triples)>=.6)return {easyChance:.15,level:'confident'}
 return {easyChance:.4,level:'balanced'}
}
export function createFocusTask(size=2, previous=null, random=Math.random, attempts=[]) {
 size=size===3?3:2
 const pick=list=>list[Math.min(list.length-1,Math.max(0,Math.floor(random()*list.length)))]
 const preferredFinishes=new Set(['D20','D18','D16','D12','D10','D8','D6','D4','D3','D2','D1','DB'])
 const candidates=FOCUS_CHECKOUT_ROUTES.filter(task=>preferredFinishes.has(task.fields.at(-1))&&task.fields.length===size&&task.fields.join('|')!==previous?.fields.join('|'))
 const adaptation=focusAdaptation(attempts)
 // Every available finish gets a turn before any finish gains another exposure.
 // This also covers Bull in short sessions instead of relying on a rare random draw.
 const finishes=[...new Set(candidates.map(task=>task.fields.at(-1)))]
 const exposures=Object.fromEntries(finishes.map(field=>[field,attempts.filter(attempt=>attempt.fields.at(-1)===field).length]))
 const minimum=Math.min(...Object.values(exposures))
 let eligible=finishes.filter(field=>exposures[field]===minimum)
 if(eligible.length>1)eligible=eligible.filter(field=>field!==previous?.fields.at(-1))
 const finish=pick(eligible)
 const options=candidates.filter(task=>task.fields.at(-1)===finish)
 const easy=random()<adaptation.easyChance
 const preferred=options.filter(task=>task.fields.slice(0,-1).every(field=>/^S[0-9]+$/.test(field))===easy)
 const pool=preferred.length?preferred:options
 const tableRoutes=pool.filter(task=>task.preferred)
 const task=pick(tableRoutes.length&&random()<.8?tableRoutes:pool)
 return {kind:'checkout',...(task.fields.slice(0,-1).every(field=>/^S[0-9]+$/.test(field))?{difficulty:'easy'}:{}),rest:task.rest,fields:[...task.fields]}
}
export function normalizeFocusRun(run) {
 if(run?.game!==FOCUS_GAME||!['playing','final-entry'].includes(run.phase))return run
 if(run.focusVersion===2)return {...run,visitBlockedUntil:null}
 const supported=run.focusTask?.kind!=='single'&&FOCUS_CHECKOUT_ROUTES.some(task=>task.fields.length===(run.focusSize===3?3:2)&&task.rest===run.focusTask?.rest&&task.fields.join('|')===run.focusTask?.fields?.join('|'))
 return {...run,visitBlockedUntil:null,focusTask:supported?run.focusTask:createFocusTask(run.focusSize,null,Math.random,run.focusAttempts)}
}
export function focusStats(run) {
 const size=run.focusSize===3?3:2, attempts=run.focusAttempts??[]
 const counts=Array.from({length:size+1},(_,n)=>attempts.filter(a=>a.hits===n).length)
 return {size,total:attempts.length,counts,complete:counts[size],accuracy:attempts.length?counts[size]/attempts.length*100:0}
}
export function enterFocusResult(run,result,now=Date.now(),random=Math.random) {
 if(run?.game!==FOCUS_GAME||isPaused(run))return run
 const size=run.focusSize===3?3:2
 const targetHits=Array.isArray(result)?result:null
 if(targetHits&&(targetHits.length!==size||targetHits.some(value=>typeof value!=='boolean')))return run
 const hits=targetHits?targetHits.filter(Boolean).length:result
 if(!Number.isInteger(hits)||hits<0||hits>size)return run
 let current=run
 if(current.phase==='playing'&&remainingSeconds(current.endAt,now)===0)current={...beginTimedFinalEntry(current,now),finalVisitBase:current.visits.length}
 if(!['playing','final-entry'].includes(current.phase)||(current.phase==='final-entry'&&current.visits.length>current.finalVisitBase))return run
 const task=current.focusTask
 if(!task)return run
 const attempt={...task,...(run.focusVersion===2?{rest:task.fields.reduce((sum,field)=>sum+focusFieldPoints(field),0)}:{}),fields:[...task.fields],hits,...(targetHits?{targetHits:[...targetHits]}:{})}
 return rememberVisit(run,{...current,focusAttempts:[...(current.focusAttempts??[]),attempt],visits:[...current.visits,{successful:hits===size?1:0,failed:hits===size?0:1}],focusTask:run.focusVersion===2?nextPersistentTargets(task,targetHits??task.fields.map(()=>hits===size),[...(current.focusAttempts??[]),attempt],random):createFocusTask(size,task,random,[...(current.focusAttempts??[]),attempt]),visitBlockedUntil:null})
}

export function focusPositionStats(run) {
 const size=run.focusSize===3?3:2
 const positions=Array.from({length:size},()=>({hits:0,total:0}))
 const fields=new Map()
 let unknown=0
 for(const attempt of run.focusAttempts??[]){
  if(!Array.isArray(attempt.fields)||attempt.fields.length!==size){unknown++;continue}
  let mask=attempt.targetHits
  if(!Array.isArray(mask)){
   if(attempt.hits===0||attempt.hits===size)mask=Array(size).fill(attempt.hits===size)
   else {unknown++;continue}
  }
  if(mask.length!==size||mask.some(value=>typeof value!=='boolean')){unknown++;continue}
  mask.forEach((hit,index)=>{
   positions[index].total++
   if(hit)positions[index].hits++
   const label=attempt.fields[index],field=fields.get(label)??{label,hits:0,total:0}
   field.total++
   if(hit)field.hits++
   fields.set(label,field)
  })
 }
 return {positions,fields:[...fields.values()].sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true})),unknown}
}
