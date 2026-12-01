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
export function createFocusTask(size=2, previous=null, random=Math.random) {
 size=size===3?3:2
 const pick=list=>list[Math.min(list.length-1,Math.max(0,Math.floor(random()*list.length)))]
 // Simple single build-ups occur about once in five tasks, never back-to-back.
 const candidates=FOCUS_CHECKOUT_ROUTES.filter(task=>task.fields.length===size&&task.fields.join('|')!==previous?.fields.join('|'))
 if(previous?.difficulty!=='easy'&&random()<.25){
  const easy=candidates.filter(task=>task.fields.slice(0,-1).every(field=>/^S[0-9]+$/.test(field)))
  const task=pick(easy)
  return {kind:'checkout',difficulty:'easy',fields:[...task.fields],rest:task.rest}
 }
 const rests=[...new Set(candidates.map(task=>task.rest))]
 const rest=pick(rests),task=pick(candidates.filter(task=>task.rest===rest))
 return {kind:'checkout',rest:task.rest,fields:[...task.fields]}
}
export function normalizeFocusRun(run) {
 if(run?.game!==FOCUS_GAME||!['playing','final-entry'].includes(run.phase))return run
 const supported=run.focusTask?.kind!=='single'&&FOCUS_CHECKOUT_ROUTES.some(task=>task.fields.length===(run.focusSize===3?3:2)&&task.rest===run.focusTask?.rest&&task.fields.join('|')===run.focusTask?.fields?.join('|'))
 return {...run,visitBlockedUntil:null,focusTask:supported?run.focusTask:createFocusTask(run.focusSize)}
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
 const attempt={...task,fields:[...task.fields],hits,...(targetHits?{targetHits:[...targetHits]}:{})}
 return rememberVisit(run,{...current,focusAttempts:[...(current.focusAttempts??[]),attempt],visits:[...current.visits,{successful:hits===size?1:0,failed:hits===size?0:1}],focusTask:createFocusTask(size,task,random),visitBlockedUntil:null})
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
