import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {supabase} from '../../lib/supabase'
import {uploadOwnAvatar} from './avatarStorage'
import PlayerArt from './PlayerArt'
import {styles,validateLook} from './playerOptions'
import './DesktopPlayer.css'

const field='dq_desktop_avatar_v1'
async function portrait(svg){
  const copy=svg.cloneNode(true)
  copy.setAttribute('viewBox','20 0 160 160')
  copy.setAttribute('width','512')
  copy.setAttribute('height','512')
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}))
  try{
    const img=new Image()
    img.src=url
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=512
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#15364b'
    ctx.fillRect(0,0,512,512)
    ctx.drawImage(img,0,0)
    return await new Promise(resolve=>canvas.toBlob(resolve))
  }finally{URL.revokeObjectURL(url)}
}

export default function DesktopPlayer({profile,onProfileUpdated}){
  const dialog=useRef(null)
  const [look,setLook]=useState(()=>validateLook())
  const [draft,setDraft]=useState(look)
  const [publish,setPublish]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    let live=true
    supabase.auth.getUser().then(({data})=>{
      if(!live||data.user?.id!==profile.id)return
      const value=validateLook(data.user.user_metadata?.[field])
      setLook(value)
      setDraft(value)
      setReady(true)
    }).catch(()=>{})
    return ()=>{live=false}
  },[profile.id])
  async function save(){
    setBusy(true)
    setError('')
    let saved=false
    try{
      const {data}=await supabase.auth.getSession()
      if(data.session?.user.id!==profile.id)throw Error()
      const result=await supabase.auth.updateUser({data:{[field]:draft}})
      if(result.error||result.data.user?.id!==profile.id)throw Error()
      setLook(draft)
      saved=true
      if(publish){
        const image=await portrait(dialog.current.querySelector('svg'))
        if((await supabase.auth.getSession()).data.session?.user.id!==profile.id)throw Error()
        await uploadOwnAvatar(image,profile.id)
        await onProfileUpdated()
      }
      dialog.current.close()
    }catch{
      setError(saved?'Figur gespeichert. Öffentliches Bild konnte nicht bestätigt werden.':'Speichern fehlgeschlagen. Prüfe Verbindung und Anmeldung.')
    }finally{setBusy(false)}
  }
  return <>
    <button className="hero-edit" aria-label="Mein Charakter" onClick={()=>{
      setDraft(look);setPublish(false);setError('');dialog.current.showModal()
    }}>
      <PlayerArt portrait look={look}/>
      <span><small>LEVEL {profile.playerLevel}</small><strong>{profile.name}</strong>Figur ändern</span>
    </button>
    {createPortal(<dialog className="hero-studio" ref={dialog} aria-label="Mein Charakter" onCancel={e=>{
      e.preventDefault()
      if(!busy)dialog.current.close()
    }}>
      <div className="hero-preview">
        <small>DARTQUEST  /  LV. {profile.playerLevel}</small>
        <PlayerArt look={draft}/>
        <strong>{profile.name}</strong>
      </div>
      <section>
        <h2>Mein Charakter</h2>
        {!ready&&<p>Profil wird geladen. Falls es nicht lädt, prüfe deine Verbindung und melde dich erneut an.</p>}
        <fieldset disabled={busy||!ready}>
          {styles.map(([label,options],i)=><div key={label} role="group" aria-label={label}>
            <b>{label}</b>
            {options.map((option,j)=>{
              const swatch=option.startsWith('#')
              return <button key={option} aria-label={swatch?label+' '+(j+1):option} aria-pressed={draft[i]===j}
                onClick={()=>setDraft(draft.map((v,k)=>i===k?j:v))}>
                {swatch?<i style={{background:option}}/>:option}
              </button>
            })}
          </div>)}
          <button className="hero-share" aria-pressed={publish} onClick={()=>setPublish(!publish)}>
            {publish?'☑':'☐'} Öffentliches Profilbild auf allen Geräten ersetzen
          </button>
        </fieldset>
        {error&&<p role="alert">{error}</p>}
        <footer>
          <button disabled={busy||!ready} onClick={()=>setDraft(styles.map(([,o])=>Math.floor(Math.random()*o.length)))}>Zufall</button>
          <button disabled={busy} onClick={()=>dialog.current.close()}>Abbrechen</button>
          <button disabled={busy||!ready} onClick={save}>{busy?'Speichert …':'Speichern'}</button>
        </footer>
      </section>
    </dialog>,document.body)}
  </>
}
