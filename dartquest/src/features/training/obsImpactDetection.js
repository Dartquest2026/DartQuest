// A dart impact is a short transient above the room's rolling noise floor.
export function createObsImpactDetector() {
  let noise = 0.008
  let previousRms = 0
  let onset
  let lastImpact = -Infinity
  return (waveform, now) => {
    let energy = 0
    let peak = 0
    for (const sample of waveform) {
      energy += sample * sample
      peak = Math.max(peak, Math.abs(sample))
    }
    const rms = Math.sqrt(energy / waveform.length)
    const aboveNoise = peak >= 0.05 && rms >= Math.max(0.01, noise * 3.2)
    const sharp = aboveNoise && peak >= 2.8 * rms
    const decayed = onset && now - onset.time <= 90 && rms < 0.52 * onset.rms
    if (onset && (decayed || now - onset.time > 90)) onset = undefined
    if (!sharp && !onset && aboveNoise && rms >= 2.7 * Math.max(previousRms, noise)) onset = { time: now, rms }
    previousRms = rms
    const transient = sharp || decayed
    if (!transient) noise = 0.96 * noise + 0.04 * Math.min(rms, noise * 2)
    if (!transient || now - lastImpact < 550) return false
    lastImpact = now
    return true
  }
}
