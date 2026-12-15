export function liveStats(visits,player){
  const stats={tons:0,big:0,max:0,best:0,out:0,matchAvg:null,legAvg:null}
  let total=0,darts=0,legPoints=0,legDarts=0,reset=false
  for(const v of visits){
    if(reset){legPoints=0;legDarts=0;reset=false}
    const finish=v.checkout||v.rest===0
    if(v.player===player){
      const points=v.bust?0:v.points
      if(points===180)stats.max++
      else if(points>=140)stats.big++
      else if(points>=100)stats.tons++
      legPoints+=points
      legDarts+=v.darts
      total+=points
      darts+=v.darts
      if(finish){
        stats.best=stats.best?Math.min(stats.best,legDarts):legDarts
        stats.out=Math.max(stats.out,points)
      }
    }
    reset=finish
  }
  stats.matchAvg=darts?Number((total*3/darts).toFixed(2)):null
  stats.legAvg=legDarts?Number((legPoints*3/legDarts).toFixed(2)):null
  return stats
}

export function matchFeed(archive,leg,player){
  if(!leg||archive.some(l=>!l.visits))return undefined
  const stats=liveStats([...archive.flatMap(l=>l.visits),...leg],player)
  if(!leg.length)stats.legAvg=null
  return stats
}
