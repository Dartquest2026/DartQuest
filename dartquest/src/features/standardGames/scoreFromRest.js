import {visitRoute} from './visit.js'

export function scoreFromRest(remaining,value,checkoutOptions){
  const rest=Number(value)
  const points=remaining-rest
  if(value===''||!Number.isInteger(rest)||rest<0||rest>remaining)return {error:'Rest muss zwischen 0 und '+remaining+' liegen.'}
  if(rest===1)return {error:'1 Rest ist bei Double Out ungültig.'}
  if(rest===0&&!checkoutOptions.length)return {error:'Kein gültiges Finish möglich.'}
  if(!visitRoute(points,remaining))return {error:'Diese Aufnahme ist mit drei Darts nicht möglich.'}
  return {points}
}
