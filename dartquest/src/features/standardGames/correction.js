import {applyVisit} from '../campaignModes/rivalEngine.js'
import {visitRoute} from './visit.js'

export function checkCorrection(visits,index,points){
  const old=visits[index]
  if(!old||!Number.isInteger(points)||!visitRoute(points,501))return 'Bitte eine mögliche Aufnahme von 0 bis 180 eingeben.'
  const delta=points-(old.bust?0:old.points)
  if(visits.slice(index).some(v=>v.player===old.player && v.rest-delta<2))
    return 'Damit wäre eine Aufnahme überworfen oder das Leg beendet. Prüfe auch die späteren Aufnahmen.'
  return ''
}

export function correctLocal(match,visits,index,points){
  const error=checkCorrection(visits,index,points)
  if(error)throw new Error(error)
  const {player,points:before}=visits[index]
  const scores=visits.filter(v=>v.player===player)
  const pos=scores.indexOf(visits[index])
  const delta=points-before
  const best=[0]
  scores.forEach((v,i)=>best.push(Math.max(best[i],i===pos?points:v.points)))
  // Undo snapshots can include individual computer darts. Preserve those exactly.
  function patch(state){
    const p=state.players[player]
    if(p.visits<=pos)return state
    const players=state.players.slice()
    players[player]={...p,score:p.score-delta,totalScored:p.totalScored+delta,highestVisit:best[p.visits]}
    return {...state,players,visitStartScore:state.visitStartScore-(state.currentPlayerIndex===player?delta:0),notice:'Aufnahme korrigiert · '+players[state.currentPlayerIndex].name+' ist am Zug.'}
  }
  return {...patch(match),history:match.history.map(patch)}
}

export function correctRival(match,index,points){
  const error=checkCorrection(match.legVisits,index,points)
  if(error)throw new Error(error)
  const start=match.history.length-match.legVisits.length+index
  let next={...match.history[start],history:match.history.slice(0,start)}
  for(const [n,v] of match.legVisits.slice(index).entries()){
    const attempts=(next.currentLegCheckoutDarts?.[v.player]??0)+(v.checkoutDarts??0)
    next=applyVisit(next,n===0?points:v.points,false,v.darts,attempts)
  }
  return next
}
