import { useEffect, useMemo, useState } from 'react'
import { requireSupabase, supabase, supabaseSetupMessage } from '../../../lib/supabase.js'
import {
  allowedImageTypes,
  allowedVideoTypes,
  defaultFeedSettings,
  MAX_IMAGE_SIZE,
  MAX_VIDEO_SIZE,
  safeHttpUrl,
} from '../feedUtils.js'

const feedFields = 'id,category,title,body,media_type,media_url,media_path,media_urls,media_paths,created_at'

function validateFiles(files, mediaType) {
  const allowedTypes = mediaType === 'video' ? allowedVideoTypes : allowedImageTypes
  const maxSize = mediaType === 'video' ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE
  const label = mediaType === 'video' ? 'video' : 'image'
  for (const file of files) {
    if (!allowedTypes.includes(file.type)) {
      throw new Error(mediaType === 'video' ? 'Choose an MP4, WebM, or MOV video.' : 'Choose JPEG, PNG, WebP, or GIF images.')
    }
    if (file.size > maxSize) throw new Error(mediaType === 'video' ? 'Videos must be 50 MB or smaller.' : 'Images must be 10 MB or smaller.')
  }
  if (!files.length) throw new Error(`Choose a ${label} to upload.`)
}

async function uploadFiles(client, userId, files, uploadedPaths) {
  const uploaded = []
  for (const [index, file] of files.entries()) {
    const safeName = file.name.replace(/[^\w.-]+/g, '-')
    const path = `${userId}/feed/${Date.now()}-${index}-${safeName}`
    const { error } = await client.storage.from('portfolio-media').upload(path, file, { contentType: file.type })
    if (error) throw error
    uploadedPaths.push(path)
    uploaded.push({ path, url: client.storage.from('portfolio-media').getPublicUrl(path).data.publicUrl })
  }
  return uploaded
}

function getImageUrls(post) {
  if (post.media_type !== 'image') return []
  return post.media_urls?.length ? post.media_urls : (post.media_url ? [post.media_url] : [])
}

function getImagePaths(post, imageCount) {
  const paths = [...new Set((post.media_paths || []).filter(Boolean))]
  if (!paths.length) return Array.from({ length: imageCount }, (_, index) => index === 0 ? post.media_path || null : null)
  return [...Array(Math.max(0, imageCount - paths.length)).fill(null), ...paths].slice(0, imageCount)
}

