export function obsFocusScene(field) {
  if (field === 'T20') return 'DartQuest-20'
  if (field === 'DB' || field === 'SB') return 'DartQuest-Bull'
  return `DartQuest-${field}`
}

async function sha256Base64(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

export async function obsAuthentication(password, { salt, challenge }) {
  const secret = await sha256Base64(password + salt)
  return sha256Base64(secret + challenge)
}

export function connectObsFocus(port, password, onStatus) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}`, 'obswebsocket.json')
  let latestRequest = 0
  let stopped = false
  let identified = false
  const timeout = setTimeout(() => socket.close(), 5000)

  socket.addEventListener('message', async event => {
    try {
      const { op, d } = JSON.parse(event.data)
      if (op === 0) {
        const authentication = d.authentication
          ? await obsAuthentication(password, d.authentication)
          : undefined
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, authentication, eventSubscriptions: 0 } }))
        }
      }
      if (op === 2) {
        clearTimeout(timeout)
        identified = true
        onStatus({ connected: true, message: 'Mit OBS verbunden.' })
      }
      if (op === 7 && d.requestId === String(latestRequest)) {
        onStatus({ connected: true, message: d.requestStatus.result
          ? ''
          : `OBS konnte die Szene nicht wechseln (${d.requestStatus.comment || d.requestStatus.code}).` })
      }
    } catch {
      socket.close()
    }
  })

  socket.addEventListener('close', event => {
    clearTimeout(timeout)
    if (stopped) return
    onStatus({ connected: false, message: event.code === 4009
      ? 'OBS hat das Passwort abgelehnt.'
      : identified ? 'OBS-Verbindung getrennt.' : 'OBS ist nicht erreichbar. Prüfe den WebSocket-Server und den Port.' })
  })

  return {
    focus(sceneName) {
      if (!identified || socket.readyState !== WebSocket.OPEN) return
      socket.send(JSON.stringify({ op: 6, d: {
        requestType: 'SetCurrentProgramScene',
        requestId: String(++latestRequest),
        requestData: { sceneName },
      } }))
    },
    close() {
      stopped = true
      clearTimeout(timeout)
      socket.close()
    },
  }
}
