import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { feedPostPath } from '../../../lib/sitePath.js'
import { categoryLabels, getVideoEmbed, safeHttpUrl, formatDate } from '../feedUtils.js'
import FeedAvatar from './FeedAvatar.jsx'
import FeedCommentIcon from './FeedCommentIcon.jsx'
import FeedComments from './FeedComments.jsx'
import FeedImageCarousel from './FeedImageCarousel.jsx'

const categoryStyles = {
  learning: 'bg-[#202a41] text-[#c3cee6]',
  article: 'bg-[#252b3b] text-[#b8c5ff]',
  clip: 'bg-[#302b22] text-[#d9c293]',
  photo: 'bg-[#2c2534] text-[#c5b4df]',
}

const editControl = 'w-full rounded-lg border border-[#344139] bg-[#111613] px-[11px] py-2.5 text-[11px] text-[#edf2ed] outline-none placeholder:text-[#748178] focus:border-[#9ab2ff] focus:ring-[3px] focus:ring-[#9ab2ff]/[.12]'

export default function FeedPost({
  post,
  name,
  avatarUrl,
  isAdmin,
  busy,
  session,
  comments,
  commentBusy,
  detail = false,
  postFooter = 'Shared from the learning journal',
  onUpdate,
  onDelete,
  onAddComment,
  onReply,
  onDeleteComment,
}) {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(post.title)
  const [body, setBody] = useState(post.body)
  const [category, setCategory] = useState(post.category)
  const [addedImages, setAddedImages] = useState([])
  const [removedImageIndexes, setRemovedImageIndexes] = useState([])
  const [editError, setEditError] = useState('')
  const [viewerIndex, setViewerIndex] = useState(null)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerClosing, setViewerClosing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [isRevealed, setIsRevealed] = useState(false)
  const articleRef = useRef(null)
  const commentsRef = useRef(null)
  const deleteDialogRef = useRef(null)
  const imageUrls = post.media_type === 'image'
    ? (post.media_urls?.length ? post.media_urls : [post.media_url]).map(safeHttpUrl).filter(Boolean)
    : []
  const mediaUrl = post.media_type === 'video' ? safeHttpUrl(post.media_url) : ''
  const video = mediaUrl ? getVideoEmbed(mediaUrl) : null
  const canExpand = post.body.length > 240
  function openDetail() {
    if (detail || editing) return
    window.location.href = feedPostPath(post.id)
  }

  function openComments(event) {
    event.stopPropagation()
    window.location.href = `${feedPostPath(post.id)}#comments`
  }

  function requestDelete(event) {
    event.stopPropagation()
    setConfirmingDelete(true)
  }

  function cancelDelete(event) {
    event?.stopPropagation()
    if (busy) return
    setConfirmingDelete(false)
  }

  async function confirmDelete(event) {
    event.stopPropagation()
    await onDelete?.(post)
  }

  function openViewer(index) {
    setViewerClosing(false)
    setViewerIndex(index)
    setViewerOpen(true)
  }

  function closeViewer() {
    if (viewerClosing || viewerIndex === null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setViewerOpen(false)
      setViewerIndex(null)
      setViewerClosing(false)
      return
    }
    setViewerClosing(true)
  }

  useEffect(() => {
    if (detail) return undefined
    const node = articleRef.current
    if (!node) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsRevealed(true)
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          setIsRevealed(true)
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.1 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [detail, post.id])

  useEffect(() => {
    if (!detail || window.location.hash !== '#comments') return
    commentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    commentsRef.current?.querySelector('textarea')?.focus()
  }, [detail, post.id])

  useEffect(() => {
    if (!viewerOpen || viewerIndex === null) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') closeViewer()
      if (viewerClosing) return
      if (event.key === 'ArrowLeft') setViewerIndex((index) => (index - 1 + imageUrls.length) % imageUrls.length)
      if (event.key === 'ArrowRight') setViewerIndex((index) => (index + 1) % imageUrls.length)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [viewerOpen, viewerIndex, viewerClosing, imageUrls.length])

  useEffect(() => {
    if (!confirmingDelete) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    deleteDialogRef.current?.querySelector('[data-delete-cancel]')?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) setConfirmingDelete(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [confirmingDelete, busy])

  function startEditing(event) {
    event.stopPropagation()
    setTitle(post.title)
    setBody(post.body)
    setCategory(post.category)
    setAddedImages([])
    setRemovedImageIndexes([])
    setEditError('')
    setIsRevealed(true)
    setEditing(true)
  }

  async function saveChanges(event) {
    event.preventDefault()
    setEditError('')
    try {
      await onUpdate(post, { title, body, category }, addedImages, removedImageIndexes)
      setEditing(false)
      setAddedImages([])
      setRemovedImageIndexes([])
    } catch (error) {
      setEditError(error.message || 'Could not update the post.')
    }
  }

  const imageGallery = (
    <FeedImageCarousel urls={imageUrls} title={post.title} />
  )

  const postBody = editing ? (
    <form className="mt-4 grid gap-2.5 rounded-[9px] border border-[#344139] bg-[#111613] p-3" onSubmit={saveChanges} onClick={(event) => event.stopPropagation()}>
      <label className="grid gap-1.5 text-[10px] text-[#a9b5ac]" htmlFor={`edit-category-${post.id}`}>Category
        <select className={editControl} id={`edit-category-${post.id}`} value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="learning">Daily learning</option>
          <option value="article">Article / blog</option>
          <option value="clip">Short clip</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-[10px] text-[#a9b5ac]" htmlFor={`edit-title-${post.id}`}>Title
        <input className={editControl} id={`edit-title-${post.id}`} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} required />
      </label>
      <label className="grid gap-1.5 text-[10px] text-[#a9b5ac]" htmlFor={`edit-body-${post.id}`}>Content
        <textarea className={`${editControl} min-h-[100px] resize-y leading-[1.65]`} id={`edit-body-${post.id}`} value={body} onChange={(event) => setBody(event.target.value)} maxLength={10000} required />
      </label>
      {post.media_type !== 'video' ? (
        <div className="grid gap-2 text-[10px] text-[#a9b5ac]">
          <label htmlFor={`edit-images-${post.id}`}>Add or remove images — changes apply when you save (up to 4 total; 10 MB each)</label>
          {imageUrls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {imageUrls.map((url, index) => (
                <div className={`relative ${removedImageIndexes.includes(index) ? 'opacity-40' : ''}`} key={url}>
                  <button className="cursor-zoom-in" type="button" onClick={() => openViewer(index)} aria-label={`View existing image ${index + 1}`}>
                    <img className="h-14 w-14 rounded border border-[#344139] object-cover shadow-md shadow-black/30" src={url} alt={`Existing post image ${index + 1}`} />
                  </button>
                  <button
                    className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border border-[#171d19] bg-[#4c3531] px-1 text-[9px] font-bold text-white hover:bg-[#7a3831]"
                    type="button"
                    onClick={() => setRemovedImageIndexes((indexes) => indexes.includes(index) ? indexes.filter((item) => item !== index) : [...indexes, index])}
                    aria-pressed={removedImageIndexes.includes(index)}
                    aria-label={removedImageIndexes.includes(index) ? `Keep image ${index + 1}` : `Remove image ${index + 1}`}
                  >
                    {removedImageIndexes.includes(index) ? '+' : '×'}
                  </button>
                </div>
              ))}
              <span className="self-center">{imageUrls.length - removedImageIndexes.length} of {imageUrls.length} existing images kept</span>
            </div>
          )}
          {removedImageIndexes.length > 0 && <span className="text-[#e7a39a]">{removedImageIndexes.length} image{removedImageIndexes.length === 1 ? '' : 's'} will be removed when saved.</span>}
          <input
            className="w-full text-[9px] text-[#859188] file:mr-[9px] file:cursor-pointer file:rounded-md file:border file:border-[#344139] file:bg-[#1d2520] file:px-[9px] file:py-[7px] file:text-[9px] file:text-[#edf2ed]"
            key={`${post.id}-${addedImages.map((file) => file.name).join('|') || 'empty'}`}
            id={`edit-images-${post.id}`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(event) => setAddedImages(Array.from(event.target.files || []))}
          />
          {addedImages.length > 0 && <span className="break-all text-[#9ab2ff]">{addedImages.length} new {addedImages.length === 1 ? 'image' : 'images'} selected: {addedImages.map((file) => file.name).join(', ')}</span>}
        </div>
      ) : <p className="m-0 text-[10px] text-[#859188]">The existing video will be kept.</p>}
      {editError && <p className="m-0 rounded-md border border-[#603c36] bg-[#2a1e1b] px-2.5 py-[9px] text-[10px] leading-relaxed text-[#f0aaa1]" role="alert">{editError}</p>}
      <div className="flex justify-end gap-2 border-t border-[#2b3730] pt-3">
        <button className="min-h-[35px] rounded-[7px] border border-[#344139] px-[11px] text-[10px] text-[#a9b5ac] disabled:opacity-65" type="button" onClick={() => setEditing(false)} disabled={busy}>Cancel</button>
        <button className="min-h-[35px] rounded-[7px] border border-[#3158c8] bg-[#3158c8] px-[13px] text-[10px] font-bold text-white disabled:cursor-wait disabled:opacity-65" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
  ) : (
    <>
      <h3 className="mb-2 mt-4 font-[Manrope] text-[19px] font-bold leading-[1.45] tracking-[-.025em]">{post.title}</h3>
      <p
        className="m-0 break-words whitespace-pre-wrap text-sm leading-[1.8] text-[#c0cbc1]"
        style={canExpand && !expanded && !detail ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 4, overflow: 'hidden' } : undefined}
      >
        {post.body}
      </p>
      {canExpand && !detail && (
        <button
          className="mt-1 text-[11px] font-semibold text-[#9ab2ff] hover:text-white"
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            setExpanded((value) => !value)
          }}
          aria-expanded={expanded}
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
      {imageUrls.length > 0 && imageGallery}
      {video?.kind === 'file' && (
        <video
          className="mt-[14px] max-h-[360px] w-full rounded-[9px] border border-[#344139] bg-[#111613] object-contain"
          src={video.src}
          controls
          preload="metadata"
          onClick={(event) => event.stopPropagation()}
        />
      )}
      {video?.kind === 'embed' && (
        <div className="relative mt-[14px] aspect-video w-full overflow-hidden rounded-[9px] border border-[#344139] bg-[#111613]" onClick={(event) => event.stopPropagation()}>
          <iframe className="absolute inset-0 h-full w-full border-0" src={video.src} title={post.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        </div>
      )}
      {video?.kind === 'link' && (
        <a
          className="mt-[14px] flex items-center gap-3 rounded-[9px] border border-[#34456f] bg-[#202a41] p-[18px] text-[#9ab2ff]"
          href={video.src}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
        >
          <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#3158c8] text-xs text-white">▶</span>
          <span className="grid gap-1 text-[11px] font-bold">Watch this clip<small className="text-[8px] font-normal text-[#c3cee6]">Opens in a new tab ↗</small></span>
        </a>
      )}
    </>
  )

  return (
    <article
      ref={articleRef}
      className={`min-w-0 rounded-[13px] border border-[#2b3730] bg-[#171d19] p-[14px] shadow-lg shadow-black/10 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-[#3a4740] hover:shadow-[0_18px_40px_rgba(0,0,0,0.22)] max-[480px]:p-3${isRevealed || editing ? ' is-revealed' : ''}${!detail && !editing ? ' feed-post-open' : ''}`}
      data-feed-reveal={detail ? undefined : true}
      role={!detail && !editing ? 'link' : undefined}
      tabIndex={!detail && !editing ? 0 : undefined}
      onClick={!detail && !editing ? openDetail : undefined}
      onKeyDown={!detail && !editing ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          openDetail()
        }
      } : undefined}
    >
      <div className="flex items-center gap-[9px]">
        <FeedAvatar name={name} imageUrl={avatarUrl} />
        <div className="grid min-w-0 flex-1 gap-1">
          <strong className="text-xs">{name}</strong>
          <time className="text-[10px] text-[#859188]" dateTime={post.created_at}>{formatDate(post.created_at)}</time>
        </div>
        <span className={`rounded-full px-2.5 py-[5px] text-[10px] font-semibold ${categoryStyles[post.category] || 'bg-[#202a41] text-[#c3cee6]'}`}>{categoryLabels[post.category] || 'Post'}</span>
      </div>

      {postBody}

      {detail && (
        <div ref={commentsRef} id="comments" className="min-w-0">
          <FeedComments
            postId={post.id}
            comments={comments}
            session={session}
            isAdmin={isAdmin}
            busy={commentBusy}
            onAddComment={onAddComment}
            onReply={onReply}
            onDeleteComment={onDeleteComment}
          />
        </div>
      )}

      <div className="mt-[13px] flex flex-wrap items-center justify-between gap-3 border-t border-[#2b3730] pt-[11px] text-[10px] text-[#859188]" onClick={(event) => event.stopPropagation()}>
        <span><i className="mr-1 not-italic text-[#9ab2ff]" aria-hidden="true">✳</i> {postFooter}</span>
        {!editing && <div className="flex flex-wrap gap-2">
          {!detail && (
            <button
              className="inline-flex items-center gap-1.5 rounded border border-[#34456f] bg-transparent px-2 py-[5px] text-[10px] text-[#9ab2ff] disabled:cursor-wait disabled:opacity-50"
              type="button"
              onClick={openComments}
              aria-label={comments.length > 0 ? `Comment, ${comments.length}` : 'Comment'}
            >
              <FeedCommentIcon />
              {comments.length > 0 ? `Comment (${comments.length})` : 'Comment'}
            </button>
          )}
          {isAdmin && onUpdate && (
            <button className="rounded border border-[#34456f] bg-transparent px-2 py-[5px] text-[10px] text-[#9ab2ff] disabled:cursor-wait disabled:opacity-50" type="button" onClick={startEditing} disabled={busy}>Edit</button>
          )}
          {isAdmin && (
            <button className="rounded border border-[#4c3531] bg-transparent px-2 py-[5px] text-[10px] text-[#e7a39a] disabled:cursor-wait disabled:opacity-50" type="button" onClick={requestDelete} disabled={busy}>Delete</button>
          )}
        </div>}
      </div>
      {viewerOpen && viewerIndex !== null && imageUrls[viewerIndex] && createPortal(
        <div
          className={`feed-lightbox${viewerClosing ? ' is-closing' : ' is-open'}`}
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return
            if (!viewerClosing) return
            setViewerOpen(false)
            setViewerIndex(null)
            setViewerClosing(false)
          }}
        >
          <button className="feed-lightbox-backdrop" type="button" onClick={closeViewer} aria-label="Close image viewer" />
          <button className="feed-lightbox-close" type="button" onClick={closeViewer} aria-label="Close image viewer">×</button>
          {imageUrls.length > 1 && (
            <button
              className="feed-lightbox-nav prev"
              type="button"
              onClick={() => setViewerIndex((index) => (index - 1 + imageUrls.length) % imageUrls.length)}
              aria-label="Previous image"
              disabled={viewerClosing}
            >
              ‹
            </button>
          )}
          <div className="feed-lightbox-stage">
            <img
              className="feed-lightbox-image"
              key={imageUrls[viewerIndex]}
              src={imageUrls[viewerIndex]}
              alt={`${post.title} — image ${viewerIndex + 1} of ${imageUrls.length}`}
            />
          </div>
          {imageUrls.length > 1 && (
            <button
              className="feed-lightbox-nav next"
              type="button"
              onClick={() => setViewerIndex((index) => (index + 1) % imageUrls.length)}
              aria-label="Next image"
              disabled={viewerClosing}
            >
              ›
            </button>
          )}
          {imageUrls.length > 1 && <span className="feed-lightbox-count">{viewerIndex + 1} / {imageUrls.length}</span>}
        </div>,
        document.body,
      )}
      {confirmingDelete && createPortal(
        <div
          className="feed-delete-dialog fixed inset-0 z-[10000] flex items-center justify-center p-4"
          role="presentation"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            className="absolute inset-0 border-0 bg-[#060a08]/78 backdrop-blur-md"
            type="button"
            aria-label="Cancel delete"
            onClick={cancelDelete}
            disabled={busy}
          />
          <div
            ref={deleteDialogRef}
            className="feed-delete-card relative w-full max-w-[392px] overflow-hidden rounded-[22px] border border-[#3d322f] bg-[#171d19] shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-title-${post.id}`}
            aria-describedby={`delete-copy-${post.id}`}
          >
            <div className="h-1 bg-[linear-gradient(90deg,#8d4a42,#e7a39a,#8d4a42)]" />
            <div className="px-5 pb-5 pt-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#5a3a36] bg-[#2a1c1a] text-[#e7a39a]" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M5 7h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M10 7V5.8A1.8 1.8 0 0 1 11.8 4h.4A1.8 1.8 0 0 1 14 5.8V7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M8 7l.7 12.1A1.8 1.8 0 0 0 10.5 21h3a1.8 1.8 0 0 0 1.8-1.9L16 7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                </span>
                <button
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#344139] bg-transparent text-[16px] leading-none text-[#a9b5ac] transition-colors hover:border-[#9ab2ff] hover:text-white disabled:opacity-50"
                  type="button"
                  onClick={cancelDelete}
                  disabled={busy}
                  aria-label="Close delete confirmation"
                >
                  ×
                </button>
              </div>
              <h2 className="m-0 font-[Manrope] text-[20px] font-bold tracking-[-.03em] text-[#edf2ed]" id={`delete-title-${post.id}`}>Delete this post?</h2>
              <p className="mb-0 mt-2 text-[12px] leading-[1.7] text-[#a9b5ac]" id={`delete-copy-${post.id}`}>
                This removes the post and its uploaded media. This cannot be undone.
              </p>
              <p className="mb-0 mt-3 break-words rounded-xl border border-[#2b3730] bg-[#111613] px-3 py-2.5 text-[12px] font-semibold leading-[1.5] text-[#edf2ed]">
                {post.title}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 max-[420px]:grid-cols-1">
                <button
                  className="min-h-[42px] rounded-xl border border-[#344139] bg-transparent text-[12px] font-semibold text-[#c0cbc1] transition-colors hover:border-[#9ab2ff] hover:text-white disabled:cursor-wait disabled:opacity-50"
                  type="button"
                  data-delete-cancel
                  onClick={cancelDelete}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  className="min-h-[42px] rounded-xl border border-[#8d4a42] bg-[#8d4a42] text-[12px] font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-px hover:bg-[#a3564d] disabled:cursor-wait disabled:opacity-60"
                  type="button"
                  onClick={confirmDelete}
                  disabled={busy}
                >
                  {busy ? 'Deleting…' : 'Delete post'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </article>
  )
}
