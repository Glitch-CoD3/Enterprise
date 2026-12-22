import { defaultFeedSettings as feedDefaults } from '../portfolio/feed/feedUtils.js'

export const collections = {
  projects: {
    title: 'Projects',
    table: 'portfolio_projects',
    fields: [
      { key: 'title', label: 'Project title', required: true },
      { key: 'description', label: 'Description', multiline: true },
      { key: 'image_url', label: 'Project image', upload: true },
      { key: 'technologies', label: 'Technologies', multiline: true, hint: 'Separate each technology with a comma.' },
      { key: 'project_url', label: 'Project URL', type: 'url' },
      { key: 'featured', label: 'Featured project', type: 'checkbox' },
      { key: 'sort_order', label: 'Display order', type: 'number' },
      { key: 'visible', label: 'Visible on portfolio', type: 'checkbox' },
    ],
  },
  skills: {
    title: 'Skills & tools',
    table: 'portfolio_skills',
    fields: [
      { key: 'name', label: 'Technology or skill', required: true },
      { key: 'category', label: 'Category', hint: 'For example: Development, DevOps, or Databases.' },
      { key: 'icon_url', label: 'Icon or badge URL', hint: 'Paste an image URL or Markdown image such as ![C](https://img.shields.io/badge/...). Shields.io badges display at full size.' },
      { key: 'sort_order', label: 'Display order', type: 'number' },
      { key: 'visible', label: 'Visible on portfolio', type: 'checkbox' },
    ],
  },
  experience: {
    title: 'Experience',
    table: 'portfolio_experience',
    fields: [
      { key: 'title', label: 'Experience title', required: true, hint: 'For example: DevOps & Cloud Engineering.' },
      { key: 'highlights', label: 'Highlights', multiline: true, hint: 'One highlight per line. Visitors see each line as a bullet.' },
      { key: 'sort_order', label: 'Display order', type: 'number' },
      { key: 'visible', label: 'Visible on portfolio', type: 'checkbox' },
    ],
  },
  education: {
    title: 'Education',
    table: 'portfolio_education',
    fields: [
      { key: 'period', label: 'Period' },
      { key: 'qualification', label: 'Qualification', required: true },
      { key: 'institution', label: 'Institution' },
      { key: 'description', label: 'Description', multiline: true },
      { key: 'sort_order', label: 'Display order', type: 'number' },
      { key: 'visible', label: 'Visible on portfolio', type: 'checkbox' },
    ],
  },
  socials: {
    title: 'Social links',
    table: 'portfolio_social_links',
    fields: [
      { key: 'platform', label: 'Platform', required: true },
      { key: 'label', label: 'Link label' },
      { key: 'url', label: 'URL', type: 'url', required: true },
      { key: 'sort_order', label: 'Display order', type: 'number' },
      { key: 'visible', label: 'Visible on portfolio', type: 'checkbox' },
    ],
  },
}

