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
    const captureWidth = Math.min(profile.width, 2 * profile.sampleWidth)
    const captureScale = captureWidth / profile.sampleWidth
    const expectedHeight = Math.round(profile.sampleHeight * captureScale)
    canvas.width = captureWidth
    canvas.height = expectedHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const calibration = { inverseHomography: profile.transform }

    async function sample() {
      const started = performance.now()
      try {
        const training = readTraining()
        if (!training.active || document.hidden) return
        const { imageData } = await obs.request('GetSourceScreenshot', {
          sourceName: profile.sourceName, imageFormat: 'png', imageWidth: captureWidth,
        })
        if (disposed) return
        const image = new Image()
        image.src = imageData
        await image.decode()
        if (disposed) return
        const latest = readTraining()
        if (!latest.active || latest.attempt !== training.attempt || document.hidden) return
        if (image.width !== captureWidth || Math.abs(image.height - expectedHeight) > 2) {
          throw Error('Bildgröße geändert. Kalibriere den OBS-Boardzoom erneut.')
        }
        if (canvas.height !== image.height) canvas.height = image.height
        context.drawImage(image, 0, 0)
        const frame = boardFrame(context.getImageData(0, 0, canvas.width, canvas.height), calibration, captureScale)
        const { event, status } = visit.sample(frame, latest)
        if (event === 'clear' && latest.finished) reportClear()
        if (event === 'throw') reportThrow()
        reportStatus(status)
      } catch (error) {
        if (!disposed) reportStatus(error.message)
      } finally {
        if (!disposed) timer = setTimeout(sample, Math.max(0, 250 - (performance.now() - started)))
      }
    }

    reportStatus(`Kamerabild von ${profile.sourceName} wird geladen …`)
    void sample()
    return () => { disposed = true; clearTimeout(timer) }
  }, [connection, profile])

  return null
}
