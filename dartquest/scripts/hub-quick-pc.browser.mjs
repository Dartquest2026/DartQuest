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
import StandardGame from '../standardGames/StandardGame.jsx'
import { useHubIdle } from './obsProfileSession'
const id='caaaaaaa-1111-4444-8111-111111111111'
localStorage.setItem('dartquest.obsSend:'+id,id)
function App(){
  useHubIdle(id,'home')
  return <StandardGame quick initialPlayers={['Test']} activeProfile={{id,name:'Test'}} onBack={()=>{}}/>
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>)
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
  const phone=await context.newPage()
  phone.setDefaultTimeout(7000)
  phone.on('pageerror',err=>console.log(err.message))
  await phone.goto('http://localhost/quick')
  await phone.getByRole('button',{name:'Gegen Bot',exact:true}).click()
  await phone.getByRole('button',{name:'501 STARTEN',exact:true}).click()
  await phone.locator('.starter-dialog button').first().click()
  const key='obs-test:caaaaaaa-1111-4444-8111-111111111111:training'
  await phone.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.state?.game?.mode==='501',key)
  const data=await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.game,key)
  assert.equal(data.players.length,2)
  assert.match(data.players[1].name,/Bot/)
  assert.equal(data.players[0].score,501)
  console.log(JSON.stringify(data))
} finally { await browser.close() }
