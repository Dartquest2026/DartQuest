// Local text editor for players who keep only a numeric keypad by the board.
export function editText(input,done){
  const dialog=document.createElement('dialog')
  dialog.className='pad-text'
  const title=document.createElement('h2')
  title.textContent=input.type==='password'?'Passwort eingeben':'Text eingeben'
  const output=document.createElement('output'),grid=document.createElement('div')
  const note=document.createElement('p')
  note.textContent='8  2  4  6 bewegen · 5 Zeichen · + Zeichensatz · Komma löschen · Enter übernehmen · − abbrechen'
  dialog.append(title,output,grid,note)
  let value=input.value, index=0, page=0
  const pages=['abcdefghijklmnopqrstuvwxyzäöüß@.-_','ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ@.-_+','1234567890!?#$%&*+/=()[]{}:;,@._-~']
  const keys=()=>[...pages[page],'Leer','⌫','OK','Abbruch']
  function paint(){
    output.textContent=input.type==='password'?'•'.repeat(value.length):value||'…'
    grid.replaceChildren(...keys().map((key,i)=>{
      const b=document.createElement('button')
      b.type='button';b.textContent=key
      b.onclick=()=>{index=i;press()}
      if(i===index)b.dataset.pad='focus'
      return b
    }))
  }
  function apply(){
    const proto=input instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto,'value').set.call(input,value)
    input.dispatchEvent(new Event('input',{bubbles:true}))
    dialog.close()
  }
  function press(){
    const char=keys()[index]
    if(char==='OK')return apply()
    if(char==='Abbruch')return dialog.close()
    if(char==='⌫')value=value.slice(0,-1)
    else if(input.maxLength<0||value.length<input.maxLength)value+=char==='Leer'?' ':char
    paint()
  }
  dialog.onkeydown=e=>{
    e.preventDefault()
    if(e.repeat && !['Numpad2','Numpad4','Numpad6','Numpad8','Backspace'].includes(e.code))return
    const code=e.code
    if(e.key==='Escape'||code==='NumpadSubtract')return dialog.close()
    if(e.key==='Enter'||code==='NumpadEnter')return apply()
    if(code==='Numpad5')return press()
    if(code==='NumpadDecimal'||e.key==='Backspace')value=value.slice(0,-1)
    else if(code==='NumpadAdd'||code==='NumpadMultiply'){page=(page+(code==='NumpadAdd'?1:2))%3;index=0}
    else if(code.startsWith('Numpad')){
      const step={Numpad8:-8,Numpad2:8,Numpad6:1,Numpad4:-1}[code]||0
      index=(index+step+keys().length)%keys().length
    }else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&(input.maxLength<0||value.length<input.maxLength))value+=e.key
    paint()
  }
  dialog.onclose=()=>{dialog.remove();done()}
  document.body.append(dialog);paint();dialog.showModal();dialog.tabIndex=-1;dialog.focus()
}
