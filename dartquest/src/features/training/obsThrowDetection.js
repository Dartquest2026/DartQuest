import { detectNewDart } from '../campaignModes/cameraDartDetection.js'
import { NORMALIZED_CENTER, NORMALIZED_SCORING_RADIUS } from '../campaignModes/cameraVision/boardGeometry.js'
import { projectPoint } from '../campaignModes/cameraVision/boardHomography.js'

const SIZE = 160
const SCORING_RADIUS = 170 / 225.5

// Keep the detector's original pixel scale while using the calibrated board geometry.
export function boardFrame(image, calibration, scale) {
  const pixels = new Uint8Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const nx = 2 * x / (SIZE - 1) - 1
      const ny = 2 * y / (SIZE - 1) - 1
      if (Math.hypot(nx, ny) > SCORING_RADIUS) continue
      const point = projectPoint(calibration.inverseHomography, {
        x: NORMALIZED_CENTER + nx * NORMALIZED_SCORING_RADIUS / SCORING_RADIUS,
        y: NORMALIZED_CENTER + ny * NORMALIZED_SCORING_RADIUS / SCORING_RADIUS,
      })
      if (!point) continue
      const sx = Math.round(point.x * scale)
      const sy = Math.round(point.y * scale)
      if (sx < 0 || sy < 0 || sx >= image.width || sy >= image.height) continue
      const offset = (sy * image.width + sx) * 4
      pixels[y * SIZE + x] = (image.data[offset] * 3 + image.data[offset + 1] * 6 + image.data[offset + 2]) / 10
    }
  }
  return { size: SIZE, pixels }
}

const impactVisual = { contrast: 27, minLength: 8, minElongation: 1.8, minConfidence: 0.47 }

function changedPixels(first, second, contrast = 42) {
  let count = 0
  for (let index = 0; index < first.pixels.length; index++) {
    if (Math.abs(first.pixels[index] - second.pixels[index]) >= contrast) count++
  }
  return count
}

function compensateExposure(empty, frame) {
  const histogram = new Uint16Array(511)
  let samples = 0
  for (let index = 0; index < frame.pixels.length; index += 3) {
    const original = empty.pixels[index]
    const current = frame.pixels[index]
    if (!original || !current) continue
    histogram[current - original + 255]++
    samples++
  }
  if (!samples) return frame
  let bucket = 0
  let cumulative = 0
  while (cumulative + histogram[bucket] < samples / 2) cumulative += histogram[bucket++]
  const offset = bucket - 255
  if (Math.abs(offset) < 3) return frame
  const pixels = Uint8Array.from(frame.pixels, pixel => pixel ? Math.max(0, Math.min(255, pixel - offset)) : 0)
  return { size: frame.size, pixels }
}

export function createObsThrowDetector(empty) {
  let reference = empty
  let previous = empty
  let stableFrames = 0
  return {
    sample(raw, clearing, recentImpact = false) {
      const frame = compensateExposure(empty, raw)
      stableFrames = changedPixels(previous, frame, recentImpact ? impactVisual.contrast : 42) <= 8 ? stableFrames + 1 : 0
      previous = frame
      if (stableFrames < 3) return null
      const changesFromEmpty = changedPixels(empty, frame)
      if (clearing) {
        if (changesFromEmpty > 110 || (changesFromEmpty >= 10 && detectNewDart(empty, frame))) return null
        reference = frame
        stableFrames = 0
        return 'clear'
      }
      const changes = changedPixels(reference, frame)
      if (changes > 450) return null
      const standard = changesFromEmpty > changedPixels(empty, reference) + 10 && detectNewDart(reference, frame)
      const assisted = !standard && recentImpact &&
        changedPixels(empty, frame, impactVisual.contrast) > changedPixels(empty, reference, impactVisual.contrast) + 10 &&
        detectNewDart(reference, frame, impactVisual)
      if (!standard && !assisted) return null
      reference = frame
      stableFrames = 0
      return 'throw'
    },
  }
}

export function createObsVisitDetector() {
  let detector, lastAttempt
  let clearing = false
  let finishedClear = false
  return {
    sample(frame, { attempt, finished, recentImpact }) {
      if (lastAttempt !== attempt) {
        clearing = Boolean(detector) && !finishedClear
        finishedClear = false
        lastAttempt = attempt
      }
      detector ??= createObsThrowDetector(frame)
      const event = finishedClear ? null : detector.sample(frame, clearing || finished, recentImpact)
      if (event === 'clear') {
        clearing = false
        finishedClear = finished
      }
      const status = finished
        ? finishedClear ? 'Board leer · Fokus auf Ziel 1.' : 'Aufnahme erkannt. Zieh die Pfeile heraus.'
        : clearing ? 'Warte auf das leere Board.' : 'Wurferkennung bereit.'
      return { event, status }
    },
  }
}
