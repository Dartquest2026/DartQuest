import {useSocial} from '../training/useRoomInbox'
import { useEffect, useState } from 'react'
import Leaderboard from '../leaderboard/Leaderboard'
import GlobalLeaderboard from '../leaderboard/GlobalLeaderboard'
import OnlineTraining from '../training/OnlineTraining'
import { getFriends, respondToFriendRequest, respondToGroupInvite, searchProfiles, sendFriendRequest } from './communityStorage'
import './Community.css'
import PlayerAvatar from '../../shared/components/PlayerAvatar'

const communityItems = [
  { id: 'leaderboard', icon: '🏆', title: 'RANGLISTE', description: 'Vergleiche dich mit anderen Spielern' },
  { id: 'groups', icon: '👥', title: 'GRUPPEN', description: 'Erstelle Gruppen oder tritt einer Gruppe bei' },
  { id: 'friends', icon: '🤝', title: 'FREUNDE', description: 'Verwalte deine Freunde und finde Spieler' },
  { id: 'requests', icon: '🔔', title: 'ANFRAGEN', description: 'Freundschafts- und Gruppeneinladungen' },
  { id: 'tournaments', icon: '🎯', title: 'TURNIERE', description: 'Private und öffentliche Turniere', comingSoon: true },
]

function Header({ title, onBack }) {
  return <header className="community-subpage-header"><button type="button" onClick={onBack} aria-label="Zurück zur Community">‹</button><div><span>COMMUNITY</span><h1>{title}</h1></div></header>
}

function PlayerRow({ player, action, friend }) {
  const {online,notice}=useSocial()
  const here=online.includes(player.profileId)
  return <article className="community-player-row"><PlayerAvatar className="community-player-avatar" name={player.name} avatarPath={player.avatarPath} /><div><strong>{player.name}</strong>{friend&&<small style={{color:notice?"#bbc5ce":here?"#82edb7":"#9faab4"}}>● {notice?"Unbekannt":here?"Online":"Offline"}</small>}<small>LVL {player.playerLevel} · {player.xp.toLocaleString('de-DE')} XP</small></div>{action && <button type="button" onClick={() => action.onClick(player)}>{action.label}</button>}</article>
}

function FriendsPage({ onBack, activeProfile }) {
  const [invite,setInvite]=useState(null)
  const [friends, setFriends] = useState([])
  const [results, setResults] = useState([])
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { getFriends().then(setFriends).catch((error) => setMessage(error.message)).finally(() => setLoading(false)) }, [])
  useEffect(() => {
    if (query.trim().length < 2) return undefined
    const timer = window.setTimeout(() => searchProfiles(query).then(setResults).catch((error) => setMessage(error.message)), 300)
    return () => window.clearTimeout(timer)
  }, [query])
  if(invite)return <OnlineTraining activeProfile={activeProfile} friend={invite} onBack={()=>setInvite(null)}/>
  async function addFriend(player) {
    try { await sendFriendRequest(player.profileId); setMessage('Freundschaftsanfrage gesendet.') }
    catch (error) { setMessage(error.message) }
  }
  return <main className="community-screen"><Header title="Freunde" onBack={onBack} />
    <label className="community-search"><span>⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Spieler suchen" /></label>
    {message && <p className="community-message">{message}</p>}
    {query.trim().length >= 2 ? <section className="community-list"><h2>SUCHERGEBNISSE</h2>{results.map((player) => <PlayerRow key={player.profileId} player={player} action={{ label: 'HINZUFÜGEN', onClick: addFriend }} />)}{!results.length && <p className="community-list-empty">Keine Spieler gefunden.</p>}</section>
      : <section className="community-list"><h2>FREUNDE</h2>{loading && <p className="community-list-empty">Freunde werden geladen …</p>}{!loading && !friends.length && <p className="community-list-empty">Noch keine Freunde hinzugefügt.</p>}{friends.map((friend) => <PlayerRow key={friend.profileId} player={friend} friend action={{label:"Einladen",onClick:setInvite}} />)}</section>}
  </main>
}

