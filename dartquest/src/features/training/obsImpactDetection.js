// A dart impact is a short transient above the room's rolling noise floor.
export function createObsImpactDetector() {
  let noise = 0.008
  let lastImpact = -Infinity
  return (waveform, now) => {
    let energy = 0
    let peak = 0
    for (const sample of waveform) {
      energy += sample * sample
      peak = Math.max(peak, Math.abs(sample))
    }
    const rms = Math.sqrt(energy / waveform.length)
    const transient = peak >= 0.075 && rms >= Math.max(0.012, noise * 3.5) && peak >= 3 * rms
    if (!transient) noise = 0.96 * noise + 0.04 * Math.min(rms, noise * 2)
    if (!transient || now - lastImpact < 550) return false
    lastImpact = now
    return true
  }
}
