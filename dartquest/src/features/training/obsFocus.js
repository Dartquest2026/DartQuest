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
  let latestScene = ''
  const pending = new Map()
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
      if (op === 7 && pending.has(d.requestId)) {
        const { resolve, reject, timer } = pending.get(d.requestId)
        clearTimeout(timer)
        pending.delete(d.requestId)
        if (d.requestStatus.result) resolve(d.responseData)
        else reject(Error(d.requestStatus.comment || `OBS-Fehler ${d.requestStatus.code}`))
      }
      if (op === 7 && d.requestId === String(latestRequest)) {
        onStatus({ connected: true, message: d.requestStatus.result
          ? ''
          : `OBS konnte „${latestScene}“ nicht aufrufen (${d.requestStatus.comment || d.requestStatus.code}).` })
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
    request(requestType, requestData) {
      if (!identified || socket.readyState !== WebSocket.OPEN) return Promise.reject(Error('OBS ist getrennt.'))
      const requestId = crypto.randomUUID()
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(requestId)
          reject(Error(`${requestType}: OBS antwortet nicht.`))
        }, 5000)
        pending.set(requestId, { resolve, reject, timer })
        socket.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }))
      })
    },
    focus(sceneName) {
      if (!identified || socket.readyState !== WebSocket.OPEN) return
      latestScene = sceneName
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
