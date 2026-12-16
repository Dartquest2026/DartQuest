const encode = value => new TextEncoder().encode(value)
const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0))
const base64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))

export async function pairing(code) {
  if (!/^[0-9A-F]{24}$/.test(code)) throw Error('Ungültiger Scorer-Code')
  const key = usage => crypto.subtle.digest('SHA-256',encode(usage+':'+code))
  const topic = 'dq-'+Array.from(new Uint8Array(await key('topic')),b=>b.toString(16).padStart(2,'0')).join('')
  const auth = await crypto.subtle.importKey('raw',await key('auth'),{name:'HMAC', hash:'SHA-256'},false,['verify','sign'])
  const aes = await crypto.subtle.importKey('raw',await key('data'),'AES-CBC',false,['decrypt'])
  let last = 0
  async function open({nonce, data, tag}) {
    if (!/^\d{13}-[A-F0-9]{24}$/.test(nonce) || typeof data !== 'string' || data.length > 4096) return
    const time = Number(nonce.slice(0,13))
    if (time <= last || Math.abs(time-Date.now()) > 60000) return
    if (!await crypto.subtle.verify('HMAC',auth,decode(tag),encode(nonce+':'+data))) return
    const raw = decode(data)
    const text = await crypto.subtle.decrypt({name:'AES-CBC',iv:raw.slice(0,16)},aes,raw.slice(16))
    const reply = base64(await crypto.subtle.sign('HMAC',auth,encode('ack:'+nonce)))
    if (time <= last) return
    last = time
    return { state:JSON.parse(new TextDecoder().decode(text)), reply }
  }
  return { topic, open }
}
