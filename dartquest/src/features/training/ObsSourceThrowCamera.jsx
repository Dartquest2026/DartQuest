import { useEffect, useEffectEvent } from 'react'
import { boardFrame, createObsVisitDetector } from './obsThrowDetection.js'

export default function ObsSourceThrowCamera({ connection, profile, attempt, active, finished, hasRecentImpact, onThrow, onClear, onStatus }) {
  const readTraining = useEffectEvent(() => ({ attempt, active, finished, recentImpact: hasRecentImpact() }))
  const reportThrow = useEffectEvent(onThrow)
  const reportClear = useEffectEvent(onClear)
  const reportStatus = useEffectEvent(onStatus)

  useEffect(() => {
    const obs = connection.current
    let disposed = false
    let timer
    const visit = createObsVisitDetector()
    const canvas = document.createElement('canvas')
    canvas.width = profile.sampleWidth
    canvas.height = profile.sampleHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const calibration = { inverseHomography: profile.transform }

    async function sample() {
      try {
        const training = readTraining()
        if (!training.active || document.hidden) return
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
        const { event, status } = visit.sample(frame, latest)
        if (event === 'clear' && latest.finished) reportClear()
        if (event === 'throw') reportThrow()
        reportStatus(status)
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
