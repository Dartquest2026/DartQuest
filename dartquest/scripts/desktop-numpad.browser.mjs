import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Exercise real screens with an isolated profile, local assets and no remote requests.
const server=await createServer({
  server:{host:'127.0.0.1',port:5193},
  plugins:[{
    name:'desktop-test',enforce:'pre',
    transform(source,id){
      if(id.endsWith('/boardDisplay/display.js'))return source.replace(/export const desktop = .*/, 'export const desktop = true')
    },
  }],
})
await server.listen()
let browser
try {
  browser=await chromium.launch({channel:'msedge'})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const base=server.resolvedUrls.local[0]
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await page.goto(base)
  await page.evaluate(async()=>{
    document.querySelector('#root').replaceWith(Object.assign(document.createElement('div'),{id:'root'}))
    const {supabase}=await import('/src/lib/supabase.js')
    const user={id:'preview',user_metadata:{}}
    supabase.auth.getUser=async()=>({data:{user}})
    supabase.auth.getSession=async()=>({data:{session:{user}}})
    supabase.auth.updateUser=async({data})=>{
      window.saved=user.user_metadata=data
      return {data:{user}}
    }
    supabase.storage.from=()=>({upload:async(path,blob)=>{
      const bitmap=await createImageBitmap(blob)
      window.uploaded=[path,bitmap.width,bitmap.height,blob.type]
      return {}
    }})
    supabase.rpc=async()=>({})
    await import('/scripts/desktop-fixtures.jsx')
  })
  const open=async name=>{
    await page.evaluate(n=>window.show(n),name)
    await page.waitForTimeout(100)
  }
  const keys=async seq=>{
    for(const k of seq.split(' ')){
      await page.keyboard.press('Numpad'+k)
      await page.waitForTimeout(75)
    }
  }
  const visible=selector=>page.waitForSelector(selector,{timeout:3500})
  for(const [width,height] of [[1024,650],[1366,768]]){
    await page.setViewportSize({width,height})
    for(const name of await page.evaluate(()=>window.screens)){
      await open(name)
      const bounds=await page.locator('#root .app-shell > :first-child').evaluate(el=>[el.clientWidth,el.scrollWidth])
      assert.ok(bounds[1]<=bounds[0]+1,name+' overflows at '+width)
    }
  }
  await open('Home')
  await keys('5 5 5 5 5 6 6 5')
  await visible('.standard-game.setup')
  await keys('Enter 1 8 0 Enter')
  await visible('.rival-scoreboard')
  assert.match(await page.locator('.rival-scoreboard').innerText(),/321/)
  await keys('Subtract')
  await visible('#standard-menu-title')
  await keys('Subtract')
  assert.equal(await page.locator('#standard-menu-title').count(),0)
  await open('Checkout')
  await keys('5 5 2 Enter')
  await visible('.checkout-dialog')
  await keys('Subtract')
  assert.equal(await page.locator('.checkout-dialog').count(),0)
  await open('Online')
  await keys('Add Add Add 5 5 6 5 Enter')
  assert.equal(await page.locator('.ot-code input').inputValue(),'AB')
  await open('Training')
  await keys('5 5 Enter Enter Enter')
  await page.waitForSelector('.custom-bulls',{timeout:8500})
  await keys('1 2')
  assert.match(await page.locator('.custom-play-hud').innerText(),/75/)
  await keys('Subtract')
  await visible('.training-paused-note')
  await keys('Enter')
  assert.equal(await page.locator('.training-paused-note').count(),0)
  await open('Home')
  await keys('7 8 Enter')
  await visible('.hero-studio[open]')
  await keys('Add Enter Subtract')
  assert.equal(await page.locator('.hero-studio[open]').count(),0)
  assert.equal(await page.evaluate(()=>window.saved),undefined)
  await page.click('.hero-edit')
  await page.getByRole('button',{name:'Cap',exact:true}).click()
  if(process.env.DQ_PREVIEW)await page.screenshot({path:process.env.DQ_PREVIEW})
  await page.click('.hero-studio footer button:last-child')
  await page.waitForSelector('.hero-studio',{state:'hidden',timeout:3000})
  assert.equal(await page.evaluate(()=>window.saved.dq_desktop_avatar_v1[1]),2)
  assert.equal(await page.evaluate(()=>window.uploaded),undefined)
  await page.click('.hero-edit')
  await page.click('.hero-share')
  await page.click('.hero-studio footer button:last-child')
  await page.waitForSelector('.hero-studio',{state:'hidden',timeout:3000})
  assert.deepEqual(await page.evaluate(()=>window.uploaded),['preview/avatar.webp',512,512,'image/webp'])
  assert.deepEqual(errors,[])
  console.log('Desktop views and keypad flows passed.')
} finally {
  await browser?.close()
  await server.close()
}
