import { useEffect } from 'react'

const REVEAL_SELECTOR = '[data-reveal]'

function revealElement(element) {
  element.classList.add('is-revealed')
}

export default function useRevealOnScroll(enabled = true) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined

    const elements = Array.from(document.querySelectorAll(REVEAL_SELECTOR))
    if (!elements.length) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach(revealElement)
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          revealElement(entry.target)
          observer.unobserve(entry.target)
        })
      },
      {
        root: null,
        rootMargin: '0px 0px -10% 0px',
        threshold: 0.08,
      },
    )

    elements.forEach((element) => {
      if (element.classList.contains('is-revealed')) return
      observer.observe(element)
    })

    return () => observer.disconnect()
  }, [enabled])
}