function RequestsPage({ onBack, requests, onRequestsChanged }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [pendingRejection, setPendingRejection] = useState(null)
  async function respond(request, accept) {
    setBusy(request.id); setMessage('')
    try {
      if (request.type === 'friend') await respondToFriendRequest(request.id, accept)
      else await respondToGroupInvite(request.id, accept)
      setMessage(accept ? (request.type === 'friend' ? 'Ihr seid jetzt Freunde.' : 'Du bist der Gruppe beigetreten.') : 'Anfrage abgelehnt.')
      await onRequestsChanged()
      return true
    } catch (error) {
      setMessage(error.message)
      return false
    } finally { setBusy('') }
  }
  async function confirmRejection() {
    if (!pendingRejection || busy) return
    if (await respond(pendingRejection, false)) setPendingRejection(null)
  }
  function cancelRejection() {
    if (!busy) setPendingRejection(null)
  }
  return <main className="community-screen"><Header title="Anfragen" onBack={onBack} /><section className="community-list"><h2>OFFENE ANFRAGEN</h2>{message && <p className="community-message">{message}</p>}{!requests.length && <p className="community-list-empty">Keine offenen Anfragen</p>}{requests.map((request) => <article className="community-request" key={request.id}><span>{request.type === 'friend' ? '🤝' : '👥'}</span><div><small>{request.type === 'friend' ? 'FREUNDSCHAFTSANFRAGE' : 'GRUPPENEINLADUNG'}</small><strong>{request.type === 'friend' ? `${request.senderName} möchte dein Freund werden.` : `${request.senderName} lädt dich in die Gruppe „${request.groupName}“ ein.`}</strong><div><button disabled={busy === request.id} onClick={() => respond(request, true)}>{request.type === 'friend' ? 'ANNEHMEN' : 'BEITRETEN'}</button><button disabled={busy === request.id} onClick={() => setPendingRejection(request)}>ABLEHNEN</button></div></div></article>)}</section>{pendingRejection && <div className="community-reject-backdrop" onClick={cancelRejection}><section className="community-reject-modal" role="alertdialog" aria-modal="true" aria-labelledby="community-reject-title" onClick={(event) => event.stopPropagation()}><div className="community-reject-icon" aria-hidden="true">⚠</div><h2 id="community-reject-title">{pendingRejection.type === 'friend' ? 'Freundschaftsanfrage wirklich ablehnen?' : 'Gruppeneinladung wirklich ablehnen?'}</h2><p>Die Anfrage bleibt bestehen, bis du das Ablehnen ausdrücklich bestätigst.</p><div className="community-reject-actions"><button className="community-reject-cancel" type="button" disabled={Boolean(busy)} onClick={cancelRejection}>ABBRECHEN</button><button className="community-reject-confirm" type="button" disabled={Boolean(busy)} onClick={confirmRejection}>{busy ? 'WIRD ABGELEHNT …' : 'ABLEHNEN'}</button></div></section></div>}</main>
}

function Community({ activeProfile, pendingRequests = [], onRequestsChanged }) {
  const [section, setSection] = useState('communityHome')
  const pendingFriendRequestCount = pendingRequests.filter((request) => request.type === 'friend').length
  const back = () => setSection('communityHome')
  if (section === 'leaderboard') return <GlobalLeaderboard activeProfile={activeProfile} onBack={back} onRequestsChanged={onRequestsChanged} />
  if (section === 'groups') return <Leaderboard activeProfile={activeProfile} onBack={back} />
  if (section === 'friends') return <FriendsPage activeProfile={activeProfile} onBack={back} />
  if (section === 'requests') return <RequestsPage onBack={back} requests={pendingRequests} onRequestsChanged={onRequestsChanged} />
  if (section === 'tournaments') return <main className="community-screen"><Header title="Turniere" onBack={back} /><p className="community-list-empty">Kommt bald</p></main>
  return <main className="community-screen"><header className="community-header"><span>DARTQUEST</span><h1>COMMUNITY</h1><p>Spieler finden, Gruppen verwalten und vergleichen.</p></header><section className="community-grid" aria-label="Community-Bereiche">{communityItems.map((item) => <button key={item.id} type="button" className="community-card" onClick={() => setSection(item.id)}><span className="community-card-icon">{item.icon}</span><span className="community-card-copy"><span className="community-card-title"><strong>{item.title}</strong>{item.id === 'requests' && pendingFriendRequestCount > 0 && <span className="community-card-badge" aria-label={`${pendingFriendRequestCount} offene Freundschaftsanfragen`}>{pendingFriendRequestCount > 99 ? '99+' : pendingFriendRequestCount}</span>}</span><small>{item.description}</small></span>{item.comingSoon ? <em>KOMMT BALD</em> : <span className="community-card-arrow">›</span>}</button>)}</section></main>
}

export default Community
