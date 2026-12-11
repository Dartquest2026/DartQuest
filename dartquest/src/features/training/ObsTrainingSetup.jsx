import { useEffect, useRef, useState } from 'react'
import ObsFocusControls from './ObsFocusControls'

const STORAGE_KEY = 'dartquest.obsPairingLink'

function obsPairingUrl(value) {
  try {
    const url = new URL(value.trim())
    const privateHost = /^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/
    if (url.protocol === 'http:' && privateHost.test(url.hostname) &&
      url.pathname === '/__obs-lan/remote' && /^#[a-f0-9]{48}$/.test(url.hash) &&
      !url.username && !url.password && !url.search) return url.href
  } catch {
    return null
  }
  return null
}

function storedLink() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function ObsTrainingSetup({ profileId, sendTraining, onSendTraining }) {
  const [open, setOpen] = useState(false)
  const [link, setLink] = useState(storedLink)
  const [error, setError] = useState('')
  const dialog = useRef(null)
  const localHost = import.meta.env.MODE === 'obs-lan'

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  function connectPhone(event) {
    event.preventDefault()
    const url = obsPairingUrl(link)
    if (!url) {
      setError('Füge den vollständigen Handy-Link aus DartQuest am OBS-Rechner ein.')
      return
    }
    try { localStorage.setItem(STORAGE_KEY, url) } catch { /* Storage is optional. */ }
    window.location.assign(url)
  }

  return <>
    <button className="obs-training-launch" type="button" onClick={() => setOpen(true)}>Mit OBS verbinden</button>
    {open && <dialog className="obs-training-dialog" ref={dialog} onClose={() => setOpen(false)} aria-labelledby="obs-training-title">
      <header>
        <h2 id="obs-training-title">Mit OBS verbinden</h2>
        <button type="button" onClick={() => dialog.current.close()}>Schließen</button>
      </header>
      {localHost
        ? <>
          <p>Verbinde OBS und öffne den Handy-Link im selben WLAN. Der Kameratest läuft hier vor dem Training.</p>
          {profileId && <p>Starte auf deinem Handy mit demselben Profil eine Fokuswechsel-Übung mit aktivierter OBS-Übertragung.</p>}
          <ObsFocusControls active preflight profileId={profileId} />
        </>
        : <>
        {profileId && <p>
          <label><input type="checkbox" checked={sendTraining} onChange={event => onSendTraining(event.target.checked)} />
            Fokuswechsel von diesem Gerät an OBS senden
          </label>
          Melde dich auf dem OBS-Rechner mit demselben Profil an und öffne dort „Mit OBS verbinden“.
        </p>}
        <form onSubmit={connectPhone}>
          <p>Öffne DartQuest am OBS-Rechner, wähle dort „Mit OBS verbinden“ und kopiere den Handy-Link. Beide Geräte müssen im selben WLAN sein.</p>
          <label>Handy-Link
            <input type="url" required value={link} placeholder="http://…" autoCapitalize="off" autoCorrect="off" autoComplete="off"
              onChange={event => { setLink(event.target.value); setError('') }} />
          </label>
          <button type="submit">OBS-Fernbedienung öffnen</button>
          {error && <p role="alert">{error}</p>}
        </form></>}
    </dialog>}
  </>
}
