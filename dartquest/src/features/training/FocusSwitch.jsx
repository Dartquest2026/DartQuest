import {useState} from 'react'
import {focusStats,focusVariant,focusPositionStats} from './focusSwitchRules'

export function FocusOptions({value=2,onChange,disabled=false,history=false}) {
 if(!history)return <p className="focus-options">Drei Ziele · Treffer wechseln · Nach drei Fehlversuchen ein neues Ziel</p>
 return <div className="focus-options"><span className="bulls-eyebrow">ZIELFELDER PRO AUFGABE</span><div className="training-chips">{[2,3].map(size=><button key={size} disabled={disabled} aria-pressed={size===value} onClick={()=>onChange(size)}>{focusVariant(size)}</button>)}</div></div>
}

export function FocusAccuracy({run}) {
 const stats=focusPositionStats(run)
 const percent=(hits,total)=>total?`${(hits/total*100).toLocaleString('de-DE',{maximumFractionDigits:1})} %`:'–'
 return <section className="focus-accuracy"><h3>TREFFER JE ZIELPOSITION</h3><div className="focus-position-stats">{stats.positions.map((position,index)=><div key={index}><span>{index+1}. Ziel</span><strong>{position.hits} / {position.total}</strong><b>{percent(position.hits,position.total)}</b></div>)}</div>{stats.unknown>0&&<p>{stats.unknown} frühere Aufnahmen enthalten keine eindeutige Zuordnung zu einzelnen Zielen.</p>}{stats.fields.length>0&&<details><summary>Treffer je Zielfeld</summary><div className="focus-field-stats">{stats.fields.map(field=><div key={field.label}><strong>{field.label}</strong><span>{field.hits} / {field.total} Treffer</span><b>{percent(field.hits,field.total)}</b></div>)}</div></details>}</section>
}

export function FocusDetails({run,showEntries=false}) {
 const stats=focusStats(run)
 return <><p>{focusVariant(stats.size)} · Maximal drei Pfeile pro Aufgabe</p><div className="statistics-grid">{stats.counts.map((count,hits)=><div key={hits}><span>{hits===stats.size?'COMBO GESCHAFFT':`${hits} GETROFFEN`}</span><strong>{count}</strong></div>)}<div><span>ERFOLGSQUOTE</span><strong>{stats.accuracy.toLocaleString('de-DE',{maximumFractionDigits:1})} %</strong></div></div><FocusAccuracy run={run}/>{showEntries&&<details><summary>Alle Aufgaben anzeigen</summary><ol>{(run.focusAttempts??[]).map((attempt,index)=><li key={index}>{attempt.kind==='single'?'Single-Runde · ':''}{attempt.fields.join(' → ')}{attempt.kind==='single'||attempt.kind==='switch'?'':` · Rest ${attempt.rest}`} · {Array.isArray(attempt.targetHits)?attempt.fields.map((field,i)=>`${field} ${attempt.targetHits[i]?'✓':'–'}`).join(' · '):attempt.hits===stats.size?'Combo geschafft':`${attempt.hits} getroffen`}</li>)}</ol></details>}</>
}

export default function FocusSwitchPlay({run,onResult}) {
 const [selected,setSelected]=useState(()=>run.focusTask.fields.map(()=>false))
 const easy=run.focusTask.difficulty==='easy'
 const stats=focusStats(run)
 const done=run.phase==='final-entry'&&run.visits.length>run.finalVisitBase
 const count=selected.filter(Boolean).length
 function toggle(index){setSelected(values=>values.map((value,i)=>i===index?!value:value))}
 function confirm(){onResult(count?selected:selected.map(()=>true))}
 return <div className="focus-play focus-position-play">
  <div className={`focus-task${easy?' is-easy-round':''}`}>
   <div className="focus-sticky-targets" aria-label="Aktuelle Zielfolge">{run.focusTask.fields.map((field,index)=><div key={index} data-misses={run.focusTask.misses?.[index]??0}><small>ZIEL {index+1}</small><strong>{field}</strong>{run.focusVersion===2&&<><span className="focus-miss-meter" aria-label={(run.focusTask.misses?.[index]??0)+' von 3 Fehlversuchen'}>{[0,1,2].map(n=><i key={n} className={n<(run.focusTask.misses?.[index]??0)?'is-filled':''}/>)}</span><em>{run.focusTask.misses?.[index]===2?'Letzter Versuch':(run.focusTask.misses?.[index]??0)+' / 3'}</em></>}</div>)}</div>
  </div>
  <div className="focus-result-entry">
   <p>Getroffene Felder markieren und speichern.</p>
   <div className="focus-target-checks" style={{gridTemplateColumns:`repeat(${stats.size},minmax(0,1fr))`}}>{run.focusTask.fields.map((field,index)=><button key={index} type="button" aria-label={`${index+1}. Ziel ${field} getroffen`} aria-pressed={selected[index]} disabled={done} onClick={()=>toggle(index)}><small>{index+1}. ZIEL</small><strong>{field} {selected[index]?'✓':''}</strong></button>)}</div>
   <div className="focus-result-buttons"><button disabled={done} className="is-miss training-miss-action" onClick={()=>onResult(selected.map(()=>false))}>KEIN TREFFER</button><button disabled={done} className="is-complete" onClick={confirm}>{count>0&&count<stats.size?`${count} TREFFER SPEICHERN`:'COMBO GESCHAFFT'}</button></div>
  </div>
  {done&&<p className="focus-help" role="status">Letzte Aufnahme erfasst. Du kannst sie noch rückgängig machen.</p>}
 </div>
}
