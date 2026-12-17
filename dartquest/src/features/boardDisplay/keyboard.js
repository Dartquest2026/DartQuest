import {desktop} from './display'
import {editText} from './padText'

const selector='button,a[href],summary,select,textarea,input:not([type=hidden],[type=file]),[role=button],[tabindex="0"]'
const layers=[
  'dialog[open]','[role=dialog]','[role=alertdialog]','.card-detail-overlay','.card-overlay',
  '.settings-confirm-backdrop','.profile-sheet-backdrop','.standard-overlay','.training-sheet-backdrop',
  '.level-pause-backdrop','.numeric-checkout-prompt','.campaign-menu-backdrop','.campaign-settings-layer',
  '.checkout-dialog','.level-success-actions','.level-input-mode-hint','.dart-multiplier-menu',
  '.campaign-result','.level-modal','.training-info-modal','.profile-transfer-backdrop',
  '.campaign-exit-modal','.dq-save-modal','.checkout-route-overlay','.time-challenge-result',
  '.dq-report-overlay'
].join(',')
const visible=el=>!!el && el.isConnected && !el.matches(':disabled,[aria-disabled=true]') &&
  !el.closest('[hidden],[inert],[aria-hidden=true]') && el.getClientRects().length && getComputedStyle(el).visibility!=='hidden'
