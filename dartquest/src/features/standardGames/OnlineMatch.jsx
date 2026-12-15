import {matchFeed} from './liveStats'
import {onlineReport} from '../statistics/historyModel'
import MatchReport from './MatchReport'
import {useEffect,useRef} from 'react'
import {getCheckoutAdvice} from '../checkout/checkoutGuide'
import DartInput from './DartInput'
import '../campaignModes/RivalMobile.css'
import './StandardGame.css'
import './OnlineMatch.css'

import {legStats} from './onlineStats'

function Cells({visit}){
  return <><span className="rival-visit-score">{visit?.bust?'Bust':visit?.points}</span><strong className="rival-visit-rest">{visit?.rest}</strong></>
}

export default function OnlineMatch({game,me,busy,offline,error,back,close,onVisit}){
  const history=useRef(null)
  const turn=game.turn_no-1
  const finished=game.status==='finished'
  const order=[me,1-me]
  const players=order.map(i=>legStats(game,i))
  const rows=Math.max(...players.map(p=>p.visits.length))
  const score=game.scores[turn]
  const route=score>1&&score<=170?getCheckoutAdvice(score,3-game.visit.length).routes[0]:null
  useEffect(()=>{if(history.current)history.current.scrollTop=history.current.scrollHeight},[game.revision])
  if(finished)return <main className="dq-end">
    <button onClick={back}>‹ Zurück</button>
    <h1>{game.names[turn]} gewinnt!</h1>
    <MatchReport {...onlineReport(game)}/>
    <button onClick={back}>Zurück</button>
  </main>
  function card(k){
    const i=order[k],p=players[k]
    const stats=game.match_started&&matchFeed(game.previous_legs??[],game.leg_log,i)
    return <article className={turn===i?'active':''}><span>{game.names[i]}</span><strong>{game.scores[i]}</strong>
      <small className="rival-player-average">AVG <b>{p.avg.replace('.',',')}</b></small>
      <small className="dq-first">F9 {p.first.replace('.',',')} · {game.leg_log?p.darts:'–'} D</small>{stats&&<small className="x01-tablet-stats">Spiel Ø {stats.matchAvg??'–'} · Best {stats.best||'–'}</small>}</article>
  }
  return <main className="rival-game dq-match">
    <header><button aria-label="Zurück" disabled={busy} onClick={back}>‹</button>
      <div><span>ONLINE · DOUBLE OUT</span><h1>{game.points} · First to {game.legs_needed}</h1></div>
      <div className="rival-header-actions"><button disabled={busy} onClick={finished?back:close}>{finished?'Zurück':'Beenden'}</button></div>
    </header>
    <section className="rival-scoreboard">{card(0)}
      <div className="rival-legs">{game.sets_needed>0&&<small>SETS / {game.sets_needed}<br/>{game.sets[me]} : {game.sets[1-me]}</small>}
        <small>LEGS</small><strong><b>{game.legs[me]}</b><i>|</i><b>{game.legs[1-me]}</b></strong></div>{card(1)}
    </section>
    <div className="dq-turn" role="status">{offline?'Verbindung unterbrochen …':error||(finished?game.names[turn]+' gewinnt!':busy?'Wird gespeichert …':turn===me?'Du bist am Zug':game.names[turn]+' wirft')}{!finished&&!offline&&!error&&route&&<b>{route.map(f=>f.notation).join(' → ')}</b>}</div>
    <section className="rival-history" ref={history} aria-label="Aufnahmeverlauf">
      <header><span>Score</span><span>Rest</span><b>Darts</b><span>Score</span><span>Rest</span></header>
      <div className="rival-history-start"><span/><strong>{game.points}</strong><b/><span/><strong>{game.points}</strong></div>
      {Array.from({length:rows},(_,i)=><div key={i}><Cells visit={players[0].visits[i]}/><b>{(i+1)*3}</b><Cells visit={players[1].visits[i]}/></div>)}
      {!game.leg_log&&<p>Verlauf ab dem nächsten Leg</p>}
    </section>
    {!finished&&<DartInput key={game.id+':'+game.revision} score={score} available={3-game.visit.length} disabled={busy||offline||turn!==me} onVisit={onVisit}/>}
  </main>
}
