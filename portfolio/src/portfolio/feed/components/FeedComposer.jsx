import { useState } from 'react'
import FeedAvatar from './FeedAvatar.jsx'

const controlClass = 'w-full rounded-lg border border-[#344139] bg-[#111613] px-[11px] py-2.5 text-[11px] text-[#edf2ed] outline-none placeholder:text-[#748178] focus:border-[#9ab2ff] focus:ring-[3px] focus:ring-[#9ab2ff]/[.12]'

export default function FeedComposer({
  name,
  avatarUrl,
  category,
  mediaType,
  title,
  body,
  mediaUrl,
  mediaFiles,
  formError,
  notice,
  busy,
  onSubmit,
  onCategoryChange,
  onMediaTypeChange,
  onTitleChange,
  onBodyChange,
  onMediaUrlChange,
  onMediaFileChange,
}) {
  const [open, setOpen] = useState(false)
  const isVideo = mediaType === 'video'

  async function handleSubmit(event) {
    event.preventDefault()
    const published = await onSubmit(event)
    if (published) setOpen(false)
  }

  if (!open) {
    return (
      <div className="mb-[18px]">
        <button
          className="flex w-full items-center gap-3 rounded-[14px] border border-[#2b3730] bg-[#171d19] px-4 py-3.5 text-left shadow-lg shadow-black/10 transition-[border-color,transform,box-shadow] duration-250 hover:-translate-y-px hover:border-[#3d4d6e] hover:shadow-[0_14px_32px_rgba(0,0,0,0.18)]"
          type="button"
          onClick={() => setOpen(true)}
        >
          <FeedAvatar name={name} imageUrl={avatarUrl} />
          <div className="min-w-0 flex-1">
            <strong className="block text-[12px] text-[#edf2ed]">Create post</strong>
            <span className="block text-[10px] text-[#859188]">Share a learning, article, or short clip</span>
          </div>
          <span className="rounded border border-[#34456f] px-2 py-1 text-[8px] font-bold tracking-[.1em] text-[#9ab2ff]">ADMIN</span>
          <span className="grid h-8 w-8 place-items-center rounded-full border border-[#3158c8] bg-[#3158c8] text-[16px] font-bold leading-none text-white" aria-hidden="true">+</span>
        </button>
        {notice && <p className="mb-0 mt-2.5 rounded-md border border-[#34456f] bg-[#202a41] px-2.5 py-[9px] text-[10px] leading-relaxed text-[#c3cee6]" role="status">{notice}</p>}
      </div>
    )
  }

  return (
    <form className="mb-[30px] rounded-[14px] border border-[#2b3730] bg-[#171d19] p-[17px] shadow-lg shadow-black/10 transition-[border-color,box-shadow] duration-300 focus-within:border-[#3d4d6e] focus-within:shadow-[0_14px_38px_rgba(0,0,0,0.2)]" onSubmit={handleSubmit}>
      <div className="mb-[15px] flex items-center gap-2.5">
        <FeedAvatar name={name} imageUrl={avatarUrl} />
        <div className="grid gap-[3px]"><strong className="text-[11px]">Share a moment</strong><span className="text-[9px] text-[#859188]">What did you learn or make today?</span></div>
        <span className="ml-auto rounded border border-[#34456f] px-[7px] py-[5px] text-[8px] font-bold tracking-[.1em] text-[#9ab2ff]">ADMIN</span>
      </div>
      <label className="sr-only" htmlFor="feed-category">Post category</label>
      <select className={`${controlClass} mb-2`} id="feed-category" value={category} onChange={(event) => onCategoryChange(event.target.value)}>
        <option value="learning">Daily learning</option>
        <option value="article">Article / blog</option>
        <option value="clip">Short clip</option>
      </select>
      <label className="sr-only" htmlFor="feed-title">Post title</label>
      <input className={`${controlClass} mb-2`} id="feed-title" value={title} onChange={(event) => onTitleChange(event.target.value)} placeholder="Give this post a title" maxLength={140} required />
      <label className="sr-only" htmlFor="feed-body">Post content</label>
      <textarea className={`${controlClass} min-h-[84px] resize-y leading-[1.65]`} id="feed-body" rows={4} value={body} onChange={(event) => onBodyChange(event.target.value)} placeholder="Write a little about it…" maxLength={10000} required />
      {category !== 'clip' && (
        <label className="mt-[11px] flex items-center justify-between gap-3 text-[10px] text-[#a9b5ac]">
          Add media
          <select className={`${controlClass} min-w-[125px] w-auto px-2.5 py-2`} value={mediaType} onChange={(event) => onMediaTypeChange(event.target.value)}>
            <option value="">No attachment</option>
            <option value="image">Images (up to 4)</option>
            <option value="video">Video</option>
          </select>
        </label>
      )}
      {mediaType && (
        <div className="mt-[11px] grid gap-2 rounded-[9px] border border-dashed border-[#344139] p-3 text-[9px] text-[#a9b5ac]">
          <label htmlFor="feed-media-file">
            {isVideo ? 'Upload a video (MP4, WebM, MOV · max 50 MB)' : 'Upload up to 4 images (JPEG, PNG, WebP, GIF · max 10 MB each)'}
          </label>
          <input
            className="w-full text-[9px] text-[#859188] file:mr-[9px] file:cursor-pointer file:rounded-md file:border file:border-[#344139] file:bg-[#1d2520] file:px-[9px] file:py-[7px] file:text-[9px] file:text-[#edf2ed]"
            key={`${mediaType}-${mediaFiles.map((file) => file.name).join('|') || 'empty'}`}
            id="feed-media-file"
            type="file"
            multiple={!isVideo}
            accept={isVideo ? 'video/mp4,video/webm,video/quicktime' : 'image/jpeg,image/png,image/webp,image/gif'}
            onChange={(event) => onMediaFileChange(Array.from(event.target.files || []))}
          />
          {mediaFiles.length > 0 && <span className="break-all text-[#9ab2ff]">{mediaFiles.map((file) => file.name).join(', ')}</span>}
          <label className="mt-[3px]" htmlFor="feed-media-url">Or paste a public {isVideo ? 'video' : 'image'} URL</label>
          <input className={`${controlClass} py-2`} id="feed-media-url" type="url" value={mediaUrl} onChange={(event) => onMediaUrlChange(event.target.value)} placeholder="https://…" />
        </div>
      )}
      {formError && <p className="mb-0 mt-[11px] break-words rounded-md border border-[#603c36] bg-[#2a1e1b] px-2.5 py-[9px] text-[10px] leading-relaxed text-[#f0aaa1]" role="alert">{formError}</p>}
      {notice && <p className="mb-0 mt-[11px] rounded-md border border-[#34456f] bg-[#202a41] px-2.5 py-[9px] text-[10px] leading-relaxed text-[#c3cee6]" role="status">{notice}</p>}
      <div className="mt-[13px] flex items-center justify-between gap-3 border-t border-[#2b3730] pt-3">
        <button
          className="min-h-[35px] rounded-[7px] border border-[#344139] px-[12px] text-[10px] font-semibold text-[#a9b5ac] transition-colors hover:border-[#9ab2ff] hover:text-[#9ab2ff] disabled:opacity-65"
          type="button"
          onClick={() => setOpen(false)}
          disabled={busy}
        >
          Cancel
        </button>
        <button className="min-h-[35px] rounded-[7px] border border-[#3158c8] bg-[#3158c8] px-[13px] text-[10px] font-bold text-white transition-[color,background-color,transform] duration-250 hover:-translate-y-px hover:bg-transparent hover:text-[#9ab2ff] disabled:cursor-wait disabled:opacity-65" type="submit" disabled={busy}>
          {busy ? 'Publishing…' : 'Publish post'} <span className="ml-1.5">↗</span>
        </button>
      </div>
    </form>
  )
}
