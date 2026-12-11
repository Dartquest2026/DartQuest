import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { BoardLocatorController } from '../campaignModes/cameraVision/boardLocatorController.js'
import { boardFrame, createObsThrowDetector } from './obsThrowDetection.js'

export default function ObsThrowCamera({ attempt, active, finished, onThrow, onStatus }) {
  const videoRef = useRef(null)
  const [device, setDevice] = useState('')
  const [devices, setDevices] = useState([])
  const [message, setMessage] = useState('')
  const readTraining = useEffectEvent(() => ({ attempt, active, finished }))
  const reportThrow = useEffectEvent(() => onThrow())
  const reportStatus = useEffectEvent(value => onStatus(value))

  useEffect(() => { reportStatus(message) }, [message])

  useEffect(() => {
    let disposed = false
    let stream, locator, timer
    let observation, calibration, detector, lastAttempt
    let lastVideoTime = -1
    let clearing = false
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })

    function stop() {
      clearInterval(timer)
      locator?.stop()
      stream?.getTracks().forEach(track => track.stop())
      video.srcObject = null
    }

    function sample() {
      locator.tick(performance.now())
      if (observation?.state === 'MOVED' || observation?.tracking?.moved) {
        stop()
        setMessage('Kamera oder Board bewegt. Leere das Board und starte die Kamera neu.')
        return
      }
      if (observation?.state !== 'TRACKING' || !observation.calibration) {
        setMessage(observation?.error ?? 'Board wird gesucht. Zeige das ganze Board mit der 20 oben.')
        return
      }
      const current = readTraining()
      if (!current.active || document.hidden || video.readyState < 2 || video.currentTime === lastVideoTime) return
      if (calibration && (calibration.sourceSize.width !== video.videoWidth || calibration.sourceSize.height !== video.videoHeight)) {
        stop()
        setMessage('Kamerabild geändert. Leere das Board und starte die Kamera neu.')
        return
      }
      if (lastAttempt !== current.attempt) {
        clearing = Boolean(detector)
        lastAttempt = current.attempt
      }
      if (current.finished) {
        setMessage('Aufnahme erkannt. Zieh die Pfeile heraus.')
        return
      }
      lastVideoTime = video.currentTime
      calibration ??= observation.calibration
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight))
      const width = Math.round(video.videoWidth * scale)
      const height = Math.round(video.videoHeight * scale)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      context.drawImage(video, 0, 0, width, height)
      const frame = boardFrame(context.getImageData(0, 0, width, height), calibration, scale)
      if (!detector) detector = createObsThrowDetector(frame)
      const event = detector.sample(frame, clearing)
      if (event === 'clear') clearing = false
      if (event === 'throw') reportThrow()
      setMessage(clearing ? 'Warte auf das leere Board.' : 'Wurferkennung bereit.')
    }

    async function start() {
      setMessage('Kamera wird gestartet …')
      try {
        const source = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: device ? { deviceId: { exact: device } } : { facingMode: { ideal: 'environment' } },
        })
        if (disposed) {
          source.getTracks().forEach(track => track.stop())
          return
        }
        stream = source
        video.srcObject = stream
        await video.play()
        if (disposed) return
        locator = new BoardLocatorController(video, result => { observation = result })
        timer = setInterval(sample, 120)
        const inputs = await navigator.mediaDevices.enumerateDevices()
        if (!disposed) setDevices(inputs.filter(input => input.kind === 'videoinput'))
      } catch (error) {
        if (disposed) return
        stop()
        setMessage(`Kamera konnte nicht gestartet werden (${error.message}).`)
      }
    }

    void start()
    return () => {
      disposed = true
      stop()
    }
  }, [device])

  return <section className="obs-throw-camera" aria-label="Kamerawurferkennung">
    {devices.length > 1 && <label>Boardkamera <select value={device} onChange={event => setDevice(event.target.value)}>
      <option value="">Standardkamera</option>
      {devices.map((input, index) => <option key={input.deviceId} value={input.deviceId}>{input.label || `Kamera ${index + 1}`}</option>)}
    </select></label>}
    <video ref={videoRef} autoPlay playsInline muted aria-label="Bild der Boardkamera" />
    <p role="status">{message}</p>
  </section>
}