export default function usePortfolioFeed() {
  const [posts, setPosts] = useState([])
  const [profile, setProfile] = useState(null)
  const [feedSettings, setFeedSettings] = useState(defaultFeedSettings)
  const [filter, setFilter] = useState('all')
  const [session, setSession] = useState(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminError, setAdminError] = useState('')
  const [pageError, setPageError] = useState('')
  const [commentError, setCommentError] = useState('')
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentBusy, setCommentBusy] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [category, setCategory] = useState('learning')
  const [mediaType, setMediaType] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [mediaFiles, setMediaFiles] = useState([])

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

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setAdminError(error.message)
      setSession(data.session)
      setSessionReady(true)
    }).catch((error) => {
      if (active) {
        setAdminError(error.message || 'Could not restore your sign-in session.')
        setSessionReady(true)
      }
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
      setAdminError('')
      return undefined
    }

    requireSupabase().from('portfolio_admins').select('user_id').eq('user_id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) throw error
        setIsAdmin(Boolean(data))
        setAdminError('')
      })
      .catch((error) => {
        if (active) {
          setIsAdmin(false)
          setAdminError(error.message || 'Could not verify portfolio administrator access.')
        }
      })

    return () => { active = false }
  }, [session])

  useEffect(() => {
    let active = true

    async function loadFeed() {
      setLoading(true)
      setPageError('')
      try {
        const client = requireSupabase()
        const [feedResult, profileResult, settingsResult] = await Promise.all([
          client.from('portfolio_feed_posts').select(feedFields).eq('visible', true).order('created_at', { ascending: false }),
          client.from('portfolio_profile').select('full_name,avatar_url').eq('id', 1).single(),
          client.from('portfolio_feed_settings').select('*').eq('id', 1).maybeSingle(),
        ])
        if (feedResult.error) throw feedResult.error
        if (profileResult.error) throw profileResult.error
        if (active) {
          const feedPosts = feedResult.data || []
          setPosts(feedPosts)
          setProfile(profileResult.data)
          setFeedSettings({ ...defaultFeedSettings, ...(settingsResult.data || {}) })
          if (feedPosts.length) {
            try {
              const { data: comments, error: commentsQueryError } = await client
                .from('portfolio_feed_comments')
                .select('id,post_id,user_id,author_name,body,created_at,parent_comment_id,is_admin_reply')
                .in('post_id', feedPosts.map(({ id }) => id))
                .order('created_at', { ascending: true })
              if (commentsQueryError) throw commentsQueryError
              const groupedComments = (comments || []).reduce((groups, comment) => {
                groups[comment.post_id] = [...(groups[comment.post_id] || []), comment]
                return groups
              }, {})
              if (active) {
                setCommentsByPost(groupedComments)
                setCommentError('')
              }
            } catch (error) {
              if (active) setCommentError(error.message || 'Could not load post comments.')
            }
          } else {
            setCommentsByPost({})
            setCommentError('')
          }
        }
      } catch (error) {
        if (active) setPageError(error.message || 'Could not load the feed.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadFeed()
    return () => { active = false }
  }, [])

  const filteredPosts = useMemo(
    () => filter === 'all' ? posts : posts.filter((post) => post.category === filter),
    [posts, filter],
  )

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
      const { data, error } = await requireSupabase().auth.signUp({
        email,
        password,
        options: { data: { full_name: displayName.trim() } },
      })
      if (error) throw error
      setAuthNotice(data.session
        ? 'Your account is ready. You can now comment.'
        : 'Account created. Check your email to confirm it, then sign in.')
    } catch (error) {
      setAuthError(error.message || 'Could not create your account.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function signOut() {
    setAuthBusy(true)
    setAuthError('')
    setAuthNotice('')
    try {
      const { error } = await requireSupabase().auth.signOut()
      if (error) throw error
      setAuthNotice('You are signed out.')
    } catch (error) {
      setAuthError(error.message || 'Could not sign out.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function addComment(postId, bodyText) {
    if (!session) throw new Error('Sign in to comment.')
    if (!bodyText.trim() || bodyText.trim().length > 400) throw new Error('Comments must be between 1 and 400 characters.')
    setCommentBusy(true)
    try {
      const client = requireSupabase()
      const { data: commentId, error: createError } = await client.rpc('create_portfolio_feed_comment', {
        p_post_id: postId,
        p_body: bodyText,
      })
      if (createError) throw createError
      const { data: comment, error: fetchError } = await client.from('portfolio_feed_comments')
        .select('id,post_id,user_id,author_name,body,created_at,parent_comment_id,is_admin_reply')
        .eq('id', commentId)
        .single()
      if (fetchError) throw fetchError
      setCommentsByPost((previous) => ({
        ...previous,
        [postId]: [...(previous[postId] || []), comment],
      }))
    } finally {
      setCommentBusy(false)
    }
  }

  async function replyToComment(postId, commentId, bodyText) {
    if (!session) throw new Error('Sign in to reply.')
    if (!bodyText.trim() || bodyText.trim().length > 400) throw new Error('Replies must be between 1 and 400 characters.')
    setCommentBusy(true)
    try {
      const client = requireSupabase()
      const { data: replyId, error: createError } = await client.rpc('reply_to_portfolio_feed_comment', {
        p_comment_id: commentId,
        p_body: bodyText,
      })
      if (createError) throw createError
      const { data: reply, error: fetchError } = await client.from('portfolio_feed_comments')
        .select('id,post_id,user_id,author_name,body,created_at,parent_comment_id,is_admin_reply')
        .eq('id', replyId)
        .single()
      if (fetchError) throw fetchError
      setCommentsByPost((previous) => ({
        ...previous,
        [postId]: [...(previous[postId] || []), reply],
      }))
    } finally {
      setCommentBusy(false)
    }
  }

  async function deleteComment(comment) {
    if (!session) throw new Error('Sign in to remove comments.')
    if (!isAdmin && session.user.id !== comment.user_id) {
      throw new Error('You can only remove your own comments.')
    }
    if (!window.confirm('Delete this comment? This cannot be undone.')) return
    setCommentBusy(true)
    try {
      const { error } = await requireSupabase().from('portfolio_feed_comments').delete().eq('id', comment.id)
      if (error) throw error
      setCommentsByPost((previous) => ({
        ...previous,
        [comment.post_id]: (previous[comment.post_id] || []).filter((item) => {
          let parentId = item.parent_comment_id
          while (parentId) {
            if (parentId === comment.id) return false
            parentId = (previous[comment.post_id] || []).find(({ id }) => id === parentId)?.parent_comment_id
          }
          return item.id !== comment.id
        }),
      }))
    } finally {
      setCommentBusy(false)
    }
  }

  function resetAttachment() {
    setMediaFiles([])
    setMediaUrl('')
    setFormError('')
  }

  function changeCategory(value) {
    setCategory(value)
    setMediaType(value === 'clip' ? 'video' : '')
    resetAttachment()
  }

  function changeMediaType(value) {
    setMediaType(value)
    resetAttachment()
  }

  function selectMediaFiles(files) {
    setMediaFiles(files || [])
    setMediaUrl('')
    setFormError('')
  }

  async function publishPost(event) {
    event.preventDefault()
    if (!isAdmin) {
      setFormError('Sign in with a portfolio administrator account to publish.')
      return false
    }

    setBusy(true)
    setFormError('')
    setNotice('')
    const uploadedPaths = []
    let client
    try {
      client = requireSupabase()
      let finalMediaType = mediaType || null
      let finalMediaUrl = ''
      let finalMediaPath = null
      let finalMediaUrls = []
      let finalMediaPaths = []

      if (mediaFiles.length) {
        const maxFiles = mediaType === 'video' ? 1 : 4
        if (mediaFiles.length > maxFiles) throw new Error(`Choose no more than ${maxFiles} ${mediaType === 'video' ? 'video' : 'images'}.`)
        validateFiles(mediaFiles, mediaType)
        const uploaded = await uploadFiles(client, session.user.id, mediaFiles, uploadedPaths)
        if (mediaType === 'image') {
          finalMediaUrls = uploaded.map((media) => media.url)
          finalMediaPaths = uploaded.map((media) => media.path)
          finalMediaUrl = finalMediaUrls[0]
          finalMediaPath = finalMediaPaths[0]
        } else {
          finalMediaUrl = uploaded[0].url
          finalMediaPath = uploaded[0].path
        }
      } else if (mediaType && mediaUrl.trim()) {
        finalMediaUrl = safeHttpUrl(mediaUrl)
        if (!finalMediaUrl) throw new Error(`Enter a valid http or https ${mediaType} URL, or choose a file to upload.`)
        if (mediaType === 'image') finalMediaUrls = [finalMediaUrl]
      } else if (mediaType) {
        finalMediaType = null
      }

      const { data, error } = await client.from('portfolio_feed_posts').insert({
        category,
        title: title.trim(),
        body: body.trim(),
        media_type: finalMediaType,
        media_url: finalMediaUrl,
        media_path: finalMediaPath,
        media_urls: finalMediaUrls,
        media_paths: finalMediaPaths,
      }).select(feedFields).single()
      if (error) throw error
      setPosts((previous) => [data, ...previous])
      setTitle('')
      setBody('')
      setMediaUrl('')
      setMediaFiles([])
      setNotice('Your post is live.')
      return true
    } catch (error) {
      if (uploadedPaths.length && client) {
        const { error: cleanupError } = await client.storage.from('portfolio-media').remove(uploadedPaths)
        if (cleanupError) {
          setFormError(`${error.message || 'Could not publish your post.'} Uploaded media cleanup failed: ${cleanupError.message}`)
          return false
        }
      }
      setFormError(error.message || 'Could not publish your post.')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function updatePost(post, changes, addedImages, removedImageIndexes) {
    if (!isAdmin) throw new Error('Sign in with a portfolio administrator account to edit posts.')
    const updates = {}
    if (changes.title.trim() !== post.title) updates.title = changes.title.trim()
    if (changes.body.trim() !== post.body) updates.body = changes.body.trim()
    if (changes.category !== post.category) updates.category = changes.category
    if (addedImages.length && post.media_type === 'video') {
      throw new Error('Remove the video before adding images to this post.')
    }

    if (addedImages.length || removedImageIndexes.length) {
      const currentUrls = getImageUrls(post)
      const currentPaths = getImagePaths(post, currentUrls.length)
      const removedIndexes = new Set(removedImageIndexes.filter((index) => Number.isInteger(index) && index >= 0 && index < currentUrls.length))
      const remainingUrls = currentUrls.filter((_, index) => !removedIndexes.has(index))
      const remainingPaths = currentPaths.filter((_, index) => !removedIndexes.has(index))
      const removedPaths = currentPaths.filter((path, index) => removedIndexes.has(index) && path)
      if (remainingUrls.length + addedImages.length > 4) {
        throw new Error(`This post can have up to 4 images. It will have ${remainingUrls.length} after removals.`)
      }
      if (addedImages.length) validateFiles(addedImages, 'image')
      setBusy(true)
      setNotice('')
      const uploadedPaths = []
      let client
      let updatedPost
      try {
        client = requireSupabase()
        const uploaded = addedImages.length
          ? await uploadFiles(client, session.user.id, addedImages, uploadedPaths)
          : []
        const mediaUrls = [...remainingUrls, ...uploaded.map((media) => media.url)]
        const mediaPaths = [...remainingPaths.filter(Boolean), ...uploaded.map((media) => media.path)]
        Object.assign(updates, {
          media_type: mediaUrls.length ? 'image' : null,
          media_url: mediaUrls[0] || '',
          media_path: mediaPaths[0] || null,
          media_urls: mediaUrls,
          media_paths: mediaPaths,
        })

        const { data, error } = await client.from('portfolio_feed_posts').update(updates).eq('id', post.id).select(feedFields).single()
        if (error) throw error
        updatedPost = data
      } catch (error) {
        if (uploadedPaths.length && client) {
          try {
            const { error: cleanupError } = await client.storage.from('portfolio-media').remove(uploadedPaths)
            if (cleanupError) throw cleanupError
          } catch (cleanupError) {
            throw new Error(`${error.message || 'Could not update the post.'} Uploaded media cleanup failed: ${cleanupError.message}`)
          }
        }
        throw error
      } finally {
        setBusy(false)
      }
      setPosts((previous) => previous.map((item) => item.id === post.id ? updatedPost : item))
      setNotice('Post updated.')
      const pathsToRemove = [...new Set(removedPaths)]
      if (pathsToRemove.length) {
        try {
          const { error: cleanupError } = await client.storage.from('portfolio-media').remove(pathsToRemove)
          if (cleanupError) setNotice(`Post updated, but removed photo files could not be deleted: ${cleanupError.message}`)
        } catch (cleanupError) {
          setNotice(`Post updated, but removed photo files could not be deleted: ${cleanupError.message || 'Unknown storage error.'}`)
        }
      }
      return
    }

    if (!Object.keys(updates).length) {
      setNotice('No changes to save.')
      return
    }

    setBusy(true)
    setNotice('')
    try {
      const { data, error } = await requireSupabase().from('portfolio_feed_posts').update(updates).eq('id', post.id).select(feedFields).single()
      if (error) throw error
      setPosts((previous) => previous.map((item) => item.id === post.id ? data : item))
      setNotice('Post updated.')
    } finally {
      setBusy(false)
    }
  }

  async function deletePost(post) {
    if (!window.confirm(`Delete "${post.title}" and its uploaded media? This cannot be undone.`)) return
    setFormError('')
    setNotice('')
    setBusy(true)
    try {
      const client = requireSupabase()
      const { error } = await client.from('portfolio_feed_posts').delete().eq('id', post.id)
      if (error) throw error
      setPosts((previous) => previous.filter(({ id }) => id !== post.id))
      const paths = [...new Set([...(post.media_paths || []), post.media_path].filter(Boolean))]
      if (paths.length) {
        const { error: cleanupError } = await client.storage.from('portfolio-media').remove(paths)
        setNotice(cleanupError
          ? `Post deleted, but its uploaded media could not be removed: ${cleanupError.message}`
          : 'Post deleted.')
      } else {
        setNotice('Post deleted.')
      }
    } catch (error) {
      setFormError(error.message || 'Could not delete the post.')
    } finally {
      setBusy(false)
    }
  }

  return {
    posts,
    profile,
    feedSettings,
    filter,
    setFilter,
    session,
    sessionReady,
    isAdmin,
    adminError,
    pageError,
    commentError,
    commentsByPost,
    commentBusy,
    authBusy,
    authError,
    authNotice,
    formError,
    setFormError,
    notice,
    loading,
    busy,
    category,
    mediaType,
    title,
    setTitle,
    body,
    setBody,
    mediaUrl,
    setMediaUrl,
    mediaFiles,
    signIn,
    signUp,
    signOut,
    addComment,
    replyToComment,
    deleteComment,
    filteredPosts,
    changeCategory,
    changeMediaType,
    selectMediaFiles,
    publishPost,
    updatePost,
    deletePost,
  }
}