export const singleSections = {
  profile: {
    title: 'Profile',
    table: 'portfolio_profile',
    fields: [
      { key: 'full_name', label: 'Full name', required: true },
      { key: 'role', label: 'Professional title' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone / WhatsApp', hint: 'Use an international number with country code (for example, +880…). This number powers the public “Let’s talk” WhatsApp button.' },
      { key: 'location', label: 'Location' },
      { key: 'avatar_url', label: 'Profile image', upload: true },
      { key: 'about', label: 'About you', multiline: true, hint: 'GitHub-style Markdown works: use ## for a heading, **text** for bold, and * or - for bullet points.' },
      { key: 'availability', label: 'Availability status' },
      { key: 'resume_url', label: 'Résumé URL', type: 'url' },
    ],
  },
  site: {
    title: 'Site appearance',
    table: 'portfolio_site_settings',
    fields: [
      { key: 'site_title', label: 'Site title', required: true },
      { key: 'tagline', label: 'Tagline' },
      { key: 'hero_welcome_kicker', label: 'Hero welcome label', hint: 'Small line above the portfolio word, for example: Welcome to my.' },
      { key: 'hero_welcome_title', label: 'Hero welcome title', hint: 'Large word in the hero, for example: Portfolio.' },
      { key: 'hero_year', label: 'Hero year', hint: 'Leave blank to show the current year automatically.' },
      { key: 'hero_role', label: 'Hero role', hint: 'Role line under the welcome title, for example: Forward Deployed Engineer.' },
      { key: 'hero_title', label: 'Hero title' },
      { key: 'hero_subtitle', label: 'Hero subtitle' },
      { key: 'hero_summary', label: 'Hero summary', multiline: true },
      { key: 'hero_tags', label: 'Hero tags', hint: 'Separate each tag with a comma.' },
      { key: 'hero_meta', label: 'Hero location line', hint: 'Leave blank to show “Based in” plus the profile location.' },
      { key: 'hero_cta_label', label: 'Hero button label' },
      { key: 'about_heading', label: 'About section heading' },
      { key: 'skills_heading', label: 'Skills section heading' },
      { key: 'experience_heading', label: 'Experience section heading' },
      { key: 'education_heading', label: 'Education section heading' },
      { key: 'projects_heading', label: 'Projects section heading' },
      { key: 'accent_color', label: 'Accent color', type: 'color' },
    ],
  },
  feed: {
    title: 'Feed page',
    table: 'portfolio_feed_settings',
    fields: [
      { key: 'brand_subtitle', label: 'Header subtitle', required: true, hint: 'Small text under your name in the feed header (for example, Learning journal).' },
      { key: 'browse_label', label: 'Browse posts label', required: true },
      { key: 'intro_eyebrow', label: 'Intro eyebrow', required: true, hint: 'Small label above the feed headline.' },
      { key: 'intro_title', label: 'Intro title', required: true, hint: 'Main headline before the accent word.' },
      { key: 'intro_title_accent', label: 'Intro accent word', required: true, hint: 'Highlighted ending of the headline (for example, progress.).' },
      { key: 'intro_body', label: 'Intro supporting text', multiline: true, required: true },
      { key: 'sidebar_bio', label: 'Sidebar bio', multiline: true, required: true },
      { key: 'sidebar_note', label: 'Sidebar note', multiline: true, required: true, hint: 'Short note shown under the profile card on desktop.' },
      { key: 'post_footer', label: 'Post footer label', required: true, hint: 'Small text under each feed post.' },
    ],
  },
}

export const tabs = [
  ['overview', 'Overview'],
  ['inquiries', 'Inquiries'],
  ['profile', 'Profile'],
  ['site', 'Site appearance'],
  ['feed', 'Feed page'],
  ['projects', 'Projects'],
  ['skills', 'Skills & tools'],
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['socials', 'Social links'],
]

export const defaultFeedSettings = {
  id: 1,
  ...feedDefaults,
}

export function emptyForm(fields) {
  return Object.fromEntries(fields.map(({ key, type }) => [
    key,
    type === 'checkbox' ? key === 'visible' : type === 'number' ? 0 : '',
  ]))
}

export function toFormValues(row, fields) {
  const values = { ...emptyForm(fields), ...row }
  if (Array.isArray(values.technologies)) values.technologies = values.technologies.join(', ')
  return values
}

export function summarizeViews(rows) {
  const viewsByDay = new Map(rows.map((row) => [row.viewed_on, Number(row.page_views)]))
  const today = new Date()
  const todayKey = today.toISOString().slice(0, 10)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setUTCDate(date.getUTCDate() - (6 - index))
    const dateKey = date.toISOString().slice(0, 10)

    return {
      date: dateKey,
      label: new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(date),
      count: viewsByDay.get(dateKey) || 0,
    }
  })

  return {
    total: rows.reduce((total, row) => total + Number(row.page_views), 0),
    today: viewsByDay.get(todayKey) || 0,
    lastSevenDays: days.reduce((total, day) => total + day.count, 0),
    days,
  }
}
