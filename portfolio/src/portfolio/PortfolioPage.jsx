import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '../App.css'
import AppLoader from '../components/AppLoader.jsx'
import SiteNavigation from '../components/SiteNavigation.jsx'
import InlineMarkdown from './components/InlineMarkdown.jsx'
import SkillBadge from './components/SkillBadge.jsx'
import { fallbackExperience, groupSkillsByCategory, parseAboutContent, splitExperienceHighlights } from './content.js'
import { sitePath } from '../lib/sitePath.js'
import usePortfolioData from './usePortfolioData.js'
import usePortfolioInquiry from './usePortfolioInquiry.js'
import useRevealOnScroll from './hooks/useRevealOnScroll.js'

const visitCountFormatter = new Intl.NumberFormat()
const compactVisitCountFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })

function formatProfileVisits(count) {
  if (count < 1000) return visitCountFormatter.format(count)

  const thousands = count / 1000
  if (count < 1_000_000 && Math.round(thousands * 10) < 10_000) {
    return `${compactVisitCountFormatter.format(thousands)}k`
  }

  return `${compactVisitCountFormatter.format(count / 1_000_000)}M`
}

function PortfolioSite() {
  const { portfolio, publicViewCount, error } = usePortfolioData()
  const {
    inquiryBusy,
    inquiryError,
    inquiryNotice,
    sent,
    questionName,
    setQuestionName,
    questionEmail,
    setQuestionEmail,
    questionBody,
    setQuestionBody,
    sendQuestion,
    startNewQuestion,
  } = usePortfolioInquiry()
  const photoWrapRef = useRef(null)
  const photoCloseTimer = useRef(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  useRevealOnScroll(Boolean(portfolio) && !error)

  const clearPhotoCloseTimer = () => {
    if (photoCloseTimer.current) {
      window.clearTimeout(photoCloseTimer.current)
      photoCloseTimer.current = null
    }
  }

  const closePhotoPreview = () => {
    setPhotoPreview((current) => (current ? { ...current, visible: false } : current))
    clearPhotoCloseTimer()
    photoCloseTimer.current = window.setTimeout(() => {
      setPhotoPreview(null)
      photoCloseTimer.current = null
    }, 520)
  }

  useEffect(() => () => clearPhotoCloseTimer(), [])

  useEffect(() => {
    if (!photoPreview) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closePhotoPreview()
    }
    window.addEventListener('scroll', closePhotoPreview, { passive: true })
    window.addEventListener('resize', closePhotoPreview)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('scroll', closePhotoPreview)
      window.removeEventListener('resize', closePhotoPreview)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [photoPreview])

  const openPhotoPreview = () => {
    const avatarUrl = portfolio?.profile?.avatar_url
    const wrap = photoWrapRef.current
    if (!avatarUrl || !wrap) return
    const rect = wrap.getBoundingClientRect()
    const size = Math.min(320, window.innerWidth - 28, window.innerHeight - 108)
    let left = rect.left + rect.width / 2 - size / 2
    left = Math.max(14, Math.min(left, window.innerWidth - size - 14))
    let top = rect.top + rect.height - size
    if (top < 88) top = 88
    if (top + size > window.innerHeight - 14) top = Math.max(88, window.innerHeight - size - 14)
    clearPhotoCloseTimer()
    setPhotoPreview({
      src: avatarUrl,
      top,
      left,
      size,
      originTop: rect.top,
      originLeft: rect.left,
      originSize: rect.width,
      visible: false,
    })
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPhotoPreview((current) => (current ? { ...current, visible: true } : current))
      })
    })
  }

  if (error) {
    const migrationMissing = /schema cache|does not exist|not find the table/i.test(error)
    return (
      <main className="setup-screen">
        <div className="setup-card">
          <span className="eyebrow">Portfolio setup</span>
          <h1>{migrationMissing ? 'Set up your portfolio database' : 'Connect your portfolio database'}</h1>
          <p>{migrationMissing
            ? `The Supabase connection is working, but the CMS tables have not been created. Run supabase/migrations/20261114010000_portfolio_cms.sql in the Supabase SQL Editor, then refresh. Database error: ${error}`
            : error}</p>
          <a className="button button-primary" href={sitePath('admin')}>Open admin</a>
        </div>
      </main>
    )
  }

  if (!portfolio) {
    return <main className="loading-screen"><AppLoader label="Loading portfolio" /></main>
  }

  const { profile, settings, skills, education, projects, socials } = portfolio
  const experience = Array.isArray(portfolio.experience) ? portfolio.experience : fallbackExperience
  const aboutContent = parseAboutContent(profile.about)
  const aboutHeading = aboutContent.heading || settings.about_heading
  const pageStyle = { '--accent': settings.accent_color || '#3158c8' }
  const skillGroups = groupSkillsByCategory(skills)

  return (
    <main className="portfolio-page" style={pageStyle}>
      <header className="site-header site-header-animate">
        <a className="wordmark" href="#home" aria-label="Home">{settings.site_title || profile.full_name}</a>
        <SiteNavigation links={[
          { label: aboutHeading, href: '#about' },
          { label: settings.skills_heading, href: '#skills' },
          { label: settings.experience_heading || 'Experience', href: '#experience' },
          { label: settings.education_heading, href: '#education' },
          { label: settings.projects_heading, href: '#work' },
          { label: 'Ask a question', href: '#ask' },
        ]} />
        <a className="header-contact" href={sitePath('feed')}>
          Feed <span aria-hidden="true">↗</span>
        </a>
      </header>

      <div className="portfolio-layout" id="home">
        <aside className="profile-panel profile-panel-animate">
          <div
            className="profile-image-wrap"
            ref={photoWrapRef}
            onMouseEnter={openPhotoPreview}
            onMouseLeave={closePhotoPreview}
            onFocus={openPhotoPreview}
            onBlur={closePhotoPreview}
            tabIndex={profile.avatar_url ? 0 : undefined}
            aria-label={profile.avatar_url ? `View photo of ${profile.full_name}` : undefined}
          >
            {profile.avatar_url
              ? <img className="profile-image" src={profile.avatar_url} alt={profile.full_name} />
              : <div className="profile-image profile-placeholder">{profile.full_name?.slice(0, 1)}</div>}
            <span className="availability-dot" />
          </div>
          <p className="profile-kicker">{profile.availability || 'Available for opportunities'}</p>
          <h1>{profile.full_name}</h1>
          <p className="profile-role">{profile.role}</p>
          {profile.resume_url && (
            <a className="resume-link" href={profile.resume_url} target="_blank" rel="noreferrer">
              View résumé <span aria-hidden="true">↗</span>
            </a>
          )}

          <div className="profile-divider" />
          <dl className="contact-details">
            {profile.email && <div><dt>Email</dt><dd><a href={`mailto:${profile.email}`}>{profile.email}</a></dd></div>}
            {profile.phone && <div><dt>Phone</dt><dd><a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`}>{profile.phone}</a></dd></div>}
            {profile.location && <div><dt>Based in</dt><dd>{profile.location}</dd></div>}
          </dl>
          {socials.length > 0 && (
            <div className="social-links">
              {socials.map((social) => (
                <a key={social.id} href={social.url} target="_blank" rel="noreferrer" aria-label={social.label || social.platform}>
                  {social.label || social.platform}<span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}
          {publicViewCount !== null && (
            <div className="public-view-count" aria-label={`${new Intl.NumberFormat().format(publicViewCount)} profile visits`}>
              <span>Profile visits</span>
              <strong>{formatProfileVisits(publicViewCount)}</strong>
            </div>
          )}
        </aside>

        <div className="content-panel">
          <section className="hero-section hero-section-animate">
            <div className="hero-fx" aria-hidden="true">
              <span className="hero-grid" />
              <span className="hero-orb hero-orb-a" />
              <span className="hero-orb hero-orb-b" />
              <span className="hero-orbit" />
              <span className="hero-scan" />
            </div>
            <span className="hero-frame hero-frame-tl" aria-hidden="true" />
            <span className="hero-frame hero-frame-br" aria-hidden="true" />
            <div className="hero-welcome">
              <span>{settings.hero_welcome_kicker || 'Welcome to my'}</span>
              <strong>{settings.hero_welcome_title || 'Portfolio'}</strong>
              <em>{settings.hero_year || new Date().getFullYear()}</em>
            </div>
            <p className="hero-role">{settings.hero_role || 'Forward Deployed Engineer'}</p>
            <h2>{settings.hero_title}<br /><span>{settings.hero_subtitle}</span></h2>
            <p className="hero-summary">{settings.hero_summary || 'I work inside product and platform teams, then design, deploy, and operate the systems that have to hold up in production.'}</p>
            <ul className="hero-tags">
              {(settings.hero_tags || 'Systems, Cloud delivery, Applied AI, Production operations')
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean)
                .map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
            <p className="hero-meta">{settings.hero_meta || (profile.location ? `Based in ${profile.location}` : settings.tagline)}</p>
            <a className="text-link" href="#work">{settings.hero_cta_label || 'Explore selected work'} <span aria-hidden="true">↓</span></a>
          </section>

          <section className="content-section" id="about" data-reveal>
            <div className="section-heading"><span>01</span><h2><InlineMarkdown>{aboutHeading}</InlineMarkdown></h2></div>
            {aboutContent.blocks.map((block, index) => {
              const delayStyle = { '--reveal-delay': `${120 + Math.min(index, 6) * 70}ms` }
              if (block.type === 'list') {
                return <ul className="about-list" style={delayStyle} key={`list-${index}`}>{block.items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown>{item}</InlineMarkdown></li>)}</ul>
              }
              if (block.type === 'heading') {
                return <h3 className="about-subheading" style={delayStyle} key={`heading-${index}`}><InlineMarkdown>{block.text}</InlineMarkdown></h3>
              }
              return <p className="section-copy" style={delayStyle} key={`paragraph-${index}`}><InlineMarkdown>{block.text}</InlineMarkdown></p>
            })}
          </section>

          <section className="content-section" id="skills" data-reveal>
            <div className="section-heading"><span>02</span><h2>{settings.skills_heading}</h2></div>
            {skills.length ? (
              <div className="skill-groups">
                {skillGroups.map((group, groupIndex) => (
                  <div className="skill-list" key={`${group.category}-${groupIndex}`}>
                    {group.skills.map((skill, skillIndex) => (
                      <SkillBadge
                        key={skill.id}
                        skill={skill}
                        className="reveal-item"
                        style={{ '--reveal-delay': `${Math.min(skillIndex, 10) * 40}ms` }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            ) : <p className="empty-copy">Skills will be added soon.</p>}
          </section>

          <section className="content-section" id="experience" data-reveal>
            <div className="section-heading"><span>03</span><h2>{settings.experience_heading || 'Experience'}</h2></div>
            {experience.length ? (
              <div className="experience-list">
                {experience.map((item, index) => {
                  const highlights = splitExperienceHighlights(item.highlights)
                  return (
                    <article className="experience-item reveal-item" style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }} key={item.id}>
                      <span className="experience-index">{String(index + 1).padStart(2, '0')}</span>
                      <div>
                        <h3>{item.title}</h3>
                        {highlights.length > 0 && (
                          <ul className="experience-highlights">
                            {highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                          </ul>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : <p className="empty-copy">Experience details will be added soon.</p>}
          </section>

          <section className="content-section" id="education" data-reveal>
            <div className="section-heading"><span>04</span><h2>{settings.education_heading}</h2></div>
            {education.length ? (
              <div className="education-list">
                {education.map((item, index) => (
                  <article className="education-item reveal-item" style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }} key={item.id}>
                    <span className="education-period">{item.period}</span>
                    <div><h3>{item.qualification}</h3><p className="education-institution">{item.institution}</p><p>{item.description}</p></div>
                  </article>
                ))}
              </div>
            ) : <p className="empty-copy">Education details will be added soon.</p>}
          </section>

          <section className="content-section work-section" id="work" data-reveal>
            <div className="section-heading"><span>05</span><h2>{settings.projects_heading}</h2></div>
            {projects.length ? (
              <div className="project-grid">
                {projects.map((project, index) => (
                  <article className={`project-card reveal-item${index === 0 ? ' is-lead' : ''}${index === projects.length - 1 && projects.length > 1 && projects.length % 2 === 0 ? ' is-wide' : ''}${project.featured ? ' is-featured' : ''}`} style={{ '--reveal-delay': `${Math.min(index, 5) * 80}ms` }} key={project.id}>
                    <div className="project-media">
                      {project.image_url
                        ? <img className="project-image" src={project.image_url} alt="" loading="lazy" />
                        : <div className="project-image project-image-placeholder" aria-hidden="true">Portfolio</div>}
                      <span className="project-index">{String(project.sort_order).padStart(2, '0')}</span>
                      {project.featured && <span className="project-badge">Featured</span>}
                    </div>
                    <div className="project-body">
                      <p className="project-kicker">{project.featured ? 'Featured project' : 'Project'}</p>
                      <h3>{project.title}</h3>
                      <p className="project-description">{project.description}</p>
                      {project.technologies?.length > 0 && (
                        <ul className="technology-list">{project.technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul>
                      )}
                      {project.project_url && <a className="project-link" href={project.project_url} target="_blank" rel="noreferrer">View project <span aria-hidden="true">↗</span></a>}
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className="empty-copy">Projects will be added soon.</p>}
          </section>

          <section className="content-section inquiry-section" id="ask" data-reveal>
            <div className="section-heading"><span>06</span><h2>Ask a question</h2></div>
            <p className="section-copy">Have a question? Send a short message and I’ll reply to your email.</p>
            <div className="inquiry-panel">
              {sent ? (
                <div className="inquiry-success">
                  <p className="inquiry-status" role="status">{inquiryNotice || 'Thanks! Your question was sent. I’ll reply to your email.'}</p>
                  <button className="inquiry-submit" type="button" onClick={startNewQuestion}>
                    Ask another question <span aria-hidden="true">↗</span>
                  </button>
                </div>
              ) : (
                <form className="inquiry-form" onSubmit={sendQuestion}>
                  {inquiryError && <p className="inquiry-error" role="alert">{inquiryError}</p>}
                  <div className="inquiry-fields">
                    <label>Name
                      <input type="text" autoComplete="name" maxLength={80} value={questionName} onChange={(event) => setQuestionName(event.target.value)} required />
                    </label>
                    <label>Email
                      <input type="email" autoComplete="email" maxLength={254} value={questionEmail} onChange={(event) => setQuestionEmail(event.target.value)} required />
                    </label>
                    <label className="inquiry-question">Your question
                      <textarea rows={5} maxLength={4000} value={questionBody} onChange={(event) => setQuestionBody(event.target.value)} placeholder="Write your question here…" required />
                    </label>
                  </div>
                  <div className="inquiry-form-footer">
                    <p>I’ll get back to you by email.</p>
                    <button className="inquiry-submit" type="submit" disabled={inquiryBusy}>
                      {inquiryBusy ? 'Sending…' : 'Send question'} <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>

          <footer className="site-footer">
            <span>© {new Date().getFullYear()} {profile.full_name}</span>
            <a href="http://localhost:8080/store" target="_blank" rel="noopener noreferrer">
              Shop now<span aria-hidden="true">↗</span>
            </a>
          </footer>
        </div>
      </div>
      {photoPreview && createPortal(
        <div
          className={`profile-photo-preview${photoPreview.visible ? ' is-open' : ''}`}
          style={{
            top: photoPreview.top,
            left: photoPreview.left,
            width: photoPreview.size,
            height: photoPreview.size,
            '--from-x': `${photoPreview.originLeft - photoPreview.left}px`,
            '--from-y': `${photoPreview.originTop - photoPreview.top}px`,
            '--from-scale': photoPreview.originSize / photoPreview.size,
          }}
          aria-hidden="true"
        >
          <img src={photoPreview.src} alt="" />
        </div>,
        document.body,
      )}
    </main>
  )
}

export default PortfolioSite
