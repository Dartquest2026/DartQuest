import assert from 'node:assert/strict'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { obsFocusScene } from '../src/features/training/obsFocus.js'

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
    : <ObsFocusControls profileId={userId} active preflight />)
`
const fakeSupabase = `
export const supabase = {
  async rpc(name, args) {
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
const bundle = output.find(asset => asset.type === 'chunk').code
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const context = await browser.newContext()
  await context.route('http://localhost/**', route => route.request().url().endsWith('/app.js')
    ? route.fulfill({ contentType: 'text/javascript', body: bundle })
    : route.fulfill({ contentType: 'text/html', body: '<div id="root"></div><script type="module" src="/app.js"></script>' }))
  const desk = await context.newPage()
  const phone = await context.newPage()
  await desk.addInitScript(() => {
    window.obsScenes = []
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
          window.obsScenes.push(d.requestData.sceneName)
          this.receive(7, { requestId: d.requestId, requestStatus: { result: true } })
        }
      }
      close() { this.readyState = 3 }
    }
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: () => new Promise(() => {}) },
    })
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
  await setup.getByRole('checkbox').check()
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
  console.log('Owner-only OBS settings, training target, next visit and disconnect passed across two browser pages.')
} finally {
  await browser.close()
}
