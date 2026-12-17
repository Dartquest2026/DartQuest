import {useEffect, useRef} from 'react'
import {getCheckoutAdvice} from '../checkout/checkoutGuide'

export const desktop = location.hostname === 'dartquest.example' && !!window.chrome?.webview
const channel = desktop ? new BroadcastChannel('dq-board-v1') : null
const entries = new Map()
function send() {
  const values = [...entries.values()]
  const read = type => values.filter(v => v.type === type).at(-1)?.data
  const game = read('game')
  const detail = read('detail')
  const camera = read('camera')
  const player = game?.players?.[game.active]
  const rest = detail?.checkout ?? player?.score ?? game?.metrics?.Rest
  const left = 3 - (detail?.darts?.length || camera?.length || 0)
  const route = rest >= 2 && rest <= 170 && !camera?.length
    ? getCheckoutAdvice(rest, left || 3).routes[0]?.map(d=>d.notation).join('  ·  ') : null
  channel.postMessage({game,detail,camera,route,attempt:read('attempt'),visit:read('visit')})
}
if(channel) channel.onmessage = e => { if(e.data === 'ready')send() }

export function useDisplay(type, data) {
  const key = useRef(Symbol())
  const json = channel && data ? JSON.stringify(data) : null
  useEffect(()=>{
    if(!json)return
    const id=key.current
    entries.set(id,{type,data:JSON.parse(json)})
    send()
    return ()=>{ entries.delete(id); queueMicrotask(send) }
  },[json,type])
}
