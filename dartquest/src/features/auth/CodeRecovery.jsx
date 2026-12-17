import {useEffect,useRef,useState} from 'react'
import {createRecoveryAuth,projectUrl} from '../../lib/supabase'
import {normalizeEmail,isValidEmail,validateNewPassword,getPasswordResetRedirectUrl} from './passwordRecovery'
import logo from '../../assets/dartquest-logo.png'

function verification(email,input){
  const token=input.replace(/\s/g,'')
  if(/^\d{6,10}$/.test(token))return {type:'recovery',email,token}
  // Older templates only contain a link. Never navigate or forward it.
  try{
    const url=new URL(input.trim())
    const hash=url.searchParams.get('token')
    if(url.origin===new URL(projectUrl).origin && url.pathname==='/auth/v1/verify' &&
      url.searchParams.get('type')==='recovery' && hash){
      return {type:'recovery',token_hash:hash}
    }
  }catch{ /* invalid input */ }
}

export default function CodeRecovery({initialEmail,back}){
  const [auth]=useState(createRecoveryAuth)
  const [step,setStep]=useState(0)
  const [email,setEmail]=useState(initialEmail)
  const [code,setCode]=useState('')
  const [password,setPassword]=useState('')
  const [repeat,setRepeat]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const first=useRef(null)
  useEffect(()=>{first.current?.focus()},[step])
  useEffect(()=>()=>{void auth.signOut({scope:'local'}).catch(()=>{})},[auth])

  async function run(action){
    if(busy)return
    setBusy(true)
    setError('')
    setNotice('')
    const address=normalizeEmail(email)
    try{
      if(!isValidEmail(address))return setError('Bitte gib eine gültige E-Mail-Adresse ein.')
      setEmail(address)
      if(action==='send'){
        const {error}=await auth.resetPasswordForEmail(address,{redirectTo:getPasswordResetRedirectUrl()})
        if(error && error.status!==404 && error.code!=='user_not_found'){
          return setError(error.status===429?'Bitte warte etwas, bevor du erneut einen Code anforderst.':'Versand fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.')
        }
        setCode('')
        setStep(1)
        setNotice('Falls ein Konto vorhanden ist, erhältst du eine E-Mail. Gib den Code hier ein, auch wenn die Mail Windows erwähnt.')
      }else if(action==='verify'){
        const params=verification(address,code)
        if(!params)return setError('Gib den vollständigen Code oder den kopierten DartQuest-Link ein.')
        const {data,error}=await auth.verifyOtp(params)
        if(error||!data.session||normalizeEmail(data.user?.email)!==address){
          if(data.session)await auth.signOut({scope:'local'})
          return setError(error?.status===429?'Zu viele Versuche. Bitte warte etwas.':'Code ungültig oder abgelaufen. Prüfe Adresse und neueste E-Mail.')
        }
        setCode('')
        setStep(2)
      }else{
        const issue=validateNewPassword(password,repeat)
        if(issue)return setError(issue)
        const {error}=await auth.updateUser({password})
        if(error)return setError(error.code==='same_password'?'Wähle ein anderes Passwort.':error.code==='weak_password'?'Wähle ein stärkeres Passwort.':'Änderung fehlgeschlagen. Versuche es erneut oder fordere einen neuen Code an.')
        setPassword('')
        setRepeat('')
        await auth.signOut().catch(()=>{})
        back(address,'Passwort geändert. Melde dich mit deinem neuen Passwort an.')
      }
    }catch{setError('Verbindung fehlgeschlagen. Bitte versuche es erneut.')}
    finally{setBusy(false)}
  }
  return <main className="auth-screen code-recovery">
    <section className="auth-panel">
      <img className="auth-logo" src={logo} alt="DartQuest"/>
      <div className="auth-access-tabs">
        <button type="button" disabled={busy} aria-label="Zurück zur Anmeldung" onClick={()=>back(email,'')}>← Zurück zur Anmeldung</button>
      </div>
      <p className="auth-eyebrow">PASSWORT ZURÜCKSETZEN · {step+1} / 3</p>
      <h1>{['Passwort vergessen?','Code eingeben','Neues Passwort'][step]}</h1>
      <p className="auth-intro" style={{overflowWrap:"anywhere"}}>{step===0?'Gib die E-Mail-Adresse deines Spielerkontos ein.':email}</p>
      <form onSubmit={e=>{e.preventDefault();run(['send','verify','update'][step])}}>
        {step===0&&<label>E-Mail-Adresse<input ref={first} type="email" autoComplete="email" value={email} readOnly={busy} onChange={e=>setEmail(e.target.value)} required/></label>}
        {step===1&&<>
          <label>Einmalcode aus der E-Mail<input ref={first} inputMode="numeric" autoComplete="one-time-code" value={code} readOnly={busy} onChange={e=>setCode(e.target.value)} required/></label>
          <small>Nur ein Link in der Mail? Kopiere die Linkadresse, ohne sie zu öffnen, und füge sie oben ein.</small>
        </>}
        {step===2&&<>
          <label>Neues Passwort · mindestens 6 Zeichen<input ref={first} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
          <label>Passwort wiederholen<input type="password" autoComplete="new-password" value={repeat} onChange={e=>setRepeat(e.target.value)} required/></label>
        </>}
        {error&&<p role="alert" className="auth-error">{error}</p>}
        {notice&&<p role="status" className="auth-success">{notice}</p>}
        <button className="auth-primary" disabled={busy}>{busy?'Bitte warten …':['Code senden','Code prüfen','Passwort ändern'][step]}</button>
        {step===0&&<button type="button" className="auth-secondary" disabled={busy} onClick={()=>{
          if(!isValidEmail(email))return setError('Gib zuerst deine E-Mail-Adresse ein.')
          setEmail(normalizeEmail(email));setError('');setStep(1)
        }}>Ich habe schon einen Code</button>}
        {step===1&&<button type="button" className="auth-secondary" disabled={busy} onClick={()=>run('send')}>Code erneut senden</button>}
      </form>
    </section>
  </main>
}
