export function legStats(game,player){
  const visits=(game.leg_log??[]).filter(v=>v.player===player)
  const average=list=>{
    const darts=list.reduce((n,v)=>n+v.darts,0)
    return darts?(list.reduce((n,v)=>n+v.points,0)*3/darts).toFixed(2):'–'
  }
  return {visits,avg:average(visits),first:average(visits.slice(0,3)),darts:visits.reduce((n,v)=>n+v.darts,0)}
}
