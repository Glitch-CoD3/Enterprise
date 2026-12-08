import { useState } from 'react'
import { formatDate } from '../feedUtils.js'

export default function FeedComments({
  postId,
  comments,
  session,
  isAdmin,
  busy,
  onAddComment,
  onReply,
  onDeleteComment,
}) {
  const [body, setBody] = useState('')
  const [replyBody, setReplyBody] = useState('')
  const [replyTo, setReplyTo] = useState('')
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      await onAddComment(postId, body)
      setBody('')
    } catch (submitError) {
      setError(submitError.message || 'Could not post your comment.')
    }
  }

  async function submitReply(event, comment) {
    event.preventDefault()
    setError('')
    try {
      await onReply(postId, comment.id, replyBody)
      setReplyBody('')
      setReplyTo('')
    } catch (replyError) {
      setError(replyError.message || 'Could not post your reply.')
    }
  }

  async function remove(comment) {
    setError('')
    try {
      await onDeleteComment(comment)
    } catch (deleteError) {
      setError(deleteError.message || 'Could not remove the comment.')
    }
  }

  function renderComment(comment, depth = 0) {
    const canDelete = isAdmin || session?.user?.id === comment.user_id
    const replies = comments.filter((item) => item.parent_comment_id === comment.id)

    return (
      <div className="grid gap-2" key={comment.id} style={depth ? { marginLeft: `${Math.min(depth, 4) * 12}px` } : undefined}>
        <article className="rounded-[9px] bg-[#111613] px-3 py-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <strong className="text-[10px] text-[#edf2ed]">{comment.author_name}</strong>
            {comment.is_admin_reply && <span className="rounded bg-[#202a41] px-1.5 py-0.5 text-[8px] font-bold text-[#9ab2ff]">ADMIN</span>}
            <time className="text-[9px] text-[#859188]" dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
            {session && (
              <button
                className="ml-auto text-[9px] text-[#9ab2ff] hover:text-white disabled:opacity-50"
                type="button"
                onClick={() => {
                  setReplyTo((current) => current === comment.id ? '' : comment.id)
                  setReplyBody('')
                  setError('')
                }}
                disabled={busy}
              >
                {replyTo === comment.id ? 'Cancel reply' : 'Reply'}
              </button>
            )}
            {canDelete && (
              <button className="text-[9px] text-[#e7a39a] hover:text-white disabled:opacity-50" type="button" onClick={() => remove(comment)} disabled={busy}>
                {isAdmin && comment.user_id !== session?.user?.id ? 'Remove' : 'Delete'}
              </button>
            )}
          </div>
          <p className="mb-0 mt-1 break-words whitespace-pre-wrap text-[11px] leading-[1.65] text-[#c0cbc1]">{comment.body}</p>
        </article>
        {replyTo === comment.id && (
          <form className="ml-2 grid gap-2" onSubmit={(event) => submitReply(event, comment)}>
            <label className="sr-only" htmlFor={`reply-${comment.id}`}>Write a reply</label>
            <textarea
              className="min-h-[55px] w-full resize-y rounded-lg border border-[#344139] bg-[#111613] px-[11px] py-2.5 text-[11px] leading-[1.6] text-[#edf2ed] outline-none placeholder:text-[#748178] focus:border-[#9ab2ff]"
              id={`reply-${comment.id}`}
              value={replyBody}
              onChange={(event) => setReplyBody(event.target.value)}
              placeholder="Write a reply…"
              maxLength={2000}
              required
            />
            <button className="min-h-[29px] justify-self-end rounded-[7px] border border-[#3158c8] bg-[#3158c8] px-3 text-[10px] font-bold text-white disabled:cursor-wait disabled:opacity-65" type="submit" disabled={busy || !replyBody.trim()}>{busy ? 'Replying…' : 'Reply'}</button>
          </form>
        )}
        {replies.length > 0 && <div className="grid gap-2 border-l border-[#344139] pl-2">{replies.map((reply) => renderComment(reply, depth + 1))}</div>}
      </div>
    )
  }

  const topLevelComments = comments.filter((comment) => !comment.parent_comment_id)

  return (
    <section className="mt-4 border-t border-[#2b3730] pt-3" aria-label="Comments">
      <h4 className="mb-3 text-[11px] font-bold text-[#c0cbc1]">Comments <span className="ml-1 font-normal text-[#859188]">{comments.length}</span></h4>
      {topLevelComments.length > 0 && <div className="mb-3 grid gap-2.5">{topLevelComments.map((comment) => renderComment(comment))}</div>}
      {session ? (
        <form className="grid gap-2" onSubmit={submit}>
          <label className="sr-only" htmlFor={`comment-${postId}`}>Write a comment</label>
          <textarea
            className="min-h-[65px] w-full resize-y rounded-lg border border-[#344139] bg-[#111613] px-[11px] py-2.5 text-[11px] leading-[1.6] text-[#edf2ed] outline-none placeholder:text-[#748178] focus:border-[#9ab2ff]"
            id={`comment-${postId}`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write a comment…"
            maxLength={2000}
            required
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] text-[#859188]">Be respectful. Admins may remove abusive comments.</span>
            <button className="min-h-[31px] rounded-[7px] border border-[#3158c8] bg-[#3158c8] px-3 text-[10px] font-bold text-white disabled:cursor-wait disabled:opacity-65" type="submit" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Comment'}</button>
          </div>
        </form>
      ) : <p className="m-0 text-[10px] text-[#859188]">Sign in above to join the conversation.</p>}
      {error && <p className="mt-2 rounded-md border border-[#603c36] bg-[#2a1e1b] px-2.5 py-2 text-[10px] leading-relaxed text-[#f0aaa1]" role="alert">{error}</p>}
    </section>
  )
}