const find=(root,query)=>[...root.querySelectorAll(query)].find(visible)
const label=el=>(el.getAttribute('aria-label')||el.textContent).trim()
const inputs='textarea,input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=button],[type=submit])'
let cursor=null, adjusting=null
const arrows={8:[0,-1],2:[0,1],4:[-1,0],6:[1,0]}
const launch='.multiplayer-continue,.dq-play-button,.training-start-button,.standard-game.setup .standard-primary,.time-challenge-setup .primary,.custom-bulls-finish,.checkout-confirm,.field-score-confirm'
const priority='.time-challenge-actions .stop,.timed-task-controls button,.starter-dialog button,.multiplayer-mode-card,.level-success-actions .primary,.level-input-mode-hint button,.play-choices button,.singleplayer-mode-card,.campaign-modes__grid button,.training-template-toggle,.settings-nav [aria-current],.auth-access-tabs [aria-pressed=true],.time-challenge-list article button,.community-card,.difficulty-grid button,.training-chips button,.campaign-level-grid button'
function scope(){
  const open=document.querySelector('dialog[open]')
  if(open)return open
  const list=[...document.querySelectorAll(layers)].filter(visible)
  return list.at(-1)||document
}
function clear(){
  cursor?.removeAttribute('data-pad')
  adjusting=null
  cursor=null
}
function mark(el){
  clear()
  if(!el)return
  cursor=el
  el.dataset.pad='focus'
  if(!el.matches(inputs+',select'))el.focus({preventScroll:true})
  else if(document.activeElement!==el)document.activeElement?.blur()
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}
function move(items,origin,key){
  const [dx,dy]=arrows[key]
  const box=origin.getBoundingClientRect()
  let winner, best=Infinity
  for(const item of items){
    if(item===origin)continue
    const r=item.getBoundingClientRect()
    const x=r.left+r.width/2-box.left-box.width/2, y=r.top+r.height/2-box.top-box.height/2
    const forward=x*dx+y*dy
    if(forward<4)continue
    const overlap=dx?Math.min(r.bottom,box.bottom)-Math.max(r.top,box.top):Math.min(r.right,box.right)-Math.max(r.left,box.left)
    const cost=forward+Math.abs(x*dy-y*dx)*.65+(overlap<0?300:0)
    if(cost<best){best=cost;winner=item}
  }
  return winner||origin
}
function change(el,up){
  if(el.tagName==='SELECT'){
    const options=[...el.options].filter(o=>!o.disabled)
    const i=options.indexOf(el.selectedOptions[0])
    const next=options[i+(up?-1:1)]
    if(!next)return
    el.value=next.value
  }else if(up)el.stepUp()
  else el.stepDown()
  el.dispatchEvent(new Event('input',{bubbles:true}))
  el.dispatchEvent(new Event('change',{bubbles:true}))
}
function activate(el){
  if(!visible(el))return
  if(el.matches('select,input[type=range]')){
    mark(el);adjusting=el;el.dataset.pad='change';return
  }
  if(el.matches(inputs)){
    clear()
    if(el.type==='number'||el.inputMode==='numeric'||el.inputMode==='decimal'){
      el.focus();el.select?.()
    }else editText(el,()=>mark(el))
    return
  }
  clear()
  if(el.matches('summary'))el.parentNode.open=!el.parentNode.open
  else el.click()
}
export function help(){
  const d=document.createElement('dialog')
  d.className='pad-guide'
  d.innerHTML='<h2>Steuerung am Nummernblock</h2><p>Num-Lock einschalten. In Punktefeldern gelten die Ziffern direkt.</p>'
  for(const [keys,action] of [
    ['8  2  4  6','Im Menü nach oben, unten, links oder rechts'],
    ['5  /  Enter','Auswahl öffnen oder bestätigen'],
    ['+  /  ×','Nächstes oder vorheriges Element, auch im Spiel'],
    ['−','Zurück, Pause oder Eingabe verlassen'],
    ['0 – 9','Punkte eingeben · Enter bestätigt'],
    [',','Ziffer löschen oder Treffer korrigieren'],
    ['1 – 6  /  0','Trefferzähler · Ziel oder Fehlwurf'],
    ['1  /  2','Bulls-Training · Single Bull oder Doppelbull'],
    ['1  /  0','Doppelweg · Treffer oder Fehlwurf'],
    ['1 – 3','Fokuswechsel · Ziele markieren und Enter drücken'],
    ['1  /  3','Im Menü sechs Einträge zurück oder vor'],
    ['7  /  9','Im Menü zur Hauptnavigation oder zur Starttaste'],
    ['8  /  2','Auswahlliste ändern · Enter übernimmt'],
    ['÷','Diese Hilfe öffnen und schließen']
  ]){
    const row=document.createElement('div'),kbd=document.createElement('kbd')
    kbd.textContent=keys;row.append(kbd,action);d.append(row)
  }
  const done=document.createElement('button')
  done.textContent='Verstanden';done.onclick=()=>d.close()
  d.append(done);document.body.append(d)
  d.onclose=()=>d.remove()
  d.showModal()
}
function goBack(root){
  if(root.matches?.('dialog')){root.close();return}
  const pause=find(root,'.time-challenge-actions .stop,.training-pause[aria-pressed=false]')
  if(pause){activate(pause);return}
  const nested=find(root,'.settings-header button[aria-label="Zurück"],.help-screen button[aria-label="Zurück"]')
  const local=find(root,'.level-modal-menu,.card-detail-close,.profile-delete-cancel,.profile-reset-cancel,.community-reject-cancel,.custom-exit,button[aria-label="Pausenmenü öffnen"],button[aria-label^="Zurück"],.dq-header-button,.singleplayer-back,.multiplayer-back')
  const close=[...root.querySelectorAll('button')].find(el=>visible(el)&&/^(‹|←|×|‹?\s*Zurück|Abbrechen|Schließen|Weiterspielen|Fortsetzen|Zurück zur Karte|Weiter zur Karte|Zur Levelauswahl|Verstanden|Zurück zur Anmeldung|Bestehendes Profil anmelden)$/i.test(label(el)))
  const fallback=root===document && (find(root,'.auth-access-tabs button:first-child[aria-pressed=false]')||find(root,'.bottom-nav button:first-child:not(.active)'))
  const el=nested||find(root,'.timed-task-review button:last-child,.custom-combo-picker + button')||find(root,'.level-modal-menu,.card-detail-close,.profile-reset-cancel,.profile-delete-cancel,.community-reject-cancel,.dart-cancel')||close||local||fallback
  if(el)activate(el)
}
function handle(e){
  if(!(e.target instanceof Element))return
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.defaultPrevented)return
  const code=e.code
  const pad=code.startsWith('Numpad')
  const key=/^Numpad[0-9]$/.test(code)?code.slice(-1):e.key
  const accept=key==='Enter'||code==='NumpadEnter'||key===' '
  const back=code==='NumpadSubtract'||key==='Escape'
  const step=code==='NumpadAdd'?1:code==='NumpadMultiply'?-1:0
  const undo=code==='NumpadDecimal'||key==='Backspace'
  const consume=()=>{e.preventDefault();e.stopImmediatePropagation()}
  if(document.querySelector('.pad-text[open]'))return
  const guide=document.querySelector('.pad-guide[open]')
  if(guide){if(accept||back||pad){consume();guide.close()}return}
  if(code==='NumpadDivide'||key==='F1'){consume();if(!e.repeat)help();return}
  if(key==='F8'){consume();if(!e.repeat)window.chrome.webview.postMessage('monitor');return}
  if(!pad&&!accept&&!back&&!undo&&!/^[0-9]$/.test(key))return
  const root=scope()
  if(!visible(cursor)||!root.contains(cursor))clear()
  const field=e.target.closest('input,textarea,select,[contenteditable=true]')
  if(field?.autocomplete==='one-time-code' && pad && /^[0-9]$/.test(key)){
    consume()
    field.setRangeText(key,field.selectionStart,field.selectionEnd,'end')
    field.dispatchEvent(new Event('input',{bubbles:true}))
    return
  }
  if(field?.closest('.desktop-recovery') && code==='NumpadEnter'){
    consume()
    if(!e.repeat){
      const next=field.form.querySelectorAll('input')[1]
      if(next && next!==field)next.focus()
      else field.form.requestSubmit()
    }
    return
  }
  if(field&&!cursor){
    if(step||back||code==='NumpadEnter'){
      if(field.matches('select:open'))return
      consume();field.blur();mark(field)
      if(!step)return
    }else return
  }
  if(e.repeat&&!step&&!(pad&&arrows[key]&&!find(root,'.hit-counter,.score-numbers,.custom-play-stage,.starter-dialog'))){consume();return}
  if(adjusting){
    consume()
    if(accept||back||key==='5'){mark(cursor);return}
    if(arrows[key]||step)change(adjusting,['8','6'].includes(key)||step===1)
    return
  }
  if(back){
    clear()
    if(root.matches?.('dialog[open]')){
      if(pad){consume();root.dispatchEvent(new Event('cancel',{cancelable:true}))}
      return
    }
    if(document.querySelector('.level-enter-transition,.boss-defeated,.level-pause-backdrop,.campaign-menu-backdrop,#standard-menu-title,#standard-confirm-title,#tutorial-reset-title')&&!find(root,'.settings-header')){
      if(pad){consume();e.target.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))}
      return
    }
    consume();goBack(root);return
  }
  const items=()=>[...root.querySelectorAll(selector)].filter(visible)
  if(step){
    consume()
    const list=items()
    if(!list.length)return
    const i=list.indexOf(cursor||document.activeElement)
    mark(list[i<0?(step>0?0:list.length-1):(i+step+list.length)%list.length])
    return
  }
  const digits=/^[0-9]$/.test(key)
  const numbers=find(root,'.score-numbers')
  const hits=find(root,'.hit-counter')
  const keypad=pad&&digits
  if(accept&&cursor){consume();activate(cursor);return}
  if(accept && !pad && e.target.closest('button:focus-visible') && !numbers && !hits)return
  if(accept&&!pad&&e.target.closest('summary,a')&&!numbers)return
  let button
  if(digits&&root.matches?.('.starter-dialog')){
    button=find(root,'button:not(.starter-back):nth-of-type('+key+')')
  }else if(digits&&root.matches?.('.dart-multiplier-menu')){
    button=find(root,'button:nth-child('+key+')')
  }else if(digits&&find(root,'.focus-target-checks')&&['1','2','3'].includes(key)){
    button=find(root,'.focus-target-checks button:nth-child('+key+')')
  }else if(accept&&find(root,'.focus-target-checks [aria-pressed=true]')){
    button=find(root,'.focus-result-buttons .is-complete')
  }else if(digits&&find(root,'.visit-route-targets')&&['1','2','3'].includes(key)){
    button=find(root,'.visit-route-targets section:nth-of-type('+key+') button:last-child')
  }else if(!numbers&&digits&&key==='0'&&find(root,'.training-miss-action')){
    button=find(root,'.training-miss-action')
  }else if(digits&&key==='1'&&find(root,'.custom-route-actions,.custom-favorite-actions')){
    button=find(root,'.custom-route-actions button:first-child,.favorite-single')
  }else if(digits&&key==='2'&&find(root,'.favorite-combo')){
    button=find(root,'.favorite-combo')
  }else if(accept&&find(root,'.training-pause[aria-pressed=true],.metronome-capture-tap')){
    button=find(root,'.training-pause[aria-pressed=true],.metronome-capture-tap')
  }else if(numbers){
    if(digits)button=[...numbers.querySelectorAll('button')].find(b=>b.textContent.trim()===key&&visible(b))
    else if(accept)button=find(numbers,'.score-confirm')
    else if(undo)button=find(numbers,'button[aria-label="Letzte Ziffer löschen"]')
  }else if(hits){
    if(undo)button=find(hits,'.hit-counter-previous-visit')
    else if(digits){
      if(find(hits,'.finishing-dart'))button=find(hits,'.finishing-dart div button:nth-child('+key+')')
      else button=find(hits,key==='0'?'.hit-counter-next-visit':'.hit-counter-targets .hit-target:nth-child('+key+')')
    }
  }else if(digits&&find(root,'.custom-bulls')&&['1','2'].includes(key)){
    button=find(root,'[data-bull="'+(key==='1'?'singleBull':'doubleBull')+'"] button:last-child')
  }else if(digits&&['1','2','3'].includes(key)){
    button=items().find(b=>b.matches('button')&&new RegExp('^'+key+'\\s*Dart','i').test(label(b)))
  }
  if(button){consume();activate(button);return}
  if((numbers||hits)&&(digits||accept||undo)){consume();return}
  if(undo){
    button=find(root,'.training-visit-undo,.numeric-campaign-undo,.custom-route-undo,.rival-undo,.checkout-undo')
    if(button){consume();activate(button)}
    return
  }
  if(!keypad&&!accept)return
  const list=items()
  if(!list.length)return
  const start=find(root,'.training-chips button[aria-pressed=true],.starter-dialog button,.settings-nav [aria-current],.checkout-dart-choice .selected')||find(root,priority)||list.find(el=>!el.closest('header,.bottom-nav'))||list[0]
  consume()
  if(keypad&&arrows[key]){
    mark(cursor?move(list,cursor,key):start)
  }else if(keypad&&key==='7')mark(find(root,'.bottom-nav button')||list[0])
  else if(keypad&&key==='9')mark(find(root,launch)||list.find(el=>/^(STARTEN|HINZUFÜGEN|WEITER|LOS GEHT'S|NÄCHSTE AUFGABE)$/i.test(label(el)))||start)
  else if(keypad&&['1','3'].includes(key)){
    const index=list.indexOf(cursor||start)
    mark(list[Math.min(list.length-1,Math.max(0,index+(key==='1'?-6:6)))])
  }else if(accept||key==='5'){
    if(cursor){activate(cursor);return}
    const next=find(root,'.boss-intro__ready,.level-success-actions .primary,.confirm-double,.checkout-confirm,.time-challenge-actions .stop,.timed-task-controls .start,.timed-task-controls .stop,.timed-task-controls .resume')||list.find(b=>/^(WEITER|NÄCHSTE AUFGABE|NÄCHSTES LEG|NÄCHSTES SET|WEITER ZUR KARTE|VERSTANDEN|WEITERSPIELEN|HINZUFÜGEN|WEITER ZUR KAMPAGNE|WEITER ZUR NEUEN WELT|Ⅱ WEITER)$/i.test(label(b)))
    const action=next||(accept&&find(root,launch))
    if(action)activate(action)
    else mark(start)
  }
}
if(desktop){
  document.documentElement.classList.add('pc-game')
  window.addEventListener('keydown',handle,true)
  window.addEventListener('pointerdown',clear,true)
  window.addEventListener('keydown',e=>{if(e.key==='Tab')clear()},true)
}
