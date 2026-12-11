import { useEffect, useEffectEvent, useState } from 'react'
import { createObsImpactDetector } from './obsImpactDetection'

export default function ObsImpactMic({ onImpact }) {
  const [deviceId, setDeviceId] = useState('')
  const [devices, setDevices] = useState([])
  const [message, setMessage] = useState('Mikrofon wird geöffnet …')
  const reportImpact = useEffectEvent(onImpact)

  useEffect(() => {
    let disposed = false
    let stream, audio, animation, resetMessage
    const detect = createObsImpactDetector()
    const ready = 'Mikrofon bereit.'

    function stop() {
      cancelAnimationFrame(animation)
      clearTimeout(resetMessage)
      stream?.getTracks().forEach(track => track.stop())
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
    }

    async function start() {
      setMessage('Mikrofon wird geöffnet …')
      try {
        const source = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: {
            ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
            echoCancellation: false, noiseSuppression: false, autoGainControl: false,
          },
        })
        if (disposed) {
          source.getTracks().forEach(track => track.stop())
          return
        }
        stream = source
        audio = new AudioContext()
        const input = audio.createMediaStreamSource(stream)
        const filter = audio.createBiquadFilter()
        filter.type = 'highpass'
        filter.frequency.value = 180
        const analyser = audio.createAnalyser()
        analyser.fftSize = 1024
        input.connect(filter)
        filter.connect(analyser)
        await audio.resume()
        if (disposed) return
        const waveform = new Float32Array(analyser.fftSize)
        function sample(now) {
          analyser.getFloatTimeDomainData(waveform)
          if (detect(waveform, now)) {
            reportImpact(now)
            setMessage('Aufprallton erkannt.')
            clearTimeout(resetMessage)
            resetMessage = setTimeout(() => setMessage(ready), 900)
          }
          animation = requestAnimationFrame(sample)
        }
        setMessage(ready)
        animation = requestAnimationFrame(sample)
        stream.getAudioTracks()[0]?.addEventListener('ended', () => {
          if (!disposed) {
            stop()
            setMessage('Mikrofon getrennt. Wähle einen anderen Eingang oder schalte die Mikrofonhilfe neu ein.')
          }
        }, { once: true })
        const available = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (!disposed) setDevices(available.filter(device => device.kind === 'audioinput' && device.deviceId))
      } catch {
        if (disposed) return
        stop()
        setMessage('Mikrofon konnte nicht geöffnet werden. Prüfe den Zugriff im Browser oder wähle einen anderen Eingang.')
      }
    }

    void start()
    return () => { disposed = true; stop() }
  }, [deviceId])

  return <section aria-label="Mikrofonhilfe">
    {devices.length > 1 && <label>Mikrofon
      <select value={deviceId} onChange={event => setDeviceId(event.target.value)}>
        <option value="">Standardmikrofon</option>
        {devices.filter(device => device.deviceId !== 'default').map((device, index) =>
          <option key={device.deviceId} value={device.deviceId}>{device.label || `Mikrofon ${index + 1}`}</option>)}
      </select>
    </label>}
    <p role="status">{message}</p>
  </section>
}
