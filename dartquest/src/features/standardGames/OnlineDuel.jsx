import Career from '../profile/Career'
import { useDisplay } from '../boardDisplay/display'
import StarterDialog from './StarterDialog'
import {matchFeed} from './liveStats'
import { useHubGame } from '../training/obsProfileSession'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { searchProfiles } from '../community/communityStorage'
import OnlineMatch from './OnlineMatch'
import {legStats} from './onlineStats'

const table = () => supabase.from('quick_duels')

export function Search({ invite, busy, local = false, excluded = [] }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (query.trim().length < 2) return
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const players = await searchProfiles(query.trim())
        if (!stale) {
          setResults(players)
          setNotice(players.length ? '' : 'Keine Treffer')
        }
      } catch {
        if (!stale) setNotice('Suche fehlgeschlagen. Bitte erneut versuchen.')
      }
    }, 350)
    return () => { stale = true; clearTimeout(timer) }
  }, [query])
  return <>
    <label>Registrierte Spieler suchen
      <input placeholder="Mindestens zwei Zeichen" value={query} maxLength={40}
        onChange={e => { setQuery(e.target.value); setResults([]); setNotice('') }} />
    </label>
    <div role="status">{notice}</div>
    {results.filter(p => !excluded.includes(p.profileId)).map(p => <div key={p.profileId}><Career id={p.profileId} identity/><button className="standard-primary" disabled={busy}
      onClick={() => invite(local ? p : p.profileId)}>{p.name} · Level {p.playerLevel} {local ? 'auswählen' : 'einladen'}</button></div>)}
  </>
}

function format(row) {
  return [row.points, 'Double Out', row.legs_needed + ' Gewinnlegs' +
    (row.sets_needed ? ' pro Set · ' + row.sets_needed + ' Gewinnsets' : '')].join(' · ')
}

