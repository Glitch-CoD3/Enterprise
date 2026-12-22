import { useEffect, useState } from 'react'
import {
  fetchAdminInquiries,
  requireSupabase,
  supabase,
  supabaseSetupMessage,
} from '../lib/supabase.js'
import { defaultFeedSettings } from './config.js'

export default function useAdminWorkspace() {
  const [session, setSession] = useState(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [authError, setAuthError] = useState('')
  const [content, setContent] = useState(null)
  const [accessState, setAccessState] = useState('checking')
  const [accessError, setAccessError] = useState('')
  const [analyticsError, setAnalyticsError] = useState('')
  const [inquiryError, setInquiryError] = useState('')
  const [feedError, setFeedError] = useState('')
  const [experienceError, setExperienceError] = useState('')
  const [notice, setNotice] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setSessionReady(true)
      setAccessState('signedOut')
      setAuthError(supabaseSetupMessage)
      return undefined
    }

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      // Token refresh on tab focus must not remount the admin workspace.
      setSession((previous) => {
        const previousId = previous?.user?.id || null
        const nextId = nextSession?.user?.id || null
        if (
          (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION')
          && previousId
          && previousId === nextId
        ) {
          return previous
        }
        return nextSession
      })
      setSessionReady(true)
      if (event !== 'TOKEN_REFRESHED') setAuthError('')
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setAuthError(error.message)
      setSession((previous) => {
        const previousId = previous?.user?.id || null
        const nextId = data.session?.user?.id || null
        if (previousId && previousId === nextId) return previous
        return data.session
      })
      setSessionReady(true)
    }).catch((sessionError) => {
      if (active) {
        setAuthError(sessionError.message || 'Could not restore your sign-in session.')
        setSessionReady(true)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id || null

  useEffect(() => {
    if (!userId) {
      setAccessState('signedOut')
      setContent(null)
      return undefined
    }

    let active = true
    setAccessState((current) => (current === 'admin' ? current : 'checking'))
    setAccessError('')
    setAnalyticsError('')
    setInquiryError('')
    setFeedError('')
    setExperienceError('')

    async function loadAdminContent() {
      try {
        const client = requireSupabase()
        const { data: membership, error: membershipError } = await client
          .from('portfolio_admins').select('user_id').eq('user_id', userId).maybeSingle()
        if (membershipError) throw membershipError
        if (!membership) {
          if (active) setAccessState('denied')
          return
        }

        const [profile, settings, projects, skills, experience, education, socials, analytics, feedSettings] = await Promise.all([
          client.from('portfolio_profile').select('*').eq('id', 1).single(),
          client.from('portfolio_site_settings').select('*').eq('id', 1).single(),
          client.from('portfolio_projects').select('*').order('sort_order'),
          client.from('portfolio_skills').select('*').order('sort_order'),
          client.from('portfolio_experience').select('*').order('sort_order'),
          client.from('portfolio_education').select('*').order('sort_order'),
          client.from('portfolio_social_links').select('*').order('sort_order'),
          client.from('portfolio_analytics_daily').select('viewed_on,page_views').order('viewed_on'),
          client.from('portfolio_feed_settings').select('*').eq('id', 1).maybeSingle(),
        ])
        const failedQuery = [profile, settings, projects, skills, education, socials].find((result) => result.error)
        if (failedQuery) throw failedQuery.error

        let inbox = { inquiries: [], messages: [] }
        let inboxError = ''
        try {
          inbox = await fetchAdminInquiries()
        } catch (loadInboxError) {
          inboxError = loadInboxError.message || 'Could not load visitor questions.'
        }

        const feedMissing = Boolean(feedSettings.error)
        const feedData = feedMissing
          ? { ...defaultFeedSettings }
          : { ...defaultFeedSettings, ...(feedSettings.data || {}) }
        const experienceMissing = Boolean(experience.error)

        if (active) {
          setContent({
            profile: profile.data,
            site: settings.data,
            feed: feedData,
            projects: projects.data,
            skills: skills.data,
            experience: experienceMissing ? [] : experience.data,
            education: education.data,
            socials: socials.data,
            analytics: analytics.data || [],
            ...inbox,
          })
          setAnalyticsError(analytics.error?.message || '')
          setInquiryError(inboxError)
          setFeedError(feedMissing
            ? `Apply portfolio/supabase/migrations/20261208030000_portfolio_feed_settings.sql in Supabase to enable feed page settings. ${feedSettings.error.message || ''}`
            : '')
          setExperienceError(experienceMissing
            ? `Apply portfolio/supabase/migrations/20261223013000_portfolio_experience.sql in Supabase to enable experience editing. ${experience.error.message || ''}`
            : '')
          setAccessState('admin')
        }
      } catch (loadError) {
        if (active) {
          setAccessError(loadError.message || 'Could not load admin content.')
          setAccessState('error')
        }
      }
    }

    loadAdminContent()
    return () => { active = false }
  }, [userId])

  async function signOut() {
    setSigningOut(true)
    setAuthError('')
    try {
      const { error } = await requireSupabase().auth.signOut()
      if (error) throw error
      setSession(null)
      setContent(null)
    } catch (signOutError) {
      setAuthError(signOutError.message || 'Could not sign out.')
    } finally {
      setSigningOut(false)
    }
  }

  async function refreshInquiries() {
    try {
      const inbox = await fetchAdminInquiries()
      setContent((previous) => previous ? { ...previous, ...inbox } : previous)
      setInquiryError('')
    } catch (loadError) {
      setInquiryError(loadError.message || 'Could not load visitor questions.')
    }
  }

  return {
    session,
    sessionReady,
    authError,
    setAuthError,
    content,
    setContent,
    accessState,
    accessError,
    analyticsError,
    inquiryError,
    feedError,
    experienceError,
    notice,
    setNotice,
    signingOut,
    signOut,
    refreshInquiries,
  }
}
