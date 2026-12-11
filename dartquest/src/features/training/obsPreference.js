function key(profileId) {
  return `dartquest.obsSend:${profileId}`
}

const CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const PREFIX = 'dartquest:obs:'

export function obsQrText(code) {
  return `${PREFIX}${code}`
}

export function readObsQr(text) {
  if (!text.startsWith(PREFIX)) return null
  const code = text.slice(PREFIX.length)
  return CODE.test(code) ? code : null
}

export function readObsPreference(profileId) {
  try {
    const saved = profileId && localStorage.getItem(key(profileId))
    return saved && CODE.test(saved) ? saved : null
  } catch { return null }
}

export function writeObsPreference(profileId, code) {
  if (code) localStorage.setItem(key(profileId), code)
  else localStorage.removeItem(key(profileId))
}

export function getObsControllerCode(profileId) {
  const storageKey = `dartquest.obsController:${profileId}`
  const code = crypto.randomUUID()
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved && CODE.test(saved)) return saved
    localStorage.setItem(storageKey, code)
  } catch { /* The current controller window can still pair. */ }
  return code
}
