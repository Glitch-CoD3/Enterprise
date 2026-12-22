import './AppLoader.css'

export default function AppLoader({ label = 'Loading…', compact = false }) {
  return (
    <div className={`app-loader${compact ? ' is-compact' : ''}`} role="status" aria-live="polite">
      <div className="app-loader-stage" aria-hidden="true">
        <span className="app-loader-grid" />
        <span className="app-loader-glow" />
        <div className="app-loader-mark">
          <span className="app-loader-ring" />
          <span className="app-loader-ring is-reverse" />
          <span className="app-loader-core">J</span>
        </div>
      </div>
      <p className="app-loader-kicker">JUEL</p>
      <p className="app-loader-label">{label}</p>
      <span className="app-loader-track" aria-hidden="true"><span /></span>
    </div>
  )
}
