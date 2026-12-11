import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {build} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from '@playwright/test'
import {obsFocusScene} from '../src/features/training/obsFocus.js'
const entry=`import React from 'react';import{createRoot}from'react-dom/client';import Custom from './CustomTraining.jsx';const root=createRoot(document.getElementById('root'));window.openFocus=()=>root.render(React.createElement(Custom,{onBack(){}}));`
const built=await build({configFile:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'focus-qa',enforce:'pre',resolveId(id){if(id.endsWith('__focus_qa__.jsx'))return id},load(id){if(id.endsWith('__focus_qa__.jsx'))return entry}},react()],build:{write:false,minify:false,lib:{entry:path.resolve('src/features/training/__focus_qa__.jsx'),name:'QA',formats:['es']}}})
const output=(Array.isArray(built)?built[0]:built).output,js=output.find(x=>x.type==='chunk').code,css=output.filter(x=>x.type==='asset'&&x.fileName.endsWith('.css')).map(x=>x.source).join('\n')
const browser=await chromium.launch({channel:'chrome'})
try {for(const [width,height] of [[390,844],[375,600],[320,568],[768,1024]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000)
 await page.evaluate(() => {
  window.obsRequests = []
  window.WebSocket = class extends EventTarget {
   static OPEN = 1
   readyState = 1
   constructor() {
    super()
    this.receive(0, {rpcVersion: 1})
   }
   receive(op, d) {
    queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', {data: JSON.stringify({op, d})})))
   }
   send(message) {
    const {op, d} = JSON.parse(message)
    if (op === 1) this.receive(2, {negotiatedRpcVersion: 1})
    if (op === 6) {
     window.obsRequests.push(d)
     this.receive(7, {requestId: d.requestId, requestStatus: {result: true, code: 100}})
    }
   }
   close() { this.readyState = 3 }
  }
 })
 await page.clock.install({time:new Date('2026-11-09T19:00:00Z')})
 await page.setContent(`<style>html{height:100%}body{margin:0;height:calc(100% - 64px)}#root{height:100%}${css}</style><div id="root"></div>`)
 await page.evaluate(()=>{let qaUuid=0;crypto.randomUUID=()=> '00000000-0000-4000-8000-'+String(++qaUuid).padStart(12,'0');const values=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}});window.qaPulses=0;window.AudioContext=class{state='running';currentTime=0;sampleRate=44100;destination={};resume(){this.state='running';return Promise.resolve()}createBuffer(){return{}}createBufferSource(){return{connect(){},disconnect(){},start(){}}}createOscillator(){return{frequency:{},connect(){},disconnect(){},start(){window.qaPulses++},stop(){}}}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}}}})
 await page.route('http://localhost/focus-qa.js', route => route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:js}))
 await page.addScriptTag({url:'http://localhost/focus-qa.js',type:'module'});await page.evaluate(()=>window.openFocus());await page.clock.pauseAt(new Date('2026-11-09T19:01:00Z'))
 if (width === 390) {
  await page.getByRole('button',{name:'Mit OBS verbinden',exact:true}).click()
  const setup = page.getByRole('dialog',{name:'Mit OBS verbinden'})
  await setup.getByLabel('Handy-Link').fill('http://127.0.0.1:4173/__obs-lan/remote#' + 'a'.repeat(48))
  await setup.getByRole('button',{name:'OBS-Fernbedienung öffnen'}).click()
  await setup.getByRole('alert').getByText('Füge den vollständigen Handy-Link aus DartQuest am OBS-Rechner ein.').waitFor()
  await setup.getByRole('button',{name:'Schließen',exact:true}).click()
  await setup.waitFor({state:'hidden'})
 }
 for(const size of [3]){
  await page.locator('.training-template-toggle').filter({hasText:'Fokuswechsel'}).click();const sheet=page.getByRole('dialog');assert.equal(await sheet.getByRole('button',{name:'15 Min.',exact:true}).getAttribute('aria-pressed'),'true');await sheet.getByRole('button',{name:'5 Min.',exact:true}).click();await sheet.getByRole('button',{name:'HINZUFÜGEN',exact:true}).click();await page.getByRole('button',{name:'TRAINING STARTEN',exact:true}).click();assert.equal(await page.getByRole('timer').count(),0);await page.evaluate(()=>{window.originalRandom=Math.random;Math.random=()=>.5});await page.getByRole('button',{name:'STARTEN',exact:true}).click();await page.getByRole('timer',{name:'Start in 5 Sekunden'}).waitFor();await page.clock.runFor(4000);assert.equal(await page.locator('.focus-sticky-targets').count(),0);await page.clock.runFor(1000);
  await page.locator('.focus-sticky-targets').waitFor().catch(async e=>{console.log(await page.locator('body').innerText(),errors);throw e});assert.equal(await page.locator('.focus-sticky-targets strong').count(),size);await page.evaluate(()=>{Math.random=window.originalRandom});assert.equal(await page.locator('.focus-target-checks button').count(),size);assert.equal(await page.locator('.focus-rest').count(),0);await page.evaluate(()=>{window.qaPulses=0})
  const task=await page.locator('.focus-sticky-targets').innerText()
  const beforeFields=await page.locator('.focus-sticky-targets strong').allTextContents()
  const obs = page.locator('.obs-focus-controls')
  await obs.locator('summary').click()
  await obs.getByRole('button',{name:'Mit OBS verbinden'}).click()
  await obs.getByText(`Pfeil 1 · ${beforeFields[0]}`,{exact:false}).waitFor().catch(async error => {
   console.log(await obs.innerText(), errors)
   throw error
  })
  await page.keyboard.press('F8')
  await obs.getByText(`Pfeil 2 · ${beforeFields[1]}`,{exact:false}).waitFor()
  await obs.getByRole('button',{name:'Nächster Pfeil (F8)'}).click()
  await obs.getByText(`Pfeil 3 · ${beforeFields[2]}`,{exact:false}).waitFor()
  await obs.locator('summary').click()
  await page.evaluate(()=>{window.originalRandom=Math.random;Math.random=()=>.5});await page.locator('.focus-target-checks button').nth(1).click();await page.getByRole('button',{name:'1 TREFFER SPEICHERN',exact:true}).click();await page.evaluate(()=>{Math.random=window.originalRandom});assert.equal(await page.locator('.training-visit-count').innerText(),'bei 1 Aufnahme');const afterFields=await page.locator('.focus-sticky-targets strong').allTextContents();assert.equal(afterFields[0],beforeFields[0]);assert.notEqual(afterFields[1],beforeFields[1]);assert.equal(afterFields[2],beforeFields[2]);assert.notEqual(await page.locator('.focus-sticky-targets').innerText(),task);assert.equal(await page.locator('.custom-play-inputs').evaluate(n=>n.inert),false)
  await obs.locator('summary').click()
  await obs.getByText(`Pfeil 1 · ${afterFields[0]}`,{exact:false}).waitFor()
  const requests = await page.evaluate(() => window.obsRequests)
  assert.ok(requests.every(request => request.requestType === 'SetCurrentProgramScene'))
  assert.deepEqual(requests.map(request => request.requestData.sceneName), [...beforeFields, afterFields[0]].map(obsFocusScene))
  assert.deepEqual(['T20', 'DB', 'D16'].map(obsFocusScene), ['DartQuest-20', 'DartQuest-Bull', 'DartQuest-D16'])
  if (width === 390) {
   await page.evaluate(() => {
    const board = document.createElement('canvas')
    board.width = board.height = 512
    const context = board.getContext('2d')
    context.fillStyle = '#303030'
    context.fillRect(0, 0, 512, 512)
    window.addTestDart = (x, y) => {
     context.fillStyle = '#eee'
     context.fillRect(x, y, 80, 8)
    }
    const originalDraw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
     return originalDraw.call(this, source instanceof HTMLVideoElement ? board : source, ...args)
    }
    const video = HTMLVideoElement.prototype
    Object.defineProperties(video, {
     videoWidth: {get: () => 512},
     videoHeight: {get: () => 512},
     readyState: {get: () => 4},
     paused: {get: () => false},
     currentTime: {get: () => performance.now() / 1000},
     play: {value: async () => {}},
    })
    Object.defineProperty(navigator, 'mediaDevices', {value: {
     getUserMedia: async () => new MediaStream(),
     enumerateDevices: async () => [],
    }})
    window.Worker = class {
     postMessage({id, epoch}) {
      queueMicrotask(() => this.onmessage({data: {id, epoch, state: 'TRACKING', result: {
       valid: true,
       sourceSize: {width: 512, height: 512},
       transform: {inverseHomography: [1, 0, 0, 0, 1, 0, 0, 0, 1]},
      }}}))
     }
     terminate() {}
    }
    window.obsRequests.length = 0
   })
   await obs.getByRole('button',{name:'Kameratest T20 → Bullseye → D16'}).click()
   await page.clock.runFor(950)
   await obs.getByText('Wurferkennung bereit.').waitFor().catch(async error => {
    console.log(await obs.innerText(), errors)
    throw error
   })
   const cameraThrows = [
    {x: 215, y: 120, next: 'Pfeil 2 · DB'},
    {x: 255, y: 252, next: 'Pfeil 3 · D16'},
    {x: 70, y: 340, next: 'Aufnahme erkannt.'},
   ]
   for (const {x, y, next} of cameraThrows) {
    await page.evaluate(([px, py]) => window.addTestDart(px, py), [x, y])
    await page.clock.runFor(650)
    await obs.getByText(next,{exact:false}).waitFor()
   }
   await page.clock.runFor(750)
   assert.deepEqual(await page.evaluate(() => window.obsRequests.map(request => request.requestData.sceneName)),
    ['DartQuest-20', 'DartQuest-Bull', 'DartQuest-D16'])
   assert.equal(await page.locator('.training-visit-count').innerText(),'bei 1 Aufnahme')
  }
  await obs.getByRole('button',{name:'OBS trennen'}).click()
  await obs.locator('summary').click()
  await page.getByRole('button',{name:'RÜCKGÄNGIG',exact:true}).click();assert.equal(await page.locator('.focus-sticky-targets').innerText(),task);assert.equal(await page.locator('.training-visit-count').innerText(),'bei 0 Aufnahmen')
  await page.evaluate(()=>{window.originalRandom=Math.random;Math.random=()=>0});await page.getByRole('button',{name:'COMBO GESCHAFFT',exact:true}).click();await page.evaluate(()=>{Math.random=window.originalRandom});await page.locator('.focus-task').waitFor();assert.equal(await page.locator('.focus-miss-meter').count(),3);assert.equal(await page.locator('.focus-rest').count(),0);await page.clock.runFor(5000);await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).click();await page.clock.runFor(5000)
  await page.getByRole('button',{name:'Training pausieren',exact:true}).click();const time=await page.getByRole('timer').innerText();await page.clock.runFor(10000);assert.equal(await page.getByRole('timer').innerText(),time);await page.getByRole('button',{name:'Training fortsetzen',exact:true}).click()
  assert.equal(await page.locator('.focus-sticky-targets strong').evaluateAll(nodes=>nodes.every(node=>{const text=node.textContent;node.textContent='T20';const fits=node.getBoundingClientRect().width<=node.parentElement.clientWidth;node.textContent=text;return fits})),true,'Long target labels fit at '+width)
  const layout=await page.evaluate(()=>{const main=document.querySelector('.custom-playing'),m=main.getBoundingClientRect(),buttons=[...document.querySelectorAll('.focus-result-buttons button,.custom-exit')].map(n=>n.getBoundingClientRect());return{overflow:main.scrollHeight>main.clientHeight+1,inside:buttons.every(b=>b.bottom<=m.bottom&&b.left>=m.left&&b.right<=m.right),heights:buttons.slice(0,-1).map(b=>b.height)}});assert.equal(await page.locator('.focus-result-buttons').evaluate(n=>n.getBoundingClientRect().bottom<=document.querySelector('.custom-play-inputs').getBoundingClientRect().bottom+1),true,'Playing buttons are fully visible at '+width);assert.equal(layout.overflow,false);assert.equal(layout.inside,true);assert.ok(layout.heights.every(h=>h>=48))
  if(process.argv.includes('--preview')&&width===390&&size===3)writeFileSync('test-results/focus-switch-preview.jpg',await page.screenshot({type:'jpeg',quality:70}))
  await page.clock.runFor(230000);assert.equal(await page.evaluate(()=>window.qaPulses),1);await page.clock.runFor(60000);await page.getByRole('status').filter({hasText:'LETZTE EINGABE'}).waitFor();assert.equal(await page.evaluate(()=>window.qaPulses),13)
  const finalLayout=await page.evaluate(()=>{const input=document.querySelector('.custom-play-inputs').getBoundingClientRect(),buttons=[...document.querySelectorAll('.focus-result-buttons button')].map(n=>n.getBoundingClientRect());return buttons.every(b=>b.top>=input.top&&b.bottom<=input.bottom+1)});if(!finalLayout)console.log(await page.evaluate(()=>['.custom-play-inputs','.focus-play','.focus-task','.focus-result-entry','.focus-result-buttons','.custom-play-footer'].map(s=>({s,rect:document.querySelector(s).getBoundingClientRect().toJSON()}))));assert.equal(finalLayout,true,'Final-entry buttons must remain visible at '+width)
  await page.locator('.focus-target-checks button').nth(1).click();await page.getByRole('button',{name:'1 TREFFER SPEICHERN',exact:true}).click();await page.clock.runFor(5000);assert.equal(await page.getByRole('button',{name:'COMBO GESCHAFFT',exact:true}).isDisabled(),true);await page.getByRole('button',{name:'FERTIG · ERGEBNIS SPEICHERN',exact:true}).click();await page.locator('.custom-result').waitFor();assert.ok((await page.locator('.custom-result').innerText()).includes('1 Combo geschafft'))
  await page.getByRole('button',{name:'STATISTIK ANSEHEN',exact:true}).click();await page.getByRole('button',{name:'5 Min.',exact:true}).click();assert.equal(await page.getByRole('button',{name:size===2?'Zweier-Folge':'Dreier-Folge',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.custom-history > article').count(),1);await page.locator('[aria-label="Trainingsverlauf"] .bulls-chart-column').click();await page.getByRole('dialog').getByText('ERFOLGSQUOTE',{exact:true}).waitFor();await page.getByRole('dialog').getByText('TREFFER JE ZIELPOSITION',{exact:true}).waitFor();await page.getByRole('button',{name:'SCHLIESSEN',exact:true}).click();await page.getByRole('button',{name:size===2?'Dreier-Folge':'Zweier-Folge',exact:true}).click();assert.equal(await page.locator('.custom-history > article').count(),0)
  await page.getByRole('button',{name:'Zurück',exact:true}).click();await page.getByRole('button',{name:'ZUR TRAININGSAUSWAHL',exact:true}).click();await page.locator('.custom-plan-remove').click()
 }
 assert.deepEqual(errors,[]);console.log(`${width}px: persistent focus targets, undo, pause, audio, final entry and separate statistics passed`);await page.close()
}}finally{await browser.close()}
