export default function ObsConnectionStatus({ connected, children }) {
  return <p className="obs-connection-status" data-connected={connected} role="status">
    <span aria-hidden="true" />
    {children}
  </p>
}
