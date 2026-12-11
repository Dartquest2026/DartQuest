import { randomBytes } from 'node:crypto'
import { networkInterfaces } from 'node:os'

const PREFIX = '/__obs-lan'
const MAX_IDLE = 12_000
const loopback = /^(127\.0\.0\.1|localhost)(:\d+)?$/
const privateAddress = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/

const remotePage = `<!doctype html>
<html lang="de">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DartQuest OBS-Test</title>
<style>
body{margin:0;background:#112223;color:#f5fff9;font:1rem system-ui}
main{max-width:28rem;margin:auto;padding:2rem 1rem}
h1{font-size:1.55rem}
button{display:block;width:100%;margin:1rem 0;padding:1rem;border:0;border-radius:.5rem;background:#b9f4d0;color:#14282a;font:inherit;font-weight:700}
button:disabled{opacity:.55}
</style>
<main>
<h1>DartQuest OBS-Test</h1>
<p id="status" role="status">Suche DartQuest auf dem OBS-Rechner …</p>
<p id="target"></p>
<button id="start" disabled>T20 → Bullseye → D16 starten</button>
<button id="stop" disabled>Test beenden</button>
</main>
<script>
const token = location.hash.slice(1)
const status = document.getElementById('status')
const target = document.getElementById('target')
const start = document.getElementById('start')
const stop = document.getElementById('stop')
async function update(action) {
  try {
    const response = await fetch('/__obs-lan/remote-status', {
      method: action ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, ...(action && {'Content-Type': 'application/json'}) },
      body: action ? JSON.stringify({ action }) : undefined,
      cache: 'no-store',
    })
    if (!response.ok) throw Error()
    const state = await response.json()
    status.textContent = state.message
    target.textContent = state.target
    start.disabled = !state.ready || state.testing || state.pending
    stop.disabled = !state.testing || state.pending
  } catch {
    status.textContent = 'Kopplung getrennt. Öffne den aktuellen Link vom OBS-Rechner.'
    target.textContent = ''
    start.disabled = stop.disabled = true
  }
}
start.onclick = () => { start.disabled = true; void update('start') }
stop.onclick = () => { stop.disabled = true; void update('stop') }
async function poll() {
  await update()
  setTimeout(poll, 750)
}
void poll()
</script>
</html>`

async function requestBody(request) {
  if (request.headers['content-type'] !== 'application/json') throw Error('Expected JSON')
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 2048) throw Error('Request too large')
  }
  return JSON.parse(body)
}

function respond(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

export function obsLan() {
  let session
  let boardZoom = null
  return {
    name: 'dartquest-obs-lan',
    configurePreviewServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const host = request.headers.host ?? ''
        const address = request.socket.remoteAddress?.replace(/^::ffff:/, '')
        const local = address === '127.0.0.1' && loopback.test(host)
        const path = request.url?.split('?')[0]
        if (!path?.startsWith(`${PREFIX}/`)) {
          if (local) return next()
          return respond(response, 404, {})
        }
        if (!local && !privateAddress.test(address ?? '')) return respond(response, 403, {})
        if (request.method === 'POST' && request.headers.origin !== `http://${host}`) {
          return respond(response, 403, {})
        }
        if (session && Date.now() - session.lastHost > MAX_IDLE) session = undefined
        try {
          if (path === `${PREFIX}/board-zoom` && local) {
            if (request.method === 'GET') return respond(response, 200, boardZoom)
            if (request.method === 'POST') {
              boardZoom = await requestBody(request)
              return respond(response, 200, {})
            }
          }
          if (path === `${PREFIX}/host` && request.method === 'POST' && local) {
            const state = await requestBody(request)
            if (typeof state.owner !== 'string' || state.owner.length !== 36) return respond(response, 400, {})
            if (session?.owner !== state.owner) {
              session = { owner: state.owner, token: randomBytes(24).toString('hex') }
            }
            session.lastHost = Date.now()
            session.state = {
              ready: state.ready === true,
              testing: state.testing === true,
              message: String(state.message ?? '').slice(0, 250),
              target: String(state.target ?? '').slice(0, 100),
            }
            const port = request.socket.localPort
            const addresses = Object.values(networkInterfaces()).flat()
              .filter(entry => entry?.family === 'IPv4' && !entry.internal && privateAddress.test(entry.address))
            const urls = addresses.map(({ address: ip }) => `http://${ip}:${port}${PREFIX}/remote#${session.token}`)
            const command = session.command ?? null
            session.command = null
            return respond(response, 200, { urls, command })
          }
          if (path === `${PREFIX}/host-close` && request.method === 'POST' && local) {
            const { owner } = await requestBody(request)
            if (session?.owner === owner) session = undefined
            return respond(response, 200, {})
          }
          if (path === `${PREFIX}/remote` && request.method === 'GET') {
            response.writeHead(200, {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'Referrer-Policy': 'no-referrer',
              'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
            })
            return response.end(remotePage)
          }
          if (path === `${PREFIX}/remote-status` && ['GET', 'POST'].includes(request.method)) {
            if (!session || request.headers.authorization !== `Bearer ${session.token}`) {
              return respond(response, 401, {})
            }
            if (request.method === 'POST') {
              const { action } = await requestBody(request)
              if (!session.command && ((action === 'start' && session.state.ready && !session.state.testing) ||
                  (action === 'stop' && session.state.testing))) session.command = action
            }
            return respond(response, 200, { ...session.state, pending: Boolean(session.command) })
          }
          return respond(response, 404, {})
        } catch {
          return respond(response, 400, {})
        }
      })
    },
  }
}
