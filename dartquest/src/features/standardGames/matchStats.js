// Local human input records one snapshot per visit, the computer one per dart.
export function completedLeg(match){
  const visits=[]
  const states=[...match.history,match]
  const totals=match.players.map(()=>({points:0,darts:0}))
  for(let n=1;n<states.length;n++){
    const i=states[n-1].currentPlayerIndex
    const p=states[n].players[i]
    if(p.visits===states[n-1].players[i].visits)continue
    visits.push({player:i,points:p.totalScored-totals[i].points,darts:p.dartsThrown-totals[i].darts,rest:p.score})
    totals[i]={points:p.totalScored,darts:p.dartsThrown}
  }
  return {starter:match.startPlayerIndex,winner:match.winnerIndex,visits}
}

const sum=(values,key)=>values.reduce((n,v)=>n+v[key],0)
function average(visits){
  const darts=sum(visits,'darts')
  return darts?(sum(visits,'points')*3/darts).toFixed(1).replace('.',','):'–'
}
export function matchStats(names,legs,start){
  return names.map((name,i)=>{
    const byLeg=legs.map(l=>l.visits.filter(v=>v.player===i))
    const all=byLeg.flat()
    const scores=[60,80,100,140,180].map((min,k,a)=>all.filter(v=>v.points>=min&&v.points<(a[k+1]??181)).length)
    const avgs=[average(all),...[9,12,15,18].map(count=>average(byLeg.flatMap(list=>{
      let used=0
      return list.filter(v=>{used+=v.darts;return used<=count})
    })))]
    const detail=byLeg.map((list,n)=>{
      const won=legs[n].winner===i
      return {darts:sum(list,'darts'),avg:average(list),rest:list.at(-1)?.rest??start,
        checkout:won?list.at(-1)?.points:null,won,isBreak:won&&i!==legs[n].starter}
    })
    return {name,scores,avgs,detail,wins:detail.filter(l=>l.won).length}
  })
}
