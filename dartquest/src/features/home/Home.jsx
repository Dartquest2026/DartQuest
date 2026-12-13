import StandardGame from '../standardGames/StandardGame'
import CustomTraining from '../training/CustomTraining'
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
  onOpenProfile,
  onOpenSettings,
}) {
  const [homeView, setHomeView] = useState('home')
  const xp = Number(activeProfile?.xp) || 0
  const coins = Number(activeProfile?.coins) || 0
  const playerLevel = Number(activeProfile?.playerLevel) || 1
  const levelXP = xp % XP_PER_PLAYER_LEVEL
  const nextLevelXP = playerLevel * XP_PER_PLAYER_LEVEL
  const xpPercent = Math.min((levelXP / XP_PER_PLAYER_LEVEL) * 100, 100)

  if (homeView === 'quick') return (
    <StandardGame quick initialPlayers={[activeProfile?.name || 'Spieler 1']}
      activeProfile={activeProfile} onBack={() => setHomeView('home')} />
  )

  if (homeView === 'training') return <CustomTraining activeProfile={activeProfile} onBack={() => setHomeView('home')} />

  if (homeView === 'statistics') return <Statistics activeProfile={activeProfile} onBack={() => setHomeView('home')} />

  return (
    <section className="home-screen">
      <header className="home-header">
        <button
          className="home-menu-button"
          type="button"
          aria-label="Menü öffnen"
          onClick={onOpenSettings}
        >
          ☰
        </button>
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

        <button
          className="home-campaign-card"
          type="button"
          onClick={onContinueCampaign}
          aria-label="Einzelspieler-Kampagne fortsetzen"
        >
          <div className="home-card-icon">🎯</div>
          <div className="home-card-content">
            <span>EINZELSPIELER · KAMPAGNE</span>
            <strong>Persönliche Kampagne</strong>
            <small>Dein Einzelspieler-Fortschritt und deine Spielstände</small>
            <b>WEITERSPIELEN <i>›</i></b>
          </div>
        </button>

        <div className="home-mode-grid">
          <button
            className="home-mode-card"
            type="button"
            onClick={onOpenSingleplayer}
            aria-label="Zum Einzelspieler starten"
          >
            <div className="home-mode-icon">👤</div>
            <strong>Einzelspieler</strong>
            <span>🎯 Training</span>
            <span>🎮 Standardspiele</span>
            <span>🗺 Kampagne</span>
            <div className="home-mode-arrow">›</div>
          </button>
          <button
            className="home-mode-card"
            type="button"
            onClick={onOpenMultiplayer}
            aria-label="Zum Mehrspieler starten"
          >
            <div className="home-mode-icon">👥</div>
            <strong>Mehrspieler</strong>
            <span>👥 2–4 Spieler</span>
            <span>⚔ Koop &amp; gegeneinander</span>
            <div className="home-mode-arrow">›</div>
          </button>
        </div>

        <button className="home-season-card" type="button" onClick={() => setHomeView('quick')}>
          <span className="home-season-icon" aria-hidden="true">⚡</span>
          <span className="home-season-copy"><small>SOLO · LOKAL · ONLINE</small><strong>Schnelles Spiel</strong><em>101 bis 501 · Lokal oder online</em></span>
          <span className="home-season-arrow" aria-hidden="true">›</span>
        </button>

        <button className="home-season-card" type="button" onClick={() => setHomeView('training')}>
          <span className="home-season-icon" aria-hidden="true">🎯</span>
          <span className="home-season-copy"><small>ANGEPASSTES TRAINING</small><strong>Training</strong><em>Stelle deinen Trainingsplan zusammen und leg los.</em></span>
          <span className="home-season-arrow" aria-hidden="true">›</span>
        </button>

        <div className="home-options-grid">
          <button className="home-settings-card" type="button" onClick={onOpenSettings}>
            <span aria-hidden="true">⚙</span>
            <strong>Einstellungen</strong>
            <small>Sound, Bedienung &amp; Geräte</small>
          </button>
          <button className="home-settings-card" type="button" onClick={() => setHomeView('statistics')}>
            <span aria-hidden="true">📊</span><strong>Statistik</strong><small>Kampagne &amp; Training</small>
          </button>
        </div>
      </main>
      <footer className="home-version" aria-label={`DartQuest Version ${APP_VERSION}`}>
        v{APP_VERSION}
      </footer>
    </section>
  )
}

export default Home

