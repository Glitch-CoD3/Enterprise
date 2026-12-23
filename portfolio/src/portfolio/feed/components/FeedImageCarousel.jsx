import { useEffect, useRef, useState } from 'react'

const INSTAGRAM_MAX_RATIO = 5 / 4

function slideHeight(image) {
  if (!image?.naturalWidth || !image.naturalHeight) return null
  const width = image.getBoundingClientRect().width
  if (!width) return null
  const naturalHeight = width * (image.naturalHeight / image.naturalWidth)
  return Math.min(naturalHeight, width * INSTAGRAM_MAX_RATIO)
}

function needsCrop(image) {
  if (!image?.naturalWidth || !image.naturalHeight) return false
  return image.naturalHeight / image.naturalWidth > INSTAGRAM_MAX_RATIO
}

export default function FeedImageCarousel({ urls, title }) {
  const [index, setIndex] = useState(0)
  const [frameHeight, setFrameHeight] = useState(null)
  const startX = useRef(null)
  const imageRefs = useRef([])
  const count = urls.length

  useEffect(() => {
    setIndex((current) => Math.min(current, Math.max(count - 1, 0)))
  }, [count])

  useEffect(() => {
    function syncHeight() {
      const height = slideHeight(imageRefs.current[index])
      if (height > 0) setFrameHeight(height)
    }

    syncHeight()
    const image = imageRefs.current[index]
    if (!image) return undefined

    const observer = new ResizeObserver(syncHeight)
    observer.observe(image)
    return () => observer.disconnect()
  }, [index, urls])

  function go(step) {
    setIndex((current) => Math.min(count - 1, Math.max(0, current + step)))
  }

  function onPointerDown(event) {
    startX.current = event.clientX
  }

  function onPointerUp(event) {
    if (startX.current == null) return
    const distance = event.clientX - startX.current
    startX.current = null
    if (Math.abs(distance) < 40) return
    go(distance < 0 ? 1 : -1)
  }

  return (
    <div
      className="relative mt-[14px] min-w-0 overflow-hidden rounded-[9px] border border-[#344139] bg-[#0d110f] transition-[height] duration-300 ease-out motion-reduce:transition-none"
      style={frameHeight ? { height: `${frameHeight}px` } : undefined}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        startX.current = null
      }}
    >
      <div
        className="flex items-start transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {urls.map((url, imageIndex) => {
          const image = imageRefs.current[imageIndex]
          const height = slideHeight(image)
          return (
            <img
              className={`block w-full shrink-0 ${needsCrop(image) ? 'object-cover object-center' : 'h-auto'}`}
              style={height ? { height: `${height}px` } : undefined}
              key={url}
              ref={(node) => {
                imageRefs.current[imageIndex] = node
              }}
              src={url}
              alt={`${title} — image ${imageIndex + 1}`}
              loading="lazy"
              draggable="false"
              onLoad={() => {
                if (imageIndex !== index) return
                const nextHeight = slideHeight(imageRefs.current[imageIndex])
                if (nextHeight > 0) setFrameHeight(nextHeight)
              }}
            />
          )
        })}
      </div>

      {count > 1 && (
        <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-full bg-black/65 px-2 py-1 text-[10px] font-semibold tracking-[0.04em] text-white">
          {index + 1}/{count}
        </span>
      )}

      {count > 1 && index > 0 && (
        <button
          className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-lg text-white hover:bg-black/80"
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous image"
        >
          ‹
        </button>
      )}

      {count > 1 && index < count - 1 && (
        <button
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-lg text-white hover:bg-black/80"
          type="button"
          onClick={() => go(1)}
          aria-label="Next image"
        >
          ›
        </button>
      )}

      {count > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
          {urls.map((url, dotIndex) => (
            <span
              className={`h-1.5 w-1.5 rounded-full ${dotIndex === index ? 'bg-[#9ab2ff]' : 'bg-white/45'}`}
              key={url}
            />
          ))}
        </div>
      )}
    </div>
  )
}
