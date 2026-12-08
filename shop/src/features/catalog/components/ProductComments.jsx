import { MessageCircle, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '../../../app/providers'
import { addProductComment, getProductComments, replyToProductComment } from '../api'

function formatCommentDate(value) {
  return new Intl.DateTimeFormat('en-BD', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export default function ProductComments({ productId }) {
  const { profile, user } = useAuth()
  const [comments, setComments] = useState([])
  const [authorName, setAuthorName] = useState('')
  const [commentBody, setCommentBody] = useState('')
  const [replyBodies, setReplyBodies] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingComment, setSavingComment] = useState(false)
  const [savingReplyId, setSavingReplyId] = useState('')
  const [error, setError] = useState('')
  const isAdmin = profile?.user_roles?.role_name === 'admin'
  const commentLabel = comments.length === 1 ? '1 comment' : `${comments.length} comments`

  const refreshComments = async () => {
    setError('')
    try {
      setComments(await getProductComments(productId))
    } catch (cause) {
      console.error('Could not load product comments.', cause)
      setError(cause.message || 'Comments could not be loaded.')
    }
  }

  useEffect(() => {
    let active = true
    getProductComments(productId)
      .then((data) => {
        if (active) setComments(data)
      })
      .catch((cause) => {
        console.error('Could not load product comments.', cause)
        if (active) setError(cause.message || 'Comments could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [productId])

  useEffect(() => {
    if (!authorName && profile?.full_name) {
      setAuthorName(profile.full_name)
    }
  }, [authorName, profile?.full_name])

  const submitComment = async (event) => {
    event.preventDefault()
    setSavingComment(true)
    setError('')
    try {
      await addProductComment(productId, authorName, commentBody)
      setCommentBody('')
      toast.success('Comment posted.')
      await refreshComments()
    } catch (cause) {
      console.error('Could not post product comment.', cause)
      setError(cause.message || 'Your comment could not be posted.')
    } finally {
      setSavingComment(false)
    }
  }

  const submitReply = async (event, commentId) => {
    event.preventDefault()
    setSavingReplyId(commentId)
    setError('')
    try {
      await replyToProductComment(commentId, replyBodies[commentId] ?? '')
      setReplyBodies((current) => ({ ...current, [commentId]: '' }))
      toast.success('Reply posted.')
      await refreshComments()
    } catch (cause) {
      console.error('Could not post admin reply to product comment.', cause)
      setError(cause.message || 'Your reply could not be posted.')
    } finally {
      setSavingReplyId('')
    }
  }

  return (
    <section className="product-comments" aria-labelledby="product-comments-heading">
      <header className="product-comments__heading">
        <div>
          <span className="eyebrow">From the community</span>
          <h2 id="product-comments-heading">What people are saying</h2>
        </div>
        <span className="product-comments__count">{loading ? '…' : commentLabel}</span>
      </header>

      <form className="product-comments__composer" onSubmit={submitComment}>
        <div className="product-comments__composer-top">
          <span className="product-comments__avatar" aria-hidden="true">
            {authorName.trim()
              ? getInitials(authorName)
              : user?.email
                ? getInitials(user.email)
                : 'ME'}
          </span>
          <div className="product-comments__composer-copy">
            <strong>Leave a note</strong>
            <p>Share fit, scent, wear, or anything that helps the next shopper.</p>
          </div>
        </div>

        <div className="product-comments__composer-fields">
          <label className="product-comments__field">
            <span>Your name</span>
            <input
              required
              maxLength={80}
              value={authorName}
              onChange={(event) => setAuthorName(event.target.value)}
              placeholder="How should we credit you?"
              autoComplete="name"
            />
          </label>
          <label className="product-comments__field product-comments__field--wide">
            <span>Your comment</span>
            <textarea
              required
              maxLength={2000}
              rows={4}
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
              placeholder="What did you like? Would you buy it again?"
            />
          </label>
        </div>

        <div className="product-comments__composer-actions">
          <span className="product-comments__hint">{commentBody.length}/2000</span>
          <button className="button button--dark product-comments__submit" type="submit" disabled={savingComment}>
            <MessageCircle size={16} />
            {savingComment ? 'Posting…' : 'Post comment'}
          </button>
        </div>
      </form>

      {error && <div className="notice notice--error" role="alert">{error}</div>}

      {loading ? (
        <div className="product-comments__empty" role="status">
          <MessageCircle size={22} aria-hidden="true" />
          <p>Loading comments…</p>
        </div>
      ) : comments.length ? (
        <div className="product-comments__list">
          {comments.map((comment) => (
            <article className="product-comment" key={comment.id}>
              <div className="product-comment__avatar" aria-hidden="true">
                {getInitials(comment.author_name)}
              </div>
              <div className="product-comment__content">
                <header className="product-comment__meta">
                  <strong>{comment.author_name}</strong>
                  <time dateTime={comment.created_at}>{formatCommentDate(comment.created_at)}</time>
                </header>
                <p className="product-comment__body">{comment.body}</p>

                {comment.replies.map((reply) => (
                  <div className="product-comment__reply" key={reply.id}>
                    <header className="product-comment__meta">
                      <strong>
                        Store Support
                        <span className="product-comment__badge">Official</span>
                      </strong>
                      <time dateTime={reply.created_at}>{formatCommentDate(reply.created_at)}</time>
                    </header>
                    <p className="product-comment__body">{reply.body}</p>
                  </div>
                ))}

                {isAdmin && (
                  <form className="product-comment__reply-form" onSubmit={(event) => submitReply(event, comment.id)}>
                    <label className="product-comments__field product-comments__field--wide">
                      <span>Reply publicly as Store Support</span>
                      <textarea
                        required
                        maxLength={2000}
                        rows={2}
                        value={replyBodies[comment.id] ?? ''}
                        onChange={(event) => setReplyBodies((current) => ({
                          ...current,
                          [comment.id]: event.target.value,
                        }))}
                        placeholder="Write a helpful reply…"
                      />
                    </label>
                    <button
                      className="button button--outline product-comments__reply-submit"
                      type="submit"
                      disabled={Boolean(savingReplyId)}
                    >
                      <Send size={14} />
                      {savingReplyId === comment.id ? 'Sending…' : 'Reply'}
                    </button>
                  </form>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="product-comments__empty">
          <MessageCircle size={22} aria-hidden="true" />
          <p>No comments yet.</p>
          <span>Be the first to share how this piece feels in real life.</span>
        </div>
      )}
    </section>
  )
}
