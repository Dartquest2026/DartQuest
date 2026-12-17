import DisplayControl from '../boardDisplay/DisplayControl'
import CameraLauncher from '../scorer/CameraLauncher'
import ExitGame from '../../shared/components/ExitGame'
import ModeIcon from '../../shared/components/ModeIcon'
import OnlineTraining from '../training/OnlineTraining'
import { useRoomInbox } from '../training/useRoomInbox'
import { useState } from 'react'
import logo from '../../assets/dartquest-logo.png'
import { XP_PER_PLAYER_LEVEL } from '../auth/profileStorage'
import PlayerAvatar from '../../shared/components/PlayerAvatar'
import Statistics from '../statistics/Statistics'

import './Home.css'

const APP_VERSION = import.meta.env.VITE_APP_VERSION

function Home({
  activeProfile,
  onContinueCampaign,
  onOpenSingleplayer,
  onOpenMultiplayer,
  onCommunity,pending,
  onOpenProfile,
  onOpenSettings,
}) {
  const [homeView, setHomeView] = useState('home')
  const {items}=useRoomInbox(homeView==='home')
  const xp = Number(activeProfile?.xp) || 0
  const coins = Number(activeProfile?.coins) || 0
  const playerLevel = Number(activeProfile?.playerLevel) || 1
  const levelXP = xp % XP_PER_PLAYER_LEVEL
  const nextLevelXP = playerLevel * XP_PER_PLAYER_LEVEL
  const xpPercent = Math.min((levelXP / XP_PER_PLAYER_LEVEL) * 100, 100)

  if (homeView === 'online') return <OnlineTraining key={activeProfile.id} activeProfile={activeProfile} onBack={()=>setHomeView('home')} />

  if (homeView === 'statistics') return <Statistics activeProfile={activeProfile} onBack={() => setHomeView('home')} />

  return (
    <section className="home-screen">
      <header className="home-header">
        {homeView==='home'&&<button
          className="home-menu-button"
          type="button"
          aria-label="Menü öffnen"
          onClick={onOpenSettings}
        >
          ☰
        </button>}
        <div className="home-logo-wrap">
          <img
            src={logo}
            alt="DartQuest"
            className="home-logo"
          />
        </div>
      </header>
      <main className="home-main">

        <button type="button" className="home-player-card" onClick={onOpenProfile} aria-label="Spielerprofil öffnen">
          <PlayerAvatar className="home-avatar" name={activeProfile?.name} avatarPath={activeProfile?.avatarPath} />
          <div className="home-player-copy">
            <span>WILLKOMMEN ZURÜCK</span>
            <h1>{activeProfile?.name || 'Spieler'}</h1>
            <p>Bereit für die nächste Runde?</p>
          </div>
          <div className="home-level-badge"><span>LVL</span><strong>{playerLevel}</strong></div>
          <div className="home-player-progress">
            <div className="home-xp-row"><span>XP</span><strong>{xp.toLocaleString('de-DE')} / {nextLevelXP.toLocaleString('de-DE')}</strong></div>
            <div className="home-xp-bar"><div className="home-xp-fill" style={{ width: `${xpPercent}%` }} /></div>
          </div>
          <div className="home-coins">🪙 <strong>{coins}</strong> Coins</div>
        </button>

        {homeView==='home'?<>
          <div className="play-heading"><h2>Spielen</h2></div>
          <div className="play-choices">
            <button type="button" data-mode="local" onClick={()=>setHomeView('local')}>
              <span className="play-symbol"><svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4"/></svg></span>
              <span><strong>Lokal</strong><small>Alleine, gegen den Bot oder zusammen an einem Gerät</small></span><i>›</i>
            </button>
            <button type="button" data-mode="online" onClick={()=>setHomeView('online')}>
              <span className="play-symbol"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg></span>
              <span><strong>Online</strong><small>{items.length?items.length+' offene '+(items.length===1?'Einladung':'Einladungen'):'Raum erstellen, Freunde einladen oder beitreten'}</small></span><i>{items.length||'›'}</i>
            </button>
          </div>
        </>:<>
          <div className="play-heading"><button aria-label="Zurück" onClick={()=>setHomeView('home')}>‹</button><h2>Lokal spielen</h2></div>
          <div className="play-choices">
            <button data-mode="solo" onClick={onOpenSingleplayer}><span className="play-symbol">1</span><span><strong>Einzelspieler</strong><small>Kampagne · Training · X01 mit oder ohne Bot</small></span><i>›</i></button>
            <button data-mode="group" onClick={onOpenMultiplayer}><span className="play-symbol">2–4</span><span><strong>Mehrspieler</strong><small>Kampagne · Training · X01 am selben Gerät</small></span><i>›</i></button>
            <button className="play-continue" onClick={onContinueCampaign}>Persönliche Kampagne fortsetzen <i>›</i></button>
          </div>
        </>}

        {homeView==='home'&&<div className="home-options-grid">
          <button type="button" className="home-settings-card dq-friends" onClick={onCommunity}><span><ModeIcon name="friends"/></span><strong>Freunde &amp; Community {pending>0&&(' · '+pending)}</strong><small>Spieler, Gruppen und Anfragen</small></button>
          <button className="home-settings-card" type="button" onClick={onOpenSettings}>
            <span aria-hidden="true"><ModeIcon name="settings"/></span>
            <strong>Einstellungen</strong>
            <small>Sound, Bedienung &amp; Geräte</small>
          </button>
          <button className="home-settings-card" type="button" onClick={() => setHomeView('statistics')}>
            <span aria-hidden="true"><ModeIcon name="stats"/></span><strong>Statistik</strong><small>X01 &amp; Training</small>
          </button>
        </div>}
        {homeView === 'home' && <div className="pc-tools"><CameraLauncher signedIn /><DisplayControl /><ExitGame /></div>}
      </main>
      <footer className="home-version" aria-label={`DartQuest Version ${APP_VERSION}`}>
        v{APP_VERSION}
      </footer>
    </section>
  )
}

export default Home
