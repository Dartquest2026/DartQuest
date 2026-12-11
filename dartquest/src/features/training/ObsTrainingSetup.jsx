import { useEffect, useRef, useState } from 'react'
import ObsFocusControls from './ObsFocusControls'
import { readObsPreference, writeObsPreference } from './obsPreference'

const MOBILE_ENTRY = 'https://dart-quest.vercel.app/?obs=1'

export default function ObsTrainingSetup({ profileId }) {
  const [open, setOpen] = useState(false)
  const [sendTraining, setSendTraining] = useState(() => readObsPreference(profileId))
  const [message, setMessage] = useState('')
  const dialog = useRef(null)
  const localHost = import.meta.env.MODE === 'obs-lan'

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  function toggleSending(enabled) {
    try {
      writeObsPreference(profileId, enabled)
      setSendTraining(enabled)
      setMessage('')
    } catch {
      setMessage('Diese Einstellung konnte im Browser nicht gespeichert werden.')
    }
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
          <p>Scanne den QR-Code am Handy und melde dich mit demselben DartQuest-Profil an.</p>
          <a href={MOBILE_ENTRY} aria-label="DartQuest-OBS-Einstellungen am Handy öffnen">
            <img className="obs-settings-qr" src="/dartquest-obs-qr.svg" alt="QR-Code zu den DartQuest-Einstellungen" width="216" height="216" />
          </a>
          <ObsFocusControls active preflight profileId={profileId} />
        </>
        : <>
          <label><input type="checkbox" checked={sendTraining} onChange={event => toggleSending(event.target.checked)} />
            Fokuswechsel von diesem Gerät an OBS senden
          </label>
          <p>Öffne am OBS-Rechner mit demselben Profil ebenfalls die OBS-Einstellungen und lass das Fenster dort offen.</p>
          {message && <p role="alert">{message}</p>}
        </>}
    </dialog>}
  </>
}
