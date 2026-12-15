import {useEffect,useRef,useState} from 'react'
import {supabase} from '../../lib/supabase'
import MatchReport from '../standardGames/MatchReport'
import {onlineReport,timeline} from './historyModel'
import {localHistory,syncReports} from './historyStorage'
import './History.css'

const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short'})
const pageSize=25

export default function History({uid,back}){
  const [filter,choose]=useState('Alle')
  const [local,setLocal]=useState([])
  const [remote,setRemote]=useState([])
  const [selected,select]=useState(null)
  const [more,setMore]=useState(false)
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [storageError,setStorageError]=useState('')
  const [page,setPage]=useState(0)
  const [retry,reload]=useState(0)
  const view=useRef(null)
  const offset=useRef(0)

  useEffect(()=>{
    let live=true
    function refresh(){
      syncReports(uid).then(()=>localHistory(uid)).then(rows=>{if(live)setLocal(rows)}).catch(()=>{})
    }
    localHistory(uid).then(data=>{if(live){setLocal(data);if(data.some(row=>row.pending))refresh()}}).catch(()=>{
      if(live)setStorageError('Der lokale Verlauf ist auf diesem Gerät nicht verfügbar.')
    })
    window.addEventListener('online',refresh)
    return ()=>{live=false;window.removeEventListener('online',refresh)}
  },[uid,retry])

  useEffect(()=>{
    const controller=new AbortController()
    async function load(){
      const query=supabase.from('x01_history').select('*').eq('owner',uid)
      if(filter!=='Alle')query.eq('source',filter)
      const {data,error}=await query.order('ended',{ascending:false}).order('source').order('id')
        .range(page*pageSize,page*pageSize+pageSize).abortSignal(controller.signal)
      if(controller.signal.aborted)return
      if(error)setError('Profilverlauf konnte nicht geladen werden.')
      else{
        setRemote(old=>[...(page?old:[]),...data.slice(0,pageSize).map(r=>({...r,start:r.points,sets:r.by_sets?r.tally:null,score:r.by_sets?null:r.tally}))])
        setMore(data.length>pageSize)
      }
      setBusy(false)
    }
    load().catch(()=>{if(!controller.signal.aborted){setError("Profilverlauf konnte nicht geladen werden.");setBusy(false)}})
    return ()=>controller.abort()
  },[uid,page,retry,filter])

  async function open(item){
    offset.current=view.current.scrollTop
    if(!item.legs){
      setBusy(true)
      const {data,error}=item.source==='Lokal'
        ?await supabase.from('x01_local_results').select('report').eq('owner',uid).eq('id',item.id).single()
        :await supabase.from('quick_duels').select('*').eq('id',item.id).eq('status','finished').single()
      setBusy(false)
      if(error||!data){setError('Die Auswertung konnte nicht geladen werden.');return}
      item=item.source==='Lokal'?data.report:onlineReport(data)
    }
    select(item)
    view.current?.scrollTo(0,0)
  }
  function goBack(){
    if(!selected)return back()
    select(null)
    requestAnimationFrame(()=>view.current?.scrollTo(0,offset.current))
  }
  const items=timeline([...remote,...local],filter)
  return <main className="custom-training dq-history" ref={view}>
    <header className="training-page-header"><button aria-label="Zurück" onClick={goBack}>‹</button>
      <div><span>STATISTIK · X01</span><h1>{selected?selected.source+' · '+selected.start:'Spielverlauf'}</h1></div>
    </header>
    {selected?<><MatchReport {...selected}/><button className="dq-history-retry" onClick={goBack}>Zurück zum Verlauf</button></>:<>
      <div className="dq-history-filters">{['Alle','Lokal','Online'].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{if(f!==filter){setRemote([]);setError('');setPage(0);setBusy(true);setMore(false);choose(f)}}}>{f}</button>)}</div>
      {(storageError||error)&&<p role="alert">{storageError} {error} <button className="dq-history-retry" onClick={()=>{setError('');setStorageError('');reload(n=>n+1)}}>Erneut versuchen</button></p>}
      <div className="dq-history-list">
        {items.map(item=><button key={item.source+item.id} disabled={busy&&!item.legs} onClick={()=>open(item)}>
          <span><small>{item.source} · {item.start} · {item.sets?'Sets':'Legs'}</small><time>{date.format(new Date(item.ended))}</time></span>
          {item.names.map((name,i)=><span className={item.winner===i?'winner':''} key={i}>{name}<strong>{(item.sets??item.score)[i]}</strong></span>)}
          <b>{item.pending?'Nur auf diesem Gerät · Auswertung':item.partial?'Teilauswertung':'Auswertung ansehen'} ›</b>
        </button>)}
      </div>
      {busy?<p role="status">Lade Spielverlauf …</p>:!items.length&&!error&&!storageError?<p>Noch keine abgeschlossenen X01-Partien.</p>:null}
      {more&&!busy&&!error&&<button className="dq-history-retry" onClick={()=>{setBusy(true);setPage(n=>n+1)}}>Ältere Partien laden</button>}
    </>}
  </main>
}
