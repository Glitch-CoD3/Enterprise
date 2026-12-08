import { useState } from 'react'
import { sitePath } from '../../../lib/sitePath.js'
import { defaultFeedSettings } from '../feedUtils.js'

export default function FeedHeader({ name, settings = defaultFeedSettings }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="feed-header feed-header-animate">
      <div className="feed-header-inner">
        <a className="feed-brand" href={sitePath()} aria-label={`${name} home`}>
          <span className="feed-brand-mark" aria-hidden="true" />
          <span className="feed-brand-text">
            <strong>{name}</strong>
            <small>{settings.brand_subtitle}</small>
          </span>
        </a>

        <div className="feed-header-controls">
          <nav className="feed-switch" aria-label="Site sections">
            <a href={sitePath()}>Portfolio</a>
            <a href={sitePath('feed')} aria-current="page">Feed</a>
          </nav>

          <div className="feed-header-actions">
            <a className="feed-header-link" href={`${sitePath('feed')}#journal`}>{settings.browse_label}</a>
            <button
              className="feed-menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="feed-mobile-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="feed-menu-icon" aria-hidden="true"><span /></span>
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </div>

      <nav
        className={`feed-mobile-nav${menuOpen ? ' is-open' : ''}`}
        id="feed-mobile-nav"
        aria-label="Mobile navigation"
      >
        <a href={sitePath()} onClick={() => setMenuOpen(false)}>Portfolio</a>
        <a href={sitePath('feed')} aria-current="page" onClick={() => setMenuOpen(false)}>Feed</a>
        <a href={`${sitePath('feed')}#journal`} onClick={() => setMenuOpen(false)}>{settings.browse_label}</a>
      </nav>
    </header>
  )
}
