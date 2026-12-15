import {useEffect,useState} from 'react'

export default function Fullscreen(){
  const root=document.documentElement
  const enter=root.requestFullscreen||root.webkitRequestFullscreen
  const exit=document.exitFullscreen||document.webkitExitFullscreen
  const supported=Boolean(enter&&exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true))
  const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches
  const active=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement)
  const [on,setOn]=useState(active)
  const [hint,setHint]=useState(()=>{
    try{return supported&&!active()&&localStorage.getItem('dq-fullscreen')==='on'?'Aus · Zum erneuten Aktivieren antippen':''}catch{return ''}
  })
  useEffect(()=>{
    const sync=()=>{
      setOn(active());setHint('')
      try{localStorage.setItem('dq-fullscreen',active()?'on':'off')}catch{ /* optional preference */ }
    }
    document.addEventListener('fullscreenchange',sync)
    document.addEventListener('webkitfullscreenchange',sync)
    return ()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('webkitfullscreenchange',sync)}
  },[])
  async function toggle(){
    try{
      if(active())await exit.call(document)
      else await enter.call(root)
      setOn(active())
    }catch{setHint('Vollbild wurde vom Gerät abgelehnt. Bitte direkt im Browser öffnen.')}
  }
  return <button type="button" disabled={!supported} aria-pressed={on} onClick={toggle}>
    <span><strong>Vollbildmodus</strong><small>{hint||(on?'Aktiv · Zum Verlassen antippen':supported?'Aus · Zum Aktivieren antippen':standalone?'App-Ansicht aktiv · Vollbild nicht verfügbar':'Hier nicht verfügbar. Über „Zum Home-Bildschirm“ als App öffnen.')}</small></span>
    <b>{on?'Verlassen':supported?'Aktivieren':'–'}</b>
  </button>
}
