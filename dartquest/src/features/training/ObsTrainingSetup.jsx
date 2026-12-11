import { useEffect, useRef, useState } from 'react'
import ObsFocusControls from './ObsFocusControls'
import ObsQrScanner from './ObsQrScanner'
import ObsConnectionStatus from './ObsConnectionStatus'
import { getObsControllerCode, readObsPreference, writeObsPreference } from './obsPreference'
import { assertObsController, useObsPhoneStatus } from './obsProfileSession'

export default function ObsTrainingSetup({ profileId }) {
  const [open, setOpen] = useState(false)
  const localHost = import.meta.env.MODE === 'obs-lan'
  const [controllerCode] = useState(() => localHost ? getObsControllerCode(profileId) : null)
  const [pairedCode, setPairedCode] = useState(() => readObsPreference(profileId))
  const [scanning, setScanning] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const dialog = useRef(null)
  const { connected, failed } = useObsPhoneStatus(profileId, open && !localHost ? pairedCode : null)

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
      setPairedCode(code)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setChecking(false)
    }
  }

  function unpair() {
    writeObsPreference(profileId, null)
    setPairedCode(null)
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
          <ObsConnectionStatus connected={connected}>
            {connected ? 'Mit OBS-Rechner verbunden.' : !pairedCode ? 'Kein OBS-Rechner gekoppelt.'
              : failed ? 'Verbindung unterbrochen. Prüfe deine Internetverbindung.'
              : 'Kopplung gespeichert. Warte auf den OBS-Rechner.'}
          </ObsConnectionStatus>
          {scanning
            ? <ObsQrScanner onScan={pair} onCancel={() => setScanning(false)} />
            : <button type="button" disabled={checking} onClick={() => { setMessage(''); setScanning(true) }}>
              {checking ? 'Verbindung wird geprüft …' : 'QR-Code scannen'}
            </button>}
          {pairedCode && !scanning && <button type="button" disabled={checking} onClick={unpair}>Kopplung entfernen</button>}
          {!pairedCode && !scanning && <p>Zeige am OBS-Rechner den QR-Code unter „Mit OBS verbinden“ an.</p>}
          {message && <p role="alert">{message}</p>}
        </>}
    </dialog>}
  </>
}
