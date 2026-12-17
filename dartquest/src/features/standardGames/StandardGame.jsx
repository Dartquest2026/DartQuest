import { useDisplay } from '../boardDisplay/display'
import StarterDialog from './StarterDialog'
import {correctLocal} from './correction'
import VisitScore from './VisitScore'
import MatchView from './OnlineMatch'
import {matchFeed} from './liveStats'
import {localReport} from '../statistics/historyModel'
import {saveReport} from '../statistics/historyStorage'
import MatchReport from './MatchReport'
import {completedLeg} from './matchStats'
import {getCheckoutAdvice} from '../checkout/checkoutGuide'
import { useHubGame } from '../training/obsProfileSession'
import { recordVisit } from './visit'
import { levels, playComputer, undoHumanDart } from './computer'
import DartInput from './DartInput'
import OnlineDuel, { Search } from './OnlineDuel'
import { useEffect, useRef, useState } from 'react'
import Settings from '../settings/Settings'
import { seriesResult, nextLeg, createX01Match, playerAverage, undoX01 } from './x01Engine'
import './StandardGame.css'

function StandardGame({ resume, quick = false, onlineOnly = false, localOnly = false, initialPlayers = ['Spieler 1'], activeProfile, onBack }) {
  const [archiveMessage,setArchiveMessage]=useState('')
  const [saveError,setSaveError]=useState(false)
  const [archive,setArchive]=useState(resume?.archive??[])
  const [started,setStarted]=useState(resume?.started??null)
  const [roster, setNames] = useState(() => resume?.roster ?? (quick && !localOnly
    ? [initialPlayers[0], 'Spieler 2', 'Spieler 3', 'Spieler 4']
    : initialPlayers.map(String)))
  const [count, setCount] = useState(resume?.count ?? initialPlayers.length)
  const [startScore, setStartScore] = useState(resume?.startScore ?? 501)
  const [accounts, setAccounts] = useState(resume?.accounts ?? {})
  const [againstPC, setAgainstPC] = useState(resume?.againstPC ?? false)
  const [difficulty, setDifficulty] = useState(resume?.difficulty ?? 0)
  const computer = quick && count === 1 && againstPC
  const level = levels[difficulty]
  const localNames = roster.slice(0, count).map((name, i) => accounts[i]?.name ?? name)
  const names = computer ? [localNames[0], 'Bot · ' + level.average] : localNames
  function assign(index, player) {
    setAccounts(prev => ({ ...prev, [index]: player }))
  }

  function changeCount(next) {
    setCount(next)
    if (startPlayerIndex >= next) setStartPlayerIndex(0)
  }
  const [choosing,setChoosing]=useState(false)
  const [startPlayerIndex, setStartPlayerIndex] = useState(resume?.startPlayerIndex ?? 0)
  const [match, setMatch] = useState(resume?.match ?? null)
  const [legs, setLegs] = useState(resume?.legs ?? 3)
  const [sets, setSets] = useState(resume?.sets ?? 0)
  const liveResult = match?.winnerIndex == null ? match : seriesResult(match, legs, sets)
  const currentLog=match?completedLeg(match).visits:[]
  const streams=match?.players.map((_,i)=>matchFeed(archive,currentLog,i))
  useDisplay('visit',match && {
    last:currentLog.at(-1),recent:currentLog.filter(v=>v.player===(match.winnerIndex??match.currentPlayerIndex)).slice(-3),darts:match.currentVisit.map(d=>d.label),
    actual:match.boardVisit?.index===currentLog.length ? match.boardVisit.labels : null,
    won:match.winnerIndex!=null
  })
  useHubGame(activeProfile?.id, match ? {
    mode: String(match.startScore), target: legs, sets, finished: Boolean(liveResult.finished),
    active: match.winnerIndex ?? match.currentPlayerIndex,
    players: match.players.map((player, index) => ({
      stats:streams[index],name: player.name.slice(0, 24), score: player.score, count: player.dartsThrown,
      legs: liveResult.legs[index], sets: liveResult.sets[index],
    })),
  } : null)
  useEffect(()=>{
    if(!match||!activeProfile?.id)return
    try{
      const key='dq-x01:'+activeProfile.id
      if(liveResult.finished)localStorage.removeItem(key)
      else localStorage.setItem(key,JSON.stringify({match,archive,started,roster,count,startScore,accounts,againstPC,difficulty,startPlayerIndex,legs,sets,quick,localOnly}))
      window.dispatchEvent(new Event('dq-resume'))
    }catch{queueMicrotask(()=>setSaveError(true))}
  },[match,archive,started,activeProfile?.id,liveResult?.finished,roster,count,startScore,accounts,againstPC,difficulty,startPlayerIndex,legs,sets,quick,localOnly])
  const finished=Boolean(liveResult?.finished)
  useEffect(()=>{
    if(!finished||!activeProfile?.id)return
    let current=true
    const report=localReport(match,archive,started,seriesResult(match,legs,sets),sets)
    saveReport(activeProfile.id,report).then(synced=>{
      if(current)setArchiveMessage(synced?'Unter Statistik · X01 gespeichert':'Auf diesem Gerät gespeichert · Synchronisierung ausstehend')
    }).catch(()=>{if(current)setArchiveMessage('Spielverlauf konnte nicht gespeichert werden.')})
    return ()=>{current=false}
  },[finished,activeProfile?.id,match,archive,started,legs,sets])
  const [online, setOnline] = useState(false)
  const rules = <>
    <label>Startpunkte<select value={startScore} onChange={e => setStartScore(+e.target.value)}>
      {[101,170,201,301,501].map(n => <option key={n}>{n}</option>)}
    </select></label>
    <label>Spielsystem<select value={sets ? 'sets' : 'legs'} onChange={e => setSets(e.target.value === 'sets' ? 2 : 0)}>
      <option value="legs">Legs</option><option value="sets">Sets</option>
    </select></label>
    <Target label={sets ? 'Gewinnlegs pro Set' : 'Gewinnlegs'} value={legs} change={setLegs} />
    {sets > 0 && <Target label="Gewinnsets" value={sets} change={setSets} />}
  </>
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const menuButton = useRef(null)
  const validSetup = names.length >= 1 && names.length <= 4 && names.every((name) => name.trim())

  useEffect(() => {
    if (!menuOpen && !confirmation) return undefined
    const closeOverlay = (event) => {
      if (event.key !== 'Escape') return
      if (confirmation) setConfirmation(null)
      else {
        setMenuOpen(false)
        window.setTimeout(() => menuButton.current?.focus(), 0)
      }
    }
    window.addEventListener('keydown', closeOverlay)
    return () => window.removeEventListener('keydown', closeOverlay)
  }, [confirmation, menuOpen])

  const computerTurn = computer && match?.currentPlayerIndex === 1 && match.winnerIndex == null
  useEffect(() => {
    if (!computerTurn || menuOpen || confirmation || settingsOpen) return
    const timer = window.setTimeout(() => {
      const next = playComputer(match, level)
      const updated=next.winnerIndex==null?next:{...next,ended:Date.now()}
      setMatch(current => current === match ? updated : current)
    }, 1050)
    return () => window.clearTimeout(timer)
  }, [computerTurn, match, level, menuOpen, confirmation, settingsOpen])

  function startMatch(){
    if(!validSetup)return
    if(names.length>1)setChoosing(true)
    else begin(0)
  }
  function begin(index){
    setChoosing(false)
    setStartPlayerIndex(index)
    setArchiveMessage('')
    setArchive([])
    setStarted(Date.now())
    setMatch({...createX01Match({names,startPlayerIndex:index,startScore}),legs:names.map(()=>0),sets:names.map(()=>0)})
    setConfirmation(null)
    setMenuOpen(false)
  }
  const starter=choosing&&<StarterDialog names={names} onChoose={begin} onBack={()=>setChoosing(false)}/>
  function addVisit(darts,bust,fromCamera=false){
    const next=recordVisit(match,darts,bust)
    next.boardVisit=fromCamera ? {index:currentLog.length+1,labels:darts.map(d=>d.label)} : null
    setMatch(next.winnerIndex==null?next:{...next,ended:Date.now()})}
  function restart(){setConfirmation(null);startMatch()}
  function leaveMatch() {
    localStorage.removeItem('dq-x01:'+activeProfile?.id)
    window.dispatchEvent(new Event('dq-resume'))
    setMatch(null)
    setConfirmation(null)
    setMenuOpen(false)
    setStartScore(501)
    setLegs(3)
    setSets(0)
  }

  if (settingsOpen) return <div className="standard-settings"><Settings activeProfile={activeProfile} onBack={() => { setSettingsOpen(false); window.setTimeout(() => menuButton.current?.focus(), 0) }} /></div>

  if (onlineOnly || online) return <OnlineDuel profile={activeProfile} rules={rules} points={startScore} legs={legs} sets={sets} back={onlineOnly ? onBack : () => setOnline(false)} />

  if (!match) return <main className="standard-game setup">
    <header><button type="button" onClick={onBack} aria-label="Zurück">‹</button><div><span>{quick ? 'DARTQUEST' : 'STANDARDSPIEL'}</span><h1>{localOnly ? 'X01' : quick ? 'Schnelles Spiel' : '501'}</h1></div></header>
    <section className="standard-panel">
      {quick ? <>
        {!localOnly&&<><h2>Wie möchtest du spielen?</h2>
        <div className="quick-modes" role="group" aria-label="Spielmodus">
          <button type="button" aria-pressed={count === 1} onClick={() => changeCount(1)}>Singleplayer</button>
          <button type="button" aria-pressed={count > 1} onClick={() => changeCount(Math.max(2, count))}>Multiplayer · lokal</button>
          <button type="button" className="online-entry" onClick={() => setOnline(true)}>Online-Duell · Einladungen</button>
        </div></>}
        {count === 1 && <>
          <div className="quick-modes quick-opponent" role="group" aria-label="Gegner">
            <button type="button" aria-pressed={!computer} onClick={() => { setAgainstPC(false); setStartPlayerIndex(0) }}>{!computer&&<span aria-hidden="true">✓ </span>}Alleine</button>
            <button type="button" aria-pressed={computer} onClick={() => setAgainstPC(true)}>{computer&&<span aria-hidden="true">✓ </span>}Gegen Bot</button>
          </div>
          {computer && <section className="quick-level">
            <label htmlFor="pc-average">Bot-Schwierigkeit</label>
            <div className="quick-modes">
              <button type="button" aria-label="5 Punkte weniger" disabled={difficulty === 0}
                onClick={() => setDifficulty(difficulty - 1)}>−</button>
              <select id="pc-average" value={difficulty} onChange={event => setDifficulty(Number(event.target.value))}>
                {levels.map((item, index) => <option key={item.average} value={index}>Ø {item.average}</option>)}
              </select>
              <button type="button" aria-label="5 Punkte mehr" disabled={difficulty === levels.length - 1}
                onClick={() => setDifficulty(difficulty + 1)}>+</button>
            </div>
            <small>Zielwert · Ø {level.average} Punkte pro 3 Darts</small>
          </section>}
        </>}
        {!localOnly && count > 1 && <label>Spieler am selben Gerät
          <select value={count} onChange={event => changeCount(Number(event.target.value))}>
            {[2, 3, 4].map(n => <option key={n} value={n}>{n} Spieler</option>)}
          </select>
        </label>}
        {rules}
      </> : <><h2>Match einrichten</h2><Target label="Gewinnlegs" value={legs} change={setLegs} /></>}
      <p>{startScore} · Double Out · maximal drei Darts pro Aufnahme</p>
      <div className="standard-name-list">{localNames.map((name, index) => quick && index > 0 ?
        <div key={index}>
          {accounts[index] ? <>
            <strong>Spieler {index + 1} · {name}</strong>
            <button type="button" className="standard-primary" onClick={() => assign(index, null)}>Als Gast spielen</button>
          </> : <>
            <label>Spieler {index + 1} · Gast<input value={name} maxLength={24} onChange={event => {
              const value = event.target.value
              setNames(prev => prev.map((item, i) => i === index ? value : item))
            }} /></label>
            <details><summary>Registriertes Profil auswählen</summary>
              <Search local excluded={Object.values(accounts).filter(Boolean).map(p => p.profileId)}
                invite={player => assign(index, player)} />
            </details>
          </>}
        </div> : <label key={index}>Spieler {index + 1}<input value={name} maxLength="24" onChange={(event) => setNames((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} /></label>)}</div>
      {starter}
      <button className="standard-primary" type="button" disabled={!validSetup} onClick={startMatch}>{startScore} STARTEN</button>
      <details><summary>Regeln</summary><p>Von {startScore} exakt auf 0 spielen. Der letzte Dart muss ein Double sein. Überwerfen, Rest 1 oder ein unzulässiger letzter Dart erzeugen einen Bust; der Stand vom Beginn der Aufnahme wird wiederhergestellt.</p></details>
    </section>
  </main>

  const currentPlayer = match.players[match.currentPlayerIndex]
  const route=currentPlayer.score>1&&currentPlayer.score<=170?getCheckoutAdvice(currentPlayer.score,3).routes[0]:null
  const winner = match.winnerIndex == null ? null : match.players[match.winnerIndex]
  const result = winner && seriesResult(match, legs, sets)
  const editVisit=(index,points)=>setMatch(correctLocal(match,currentLog,index,points))
  const dialogs=<>
    {starter}
    {menuOpen && <div className="standard-overlay"><section role="dialog" aria-modal="true" aria-labelledby="standard-menu-title"><h2 id="standard-menu-title">Spiel pausiert</h2><button autoFocus type="button" onClick={() => { setMenuOpen(false); window.setTimeout(() => menuButton.current?.focus(), 0) }}>WEITERSPIELEN</button><button type="button" onClick={() => { setMenuOpen(false); setSettingsOpen(true) }}>EINSTELLUNGEN</button><button type="button" onClick={() => setConfirmation('restart')}>SPIEL NEU STARTEN</button><button className="danger" type="button" onClick={() => setConfirmation('leave')}>SPIEL VERLASSEN</button></section></div>}
    {confirmation && <div className="standard-overlay"><section role="alertdialog" aria-modal="true" aria-labelledby="standard-confirm-title"><h2 id="standard-confirm-title">{confirmation === 'restart' ? 'Spiel wirklich neu starten?' : 'Spiel wirklich verlassen?'}</h2><p>Der aktuelle Matchstand geht verloren.</p><button autoFocus type="button" onClick={() => setConfirmation(null)}>ABBRECHEN</button><button className="danger" type="button" onClick={confirmation === 'restart' ? restart : leaveMatch}>BESTÄTIGEN</button></section></div>}
  </>
  if(!winner&&match.players.length<=2){
    const game={
      id:'local',revision:match.history.length,turn_no:match.currentPlayerIndex+1,
      names:match.players.map(p=>p.name),scores:match.players.map(p=>p.score),
      points:match.startScore,legs:match.legs,sets:match.sets,sets_needed:sets,legs_needed:legs,
      visit:match.currentVisit,leg_log:currentLog,previous_legs:archive,match_started:started
    }
    const local={
      menuButton,computerTurn,editSecond:computer?null:editVisit,
      canUndo:computer?match.history.some(state=>state.currentPlayerIndex===0):match.history.length>0,
      undo:()=>setMatch(computer?undoHumanDart:undoX01),
      status:computerTurn?'Bot wirft … '+match.currentVisit.map(d=>d.label).join(' · '):match.notice
    }
    return <MatchView onCorrect={editVisit} local={local} game={game} me={0} back={()=>setMenuOpen(true)}
      busy={menuOpen||Boolean(confirmation)} error={saveError?'Gerätespeicher nicht verfügbar.':''} onVisit={addVisit}>{dialogs}</MatchView>
  }
  return <main className="standard-game">
    <header><button ref={menuButton} type="button" onClick={() => setMenuOpen(true)} aria-label="Pausenmenü öffnen">☰</button><div><span>{match.startScore} · DOUBLE OUT</span><h1>{winner ? (result.finished ? 'Match beendet' : result.setWon ? 'Set beendet' : 'Leg beendet') : `${currentPlayer.name} ist am Zug`}</h1></div></header>
    <section className="standard-scoreboard" aria-label="Punktestände">{match.players.map((player, index) => <article key={player.id} className={index === match.currentPlayerIndex ? 'active' : ''}><span>{player.name}</span><strong>{player.score}</strong><small>Legs {(result || match).legs[index]}/{legs} {sets > 0 && <>· Sets {(result || match).sets[index]}/{sets}</>}</small><small>{player.dartsThrown} Darts · Ø {playerAverage(player).toFixed(1)}</small></article>)}</section>
    {saveError&&<p role="alert">Gerätespeicher nicht verfügbar. Spiel kann nicht gesichert werden.</p>}
    <p className="standard-live" aria-live="polite">{match.notice}{!winner&&route&&<strong style={{display:"block",color:"#72edaf"}}>{route.map(d=>d.notation).join(" → ")}</strong>}</p>
    {!winner && <section className="quick-entry">
      {computerTurn ? <p className="standard-live">Bot wirft … {match.currentVisit.map(dart => dart.label).join(" · ")}</p> : <DartInput key={match.history.length} score={currentPlayer.score} onVisit={addVisit} />}
      {!!currentLog.length&&<details className="local-log"><summary>Aufnahmen korrigieren</summary>
        {currentLog.map((v,i)=><div key={i}><span>{match.players[v.player].name}</span>
          <VisitScore visit={v} visits={currentLog} name={match.players[v.player].name} edit={editVisit}>{v.points}</VisitScore>Rest {v.rest}</div>)}
      </details>}
      <button className="standard-undo" type="button" disabled={computer ? !match.history.some(state => state.currentPlayerIndex === 0) : !match.history.length}
        onClick={() => setMatch(computer ? undoHumanDart : undoX01)}>↶ Letzte Aufnahme zurücknehmen</button>
    </section>}
    {winner && <section className="standard-winner" aria-live="assertive"><span>🏆 {result.finished ? 'MATCH' : result.setWon ? 'SET' : 'LEG'} GEWONNEN</span><h2>{winner.name}</h2><strong>Letztes Leg · {winner.dartsThrown} Darts · {winner.visits} Aufnahmen</strong><p>Ø {playerAverage(winner).toFixed(1)} · Höchste Aufnahme {winner.highestVisit} · Checkout mit {winner.checkoutDarts} Dart(s)</p>{result.finished ? <><button type="button" onClick={()=>document.querySelector('.dq-report')?.scrollIntoView({block:'start'})}>AUSWERTUNG ANSEHEN</button><button type="button" onClick={restart}>REVANCHE</button></> : <button type="button" onClick={() => {setArchive(a=>[...a,completedLeg(match)]);setMatch(nextLeg(match, result))}}>{result.setWon ? 'NÄCHSTES SET' : 'NÄCHSTES LEG'}</button>}<button type="button" onClick={result.finished ? leaveMatch : () => setConfirmation("leave")}>ZUR MODUSAUSWAHL</button></section>}
    {winner&&result.finished&&<p role="status">{archiveMessage}</p>}
    {winner&&result.finished&&<MatchReport names={match.players.map(p=>p.name)} start={match.startScore}
      sets={sets?result.sets:null} score={sets?null:result.legs} started={started} ended={match.ended}
      partial={!started} legs={[...archive,completedLeg(match)]}/>}
    {dialogs}
  </main>
}

export default StandardGame

function Target({ label, value, change }) {
  return <label>{label}<select value={value} onChange={e => change(+e.target.value)}>
    {Array.from({ length: 99 }, (_, i) => <option key={i}>{i + 1}</option>)}
  </select></label>
}
