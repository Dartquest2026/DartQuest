import {useEffect,useState} from 'react'
import {supabase} from '../../lib/supabase'
import PlayerAvatar from '../../shared/components/PlayerAvatar'
import './Career.css'

export default function Career({id,invitation,identity=false,own=false}) {
  const [result,setResult]=useState(null)
  const [saving,setSaving]=useState(false)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let active=true
    supabase.rpc('dq_career',{profile_id:id??null, invitation:invitation??null})
      .then(({data})=>{if(active)setResult({id,invitation,data})})
    return ()=>{active=false}
  },[id,invitation])
  if(!result || result.id!==id || result.invitation!==invitation)return null
  const p=result.data
  if(!p)return <small>Karrierewerte momentan nicht verfügbar</small>
  if(!own&&!p.shared&&!identity)return null
  async function toggle(){
    setSaving(true)
    const table=supabase.from('x01_sharing')
    const {error}=await (p.shared?table.delete().eq('owner',id):table.insert({owner:id}))
    setFailed(Boolean(error))
    if(!error)setResult({...result,data:{...p,shared:!p.shared}})
    setSaving(false)
  }
  const rows=[
    ['Beste Aufnahme',p.best],['180er',p.maxima+' ×'],
    ['Lieblingsdoppel',p.double && p.double+' · '+p.hits+' ×'],
    ['High Finish',p.finish],['Bestes Leg · 501',p.fastest && p.fastest+' Darts'],
    ['Match-Ø · ab 3 Legs',p.average?.toFixed(2).replace('.',',')]
  ]
  return <div className="dq-career">
    {identity && <div className="career-id"><PlayerAvatar className="career-face" name={p.name} avatarPath={p.avatar}/>{p.name} · LVL {p.level??1}</div>}
    {(own||p.shared)&&<>
    <b>X01 · Karriere</b>
    {p.best==null?<div>Noch keine abgeschlossenen Matches</div>:<>
      <dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value??'–'}</dd></div>)}</dl>
      <small>Lokal & online · Lieblingsdoppel aus Ein-Dart-Finishes</small>
    </>}
    </>}
    {own&&<div>
      <p>Meine X01-Rekorde aus lokalen und Online-Spielen für alle angemeldeten Spieler anzeigen</p>
      <button type="button" aria-pressed={p.shared} disabled={saving} onClick={toggle}>{p.shared?'Freigabe beenden':'Rekorde freigeben'}</button>
      {failed&&<p role="alert">Freigabe konnte nicht geändert werden.</p>}
    </div>}
  </div>
}
