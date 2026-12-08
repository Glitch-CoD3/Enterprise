import { getSkillImage, isShieldsBadge } from '../content.js'

export default function SkillBadge({ skill, className = '', style }) {
  const icon = getSkillImage(skill.icon_url)
  const badge = isShieldsBadge(icon.url)
  const classes = ['skill-row', badge ? 'skill-row-badge' : '', className].filter(Boolean).join(' ')

  return (
    <div className={classes} style={style}>
      {icon.url
        ? <img className={badge ? 'skill-badge-image' : 'skill-icon'} src={icon.url} alt={badge ? icon.alt || skill.name : ''} loading="lazy" decoding="async" />
        : <span className="skill-icon-placeholder" aria-hidden="true">{skill.name.slice(0, 2).toUpperCase()}</span>}
      {!badge && <span className="skill-name">{skill.name}</span>}
    </div>
  )
}
