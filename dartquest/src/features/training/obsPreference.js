function key(profileId) {
  return `dartquest.obsSend:${profileId}`
}

export function readObsPreference(profileId) {
  try { return Boolean(profileId && localStorage.getItem(key(profileId)) === 'on') } catch { return false }
}

export function writeObsPreference(profileId, enabled) {
  localStorage.setItem(key(profileId), enabled ? 'on' : 'off')
}
