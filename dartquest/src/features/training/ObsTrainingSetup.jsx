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
      await assertObsController(code)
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
    <button className="obs-training-launch" type="button" onClick={() => setOpen(true)}>Mit dem Hub verbinden</button>
    {open && <dialog className="obs-training-dialog" ref={dialog} onClose={() => { setOpen(false); setScanning(false) }} aria-labelledby="obs-training-title">
      <header>
        <h2 id="obs-training-title">Mit dem Hub verbinden</h2>
        <button type="button" onClick={() => dialog.current.close()}>Schließen</button>
      </header>
      {localHost
        ? <ObsFocusControls active preflight profileId={profileId} pairCode={controllerCode} />
        : <>
          <p>Öffne StreamHub auf dem PC und melde dich mit demselben DartQuest-Konto an. Über „Konto wechseln“ kannst du dort ein anderes Profil verbinden.</p>
          <ObsConnectionStatus connected={connected}>
            {connected ? 'Mit dem Hub verbunden.' : !pairedCode ? 'Kein Hub gekoppelt.'
              : failed ? 'Verbindung unterbrochen. Prüfe deine Internetverbindung.'
              : 'Kopplung gespeichert. Warte auf den Hub.'}
          </ObsConnectionStatus>
          {scanning
            ? <ObsQrScanner onScan={pair} onCancel={() => setScanning(false)} />
            : <button type="button" disabled={checking} onClick={() => { setMessage(''); setScanning(true) }}>
              {checking ? 'Verbindung wird geprüft …' : 'QR-Code scannen'}
            </button>}
          {pairedCode && !scanning && <button type="button" disabled={checking} onClick={unpair}>Kopplung entfernen</button>}
          {!pairedCode && !scanning && <p>Öffne in StreamHub „Mit DartQuest verbinden“.</p>}
          {message && <p role="alert">{message}</p>}
        </>}
    </dialog>}
  </>
}
