import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { readObsQr } from './obsPreference'

export default function ObsQrScanner({ onScan, onCancel, scorer=false, readCode=readObsQr }) {
  const videoRef = useRef(null)
  const [message, setMessage] = useState('Kamera wird geöffnet …')
  const scanned = useEffectEvent(onScan)
  const cancel = useEffectEvent(onCancel)

  useEffect(() => {
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    let active = true
    let stream
    let timer

    function stop() {
      active = false
      clearTimeout(timer)
      stream?.getTracks().forEach(track => track.stop())
      video.srcObject = null
    }

    function onVisibilityChange() {
      if (document.hidden) {
        stop()
        cancel()
      }
    }

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error()
        const source = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } }, audio: false,
        })
        if (!active) {
          source.getTracks().forEach(track => track.stop())
          return
        }
        stream = source
        video.srcObject = stream
        await video.play()
        const { default: decode } = await import('jsqr')
        if (!active) return
        setMessage(scorer ? 'QR-Code im DartQuest Scorer ins Bild halten.' : 'Halte den QR-Code in StreamHub ins Kamerabild.')
        function scanFrame() {
          if (!active) return
          if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
            const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight))
            canvas.width = Math.round(video.videoWidth * scale)
            canvas.height = Math.round(video.videoHeight * scale)
            context.drawImage(video, 0, 0, canvas.width, canvas.height)
            const frame = context.getImageData(0, 0, canvas.width, canvas.height)
            const result = decode(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })
            if (result) {
              const code = readCode(result.data)
              if (code) {
                stop()
                scanned(code)
                return
              }
              setMessage(scorer ? 'Bitte den QR-Code des DartQuest Scorers scannen.' : 'Das ist kein Hub-Kopplungscode. Öffne in StreamHub „Mit DartQuest verbinden“.')
            }
          }
          timer = setTimeout(scanFrame, 180)
        }
        scanFrame()
      } catch {
        if (!active) return
        stop()
        setMessage('Kamera konnte nicht geöffnet werden. Prüfe den Kamerazugriff für DartQuest und versuche es erneut.')
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    void start()
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      stop()
    }
  }, [scorer, readCode])

  return <section className="obs-qr-scanner" aria-label="QR-Code scannen">
    <video ref={videoRef} autoPlay playsInline muted aria-label="Kameravorschau für den QR-Code" />
    <p role="status">{message}</p>
    <button type="button" onClick={onCancel}>Scan beenden</button>
  </section>
}
