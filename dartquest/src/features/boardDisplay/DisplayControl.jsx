import { useConnection } from '../scorer/connection'
import { desktop, useDisplay } from './display'

export function CameraFeed(){
  const {state} = useConnection()
  useDisplay('camera',state?.mode==='live' && !state.complete && state.darts.length ? state.darts.map(d=>d?.label ?? '?') : null)
  return null
}
export default function DisplayControl(){
  if(!desktop)return null
  return <button type="button" className="display-control" onClick={()=>window.chrome.webview.postMessage('monitor')}>
    <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/></svg>
    Board-Anzeige <kbd>F8</kbd>
  </button>
}