export default function OnlineDuel({ profile, rules, points, legs, sets, back, roomDuel }) {
  const [rows, setRows] = useState([])
  const [selected, select] = useState(roomDuel ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const game = rows.find(row => row.id === selected && (row.status!=='finished'||'leg_log' in row))
  useDisplay('visit',game ? {last:game.leg_log?.at(-1),recent:game.leg_log?.filter(v=>v.player===game.turn_no-1).slice(-3)} : null)
  useHubGame(profile?.id, game && game.starter_chosen!==false && ['playing', 'finished'].includes(game.status) ? {
    mode: 'Online ' + game.points, start: game.points, active: game.turn_no - 1,
    target: game.legs_needed, sets: game.sets_needed, finished: game.status === 'finished',
    players: game.names.map((name, i) => ({ name, stats:game.match_started?matchFeed(game.previous_legs??[],game.leg_log,i):undefined, avg:legStats(game,i).avg, count:legStats(game,i).darts, score: game.scores[i], legs: game.legs[i], sets: game.sets[i] })),
  } : null)
  const uid = profile?.id

  useEffect(() => {
    let stale = false
    let timer
    async function refresh() {
      const fields='id,status,revision,host,guest,names,points,legs_needed,sets_needed,changed,turn_no,scores,legs,sets,visit,last_play'
      const query=table().select(selected?fields+',leg_log,starter,starter_chosen,match_started,previous_legs':fields)
      const { data, error } = await (selected ? query.eq('id', selected) :
        query.neq('status', 'closed').gte('changed', new Date(Date.now() - 86400000).toISOString())
          .order('changed', { ascending: false }))
      if (stale) return
      setOffline(Boolean(error))
      if (data) setRows(prev => data.map(row => {
        const newer = prev.find(p => p.id === row.id && p.revision > row.revision)
        return newer || row
      }))
      if(!selected||!['finished','closed'].includes(data?.[0]?.status))timer = setTimeout(refresh, selected ? 1500 : 4000)
    }
    refresh()
    return () => { stale = true; clearTimeout(timer) }
  }, [selected])

  async function send(request, inviting = false) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { data, error } = await request.select().single()
      if (error) throw error
      setRows(prev => {
        if(prev.some(r=>r.id===data.id&&r.revision>data.revision))return prev
        return [data, ...prev.filter(r => r.id !== data.id)]
      })
      if(roomDuel && data.status==='closed')back()
      else select(data.status === 'closed' ? null : data.id)
    } catch {
      setError(inviting ? 'Einladung fehlgeschlagen. Prüfe offene Duelle oder versuche es später erneut.' :
        'Aktion nicht bestätigt. Bitte prüfe den aktuellen Spielstand.')
    } finally { setBusy(false) }
  }
  function act(row, action) {
    return send(table().update({ action }).eq('id', row.id).eq('revision', row.revision))
  }
  const me = game?.host === uid ? 0 : 1
  const turn = game?.turn_no - 1
  const playing = game?.status === 'playing'
  const waiting = game?.status === 'waiting'
  useEffect(()=>{
    if(game?.status)window.dispatchEvent(new Event('dq-resume'))
  },[game?.status])
  if(playing&&game.starter_chosen===false)return <StarterDialog names={game.names}
    waiting={me!==0} busy={busy} error={offline?'Verbindung unterbrochen …':error}
    onBack={()=>roomDuel?back():select(null)}
    onChoose={index=>send(supabase.rpc('choose_x01_starter',{
      duel_id:game.id,expected_revision:game.revision,player_no:index+1
    }))}/>
  if(playing||game?.status==='finished')return <OnlineMatch {...{game,me,busy,offline,error}}
    back={()=>roomDuel?back():select(null)}
    close={()=>{if(window.confirm('Duell für beide beenden?'))act(game,'close')}}
    onCorrect={(entry_no,new_points)=>send(supabase.rpc('correct_x01',{
      duel_id:game.id,expected_revision:game.revision,entry_no,new_points
    }))}
    onVisit={darts=>send(supabase.rpc('quick_visit',{
      duel_id:game.id,expected_revision:game.revision,
      throws_in_visit:darts.map(dart=>dart.segment+':'+dart.multiplier)
    }))}/>
  return <main className="standard-game">
    <header><button aria-label="Zurück" disabled={busy} onClick={() => {
      setError('')
      if (roomDuel) back()
      else if (selected) select(null)
      else back()
    }}>‹</button><div><span>SCHNELLES SPIEL</span><h1>Online-Duell</h1></div></header>
    {offline && <p role="alert">Verbindung unterbrochen. Neuer Versuch läuft …</p>}
    {error && <p role="alert">{error}</p>}
    {!game && roomDuel ? <p>Duell wird geladen …</p> : !game ? <>
      <section className="standard-panel">
        <h2>Meine Duelle</h2>
        <p>Einladungen und Partien bleiben nach der letzten Aktion 24 Stunden offen.</p>
        {rows.filter(r => r.status !== 'closed').map(r => <button key={r.id} className="standard-primary"
          onClick={() => select(r.id)}>{r.status === 'waiting' ? (r.host === uid ? 'Gesendet' : 'Einladung') :
            r.status === 'finished' ? 'Beendet' : 'Weiterspielen'} · {r.names[r.host === uid ? 1 : 0]} · {r.points}</button>)}
      </section>
      <section className="standard-panel">
        <h2>Neues Duell</h2>
        <p>Du beginnst. Dein Gegner nimmt unter „Online-Duell“ an. Ihr tragt eure Würfe selbst ein.</p>
        {rules}
        <Search busy={busy} invite={guest => send(table().insert({ guest, points, legs_needed: legs, sets_needed: sets }), true)} />
      </section>
    </> : <>
      <p>{format(game)}</p>
      <section className="standard-scoreboard">{game.names.map((name, i) =>
        <article key={i} className={turn === i ? 'active' : ''}>
          <span>{name}{i === me ? ' (Du)' : ''}</span><strong>{game.scores[i]}</strong>
          <small>Legs {game.legs[i]} {game.sets_needed > 0 && <>· Sets {game.sets[i]}</>}</small>
        </article>)}</section>
      <p className="standard-live" aria-live="polite">
        {waiting && (me === 0 ? 'Warte auf Annahme …' : 'Du wurdest eingeladen.')}
        {game.status === 'closed' && 'Duell geschlossen'}
      </p>
      {game.last_play.includes("gewinnt das Set") && <p>{game.last_play}</p>}
      {waiting && me === 1 && <button className="standard-primary" disabled={busy} onClick={() => act(game,'accept')}>Annehmen</button>}
      {(playing || waiting) && <button className="standard-primary" disabled={busy} onClick={() => {
        if (!playing || window.confirm('Duell für beide beenden?')) act(game, 'close')
      }}>{playing ? 'Duell abbrechen' : me ? 'Ablehnen' : 'Einladung zurückziehen'}</button>}
    </>}
  </main>
}
