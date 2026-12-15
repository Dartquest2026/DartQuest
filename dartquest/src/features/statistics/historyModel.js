import {completedLeg} from '../standardGames/matchStats.js'

export function onlineReport(game){
  return {
    id:game.id, source:'Online', names:game.names, start:game.points,
    winner:game.turn_no-1, sets:game.sets_needed?game.sets:null,
    score:game.sets_needed?null:game.legs, started:game.match_started,
    ended:game.changed, partial:!game.match_started,
    legs:[...(game.previous_legs??[]),{starter:game.starter-1,winner:game.turn_no-1,visits:game.leg_log}]
  }
}

export function localReport(match,archive,started,result,sets){
  return {
    id:String(started??match.ended), source:'Lokal', names:match.players.map(p=>p.name),
    start:match.startScore, winner:match.winnerIndex, sets:sets?result.sets:null,
    score:sets?null:result.legs, started, ended:match.ended,
    partial:!started, legs:[...archive,completedLeg(match)]
  }
}

export function timeline(items,filter){
  const unique=new Map()
  for(const item of items){
    if(filter==='Alle'||item.source===filter)unique.set(item.source+':'+item.id,item)
  }
  return [...unique.values()].sort((a,b)=>new Date(b.ended)-new Date(a.ended))
}
