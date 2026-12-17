import DesktopPlayer from '../../features/profile/DesktopPlayer'
import {desktop} from '../../features/boardDisplay/display'
import {help} from '../../features/boardDisplay/keyboard'
const campaignPages = new Set([
  'campaign',
  'singleplayerDifficulty',
  'singleplayerCampaign',
  'multiplayerCampaign',
  'campaignModes',
  'checkoutCampaign',
  'rivalCampaign',
  'timeChallengeCampaign',
  'cameraTestCampaign',
])

const homePages = new Set(['home', 'singleplayer', 'multiplayer', 'settings'])

function getActiveMainPage(activePage) {
  if (campaignPages.has(activePage)) return 'home'
  if (homePages.has(activePage)) return 'home'
  return activePage
}

function NavIcon({ name }) {
  const paths = {
    home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10.5V20h13v-9.5M9 20v-6h6v6" /></>,
    training: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
    online: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3.5 20v-2.3A4.7 4.7 0 0 1 8.2 13h1.6a4.7 4.7 0 0 1 4.7 4.7V20M14.5 14h1.8a4.2 4.2 0 0 1 4.2 4.2V20" /></>,
    resume: <path d="M6 4v16l13-8z"/>,
  }

  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function BottomNav({ profile, onProfileUpdated, activePage, canResume, onChangePage, pendingRequestCount = 0 }) {
  const { pressedKey, press } = usePressFeedback()
  const activeMainPage = getActiveMainPage(activePage)
  const items = [
    { id: 'home', label: 'Start' },
    { id: 'training', label: 'Training' },
    { id: 'online', label: 'Online' },
    { id: 'resume', label: 'Spiel fortsetzen' },
  ]

  return (
    <nav className="bottom-nav">
      {items.map((item) => {
        const isActive = activeMainPage === item.id
        return (
          <button disabled={item.id==='resume'&&!canResume} key={item.id} type="button" className={`${isActive ? 'active ' : ''}${pressedKey === item.id ? 'is-dq-pressed' : ''}`.trim()} aria-current={isActive ? 'page' : undefined} onClick={() => press(item.id, () => onChangePage(item.id))}>
            <span className="bottom-nav-icon">
              <NavIcon name={item.id} />
              {item.id === 'home' && pendingRequestCount > 0 && (
                <span className="bottom-nav-badge" aria-label={`${pendingRequestCount} offene Anfragen`}>{pendingRequestCount > 99 ? '99+' : pendingRequestCount}</span>
              )}
            </span>
            {item.label}
          </button>
        )
      })}
      {desktop && profile && <DesktopPlayer key={profile.id} profile={profile} onProfileUpdated={onProfileUpdated}/>}
      {desktop && <button className="pad-access" type="button" onClick={help}><kbd>÷</kbd><span>Tastenhilfe<small>+  Weiter · −  Zurück</small></span></button>}
    </nav>
  )
}

export default BottomNav
import { usePressFeedback } from '../hooks/usePressFeedback.js'
