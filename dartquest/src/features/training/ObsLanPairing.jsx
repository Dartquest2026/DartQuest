import { useEffect, useEffectEvent, useState } from 'react'

export default function ObsLanPairing({ state, onCommand }) {
  const [urls, setUrls] = useState([])
  const [error, setError] = useState('')
  const readState = useEffectEvent(() => state)
  const runCommand = useEffectEvent(command => onCommand(command))

  useEffect(() => {
    const controller = new AbortController()
    const owner = crypto.randomUUID()
    let timer
    async function poll() {
      try {
        const response = await fetch('/__obs-lan/host', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...readState(), owner }),
          signal: controller.signal,
        })
        if (!response.ok) throw Error()
        const result = await response.json()
        if (controller.signal.aborted) return
        setUrls(result.urls)
        setError('')
        if (result.command) runCommand(result.command)
      } catch {
        if (controller.signal.aborted) return
        setError('Handy-Kopplung ist in der lokalen OBS-Vorschau verfügbar.')
        setUrls([])
      }
      timer = setTimeout(poll, 750)
    }
    void poll()
    return () => {
      controller.abort()
      clearTimeout(timer)
      void fetch('/__obs-lan/host-close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner }),
        keepalive: true,
      }).catch(() => {})
    }
  }, [])

  return <section aria-label="Handy-Kopplung">
    {urls.map(url => <p key={url}>
      <a href={url}>{new URL(url).hostname} · Handy-Link</a>
      {' '}
      <button type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
          setError('Handy-Link kopiert.')
        } catch {
          setError('Kopiere den Handy-Link über das Kontextmenü.')
        }
      }}>Kopieren</button>
    </p>)}
    <p role="status">{error || (urls.length ? 'Öffne den Link auf dem Handy im selben WLAN.' : 'Suche den Handy-Link …')}</p>
  </section>
}
