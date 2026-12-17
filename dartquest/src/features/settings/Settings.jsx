import DisplayControl from '../boardDisplay/DisplayControl'
import {desktop} from '../boardDisplay/display'
import CameraLauncher from '../scorer/CameraLauncher'
import { ScorerSettings } from '../scorer/Scorer.jsx'
import Fullscreen from './Fullscreen'
import { useEffect, useRef, useState } from 'react'
import CampaignTransfer from '../profile/CampaignTransferPanel'
import { resetCurrentProfileProgress } from '../profile/progressReset'
import { requestPasswordRecovery } from '../auth/profileStorage'
import { applySettings, loadSettings, saveSettings } from './settingsStorage'
import { resetTutorialFlags } from './tutorialStorage'
import HelpContact from '../help/HelpContact'
import ObsTrainingSetup from '../training/ObsTrainingSetup'
import './Settings.css'

const APP_VERSION = import.meta.env.VITE_APP_VERSION

function Settings({ activeProfile, onBack, onOpenProfile, onLogout }) {
  const categories = ['Anzeige & Ton','Tastatur & Eingabe','Kameras & Scorer','Streaming','Spielstand','Konto','Hilfe']
  const [category,setCategory] = useState(0)
  const screen = useRef(null)
  function select(index){
    setCategory(index)
    screen.current?.scrollTo(0,0)
    setMessage('')
  }
  const [settings, setSettings] = useState(loadSettings)
  const [message, setMessage] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [tutorialResetOpen, setTutorialResetOpen] = useState(false)
  const tutorialResetButtonRef = useRef(null)

  useEffect(() => { applySettings(settings) }, [settings])
  useEffect(() => {
    if (!tutorialResetOpen) return undefined
    const closeFromHistory = () => {
      setTutorialResetOpen(false)
      window.setTimeout(() => tutorialResetButtonRef.current?.focus(), 0)
    }
    const closeOnEscape = (event) => { if (event.key === 'Escape') closeTutorialReset() }
    window.addEventListener('popstate', closeFromHistory)
    window.addEventListener('keydown', closeOnEscape)
    return () => { window.removeEventListener('popstate', closeFromHistory); window.removeEventListener('keydown', closeOnEscape) }
  }, [tutorialResetOpen])
  function updateSetting(name, value) { setSettings((current) => saveSettings({ ...current, [name]: value })) }

  async function sendPasswordReset() {
    if (busy) return
    setBusy(true)
    try { await requestPasswordRecovery(activeProfile.email) } catch { /* neutrale Antwort verhindert Account-Erkennung */ }
    finally { setMessage('Wenn dein Konto eine E-Mail-Adresse besitzt, wurde ein Link zum Ändern des Passworts gesendet.'); setBusy(false) }
  }

  async function resetProgress() {
    if (busy) return
    setBusy(true)
    try { await resetCurrentProfileProgress(activeProfile.id); window.location.reload() }
    catch (error) { setMessage(error.message); setResetOpen(false); setBusy(false) }
  }

  async function openPasswordHelp() {
    setCategory(5)
    await sendPasswordReset()
    setHelpOpen(false)
  }

  function openTransferHelp() {
    setCategory(4)
    setHelpOpen(false)
    window.setTimeout(() => document.getElementById('settings-game-transfer')?.scrollIntoView({ block: 'start' }), 0)
  }

  function resetTutorials() {
    resetTutorialFlags(activeProfile.id)
    setMessage('Die Bedienhinweise erscheinen beim nächsten Öffnen von Level 1 erneut.')
    closeTutorialReset()
  }

  function requestTutorialReset() {
    window.history.pushState({ dartQuestOverlay: 'tutorial-reset' }, '')
    setTutorialResetOpen(true)
  }

  function closeTutorialReset() {
    if (window.history.state?.dartQuestOverlay === 'tutorial-reset') window.history.back()
    else {
      setTutorialResetOpen(false)
      window.setTimeout(() => tutorialResetButtonRef.current?.focus(), 0)
    }
  }

  if (helpOpen) return <HelpContact onBack={() => setHelpOpen(false)} onPasswordHelp={openPasswordHelp} onTransferHelp={openTransferHelp} />

  return <main ref={screen} className="settings-screen" data-category={category}>
    <header className="settings-header"><button type="button" onClick={onBack} aria-label="Zurück">‹</button><div><span>DARTQUEST</span><h1>EINSTELLUNGEN</h1></div></header>
    <nav className="settings-nav" aria-label="Einstellungsbereiche">
      {categories.map((name,i)=><button type="button" key={name} aria-current={category===i?'page':undefined} onClick={()=>select(i)}>{name}</button>)}
    </nav>
    <div className="settings-content">
    {message && <p className="settings-message" role="status" aria-live="polite">{message}</p>}

    <section className="settings-section" data-group="0"><div className="settings-section-heading"><span aria-hidden="true">⚙</span><div><p>ALLGEMEIN</p><h2>Darstellung &amp; Gerät</h2></div></div><div className="settings-list">
      <label><span><strong>Sound</strong><small>Vorhandene Spielsounds steuern</small></span><input type="checkbox" checked={settings.sound} onChange={(event) => updateSetting('sound', event.target.checked)} /></label>
      <label><span><strong>Animationen</strong><small>Reduzierte Systembewegung wird respektiert</small></span><select value={settings.animations} onChange={(event) => updateSetting('animations', event.target.value)}><option value="full">Vollständig</option><option value="reduced">Reduziert</option><option value="off">Aus</option></select></label>
      {desktop ? <button type="button" onClick={()=>window.chrome.webview.postMessage('toggle')}><span><strong>Vollbild wechseln</strong><small>Fenster oder ganzer Bildschirm</small></span><kbd>F11</kbd></button> : <Fullscreen/>}
      <label><span><strong>Haptisches Feedback</strong><small>Nur auf unterstützten Geräten</small></span><input type="checkbox" data-haptics="" checked={settings.haptics} onChange={(event) => updateSetting('haptics', event.target.checked)} /></label>
      <div className="settings-row"><span><strong>Benachrichtigungen</strong><small>Push-Benachrichtigungen</small></span><em>Demnächst</em></div>
    </div></section>

    {desktop && <section className="settings-section" data-group="0">
      <div className="settings-section-heading"><div><h2>Monitor über dem Board</h2></div></div>
      <p>Wähle in Windows „Erweitern“ mit Win + P. Wähle dann den zweiten Monitor oder teste die Vorschau im Fenster.</p>
      <DisplayControl />
    </section>}
    <div className="scorer-settings" data-group="2">
      {desktop && <CameraLauncher signedIn />}
      <ScorerSettings />
    </div>

    {activeProfile?.id && <section className="settings-section" data-group="3">
      <div className="settings-section-heading"><span aria-hidden="true">◉</span><div><h2>Streaming</h2></div></div>
      <p className="streamhub-hint">Für die Übertragung brauchst du das Zusatzprogramm StreamHub auf dem PC. Bitte wende dich dafür an den Entwickler.</p>
      <ObsTrainingSetup key={activeProfile.id} profileId={activeProfile.id} />
    </section>}

    <section className="settings-section" data-group="1"><div className="settings-section-heading"><span aria-hidden="true">🎯</span><div><p>SPIEL &amp; BEDIENUNG</p><h2>Eingabe</h2></div></div><div className="settings-list">
      <label><span><strong>Eingabemodus</strong><small>Standard für neue Levelversuche</small></span><select value={settings.inputMode} onChange={(event) => updateSetting('inputMode', event.target.value)}><option value="counter">Trefferzähler</option><option value="quick">Schnelleingabe</option></select></label>
    </div></section>

    <section className="settings-section" data-group="1"><div className="settings-section-heading"><span aria-hidden="true">i</span><div><p>TUTORIALS &amp; HINWEISE</p><h2>Vorhandene Hinweise</h2></div></div><div className="settings-list"><button ref={tutorialResetButtonRef} type="button" onClick={requestTutorialReset}><span><strong>Bedienhinweise zurücksetzen</strong><small>Den Eingabemodus-Hinweis in Level 1 erneut anzeigen</small></span><b>›</b></button></div></section>

    <section className="settings-section" data-group="4" id="settings-game-transfer"><div className="settings-section-heading"><span aria-hidden="true">↔</span><div><p>SPIELSTAND &amp; GERÄTE</p><h2>Fortschritt verwalten</h2></div></div><CampaignTransfer accountId={activeProfile.id} onMessage={setMessage} /><button className="settings-danger-row" type="button" onClick={() => setResetOpen(true)}>Fortschritt zurücksetzen</button></section>

    <section className="settings-section" data-group="5"><div className="settings-section-heading"><span aria-hidden="true">♙</span><div><p>KONTO &amp; DATENSCHUTZ</p><h2>Account</h2></div></div><div className="settings-list">
      <button type="button" onClick={onOpenProfile}><span><strong>Profil öffnen</strong><small>Profilbild, Statistiken und Konto löschen</small></span><b>›</b></button>
      <button type="button" disabled={busy} onClick={sendPasswordReset}><span><strong>Passwort ändern</strong><small>Sicheren Reset-Link per E-Mail senden</small></span><b>›</b></button>
      <button type="button" onClick={onLogout}><span><strong>Abmelden</strong><small>Diese Sitzung beenden</small></span><b>›</b></button>
      <div className="settings-row"><span><strong>Datenschutz · Impressum · Nutzungsbedingungen</strong><small>Rechtliche Seiten sind noch nicht hinterlegt</small></span><em>Demnächst</em></div>
    </div></section>

    <section className="settings-section" data-group="6"><div className="settings-section-heading"><span aria-hidden="true">?</span><div><p>HILFE</p><h2>Support</h2></div></div><div className="settings-list"><button type="button" onClick={() => setHelpOpen(true)}><span><strong>Hilfe &amp; Kontakt</strong><small>FAQ und Kontaktmöglichkeit</small></span><b>›</b></button></div></section>
    {desktop && <section className="settings-section key-help" data-group="1">
      <h2>Tastatur am Board</h2>
      {[['Im Menü bewegen','8  2  4  6'],['Menüpunkt auswählen','5 / Enter'],['Nächstes oder vorheriges Element','+ / ×'],['Zurück oder Pause','− / Esc'],['Tastenhilfe öffnen','÷'],['Zahlen eingeben · Num-Lock einschalten','0 – 9'],['Eingabe bestätigen oder weiter','Enter / Leertaste'],['Letzte Ziffer löschen oder Treffer zurücknehmen','Rücktaste / ,'],['Ziel nach Nummer wählen','1 – 6'],['Nicht getroffen','0'],['Zusatzmonitor wählen','F8'],['Vollbild wechseln','F11']].map(([label,key])=><div key={label}><span>{label}</span><kbd>{key}</kbd></div>)}
    </section>}
    <footer className="settings-version">DartQuest v{APP_VERSION}</footer>
    </div>
    {resetOpen && <div className="settings-confirm-backdrop" onClick={() => !busy && setResetOpen(false)}><section role="alertdialog" aria-modal="true" aria-labelledby="settings-reset-title" onClick={(event) => event.stopPropagation()}><h2 id="settings-reset-title">Fortschritt wirklich zurücksetzen?</h2><p>Diese Aktion kann nicht rückgängig gemacht werden. Trainingsstatistiken bleiben erhalten und können pro Spiel separat zurückgesetzt werden.</p><button type="button" disabled={busy} onClick={() => setResetOpen(false)}>ABBRECHEN</button><button className="danger" type="button" disabled={busy} onClick={resetProgress}>{busy ? 'BITTE WARTEN …' : 'FORTSCHRITT ZURÜCKSETZEN'}</button></section></div>}
    {tutorialResetOpen && <div className="settings-confirm-backdrop" onClick={closeTutorialReset}><section role="alertdialog" aria-modal="true" aria-labelledby="tutorial-reset-title" onClick={(event) => event.stopPropagation()}><h2 id="tutorial-reset-title">Tutorial wirklich erneut starten?</h2><p>Dein Level-, Sterne-, XP- und Coin-Fortschritt bleibt erhalten.</p><button autoFocus type="button" onClick={closeTutorialReset}>ABBRECHEN</button><button className="danger" type="button" onClick={resetTutorials}>ZURÜCKSETZEN</button></section></div>}
  </main>
}

export default Settings
