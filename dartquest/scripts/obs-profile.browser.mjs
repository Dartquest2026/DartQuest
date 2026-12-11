import assert from 'node:assert/strict'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { obsFocusScene } from '../src/features/training/obsFocus.js'
import { obsZoomTransform } from '../src/features/training/obsBoardZoom.js'

const entry = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import CustomTraining from './CustomTraining.jsx'
import ObsFocusControls from './ObsFocusControls.jsx'
import Settings from '../settings/Settings.jsx'
const userId = 'caaaaaaa-1111-4444-8111-111111111111'
const root = createRoot(document.getElementById('root'))
const profile = { id: location.pathname === '/settings-other' ? 'other-player' : userId }
root.render(location.pathname === '/phone'
  ? <CustomTraining activeProfile={profile} onBack={() => {}} />
  : location.pathname.startsWith('/settings')
    ? <Settings activeProfile={profile} />
    : <ObsFocusControls profileId={userId} pairCode="caaaaaaa-1111-4444-8111-111111111111" active preflight />)
`
const fakeSupabase = `
export const supabase = {
  async rpc(name, args) {
    if (name === 'read_obs_profile_peer') {
      const peer = JSON.parse(localStorage.getItem('obs-test:caaaaaaa-1111-4444-8111-111111111111:' + args.peer_role))
      const left = peer ? 8500 - (new Date().getTime() - Date.parse(peer.updated_at)) : 0
      return { data: left > 0 ? { ...peer, lease_ms: left } : null }
    }
    if (name !== 'start_custom_training') return { data: [] }
    const now = Date.now()
    return { data: {
      started_at: new Date(now).toISOString(),
      end_at: new Date(now + args.p_minutes * 60000).toISOString(),
    } }
  },
  from(table) {
    let removing = false
    const filter = {}
    const key = (user, role) => \`obs-test:\${user}:\${role}\`
    return {
      async upsert(data) {
        if (window.blockObsAcknowledgement && data.role === 'controller') {
          data = { ...data, state: { ...data.state, acknowledgedSource: null } }
        }
        localStorage.setItem(key(data.user_id, data.role), JSON.stringify({...data, updated_at: new Date().toISOString()}))
        return { error: null }
      },
      select() { return this },
      delete() { removing = true; return this },
      eq(field, value) { filter[field] = value; return this },
      abortSignal() { return this },
      order() { return this },
      async range() { return { data: [] } },
      async maybeSingle() {
        if (table === 'obs_owner_access') {
          window.obsAccessChecked = true
          return { data: filter.user_id === 'caaaaaaa-1111-4444-8111-111111111111' ? { user_id: filter.user_id } : null }
        }
        return { data: JSON.parse(localStorage.getItem(key(filter.user_id, filter.role))) }
      },
      then(resolve) {
        if (table === 'obs_profile_live' && removing) {
          const itemKey = key(filter.user_id, filter.role)
          if (JSON.parse(localStorage.getItem(itemKey))?.source === filter.source) localStorage.removeItem(itemKey)
        }
        resolve({ data: [] })
      },
    }
  },
}
`
const built = await build({
  configFile: false,
  logLevel: 'silent',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{
    name: 'obs-profile-qa',
    enforce: 'pre',
    resolveId(id) {
      if (id.endsWith('__obs_profile_qa__.jsx')) return id
      if (id.endsWith('/lib/supabase')) return '\0obs-profile-test-supabase'
    },
    load(id) {
      if (id.endsWith('__obs_profile_qa__.jsx')) return entry
      if (id === '\0obs-profile-test-supabase') return fakeSupabase
    },
  }, react()],
  build: { write: false, minify: false, lib: {
    entry: path.resolve('src/features/training/__obs_profile_qa__.jsx'), formats: ['es'],
  } },
})
const output = (Array.isArray(built) ? built[0] : built).output
const bundle = output.find(asset => asset.type === 'chunk' && asset.isEntry)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const context = await browser.newContext()
  await context.route('http://localhost/**', route => {
    const requestPath = new URL(route.request().url()).pathname
    const chunk = output.find(asset => asset.type === 'chunk' && requestPath === `/${asset.fileName}`)
    return chunk
      ? route.fulfill({ contentType: 'text/javascript', body: chunk.code })
      : route.fulfill({ contentType: 'text/html', body: `<div id="root"></div><script type="module" src="/${bundle.fileName}"></script>` })
  })
  const desk = await context.newPage()
  const phone = await context.newPage()
  await desk.addInitScript(() => {
    const now = Date.now.bind(Date)
    Date.now = () => now() + 5 * 60 * 1000
    window.blockObsAcknowledgement = true
    window.obsScenes = []
    window.obsFrames = []
    const board = document.createElement('canvas')
    board.width = 960
    board.height = 720
    const brush = board.getContext('2d')
    window.setObsDarts = (count, background = '#303030', dart = '#eee') => {
      brush.fillStyle = background
      brush.fillRect(0, 0, board.width, board.height)
      brush.fillStyle = dart
      const positions = [[435, 220], [475, 352], [290, 440]]
      for (const [x, y] of positions.slice(0, count)) brush.fillRect(x, y, 80, 8)
      window.obsBoardImage = board.toDataURL('image/png')
    }
    window.setObsDarts(0)
    window.WebSocket = class extends EventTarget {
      static OPEN = 1
      readyState = 1
      constructor() { super(); this.receive(0, { rpcVersion: 1 }) }
      receive(op, d) {
        queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ op, d }) })))
      }
      send(message) {
        const { op, d } = JSON.parse(message)
        if (op === 1) this.receive(2, {})
        if (op === 6) {
          if (d.requestType === 'SetCurrentProgramScene') window.obsScenes.push(d.requestData.sceneName)
          if (d.requestType === 'SetSceneItemTransform') window.obsFrames.push(d.requestData.sceneItemTransform)
          this.receive(7, {
            requestId: d.requestId, requestStatus: { result: true },
            responseData: d.requestType === 'GetSourceScreenshot' ? { imageData: window.obsBoardImage } : {},
          })
        }
      }
      close() { this.readyState = 3 }
    }
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: ({ audio }) => audio ? Promise.resolve(new MediaStream()) : new Promise(() => {}),
        enumerateDevices: async () => [],
      },
    })
    window.AudioContext = class {
      state = 'running'
      createMediaStreamSource() { return { connect() {} } }
      createBiquadFilter() { return { frequency: { value: 0 }, connect() {} } }
      createAnalyser() {
        return { getFloatTimeDomainData(waveform) {
          waveform.fill(0)
          if (window.obsImpact) {
            waveform.fill(0.35, 40, 52)
            window.obsImpact = false
          }
        } }
      }
      async resume() {}
      async close() { this.state = 'closed' }
    }
  })
  await desk.goto('http://localhost/controller')
  await desk.getByRole('button', { name: 'Mit OBS verbinden', exact: true }).click()
  await desk.getByRole('button', { name: 'OBS trennen', exact: true }).waitFor()
  await phone.goto('http://localhost/settings-other')
  await phone.waitForFunction(() => window.obsAccessChecked)
  assert.equal(await phone.getByRole('button', { name: 'Mit OBS verbinden', exact: true }).count(), 0)
  await phone.goto('http://localhost/settings')
  await phone.getByRole('button', { name: 'Mit OBS verbinden', exact: true }).click()
  const setup = phone.getByRole('dialog', { name: 'Mit OBS verbinden' })
  const qr = await desk.getByRole('img', { name: 'OBS-Kopplungscode für die DartQuest-App' }).getAttribute('src')
  await phone.evaluate(async url => {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = CanvasRenderingContext2D.prototype
    const draw = canvas.drawImage
    canvas.drawImage = function (source, ...args) {
      return draw.call(this, source instanceof HTMLVideoElement ? image : source, ...args)
    }
    Object.defineProperties(HTMLVideoElement.prototype, {
      videoWidth: { get: () => image.width },
      videoHeight: { get: () => image.height },
      readyState: { get: () => 4 },
      play: { value: async () => {} },
    })
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: async () => new MediaStream() },
    })
  }, qr)
  await setup.getByRole('button', { name: 'QR-Code scannen' }).click()
  await desk.getByText('Handy verbunden.', { exact: true }).waitFor()
  await setup.getByText('Kopplung gespeichert. Warte auf den OBS-Rechner.', { exact: true }).waitFor()
  await desk.evaluate(() => { window.blockObsAcknowledgement = false })
  await setup.getByText('Mit OBS-Rechner verbunden.', { exact: true }).waitFor()
  await desk.getByRole('button', { name: 'OBS trennen', exact: true }).click()
  await setup.getByText('Kopplung gespeichert. Warte auf den OBS-Rechner.', { exact: true }).waitFor()
  await desk.getByRole('button', { name: 'Mit OBS verbinden', exact: true }).click()
  await setup.getByText('Mit OBS-Rechner verbunden.', { exact: true }).waitFor()
  await desk.getByText('Handy verbunden.', { exact: true }).waitFor()
  await setup.getByRole('button', { name: 'Schließen', exact: true }).click()
  await phone.goto('http://localhost/phone')
  assert.equal(await phone.getByRole('button', { name: 'Mit OBS verbinden', exact: true }).count(), 0)
  await phone.locator('.training-template-toggle').filter({ hasText: 'Fokuswechsel' }).click()
  await phone.getByRole('button', { name: 'HINZUFÜGEN', exact: true }).click()
  await phone.getByRole('button', { name: 'TRAINING STARTEN', exact: true }).click()
  await phone.getByRole('button', { name: 'STARTEN', exact: true }).click()
  const first = await phone.locator('.focus-sticky-targets strong').first().textContent({ timeout: 10000 }).catch(async error => {
    console.log(await phone.locator('body').innerText())
    throw error
  })
  await desk.getByText(`Handytraining · Pfeil 1 · ${first}`, { exact: false }).waitFor()
  assert.deepEqual(await desk.evaluate(() => window.obsScenes), [obsFocusScene(first)])
  await phone.getByRole('button', { name: 'COMBO GESCHAFFT', exact: true }).click()
  const next = await phone.locator('.focus-sticky-targets strong').first().textContent()
  await desk.waitForFunction(scene => window.obsScenes.length === 2 && window.obsScenes[1] === scene, obsFocusScene(next))
  await phone.getByRole('button', { name: 'TRAINING VERLASSEN', exact: true }).click()
  await phone.getByRole('button', { name: 'TRAINING ABBRECHEN', exact: true }).click()
  await desk.getByText('Handytraining verbunden.', { exact: true }).waitFor({ state: 'hidden' })
  const calibration = {
    sourceName: 'Kamera S5', sceneItemId: 1, baseWidth: 1920, baseHeight: 1080,
    width: 960, height: 720, sampleWidth: 960, sampleHeight: 720,
    transform: [1, 0, 220, 0, 1, 100, 0, 0, 1],
  }
  await desk.evaluate(value => localStorage.setItem('dartquest.obsBoardZoom', JSON.stringify(value)), calibration)
  await desk.reload()
  await desk.bringToFront()
  await desk.getByRole('button', { name: 'Mit OBS verbinden', exact: true }).click()
  await desk.getByRole('button', { name: 'Kameratest T20 → Bullseye → D16' }).click()
  await desk.getByText('Wurferkennung bereit.', { exact: true }).waitFor()
  await desk.getByText('Test · Pfeil 1 · T20', { exact: false }).waitFor()
  const targetOne = obsZoomTransform(calibration, 'T20')
  const targetTwo = obsZoomTransform(calibration, 'DB')
  assert.notEqual(targetOne.cropTop, targetTwo.cropTop)
  await desk.evaluate(() => window.setObsDarts(1))
  await desk.getByText('Test · Pfeil 2 · DB', { exact: false }).waitFor()
  await desk.waitForFunction(top => window.obsFrames.at(-1)?.cropTop === top, targetTwo.cropTop)
  const intermediate = await desk.evaluate(() => window.obsFrames.map(frame => frame.cropTop))
  assert.ok(intermediate.some(top => top > Math.min(targetOne.cropTop, targetTwo.cropTop) &&
    top < Math.max(targetOne.cropTop, targetTwo.cropTop)), 'OBS receives intermediate crop positions')
  await desk.evaluate(() => window.setObsDarts(2))
  await desk.getByText('Test · Pfeil 3 · D16', { exact: false }).waitFor()
  await desk.evaluate(() => window.setObsDarts(3))
  await desk.getByText('Aufnahme erkannt. Zieh die Pfeile heraus.', { exact: true }).waitFor()
  await desk.evaluate(() => window.setObsDarts(0, '#666666'))
  await desk.getByText('Test · Pfeil 1 · T20', { exact: false }).waitFor()
  await desk.getByText('Wurferkennung bereit.', { exact: true }).waitFor()
  await desk.waitForFunction(top => window.obsFrames.at(-1)?.cropTop === top, targetOne.cropTop)
  await desk.evaluate(() => window.setObsDarts(1, '#666666'))
  await desk.getByText('Test · Pfeil 2 · DB', { exact: false }).waitFor()
  await desk.evaluate(() => window.setObsDarts(2, '#666666'))
  await desk.getByText('Test · Pfeil 3 · D16', { exact: false }).waitFor()
  await desk.evaluate(() => window.setObsDarts(3, '#666666'))
  await desk.getByText('Aufnahme erkannt. Zieh die Pfeile heraus.', { exact: true }).waitFor()
  await desk.evaluate(() => window.setObsDarts(0, '#666666'))
  await desk.getByText('Wurferkennung bereit.', { exact: true }).waitFor()
  await desk.getByRole('button', { name: 'Mikrofonhilfe einschalten', exact: true }).click()
  await desk.getByText('Mikrofon bereit.', { exact: true }).waitFor()
  await desk.evaluate(() => { window.obsImpact = true })
  await desk.getByText('Aufprallton erkannt.', { exact: true }).waitFor()
  await desk.getByText('Test · Pfeil 1 · T20', { exact: false }).waitFor()
  await desk.evaluate(() => window.setObsDarts(1, '#666666', '#898989'))
  await desk.getByText('Test · Pfeil 2 · DB', { exact: false }).waitFor()
  console.log('Profile pairing, two camera rounds and microphone-assisted detection of a faint dart passed.')
} finally {
  await browser.close()
}
