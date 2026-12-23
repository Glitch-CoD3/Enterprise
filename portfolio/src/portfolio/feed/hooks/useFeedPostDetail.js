import { useEffect, useState } from 'react'
import { requireSupabase, supabase, supabaseSetupMessage } from '../../../lib/supabase.js'
import { defaultFeedSettings } from '../feedUtils.js'

const feedFields = 'id,category,title,body,media_type,media_url,media_path,media_urls,media_paths,created_at'
const commentFields = 'id,post_id,user_id,author_name,body,created_at,parent_comment_id,is_admin_reply'

export default function useFeedPostDetail(postId) {
  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [profile, setProfile] = useState(null)
  const [feedSettings, setFeedSettings] = useState(defaultFeedSettings)
  const [session, setSession] = useState(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [commentError, setCommentError] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setPageError(supabaseSetupMessage)
      setLoading(false)
      setSessionReady(true)
      return undefined
    }

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setSessionReady(true)
      setAuthError('')
    })

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setSessionReady(true)
    }).catch(() => {
      if (active) setSessionReady(true)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!session) {
      setIsAdmin(false)
      return undefined
    }

    requireSupabase().from('portfolio_admins').select('user_id').eq('user_id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) throw error
        setIsAdmin(Boolean(data))
      })
      .catch(() => {
        if (active) setIsAdmin(false)
      })

    return () => { active = false }
  }, [session])

  useEffect(() => {
    let active = true

    async function loadPost() {
      if (!postId) {
        setPageError('Post not found.')
        setLoading(false)
        return
      }

      setLoading(true)
      setPageError('')
      try {
        const client = requireSupabase()
        const [postResult, profileResult, settingsResult] = await Promise.all([
          client.from('portfolio_feed_posts').select(feedFields).eq('id', postId).eq('visible', true).maybeSingle(),
          client.from('portfolio_profile').select('full_name,avatar_url').eq('id', 1).single(),
          client.from('portfolio_feed_settings').select('*').eq('id', 1).maybeSingle(),
        ])
        if (postResult.error) throw postResult.error
        if (profileResult.error) throw profileResult.error
        if (!postResult.data) {
          if (active) {
            setPost(null)
            setPageError('This post could not be found.')
          }
          return
        }

        if (active) {
          setPost(postResult.data)
          setProfile(profileResult.data)
          setFeedSettings({ ...defaultFeedSettings, ...(settingsResult.data || {}) })
        }

        try {
          const { data: commentRows, error: commentsQueryError } = await client
            .from('portfolio_feed_comments')
            .select(commentFields)
            .eq('post_id', postId)
            .order('created_at', { ascending: true })
          if (commentsQueryError) throw commentsQueryError
          if (active) {
            setComments(commentRows || [])
            setCommentError('')
          }
        } catch (error) {
          if (active) setCommentError(error.message || 'Could not load comments.')
        }
      } catch (error) {
        if (active) setPageError(error.message || 'Could not load this post.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPost()
    return () => { active = false }
  }, [postId])

  async function signIn(email, password) {
    setAuthBusy(true)
    setAuthError('')
    setAuthNotice('')
    try {
      const { error } = await requireSupabase().auth.signInWithPassword({ email, password })
      if (error) throw error
      setAuthNotice('You are signed in and can now comment.')
    } catch (error) {
      setAuthError(error.message || 'Could not sign in.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function signUp({ displayName, email, password }) {
    setAuthBusy(true)
    setAuthError('')
    setAuthNotice('')
    try {
      const { error } = await requireSupabase().auth.signUp({
        email,
        password,
        options: { data: { full_name: displayName.trim() } },
      })
      if (error) throw error
      setAuthNotice('Account created. You can comment once your session is ready.')
    } catch (error) {
      setAuthError(error.message || 'Could not create your account.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function signOut() {
    setAuthBusy(true)
    setAuthError('')
    try {
      const { error } = await requireSupabase().auth.signOut()
      if (error) throw error
    } catch (error) {
      setAuthError(error.message || 'Could not sign out.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function addComment(targetPostId, body) {
    if (!session) throw new Error('Sign in to comment.')
    if (!body.trim() || body.trim().length > 400) throw new Error('Comments must be between 1 and 400 characters.')
    setCommentBusy(true)
    try {
      const client = requireSupabase()
      const { data: commentId, error: createError } = await client.rpc('create_portfolio_feed_comment', {
        p_post_id: targetPostId,
        p_body: body,
      })
      if (createError) throw createError
      const { data, error } = await client.from('portfolio_feed_comments')
        .select(commentFields)
        .eq('id', commentId)
        .single()
      if (error) throw error
      setComments((previous) => [...previous, data])
    } finally {
      setCommentBusy(false)
    }
  }

  async function replyToComment(targetPostId, parentCommentId, body) {
    if (!session) throw new Error('Sign in to reply.')
    if (!body.trim() || body.trim().length > 400) throw new Error('Replies must be between 1 and 400 characters.')
    setCommentBusy(true)
    try {
      const client = requireSupabase()
      const { data: replyId, error: createError } = await client.rpc('reply_to_portfolio_feed_comment', {
        p_comment_id: parentCommentId,
        p_body: body,
      })
      if (createError) throw createError
      const { data, error } = await client.from('portfolio_feed_comments')
        .select(commentFields)
        .eq('id', replyId)
        .single()
      if (error) throw error
      setComments((previous) => [...previous, data])
    } finally {
      setCommentBusy(false)
    }
  }

  async function deleteComment(comment) {
    setCommentBusy(true)
    try {
      const { error } = await requireSupabase().from('portfolio_feed_comments').delete().eq('id', comment.id)
      if (error) throw error
      setComments((previous) => previous.filter((item) => item.id !== comment.id && item.parent_comment_id !== comment.id))
    } finally {
      setCommentBusy(false)
    }
  }

  async function deletePost(targetPost) {
    if (!isAdmin) throw new Error('Only admins can delete posts.')
    setBusy(true)
    try {
      const { error } = await requireSupabase().from('portfolio_feed_posts').delete().eq('id', targetPost.id)
      if (error) throw error
      setPost(null)
      return true
    } finally {
      setBusy(false)
    }
  }

  return {
    post,
    comments,
    profile,
    feedSettings,
    session,
    sessionReady,
    isAdmin,
    loading,
    pageError,
    commentError,
    commentBusy,
    authBusy,
    authError,
    authNotice,
    busy,
    signIn,
    signUp,
    signOut,
    addComment,
    replyToComment,
    deleteComment,
    deletePost,
  }
}
