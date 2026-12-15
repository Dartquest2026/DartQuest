import {possibleComboCounts} from '../src/features/training/customTrainingRules.js'
import assert from 'node:assert/strict'
import path from 'node:path'
import {build} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from '@playwright/test'
const entry=`import React from 'react';import{createRoot}from'react-dom/client';import Custom from './CustomTraining.jsx';import Chart from './TrainingTimeline.jsx';import Statistics from './CustomTrainingStatistics.jsx';import Training from './Training.jsx';import TimeChallenge from '../timeChallenge/TimeChallenge.jsx';import CampaignTimed from '../campaign/components/TimedTaskGame.jsx';const root=createRoot(document.getElementById('root'));const qaRow=(id)=>({id,game:'bulls-warm-up',minutes:15,created_at:'2026-11-08T15:00:00Z',payload:{game:'bulls-warm-up',singleBull:1,doubleBull:0,entries:[],visitVersion:1,visits:[{singleBull:1,doubleBull:0}]}});window.openVisitStats=()=>{const row=qaRow('new');const old={...row,id:'old',payload:{game:'bulls-warm-up',singleBull:20,doubleBull:5}};localStorage.setItem('dartquest-custom-training-guest-history',JSON.stringify([row,old]));root.render(React.createElement(Statistics,{key:'stats',initialGame:'bulls-warm-up',onBack(){}}))};window.openVisitChart=()=>root.render(React.createElement(Chart,{key:'chart',visitMode:true,game:'bulls-warm-up',minutes:15,rows:[qaRow('me')],compareRows:[qaRow('friend')],compareName:'Alex'}));window.openTime=()=>root.render(React.createElement(TimeChallenge,{key:'time',onBack(){}}));window.openCampaign=()=>root.render(React.createElement(CampaignTimed,{key:'campaign',level:{id:'qa-timed',timeLimitSeconds:61,targets:[{label:'D1'}]},disabled:false,onComplete(){}}));window.openCustom=(game,key)=>{localStorage.setItem('dartquest-custom-training-guest-active',JSON.stringify({id:game+key,game,minutes:15,startedAt:Date.now()-839000,endAt:Date.now()+61000,phase:'playing',doubleBull:0,singleBull:0,entries:[],score:'',favoriteDouble:16,favoriteComboCount:0,route:[16,8,4],routeThrows:[],visitVersion:1,visits:[],pausedMs:0}));root.render(React.createElement(Custom,{key,onBack(){}}))};`
const built=await build({configFile:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'countdown-qa',enforce:'pre',resolveId(id){if(id.endsWith('__countdown_qa__.jsx'))return id},load(id){if(id.endsWith('__countdown_qa__.jsx'))return entry}},react()],build:{write:false,minify:false,lib:{entry:path.resolve('src/features/training/__countdown_qa__.jsx'),name:'QA',formats:['iife']}}})
const output=(Array.isArray(built)?built[0]:built).output,js=output.find(x=>x.type==='chunk').code,css=output.filter(x=>x.type==='asset'&&x.fileName.endsWith('.css')).map(x=>x.source).join('\n')
const browser=await chromium.launch({channel:'chrome'})
try {for(const [width,height]of[[390,844],[375,600],[320,568]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000)
 await page.clock.install({time:new Date('2026-11-08T15:00:00Z')})
 await page.setContent(`<style>html{height:100%}body{margin:0;height:calc(100% - 64px)}#root{height:100%}${css}</style><div id="root"></div>`)
 await page.evaluate(()=>{const values=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}});window.qaAudio={pulses:[],resumes:0};window.AudioContext=class {state='suspended';currentTime=0;sampleRate=44100;destination={};constructor(){window.qaAudio.context=this}resume(){window.qaAudio.resumes++;if(window.qaAudio.blocked)return Promise.reject(new Error('Audio blocked'));this.state='running';return Promise.resolve()}createBuffer(){return {}}createBufferSource(){return {connect(){},disconnect(){},start(){}}}createOscillator(){return {frequency:{},connect(){},disconnect(){},start(t){window.qaAudio.pulses.push(t)},stop(){}}}createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}}}})

 await page.addScriptTag({content:js})
 await page.clock.pauseAt(new Date('2026-11-08T15:01:00Z'))
 const live=()=>page.locator('.training-visit-count').innerText().then(text=>text.replace(/^bei /,''))
 const score=async(points,count)=>{for(const digit of points)await page.locator('.score-numbers button').filter({hasText:new RegExp('^'+digit+'$')}).click();await page.locator('.score-confirm').click();if(possibleComboCounts(Number(points),await page.locator('[data-game]').getAttribute('data-game')).length>1)await page.getByRole('dialog',{name:'Wie viele Combos?'}).getByRole('button',{name:String(count),exact:true}).click()}
 await page.evaluate(()=>window.openCustom('bulls-warm-up','exact-five-second-check'));await page.getByRole('button',{name:'TRAINING FORTSETZEN',exact:true}).click()
 await page.getByRole('button',{name:'SINGLE BULL plus',exact:true}).click();await page.clock.runFor(4000);await page.getByRole('button',{name:'DOPPELBULL plus',exact:true}).click();await page.clock.runFor(4999);assert.equal(await live(),'0 Aufnahmen');await page.clock.runFor(1);assert.equal(await live(),'1 Aufnahme')
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'SINGLE BULL plus',exact:true}).click()
 assert.equal(await live(),'2 Aufnahmen');assert.equal(await page.getByRole('button',{name:'SINGLE BULL plus',exact:true}).isDisabled(),true);assert.equal(await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).isDisabled(),true)
 await page.clock.runFor(4999);assert.equal(await page.getByRole('button',{name:'SINGLE BULL plus',exact:true}).isDisabled(),true);await page.clock.runFor(1);assert.equal(await page.getByRole('button',{name:'SINGLE BULL plus',exact:true}).isDisabled(),false)
 await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).click();assert.equal(await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).isDisabled(),true);await page.clock.runFor(4999);assert.equal(await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).isDisabled(),true);await page.clock.runFor(1);assert.equal(await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).isDisabled(),false)
 await page.evaluate(()=>window.openCustom('t20-combo','automatic-single-check'));await page.getByRole('button',{name:'TRAINING FORTSETZEN',exact:true}).click()
 await score('95',1);assert.equal(await page.getByRole('dialog',{name:'Wie viele Combos?'}).count(),0);await score('100',1);await score('120',2);await score('180',3)
 const automatic=await page.evaluate(()=>JSON.parse(localStorage.getItem('dartquest-custom-training-guest-active')));assert.deepEqual(automatic.entries.map(e=>e.count),[1,1,2,3]);assert.equal(automatic.entries.reduce((n,e)=>n+e.points,0),495)
 await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).click();assert.equal(await page.locator('.score-numbers button').first().isDisabled(),true);await page.clock.runFor(4999);assert.equal(await page.locator('.score-numbers button').first().isDisabled(),true);await page.clock.runFor(1);assert.equal(await page.locator('.score-numbers button').first().isDisabled(),false)
 assert.equal(await page.locator('.custom-live .training-visit-count').innerText(),'bei 12 Aufnahmen');assert.equal(await page.locator('.training-visit-live').count(),0)
 const t20Controls=await page.evaluate(()=>{const undo=document.querySelector('.training-visit-undo').getBoundingClientRect(),miss=document.querySelector('.training-visit-empty').getBoundingClientRect(),main=document.querySelector('.custom-playing');return{left:undo.x<miss.x,taller:miss.height>undo.height,overflow:main.scrollHeight>main.clientHeight+1}});assert.equal(t20Controls.left,true);assert.equal(t20Controls.taller,true);assert.equal(t20Controls.overflow,false)
 if(process.argv.includes('--t20-preview')&&width===320)console.log('QA_IMAGE:'+(await page.screenshot({type:'jpeg',quality:50})).toString('base64'))
 await page.evaluate(()=>window.openCustom('favorite-double','single-hit-lock'));await page.getByRole('button',{name:'TRAINING FORTSETZEN',exact:true}).click()
 await page.getByRole('button',{name:'EINMAL GETROFFEN',exact:true}).click();assert.equal(await page.locator('.custom-play-inputs').evaluate(el=>el.inert),true);await page.clock.runFor(4999);assert.equal(await page.locator('.custom-play-inputs').evaluate(el=>el.inert),true);await page.clock.runFor(1);assert.equal(await page.locator('.custom-play-inputs').evaluate(el=>el.inert),false)
 await page.getByRole('button',{name:/COMBO \+1/}).click();await page.clock.runFor(1000)
 const firstStroke=await page.locator('.favorite-combo-progress').elementHandle();assert.ok(Number(await page.locator('.favorite-combo-progress').getAttribute('stroke-dashoffset'))>=19)
 await page.getByRole('button',{name:/COMBO \+1/}).click();assert.equal(await firstStroke.evaluate(el=>el.isConnected),false)

 assert.equal(await page.locator('.custom-favorite-confirm').count(),0);assert.equal(await page.locator('.custom-favorite-play .custom-entry-actions').count(),0);assert.equal(await page.getByRole('button',{name:'RÜCKGÄNGIG',exact:true}).count(),1)
 const frame=page.locator('.favorite-combo-progress');assert.equal(await frame.count(),1);assert.equal(await frame.getAttribute('stroke-dasharray'),'100 100');assert.equal(Number(await frame.getAttribute('stroke-dashoffset')),0);assert.equal(await frame.evaluate(el=>parseFloat(getComputedStyle(el).strokeDashoffset)),0)
 const frameSize=await frame.evaluate(el=>({width:Number(el.getAttribute('width')),height:Number(el.getAttribute('height')),svgWidth:el.ownerSVGElement.clientWidth,svgHeight:el.ownerSVGElement.clientHeight,vectorEffect:el.getAttribute('vector-effect')}));assert.equal(frameSize.width,frameSize.svgWidth-4);assert.equal(frameSize.height,frameSize.svgHeight-4);assert.equal(frameSize.vectorEffect,null)
 if(process.argv.includes('--favorite-reset-preview')&&width===390)console.log('QA_IMAGE:'+(await page.screenshot({type:'jpeg',quality:50})).toString('base64'))
 await page.clock.runFor(2500);const middle=await frame.getAttribute('stroke-dashoffset');assert.ok(Math.abs(Number(middle)-50)<.01)
 if(process.argv.includes('--favorite-auto-preview')&&width===390)console.log('QA_IMAGE:'+(await page.screenshot({type:'jpeg',quality:50})).toString('base64'))
 await page.getByRole('button',{name:'Training pausieren',exact:true}).click();await page.clock.runFor(10000);assert.equal(await frame.getAttribute('stroke-dashoffset'),middle);assert.equal(await live(),'1 Aufnahme');await page.getByRole('button',{name:'Training fortsetzen',exact:true}).click();await page.clock.runFor(2499);assert.equal(await live(),'1 Aufnahme');await page.clock.runFor(1);assert.equal(await live(),'2 Aufnahmen');assert.equal(await frame.count(),0)
 await page.getByRole('button',{name:'RÜCKGÄNGIG',exact:true}).click();assert.equal(await page.locator('.custom-favorite-counter > strong').innerText(),'1');assert.equal(await live(),'1 Aufnahme');await page.getByRole('button',{name:'RÜCKGÄNGIG',exact:true}).click();assert.equal(await page.locator('.custom-favorite-counter > strong').innerText(),'0')
 for(let i=0;i<2;i++)await page.getByRole('button',{name:/COMBO \+1/}).click();await page.clock.runFor(5000);assert.equal(await live(),'2 Aufnahmen')
 for(let i=0;i<3;i++)await page.getByRole('button',{name:/COMBO \+1/}).click();await page.clock.runFor(5000);assert.equal(await live(),'4 Aufnahmen')
 await page.clock.fastForward(61000);await page.clock.runFor(50);assert.equal(await page.getByText('Combo endete mit Fehlwurf',{exact:true}).count(),0);assert.equal(await page.locator('.custom-favorite-play input[type=checkbox]').count(),0)
 for(const game of['bulls-warm-up','double-route','t20-combo','triple-20-19-18-combo','favorite-double']){
  await page.evaluate(game=>{window.qaAudio.pulses=[];window.openCustom(game,game)},game);await page.getByRole('button',{name:'TRAINING FORTSETZEN',exact:true}).click()
  if(game==='bulls-warm-up')await page.getByRole('button',{name:'SINGLE BULL plus',exact:true}).click()
  if(game==='double-route'){
   const boxes=await page.locator('.visit-route-targets section').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect(),p=n.querySelector('button:last-child').getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:p.width,height:p.height}}))
   assert.equal(boxes.length,3);assert.ok(boxes[0].bottom<boxes[1].top&&boxes[1].bottom<boxes[2].top,'Route targets must be stacked');assert.ok(boxes.every(b=>b.width>=80&&b.height>=52),'Route plus buttons must be comfortably sized')
   await page.getByRole('button',{name:'D16 plus',exact:true}).click()
  }
  await page.clock.runFor(2000)
  await page.getByRole('button',{name:'Training pausieren',exact:true}).click();const pausedClock=await page.getByRole('timer').innerText()
  await page.clock.fastForward(20000);await page.clock.runFor(30)
  assert.equal(await page.getByRole('timer').innerText(),pausedClock)
  assert.ok((await live()).startsWith('0 Aufnahmen'))
  assert.equal(await page.evaluate(()=>document.querySelector('.custom-play-inputs').inert),true)
  await page.getByRole('button',{name:'Training fortsetzen',exact:true}).click();await page.clock.runFor(3100)
  if(['bulls-warm-up','double-route'].includes(game)){assert.ok((await live()).startsWith('1 Aufnahme'));await page.getByRole('button',{name:'KEIN TREFFER',exact:true}).click();assert.ok((await live()).startsWith('2 Aufnahmen'));await page.getByRole('button',{name:'RÜCKGÄNGIG',exact:true}).click();assert.ok((await live()).startsWith('1 Aufnahme'))}
  else if(game==='favorite-double'){for(let i=0;i<9;i++)await page.getByRole('button',{name:/COMBO \+1/}).click();await page.clock.runFor(5000);assert.equal(await live(),'4 Aufnahmen')}
  else{await score(game==='t20-combo'?'300':'194',game==='t20-combo'?3:2);assert.ok((await live()).startsWith(game==='t20-combo'?'4 Aufnahmen':'3 Aufnahmen'))}
  assert.equal(await page.locator('.training-visit-live').count(),0)
  assert.equal(await page.locator('.custom-live .training-visit-count').count(),1)
  const commonActions=await page.evaluate(()=>{const undo=document.querySelector('.training-visit-undo').getBoundingClientRect(),empty=document.querySelector('.training-visit-empty').getBoundingClientRect();return {left:undo.x<empty.x,height:empty.height,smaller:undo.height<empty.height}})
  assert.equal(commonActions.left,true);assert.ok(commonActions.height>=72);assert.equal(commonActions.smaller,true)
  const layout=await page.evaluate(()=>{const main=document.querySelector('.custom-playing'),undo=document.querySelector('.training-visit-actions').getBoundingClientRect(),pause=document.querySelector('.training-pause').getBoundingClientRect(),clock=document.querySelector('.custom-clock').getBoundingClientRect();return {overflow:main.scrollHeight>main.clientHeight+1,bottom:undo.bottom,limit:main.getBoundingClientRect().bottom,pauseLeft:pause.left,pauseRight:pause.right,clockLeft:clock.left}})
  if(game==='bulls-warm-up'){
   const controls=await page.evaluate(()=>{document.getAnimations().forEach(animation=>animation.cancel());const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return{x:r.x,y:r.y,bottom:r.bottom,width:r.width,height:r.height}};return{plus:rect('[aria-label="SINGLE BULL plus"]'),miss:rect('.training-visit-empty'),undo:rect('.training-visit-undo'),live:document.querySelector('.training-visit-count').innerText,font:parseFloat(getComputedStyle(document.querySelector('.training-visit-count')).fontSize)}})
   assert.ok(Math.abs(controls.plus.width-controls.miss.width)<1,JSON.stringify(controls));assert.ok(Math.abs(controls.plus.height-controls.miss.height)<1)
   assert.ok(controls.miss.y-controls.plus.bottom>=24);assert.ok(controls.undo.x<controls.miss.x);assert.ok(controls.undo.height<controls.miss.height);assert.ok(controls.font>=16);assert.ok(!controls.live.includes('Fehlwürfe'));assert.equal(await page.getByText('Nächste Aufnahme bereit',{exact:true}).count(),0);assert.equal(await page.locator('.custom-live .training-visit-count').count(),1)
  }
  assert.equal(layout.overflow,false,game+' overflows at '+width);assert.ok(layout.bottom<=layout.limit,game+' actions hidden');assert.ok(layout.pauseRight<=layout.clockLeft&&layout.pauseLeft>=0)
  if(((process.argv.includes('--preview')&&game==='bulls-warm-up')||(process.argv.includes('--triple-preview')&&game==='triple-20-19-18-combo'))&&width===320)console.log('QA_IMAGE:'+(await page.screenshot({type:'jpeg',quality:50})).toString('base64'))
  await page.clock.fastForward(60000);await page.clock.runFor(50);await page.getByRole('status').filter({hasText:'LETZTE EINGABE'}).waitFor()
  if(game==='bulls-warm-up')await page.getByRole('button',{name:'DOPPELBULL plus',exact:true}).click()
  else if(game==='double-route')await page.getByRole('button',{name:'D4 plus',exact:true}).click()
  else if(game==='favorite-double'){for(let i=0;i<2;i++)await page.getByRole('button',{name:/COMBO \+1/}).click();await page.clock.runFor(5000)}
  else await score(game==='t20-combo'?'180':'97',1)
  await page.getByRole('button',{name:'FERTIG · ERGEBNIS SPEICHERN',exact:true}).click();await page.locator('.custom-result').waitFor()
  const row=await page.evaluate(game=>JSON.parse(localStorage.getItem('dartquest-custom-training-guest-history')).find(r=>r.game===game),game)
  assert.equal(row.payload.visitVersion,1);assert.equal(row.payload.pendingVisit,null)
  if(game==='bulls-warm-up'){assert.equal(row.payload.visits.length,2);assert.equal(row.payload.doubleBull,1);assert.equal(row.payload.singleBull,1)}
  if(game==='double-route'){assert.equal(row.payload.visits.length,2);assert.equal(row.payload.routeThrows.length,6)}
  if(game==='favorite-double')assert.deepEqual(row.payload.visits,[{successful:3,failed:1},{successful:1,failed:0}])
  if(game==='t20-combo')assert.deepEqual(row.payload.visits,[{successful:3,failed:1},{successful:1,failed:0}])
  assert.equal(await page.evaluate(()=>window.qaAudio.pulses.length),13,game+' countdown signals')
 }
 await page.evaluate(()=>{window.qaAudio.pulses=[];window.openCustom('double-route','route-audio-recovery')});await page.getByRole('button',{name:'TRAINING FORTSETZEN',exact:true}).click()
 await page.evaluate(()=>{window.qaAudio.context.state='interrupted';window.qaAudio.blocked=true});await page.clock.runFor(1000);assert.equal(await page.evaluate(()=>window.qaAudio.pulses.length),0)
 await page.evaluate(()=>{window.qaAudio.blocked=false});await page.clock.runFor(1000);assert.equal(await page.evaluate(()=>window.qaAudio.pulses.length),1,'Minute warning retries without a tap')
 await page.evaluate(()=>{window.qaAudio.context.state='closed'});await page.clock.runFor(59000);await page.clock.runFor(50);assert.equal(await page.evaluate(()=>window.qaAudio.pulses.length),13,'Route end alarm recovers a closed audio context')
 await page.evaluate(()=>window.openVisitStats());await page.getByRole('heading',{name:'AUFNAHMEN & FEHLVERSUCHE',exact:true}).waitFor();assert.equal(await page.getByRole('region',{name:'Aufnahmenverlauf'}).count(),1)
 const visitsChart=page.locator('[aria-label="Aufnahmenverlauf"]');await visitsChart.waitFor();assert.ok((await visitsChart.locator('.timeline-legend').innerText()).includes('Aufnahmen insgesamt'));assert.equal(await visitsChart.locator('.bulls-chart-column').count(),1);assert.equal(await page.locator('.custom-history article').count(),2)
 await visitsChart.locator('.bulls-chart-column').click();await page.getByRole('dialog').getByRole('heading',{name:'AUFNAHMEBILANZ'}).waitFor();await page.getByRole('button',{name:'SCHLIESSEN',exact:true}).click()
 await page.evaluate(()=>window.openVisitChart());await page.locator('.friend-record-bars').waitFor();assert.equal(await page.locator('.friend-record-bars button').count(),2)
 await page.locator('.friend-record-bars button').first().click();await page.getByRole('dialog').getByRole('heading',{name:'AUFNAHMEBILANZ'}).waitFor();await page.getByRole('button',{name:'SCHLIESSEN',exact:true}).click()
 assert.deepEqual(errors,[]);console.log(width+'px: new visits, five-second grouping, pause, undo, final input and sound passed');await page.close()
}} finally {await browser.close()}
