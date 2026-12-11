import { useEffect, useRef, useState } from 'react'
import ObsFocusControls from './ObsFocusControls'
import ObsQrScanner from './ObsQrScanner'
import { getObsControllerCode, readObsPreference, writeObsPreference } from './obsPreference'
import { assertObsController } from './obsProfileSession'

export default function ObsTrainingSetup({ profileId }) {
  const [open, setOpen] = useState(false)
  const localHost = import.meta.env.MODE === 'obs-lan'
  const [controllerCode] = useState(() => localHost ? getObsControllerCode(profileId) : null)
  const [paired, setPaired] = useState(() => Boolean(readObsPreference(profileId)))
  const [scanning, setScanning] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  async function pair(code) {
    setScanning(false)
    setChecking(true)
    setMessage('')
    try {
      await assertObsController(profileId, code)
      writeObsPreference(profileId, code)
      setPaired(true)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setChecking(false)
    }
  }

  function unpair() {
    writeObsPreference(profileId, null)
    setPaired(false)
    setMessage('')
  }

  return <>
    <button className="obs-training-launch" type="button" onClick={() => setOpen(true)}>Mit OBS verbinden</button>
    {open && <dialog className="obs-training-dialog" ref={dialog} onClose={() => { setOpen(false); setScanning(false) }} aria-labelledby="obs-training-title">
      <header>
        <h2 id="obs-training-title">Mit OBS verbinden</h2>
        <button type="button" onClick={() => dialog.current.close()}>Schließen</button>
      </header>
      {localHost
        ? <ObsFocusControls active preflight profileId={profileId} pairCode={controllerCode} />
        : <>
          {paired && <p role="status">OBS-Rechner gekoppelt. Fokuswechsel sendet die Ziele, solange der Rechner verbunden ist.</p>}
          {scanning
            ? <ObsQrScanner onScan={pair} onCancel={() => setScanning(false)} />
            : <button type="button" disabled={checking} onClick={() => { setMessage(''); setScanning(true) }}>
              {checking ? 'Verbindung wird geprüft …' : 'QR-Code scannen'}
            </button>}
          {paired && !scanning && <button type="button" disabled={checking} onClick={unpair}>Kopplung entfernen</button>}
          {!paired && !scanning && <p>Zeige am OBS-Rechner den QR-Code unter „Mit OBS verbinden“ an.</p>}
          {message && <p role="alert">{message}</p>}
        </>}
    </dialog>}
  </>
}
