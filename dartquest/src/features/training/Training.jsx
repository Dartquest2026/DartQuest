import {CUSTOM_GAMES} from './customTrainingRules'
import { hubPlan, standardHubGame, standardRecord } from './hubTraining'
import { useHubGame } from './obsProfileSession'
import TrainingStartCountdown from './TrainingStartCountdown'
import { standardVisitCount } from './standardVisits'
import useCountdownAudio from './useCountdownAudio'
import {unlockTrainingAudio} from './trainingAudio'
import CustomTraining from './CustomTraining'
import {useEffect,useMemo,useRef,useState} from 'react'
import {ScoreKeypad} from '../campaignModes/components/CampaignGameUI'
import {TRAINING_TEMPLATES,createTrainingTask,describeTrainingTask,moveTrainingTask,updateTrainingTaskAt} from './trainingTemplates'
import {create201State,get201Average,get201CheckoutDartCounts,record201Visit} from './trainingGames/game201'
import {createBullFinisherState,recordBullFinisherVisit} from './trainingGames/bullFinisher'
import {advanceRandomCheckoutVisit,createRandomCheckoutState,getRandomCheckoutDartOptions,recordRandomCheckout} from './trainingGames/randomCheckout'
import {loadLocalTrainingSessions,loadTrainingSessions,clearActiveTrainingSession,loadActiveTrainingSession,saveActiveTrainingSession,saveTrainingSession} from './trainingStorage'
import {triggerHaptic} from '../settings/haptics'
import TrainingInfoModal from './TrainingInfoModal'
import './Training.css'
import './trainingMissButtons.css'

