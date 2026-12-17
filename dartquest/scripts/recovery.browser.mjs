import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1'},plugins:[{
  name:'desktop',enforce:'pre',transform(s,id){
    if(id.endsWith('/boardDisplay/display.js'))return s.replace(/export const desktop = .*/, 'export const desktop = true')
  },
}]})
await server.listen()
const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(4500)
  const base=server.resolvedUrls.local[0]
  const user={email:'test@example.invalid',id:'test',user_metadata:{}}
  const session={user,access_token:'test-only',refresh_token:'mock',expires_in:3600,token_type:'bearer'}
  let sent=0,changed='',login=false,link=false
  await page.route('**/*',async r=>{
    const req=r.request()
    if(req.url().startsWith(base))return r.continue()
    const path=new URL(req.url()).pathname
    const body=req.postDataJSON()||{}
    const reject=(status=403)=>r.fulfill({status,json:{message:'unavailable'}})
    if(path==='/auth/v1/recover'&&body.email===user.email)return ++sent===1?reject(429):r.fulfill({json:{}})
    if(path==='/auth/v1/verify'&&body.type==='recovery'){
      link=body.token_hash==='testhash'
      return link||body.token==='01234567'&&body.email===user.email?r.fulfill({json:session}):reject()
    }
    if(path==='/auth/v1/user'&&req.method()==='PUT'&&req.headers().authorization==='Bearer test-only'){
      changed=body.password
      return r.fulfill({json:user})
    }
    if(path==='/auth/v1/logout')return r.fulfill({status:204})
    if(path==='/auth/v1/token'&&body.password===changed&&changed){
      login=true
      return r.fulfill({json:session})
    }
    if(path==='/rest/v1/profiles')return r.fulfill({json:{id:'test',profile_name:'Test',xp:37,coins:5,player_level:1}})
    return r.abort()
  })
  await page.goto(base)
  const field=s=>page.locator('input[autocomplete="'+s+'"]').first()
  const submit=()=>page.click('.auth-primary')
  await field('email').fill(user.email)
  await page.click('.auth-forgot')
  assert.equal(await field('email').inputValue(),user.email)
  await submit()
  await page.getByText(/Bitte warte etwas/).waitFor()
  await submit()
  const code=field('one-time-code')
  await code.fill('111111')
  await submit()
  await page.getByText(/Code ungültig/).waitFor()
  await code.fill('')
  await code.fill('01234567')
  assert.equal(await code.inputValue(),'01234567')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await submit()

  const passwords=page.locator('input[autocomplete=new-password]')
  await passwords.first().fill('Test-only-123')
  await passwords.last().fill('Test-only-124')
  await submit()
  await page.getByText(/stimmen nicht/).waitFor()
  assert.equal(changed,'')
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('test-only')),false)
  await passwords.last().fill('Test-only-123')
  await submit()
  await page.getByText(/Passwort geändert/).waitFor()
  assert.equal(changed,'Test-only-123')
  await page.click('.auth-forgot')
  await page.getByText('Ich habe schon einen Code').click()
  const origin=await page.evaluate(async()=>(await import('/src/lib/supabase.js')).projectUrl)
  await code.fill(origin+'/auth/v1/verify?token=testhash&type=recovery')
  await submit()
  await passwords.first().waitFor()
  assert.ok(link)
  await page.click('[aria-label="Zurück zur Anmeldung"]')
  await field('current-password').fill(changed)
  await submit()
  await page.waitForSelector('.auth-forgot',{state:'detached'})
  assert.ok(login)
  console.log('Recovery, resend, OTP, link, password validation, isolated session and login passed')
}finally{await browser.close();await server.close()}
