// Three targets persist independently; only hits or a third miss replace a slot.
const permutations = values => values.length===1?[values]:values.flatMap((value,index)=>permutations(values.filter((_,i)=>i!==index)).map(rest=>[value,...rest]))
const patterns=[['S','S','S'],...permutations(['S','T','D']),...permutations(['T','T','D'])].filter((pattern,index,list)=>list.findIndex(other=>other.join('')===pattern.join(''))===index)
const category=field=>field==='SB'?'S':field==='DB'?'D':field[0]
export const focusPattern=fields=>fields.every(field=>category(field)==='S')?'single':fields.filter(field=>category(field)==='T').length===2?'two-triples':'mixed'
const pick=(list,random)=>list[Math.min(list.length-1,Math.max(0,Math.floor(random()*list.length)))]
export function nextPersistentTargets(previous=null,mask=null,attempts=[],random=Math.random){
 const old=previous?.fields??[]
 const misses=old.map((_,i)=>mask?.[i]?0:(previous.misses?.[i]??0)+1)
 const replace=old.length!==3?[true,true,true]:old.map((_,i)=>Boolean(mask?.[i])||misses[i]>=3)
 const possible=patterns.filter(pattern=>pattern.every((type,i)=>replace[i]||type===category(old[i])))
 const counts={single:0,mixed:0,'two-triples':0}
 for(const attempt of attempts)counts[focusPattern(attempt.fields)]++
 const min=Math.min(...possible.map(pattern=>counts[focusPattern(pattern)]))
 const chosen=pick(possible.filter(pattern=>counts[focusPattern(pattern)]===min),random)
 const exposure=new Map(),hits=new Map()
 for(const attempt of attempts)attempt.fields.forEach((field,i)=>{
  exposure.set(field,(exposure.get(field)??0)+1)
  if(attempt.targetHits?.[i])hits.set(field,(hits.get(field)??0)+1)
 })
 const fields=chosen.map((type,i)=>{
  if(!replace[i])return old[i]
  const numbers=type==='T'?[20,19,18,17,16,15,14,13,12,11,10]:Array.from({length:20},(_,n)=>n+1)
  const pool=numbers.map(n=>type+n).concat(type==='S'?['SB']:type==='D'?['DB']:[]).filter(field=>field!==old[i])
  const score=field=>(exposure.get(field)??0)+(hits.get(field)??0)*2
  const lowest=Math.min(...pool.map(score))
  const field=pick(pool.filter(field=>score(field)===lowest),random)
  exposure.set(field,(exposure.get(field)??0)+1)
  return field
 })
 return {kind:'switch',fields,misses:fields.map((_,i)=>replace[i]?0:misses[i])}
}
