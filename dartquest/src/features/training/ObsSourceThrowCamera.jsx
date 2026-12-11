import { useEffect, useEffectEvent } from 'react'
import { boardFrame, createObsThrowDetector } from './obsThrowDetection.js'

export default function ObsSourceThrowCamera({ connection, profile, attempt, active, finished, onThrow, onStatus }) {
  const readTraining = useEffectEvent(() => ({ attempt, active, finished }))
  const reportThrow = useEffectEvent(onThrow)
  const reportStatus = useEffectEvent(onStatus)

  useEffect(() => {
    const obs = connection.current
    let disposed = false
    let timer
    let detector, lastAttempt
    let clearing = false
    const canvas = document.createElement('canvas')
    canvas.width = profile.sampleWidth
    canvas.height = profile.sampleHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const calibration = { inverseHomography: profile.transform }

    async function sample() {
      try {
        const training = readTraining()
        if (!training.active || document.hidden) return
        if (lastAttempt !== training.attempt) {
          clearing = Boolean(detector)
          lastAttempt = training.attempt
        }
        if (training.finished) {
          reportStatus('Aufnahme erkannt. Zieh die Pfeile heraus.')
          return
        }
        const { imageData } = await obs.request('GetSourceScreenshot', {
          sourceName: profile.sourceName, imageFormat: 'png', imageWidth: profile.sampleWidth,
        })
        if (disposed) return
        const image = new Image()
        image.src = imageData
        await image.decode()
        if (disposed) return
        const latest = readTraining()
        if (!latest.active || latest.attempt !== training.attempt || document.hidden) return
        if (image.width !== canvas.width || image.height !== canvas.height) {
          throw Error('Bildgröße geändert. Kalibriere den OBS-Boardzoom erneut.')
        }
        context.drawImage(image, 0, 0)
        const frame = boardFrame(context.getImageData(0, 0, canvas.width, canvas.height), calibration, 1)
        detector ??= createObsThrowDetector(frame)
        const event = detector.sample(frame, clearing)
        if (event === 'clear') clearing = false
        if (event === 'throw') reportThrow()
        reportStatus(clearing ? 'Warte auf das leere Board.' : 'Wurferkennung bereit.')
      } catch (error) {
        if (!disposed) reportStatus(error.message)
      } finally {
        if (!disposed) timer = setTimeout(sample, 250)
      }
    }

    reportStatus(`Kamerabild von ${profile.sourceName} wird geladen …`)
    void sample()
    return () => { disposed = true; clearTimeout(timer) }
  }, [connection, profile])

  return null
}