const makeState=task=>task.type==='201'?create201State(task.configuration):task.type==='bullFinisher'?createBullFinisherState(task.configuration):createRandomCheckoutState(task.configuration)
const resultLabel={direct:'+3 DIREKTES BULL',checkout:'+2 CHECKOUT',rescue:'+1 BULL-RETTUNG',miss:'0 KEIN FINISH'}
const bullFinisherActions=[
  {value:'direct',points:'3 PUNKTE',label:'DIREKTES BULL',description:'Bull 50 mit Dart 1'},
  {value:'checkout',points:'2 PUNKTE',label:'REGULÄRER CHECKOUT',description:'Double-Out mit Dart 2 oder 3'},
  {value:'rescue',points:'1 PUNKT',label:'BULL-RETTUNG',description:'Letzter Dart trifft Bull 50'},
  {value:'miss',points:'0 PUNKTE',label:'KEIN FINISH',description:'Kein Checkout und keine Bull-Rettung'},
]
const newId=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random()}`

function Chips({value,values,onChange,suffix=''}){return <div className="training-chips">{values.map(item=><button key={item} type="button" aria-pressed={Number(value)===item} onClick={()=>onChange(item)}>{item}{suffix}</button>)}</div>}

export function Config({task,onClose,onSave,actionLabel}){
  const [c,setC]=useState(task.configuration)
  const update=(key,value)=>setC(current=>({...current,[key]:value}))
  return <div className="training-sheet-backdrop" onClick={onClose}><section className="training-sheet" onClick={event=>event.stopPropagation()}>
    <span>SPIEL EINSTELLEN</span><h2>{task.title}</h2>
    {task.type==='201'&&<><label>DART-LIMIT<Chips value={c.dartLimit} values={[9,12,15,18]} onChange={value=>update('dartLimit',value)}/><small>{Number(c.dartLimit)/3} Aufnahmen</small></label><label>ERFOLGE ZUM ABSCHLUSS<Chips value={c.successGoal} values={[5,10,20]} onChange={value=>update('successGoal',value)}/></label></>}
    {task.type==='bullFinisher'&&<label>PUNKTE ZUM ABSCHLUSS<Chips value={c.pointsGoal} values={[10,20]} suffix=" PUNKTE" onChange={value=>update('pointsGoal',value)}/></label>}
    {task.type==='randomCheckout'&&<>
      <h3>BEREICH</h3><div className="training-range"><label>VON<input type="number" min="2" max="170" value={c.from} onChange={e=>update('from',e.target.value)}/></label><label>BIS<input type="number" min="2" max="170" value={c.to} onChange={e=>update('to',e.target.value)}/></label></div>
      <label>MAX. AUFNAHMEN<Chips value={c.maxVisits} values={[1,2,3]} onChange={value=>update('maxVisits',value)}/></label>
      <label>TRAININGSZIEL<div className="training-chips"><button aria-pressed={c.goalType!=='checkoutCount'} onClick={()=>update('goalType','time')}>ZEIT</button><button aria-pressed={c.goalType==='checkoutCount'} onClick={()=>update('goalType','checkoutCount')}>CHECKOUTS</button></div></label>
      {c.goalType!=='checkoutCount'?<label>ZEIT<Chips value={c.minutes} values={[10,15,20]} suffix=" MIN" onChange={value=>update('minutes',value)}/></label>:<label>ANZAHL CHECKOUT-AUFGABEN<Chips value={c.targetCheckoutCount} values={[10,20,30]} onChange={value=>update('targetCheckoutCount',value)}/><input type="number" min="1" max="200" value={c.targetCheckoutCount} onChange={e=>update('targetCheckoutCount',e.target.value)} aria-label="Eigene Checkout-Anzahl"/></label>}
    </>}
    <div className="training-sheet-actions"><button onClick={onClose}>ABBRECHEN</button><button onClick={()=>onSave(createTrainingTask(task.id,{configuration:c}))}>{actionLabel}</button></div>
  </section></div>
}

function Builder({profileId,onBack,onStart,activeSession,onResume}){
  const [selected,setSelected]=useState([]),[editing,setEditing]=useState(null),[infoId,setInfoId]=useState(null)
  useHubGame(profileId, hubPlan(selected))
  function toggle(template){const index=selected.findIndex(task=>task.id===template.id);if(index>=0){setSelected(current=>current.filter((_,itemIndex)=>itemIndex!==index));return}setEditing({task:createTrainingTask(template.id),index:null})}
  function save(task){setSelected(current=>editing.index==null?[...current,task]:updateTrainingTaskAt(current,editing.index,task));setEditing(null)}
  function move(index,direction){setSelected(current=>moveTrainingTask(current,index,direction))}
  return <main className="training-builder"><div className="training-builder-scroll"><header className="training-page-header"><button onClick={onBack}>‹</button><div><span>DARTQUEST</span><h1>Training erstellen</h1></div></header>{activeSession&&<button className="training-resume-button" onClick={onResume}>▶ TRAINING FORTSETZEN</button>}<section className="training-category"><h2>VERFÜGBARE ÜBUNGEN</h2><div>{TRAINING_TEMPLATES.map(template=>{const chosen=selected.some(task=>task.id===template.id);return <article className={chosen?'is-selected':''} key={template.id}><button className="training-template-toggle" aria-pressed={chosen} onClick={()=>toggle(template)}><i>{chosen?'−':'+'}</i><span><strong>{template.title}</strong><small>{template.description}</small></span></button><button className="training-template-info" type="button" aria-label={`${template.title} erklären`} onClick={()=>setInfoId(template.id)}>i</button></article>})}</div></section></div><div className="training-builder-bottom">{selected.length>0&&<section className="training-plan"><h2>DEIN TRAININGSPLAN</h2><div className="training-plan-scroll">{selected.map((task,index)=><div className="training-plan-entry" key={task.id}><b>{index+1}</b><span><strong>{task.title}</strong><small>{describeTrainingTask(task)}</small></span><button onClick={()=>setEditing({task,index})}>BEARBEITEN</button><button disabled={index===0} onClick={()=>move(index,-1)} aria-label={`${task.title} nach oben`}>↑</button><button disabled={index===selected.length-1} onClick={()=>move(index,1)} aria-label={`${task.title} nach unten`}>↓</button></div>)}</div></section>}<button className="training-start-button" disabled={!selected.length} onClick={()=>onStart(selected)}>TRAINING STARTEN</button></div>{editing&&<Config task={editing.task} onClose={()=>setEditing(null)} onSave={save} actionLabel={editing.index==null?'HINZUFÜGEN':'SPEICHERN'}/>}<TrainingInfoModal templateId={infoId} onClose={()=>setInfoId(null)}/></main>
}

function Stats({task,state,seconds,pauseButton}){
  if(task.type==='201')return <>{pauseButton}<div className="training-target">{state.remaining}</div><div className="training-metrics"><div><span>REST</span><strong>{state.remaining}</strong></div><div><span>DARTS</span><strong>{state.dartsThisRound} / {state.config.dartLimit}</strong></div><div><span>ERFOLGE</span><strong>{state.successes} / {state.config.successGoal}</strong></div></div><p>3-DART-AVERAGE · {get201Average(state).toFixed(2)}</p></>
  if(task.type==='bullFinisher')return <>{pauseButton}<div className="training-target">50 <small>REST</small></div><div className="training-metrics"><div><span>PUNKTE</span><strong>{state.points} / {state.pointsGoal}</strong></div><div><span>AUFNAHME</span><strong>{state.totalVisits+1}</strong></div></div></>
  const min=Math.floor(seconds/60),sec=seconds%60
  return <div className="random-checkout-hud">
    {state.config.goalType==='time'?<div className="standard-clock-row">{pauseButton}<div className={`training-timer ${seconds<=60?'is-urgent':seconds<=180?'is-warning':''}`}>{String(min).padStart(2,'0')}:{String(sec).padStart(2,'0')}</div></div>:<div className="random-task-progress">{pauseButton}<span>AUFGABE</span><strong>{Math.min(state.attempts.length+1,state.config.targetCheckoutCount)} / {state.config.targetCheckoutCount}</strong></div>}
    <span className="random-checkout-label">CHECKOUT</span><div className="training-target">{state.currentTarget}</div>
    <div className="training-metrics"><div><span>ERFOLGE</span><strong>{state.successes}{state.config.goalType==='checkoutCount'?` / ${state.config.targetCheckoutCount}`:''}</strong></div><div><span>PERFEKT</span><strong>{state.perfectCheckouts}</strong></div></div>
    <small>AUFNAHME {state.currentVisit} VON {state.config.maxVisits}</small>
  </div>
}

export function Game({tasks,players,activeProfile,onExit,initialSession,online}){
  const [taskIndex,setTaskIndex]=useState(()=>initialSession?.taskIndex??0),task=tasks[taskIndex]
  const [states,setStates]=useState(()=>initialSession?.states??players.map(()=>makeState(tasks[0])))
  const [active,setActive]=useState(()=>initialSession?.activePlayerIndex??0),[score,setScore]=useState(()=>initialSession?.score??''),[checkoutPrompt,setCheckoutPrompt]=useState(()=>initialSession?.checkoutPrompt??null),[history,setHistory]=useState(()=>initialSession?.undoHistory??[]),[notice,setNotice]=useState(()=>initialSession?.notice??''),[result,setResult]=useState(null),[taskResult,setTaskResult]=useState(()=>initialSession?.taskResult??null)
  const [nextCountdown,setNextCountdown]=useState(false)
  const [pausedAt,setPausedAt]=useState(()=>initialSession?.pausedAt??null)
  const timerDeadline=useRef(online?online.initial.start+task.configuration.minutes*60000:initialSession?.timerDeadline??null)
  function togglePause(){if(online||pendingAction)return;const now=Date.now();if(pausedAt==null){if(timed&&seconds>0)timerDeadline.current??=now+seconds*1000;setPausedAt(now)}else {const gap=Math.max(0,now-pausedAt);if(timed&&seconds>0)timerDeadline.current=(timerDeadline.current??pausedAt+seconds*1000)+gap;setTaskStartedAt(value=>value+gap);setPausedAt(null)}}
  const [seconds,setSeconds]=useState(()=>initialSession?.seconds??(task.type==='randomCheckout'&&task.configuration.goalType!=='checkoutCount'?task.configuration.minutes*60:0))
  const [taskStartedAt,setTaskStartedAt]=useState(()=>initialSession?.taskStartedAt??Date.now()),[pendingAction,setPendingAction]=useState(null),[leavePrompt,setLeavePrompt]=useState(false)
  const [finalActionUsed,setFinalActionUsed]=useState(()=>initialSession?.finalActionUsed??false)
  const expiredRef=useRef(false)
  const feedbackTimer=useRef(null)
  const sessionMeta=useRef(initialSession?{sessionId:initialSession.sessionId,startedAt:initialSession.startedAt,statisticIds:initialSession.statisticIds}:{sessionId:newId(),startedAt:new Date().toISOString(),statisticIds:tasks.map(()=>newId())})
  const state=states[active]
  const timed=task.type==='randomCheckout'&&task.configuration.goalType!=='checkoutCount'
  const hubPhase = pausedAt != null ? 'paused' : result || taskResult ? 'result' : 'Aufgabe ' + (taskIndex + 1)
  const [records, setRecords] = useState(() => loadLocalTrainingSessions(activeProfile?.id))
  useEffect(() => {
    let live = true
    loadTrainingSessions(activeProfile?.id).then(rows => { if (live) setRecords(rows) }).catch(() => {})
    return () => { live = false }
  }, [activeProfile?.id])
  const record = useMemo(() => players.length === 1
    ? standardRecord(task, records, initialSession?.statisticIds?.[taskIndex])
    : null, [task, records, initialSession, taskIndex, players.length])
  const hubResults = result?.playerResults.map(p => p.rawData) ?? states
  const hubEnded = result || taskResult || (timed && seconds === 0)
  const hubGame = {...standardHubGame(task, state, hubPhase, timed ? seconds : undefined, record),group:online?.group}
  useEffect(()=>{
    if(online)online.update(task.type==='bullFinisher'?state.points:state.successes,Boolean(result))
  },[online,state,task.type,result])
  useHubGame(activeProfile?.id, nextCountdown ? null : !hubEnded ? hubGame : {
    ...hubGame, phase: result || taskResult ? 'result' : 'final-entry',
    nextTitle: tasks[taskIndex + 1]?.title,
    results: hubResults.map((item, i) => ({
      name: players.length > 1 ? players[i].name : '',
      metrics: task.type === '201' ? { Erfolge: item.successes, Average: get201Average(item).toFixed(2) }
        : task.type === 'bullFinisher' ? { Punkte: item.points, Aufnahmen: item.totalVisits }
        : { Checkouts: item.successes + '/' + item.attempts.length, Perfekt: item.perfectCheckouts },
    })),
  })
  const timedFinal=timed&&seconds===0&&!result&&!taskResult
  useCountdownAudio(`standard-${taskIndex}`,seconds,timed&&!result&&!taskResult&&pausedAt==null)

  useEffect(()=>()=>window.clearTimeout(feedbackTimer.current),[])
  useEffect(()=>{if(result)return;const save=online?(id,data)=>localStorage.setItem(online.storageKey,JSON.stringify(data)):saveActiveTrainingSession;save(activeProfile?.id,{...sessionMeta.current,plan:tasks,taskIndex,gameMode:players.length>1?'versus':'solo',players,states,activePlayerIndex:active,seconds,pausedAt,timerDeadline:timerDeadline.current,finalActionUsed,score,checkoutPrompt,undoHistory:history,notice,taskResult,taskStartedAt})},[activeProfile?.id,active,checkoutPrompt,history,notice,players,result,score,seconds,pausedAt,finalActionUsed,states,taskIndex,taskResult,taskStartedAt,tasks,online])

  useEffect(()=>{if(task.type!=='randomCheckout'||task.configuration.goalType==='checkoutCount'||result||taskResult||seconds===0||pausedAt!=null)return;timerDeadline.current??=Date.now()+seconds*1000;const tick=()=>setSeconds(Math.max(0,Math.ceil((timerDeadline.current-Date.now())/1000)));const timer=setInterval(tick,250);window.addEventListener('focus',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick)}},[task.type,task.configuration.goalType,result,taskResult,seconds,pausedAt])
  useEffect(()=>{expiredRef.current=timedFinal},[timedFinal])

  function sessionResult(next,currentTask=task){const summaries=next.map((item,index)=>({playerId:players[index].id,playerName:players[index].name,gameId:currentTask.id,rawData:item}));return{id:sessionMeta.current.statisticIds[taskIndex],mode:players.length>1?'versus':'solo',plan:[currentTask],playerResults:summaries,totalScore:0,maxScore:0,percentage:0}}
  async function finish(next){const final=sessionResult(next);if(!online)clearActiveTrainingSession(activeProfile?.id);setResult(final);if(players.length===1)await saveTrainingSession(activeProfile?.id,final)}
  function endTimedTask(next){if(taskIndex===tasks.length-1)void finish(next);else void completePlanTask(next)}
  async function completePlanTask(next){setTaskResult({title:task.title,nextTitle:tasks[taskIndex+1].title});if(players.length===1)await saveTrainingSession(activeProfile?.id,sessionResult(next))}
  function continuePlan(){setNextCountdown(true)}
  function beginNextTask(){setNextCountdown(false);timerDeadline.current=null;setPausedAt(null);unlockTrainingAudio();setFinalActionUsed(false);expiredRef.current=false;const nextIndex=taskIndex+1;setTaskIndex(nextIndex);setStates(players.map(()=>makeState(tasks[nextIndex])));setActive(0);setHistory([]);setNotice('');setScore('');setTaskResult(null);setTaskStartedAt(Date.now());setSeconds(tasks[nextIndex].type==='randomCheckout'&&tasks[nextIndex].configuration.goalType!=='checkoutCount'?tasks[nextIndex].configuration.minutes*60:0)}
  function commit(nextState,label=''){if(expiredRef.current)setFinalActionUsed(true);setHistory(current=>[...current,{states:structuredClone(states),active,notice}]);let next=states.map((item,index)=>index===active?nextState:item);setNotice(label);setCheckoutPrompt(null);if(task.type==='randomCheckout'&&players.length>1){if(active===0)next[1]={...next[1],currentTarget:state.currentTarget};else next[0]={...next[0],currentTarget:nextState.currentTarget}}setStates(next);const completed=nextState.complete;if(task.type==='bullFinisher'&&players.length>1&&next.some(item=>item.complete)){const equalVisits=Math.max(...next.filter(item=>item.complete).map(item=>item.totalVisits));const waiting=next.findIndex(item=>item.totalVisits<equalVisits);if(waiting<0){finish(next);return}setActive(waiting);return}if(completed){if(players.length>1){finish(next);return}if(taskIndex===tasks.length-1)finish(next);else void completePlanTask(next);return}if(players.length>1&&!(task.type==='randomCheckout'&&nextState.currentVisit>1))setActive((active+1)%players.length)}
  function submit201(){const points=Number(score);if(!Number.isInteger(points)||points<0||points>180)return;const options=get201CheckoutDartCounts(state);if(points===state.remaining&&options.length){setCheckoutPrompt({points,options});return}commit(record201Visit(state,{score:points}),'AUFNAHME ERFASST');setScore('')}
  function checkout201(darts){if(!get201CheckoutDartCounts(state).includes(darts))return;commit(record201Visit(state,{score:state.remaining,darts,checkout:true}),`CHECKOUT · ${darts} DART${darts>1?'S':''}`);setScore('')}
  function undo(){if(timedFinal)setFinalActionUsed(false);const previous=history.at(-1);if(!previous)return;setStates(previous.states);setActive(previous.active);setNotice('LETZTE AUFNAHME ZURÜCKGENOMMEN');setHistory(current=>current.slice(0,-1));setCheckoutPrompt(null);setScore('')}
  function chooseRandomCheckout(darts){if(pendingAction||(timedFinal&&finalActionUsed))return;const success=Number.isInteger(darts),durationMs=Date.now()-taskStartedAt;const next=success?recordRandomCheckout(state,{success:true,dartsUsed:darts,durationMs}):advanceRandomCheckoutVisit(state,Math.random,durationMs);const completedAttempt=next.attempts.length>state.attempts.length;const label=success?`✓ ${(state.currentVisit-1)*3+darts} DART${darts>1?'S':''}`:completedAttempt?'✕ NICHT GESCHAFFT':`AUFNAHME ${next.currentVisit}`;setPendingAction({key:success?String(darts):'miss',success,label});triggerHaptic(success?'success':'error');feedbackTimer.current=window.setTimeout(()=>{commit(next,label);setPendingAction(null);if(completedAttempt)setTaskStartedAt(Date.now())},300)}
  function leaveForLater(){setLeavePrompt(false);onExit()}
  function endTraining(){if(!online)clearActiveTrainingSession(activeProfile?.id);setLeavePrompt(false);onExit()}

  if(nextCountdown)return <TrainingStartCountdown profileId={activeProfile?.id} onCancel={()=>setNextCountdown(false)} onComplete={beginNextTask}/>
  if(result)return <main className="training-results"><header><span>DARTQUEST TRAINING</span><h1>Training beendet</h1></header>{result.playerResults.map(player=><section key={player.playerId}><h2>{player.playerName}</h2><strong>{task.title}</strong><small>{task.type==='201'?`${player.rawData.successes} Erfolge · Ø ${get201Average(player.rawData).toFixed(2)}`:task.type==='bullFinisher'?`${player.rawData.points} Punkte · ${player.rawData.totalVisits} Aufnahmen`:`${player.rawData.successes}/${player.rawData.attempts.length} Checkouts · ${player.rawData.perfectCheckouts} perfekt`}</small></section>)}<button onClick={onExit}>TRAINING VERLASSEN</button></main>

  const randomDarts=task.type==='randomCheckout'?getRandomCheckoutDartOptions(state):[]
  return <main className="training-game" style={{'--training-player-color':players[active].color||'#42e695'}}><header><div><span>{online?'ONLINE':'AM ZUG'}</span><strong>{players[active].name}</strong></div><div><button disabled={pausedAt!=null||!history.length||(timedFinal&&!finalActionUsed)} onClick={undo}>UNDO</button><button onClick={()=>setLeavePrompt(true)}>BEENDEN</button></div></header>
   {online&&<div className="ot-board">{online.group.scores.map((p,i)=><div key={i}><span>{p.name}</span><strong>{p.score}</strong></div>)}</div>}
    <section className={`training-game-main${task.type==='randomCheckout'?' is-random-checkout'+(timedFinal?' is-timed-final':''):task.type==='201'?' is-201':task.type==='bullFinisher'?' is-bull-finisher':''}`}><h1>{task.type==='201'?`201 TRAINING · STUFE ${state.startValue}`:task.title}</h1><Stats task={task} state={state} seconds={seconds} pauseButton={<button className="standard-training-pause" aria-label={pausedAt==null?'Training pausieren':'Training fortsetzen'} aria-pressed={pausedAt!=null} disabled={Boolean(pendingAction)||Boolean(taskResult)||Boolean(result)} onClick={togglePause}>{pausedAt==null?'Ⅱ':'▶'}</button>}/><small className="standard-visit-live">{standardVisitCount(task.id,state)??'–'} Aufnahmen insgesamt</small>{notice&&<p className="training-notice">{notice}</p>}
      {pausedAt!=null&&<p className="training-paused-note">PAUSIERT · Zeit und Eingaben angehalten</p>}<div className="standard-training-inputs" inert={pausedAt!=null}>
      {task.type==='201'&&<><div className="training-x01-history"><header><span>SCORE</span><span>REST</span><span>DARTS</span></header>{state.visits.slice(-4).map((visit,index)=><div key={`${visit.createdAt}-${index}`}><strong>{visit.bust?'BUST':visit.enteredScore}</strong><span>{visit.rest}</span><small>{visit.darts}</small></div>)}</div><ScoreKeypad value={score} onChange={setScore} onConfirm={submit201} disabled={false} fill checkoutDartCounts={get201CheckoutDartCounts(state)} onCheckoutLongPress={checkout201}/></>}
      {task.type==='bullFinisher'&&<div className="bull-finisher-actions">{bullFinisherActions.map(action=><button key={action.value} className={`is-${action.value}${action.value==='miss'?' training-miss-action':''}`} onClick={()=>commit(recordBullFinisherVisit(state,action.value,action.value==='direct'?1:3),resultLabel[action.value])}><strong>{action.points}</strong><span>{action.label}</span><small>{action.description}</small></button>)}</div>}
      {task.type==='randomCheckout'&&<>{timedFinal&&<div className="standard-final-note" role="status"><strong>ZEIT ABGELAUFEN · LETZTE EINGABE</strong><span>{finalActionUsed?'Letzte Aufnahme erfasst. Jetzt fertigstellen.':'Du kannst noch deine letzte Aufnahme erfassen.'}</span></div>}<div className="random-checkout-history"><h2>LETZTE AUFGABEN</h2><header><span>CHECKOUT</span><span>ERGEBNIS</span><span>INFO</span></header>{state.attempts.slice(-3).map(attempt=><div key={`${attempt.timestamp}-${attempt.order}`} className={attempt.success?'is-success':'is-failure'}><strong>{attempt.target}</strong><span>{attempt.success?`✓ ${attempt.dartsUsed} DART${attempt.dartsUsed>1?'S':''}`:'✕ NICHT GESCHAFFT'}</span><small>{attempt.perfect?'PERFEKT · ':''}{attempt.durationMs!=null?`${(attempt.durationMs/1000).toFixed(1)} s`:''}</small></div>)}</div><div className="random-checkout-actions">{[1,2,3].map(n=><button key={n} className={pendingAction?.key===String(n)?'is-pressed':''} disabled={Boolean(pendingAction)||(timedFinal&&finalActionUsed)||!randomDarts.includes(n)} onClick={()=>chooseRandomCheckout(n)}>{n} DART{n>1?'S':''}</button>)}<button className={`random-checkout-fail training-miss-action${pendingAction?.key==='miss'?' is-pressed':''}`} disabled={Boolean(pendingAction)||(timedFinal&&finalActionUsed)} onClick={()=>chooseRandomCheckout(null)}>{state.currentVisit<state.config.maxVisits?'NÄCHSTE AUFNAHME':'NICHT GESCHAFFT'}</button></div>{timedFinal&&<button className="standard-final-finish" disabled={Boolean(pendingAction)} onClick={()=>endTimedTask(states)}>FERTIG · ERGEBNIS SPEICHERN</button>}{pendingAction&&<div className={`random-action-feedback ${pendingAction.success?'is-success':'is-failure'}`}>{pendingAction.label}</div>}</>}
    </div></section>
    {checkoutPrompt&&<div className="checkout-dialog dq-checkout-dialog"><section role="dialog" aria-modal="true"><span>DOUBLE OUT</span><h2>Mit wie vielen Darts ausgecheckt?</h2><div className="checkout-dart-choice">{[1,2,3].map(dart=><button key={dart} disabled={!checkoutPrompt.options.includes(dart)} onClick={()=>checkout201(dart)}>{dart}</button>)}</div><button className="training-miss-action" onClick={()=>{commit(record201Visit(state,{score:checkoutPrompt.points}),'BUST');setScore('')}}>KEIN CHECKOUT · BUST</button><button onClick={()=>setCheckoutPrompt(null)}>ABBRECHEN</button></section></div>}
    {taskResult&&<div className="training-task-result"><section><span>ÜBUNG ABGESCHLOSSEN</span><h2>{taskResult.title}</h2><p>Als Nächstes: {taskResult.nextTitle}</p><button onClick={continuePlan}>WEITER</button></section></div>}
    {leavePrompt&&<div className="training-leave-backdrop"><section role="alertdialog" aria-modal="true"><h2>Training verlassen?</h2>{!online&&<><p>Du kannst deinen aktuellen Stand später exakt fortsetzen.</p><button onClick={leaveForLater}>SPÄTER FORTSETZEN</button></>}<button className="is-danger" onClick={endTraining}>TRAINING BEENDEN</button><button onClick={()=>setLeavePrompt(false)}>ABBRECHEN</button></section></div>}
  </main>
}

function StandardTraining({activeProfile,players,onBack}){
  const normalized=useMemo(()=>players?.length?players.map((p,i)=>({...p,id:p.id??i+1,name:p.name?.trim()||`Spieler ${i+1}`})):[{id:1,name:activeProfile?.name||'Spieler 1',color:'#42e695'}],[activeProfile,players])
  const [view,setView]=useState('builder'),[tasks,setTasks]=useState([]),[resumeSession,setResumeSession]=useState(null),[activeSession]=useState(()=>loadActiveTrainingSession(activeProfile?.id))
  if(view==='countdown')return <TrainingStartCountdown profileId={activeProfile?.id} onCancel={()=>setView('builder')} onComplete={()=>{clearActiveTrainingSession(activeProfile?.id);setView('game')}}/>
  if(view==='game')return <Game tasks={tasks} players={resumeSession?.players??normalized} activeProfile={activeProfile} initialSession={resumeSession} onExit={onBack}/>
  return <Builder profileId={activeProfile?.id} onBack={onBack} activeSession={activeSession} onResume={()=>{unlockTrainingAudio();setTasks(activeSession.plan);setResumeSession(activeSession);setView('game')}} onStart={plan=>{unlockTrainingAudio();setResumeSession(null);setTasks(plan);setView('countdown')}}/>
}

export default function Training({activeProfile,players,onBack}) {
  const [classic,setClassic]=useState(false)
  const [plan,setPlan]=useState([])
  const [turn,setTurn]=useState(0)
  const [phase,setPhase]=useState('list')
  const [results,setResults]=useState({})
  const [start,setStart]=useState(null)
  const multi=players?.length>1
  const index=Math.floor(turn/(players?.length||1))
  const task=plan[index]
  const current=multi?turn%players.length:0
  const unit=task?.id==='around-the-clock'?'Fehlwürfe':task?.id==='focus-switch'?'Combos':'Pkt.'
  const label=CUSTOM_GAMES.find(g=>g.id===task?.id)?.title
  const scores=players?.map((p,i)=>({name:p.name,me:current===i,score:results[index]?.[i]??0,done:results[index]?.[i]!=null,online:true,ready:true}))
  const group={title:label,stage:phase==='summary'?'Ergebnis':'Lokal',unit,scores}
  useHubGame(activeProfile?.id,task&&['handoff','summary'].includes(phase)?{mode:'Lokales Training',progress:label,group}:null)
  if(classic)return <StandardTraining activeProfile={activeProfile} players={players} onBack={()=>setClassic(false)}/>
  const extra=<button className="training-metronome-launch" onClick={()=>setClassic(true)}>201 · Bull Finisher · Random Checkout ›</button>
  if(!multi||phase==='list')return <CustomTraining activeProfile={activeProfile} onBack={onBack} extra={extra} planner={!multi?null:{
    label:'ABWECHSELND TRAINIEREN',plan,submit:list=>{setResults({});setTurn(0);setPlan(list);setPhase('handoff')}
  }}/>
  if(phase==='count')return <TrainingStartCountdown profileId={activeProfile.id} onCancel={()=>setPhase('handoff')} onComplete={()=>{setStart(Date.now());setPhase('play')}}/>
  if(phase==='play')return <CustomTraining activeProfile={activeProfile} key={turn} online={{
    local:true,player:players[current].name,group,storageKey:'dq-local-'+start,
    initial:{id:'local-'+start,start,task:{...task,game:task.id}},
    update:(score,done)=>{if(done)setResults(old=>old[index]?.[current]===score?old:{...old,[index]:{...old[index],[current]:score}})},
    leave:()=>{if(current===players.length-1)setPhase('summary');else{setTurn(turn+1);setPhase('handoff')}}
  }} onBack={onBack}/>
  return <main className="custom-training ot-room"><section>
    <p>LOKAL · ÜBUNG {index+1} / {plan.length}</p><h1>{label}</h1>
    <h2>{phase==='summary'?'Ergebnis':players[current].name+' ist dran'}</h2>
    {scores.map((p,i)=><p key={i}>{p.name} · {p.done?p.score+' '+unit:'–'}</p>)}
    {phase==='summary'?(plan[index+1]&&<button className="ot-primary" onClick={()=>{setTurn(turn+1);setPhase('handoff')}}>Nächste Übung</button>):
    <button className="ot-primary" onClick={()=>{unlockTrainingAudio();setPhase('count')}}>Jetzt starten</button>}
    <button onClick={()=>setPhase('list')}>Zur Trainingsliste</button>
  </section></main>
}
