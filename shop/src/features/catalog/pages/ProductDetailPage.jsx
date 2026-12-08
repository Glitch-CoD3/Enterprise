import { ArrowLeft, ArrowRight, Check, ChevronDown, Heart, Minus, Plus, ShieldCheck, Truck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useCart, useCatalog } from '../../../app/providers'
import { formatCurrency, getVariantLabel } from '../../../lib/formatters'
import ProductComments from '../components/ProductComments'
import ProductGrid from '../components/ProductGrid'

const DESCRIPTION_HEADING_PATTERN =
  /^(key features|care instructions|ingredients|fragrance notes|how to use|materials|specifications|details|shipping|returns|about this product|product details|features|notes)$/i

function isDescriptionHeading(line, nextLine = '') {
  const trimmed = line.trim()
  if (!trimmed || trimmed.length > 56) return false
  if (/^[-•*]\s+/.test(trimmed)) return false

  const withoutColon = trimmed.replace(/:$/, '')
  if (DESCRIPTION_HEADING_PATTERN.test(withoutColon)) return true
  if (/:$/.test(trimmed)) return true

  const next = nextLine.trim()
  const followedByList = /^[-•*]\s+/.test(next)
  const words = withoutColon.split(/\s+/).filter(Boolean)
  const titleCase = words.length > 0 && words.length <= 6 && words.every((word) => (
    /^[A-Z0-9]/.test(word) || /^(and|or|of|the|for|to|in|a|with)$/i.test(word)
  ))

  return titleCase && (followedByList || (!/[.!?]$/.test(trimmed) && next.length > 0 && !DESCRIPTION_HEADING_PATTERN.test(next.replace(/:$/, ''))))
}

function renderDescriptionContent(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let paragraph = []
  let list = []

  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push({ type: 'paragraph', text: paragraph.join(' ').trim() })
    paragraph = []
  }

  const flushList = () => {
    if (!list.length) return
    blocks.push({ type: 'list', items: list })
    list = []
  }

  lines.forEach((line, index) => {
    const trimmed = line.trim()
    if (!trimmed) {
      flushParagraph()
      flushList()
      return
    }

    const nextLine = lines.slice(index + 1).find((value) => value.trim()) || ''
    if (isDescriptionHeading(trimmed, nextLine)) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'heading', text: trimmed.replace(/:$/, '') })
      return
    }

    const bullet = trimmed.match(/^[-•*]\s+(.*)$/)
    if (bullet) {
      flushParagraph()
      list.push(bullet[1])
      return
    }

    flushList()
    paragraph.push(trimmed)
  })

  flushParagraph()
  flushList()

  if (!blocks.length) {
    return <p>{text}</p>
  }

  return blocks.map((block, index) => {
    if (block.type === 'heading') {
      return <h3 className="detail-description__title" key={`heading-${index}`}>{block.text}</h3>
    }
    if (block.type === 'list') {
      return (
        <ul className="detail-description__list" key={`list-${index}`}>
          {block.items.map((item, itemIndex) => (
            <li key={`item-${index}-${itemIndex}`}>{item}</li>
          ))}
        </ul>
      )
    }
    return <p key={`paragraph-${index}`}>{block.text}</p>
  })
}

export default function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { products, loading, error, homepageContent } = useCatalog()
  const { addItem } = useCart()
  const product = products.find((item) => item.url_slug === slug || item.id === slug)
  const [selectedId, setSelectedId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const [buying, setBuying] = useState(false)
  const [activeImage, setActiveImage] = useState('')
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const [descriptionOverflows, setDescriptionOverflows] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const descriptionRef = useRef(null)
  const lightboxHoverTimerRef = useRef(null)
  const descriptionText =
    product?.description ||
    product?.short_description ||
    'A considered staple, made to feel good from the first wear to the hundredth.'
  const selectedVariant =
    product?.variants.find((variant) => variant.id === selectedId) ??
    product?.variants.find((variant) => Number(variant.stock_quantity) > 0) ??
    product?.variants[0] ??
    null
  const stock = selectedVariant
    ? Number(selectedVariant.stock_quantity || 0)
    : Number(product?.stock || 0)
  const images = product
    ? [...new Set(product.variants.flatMap((variant) => variant.images))]
    : []
  const displayImage = activeImage || selectedVariant?.images[0] || product?.image || ''

  useEffect(() => {
    setDescriptionExpanded(false)
    setLightboxOpen(false)
    if (lightboxHoverTimerRef.current) {
      window.clearTimeout(lightboxHoverTimerRef.current)
      lightboxHoverTimerRef.current = null
    }
  }, [product?.id])

  useEffect(() => () => {
    if (lightboxHoverTimerRef.current) {
      window.clearTimeout(lightboxHoverTimerRef.current)
    }
  }, [])

  const canHoverOpenLightbox = () => (
    typeof window !== 'undefined'
    && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  )

  const openLightbox = () => {
    if (lightboxHoverTimerRef.current) {
      window.clearTimeout(lightboxHoverTimerRef.current)
      lightboxHoverTimerRef.current = null
    }
    setLightboxOpen(true)
  }

  const handleGalleryMouseEnter = () => {
    if (!canHoverOpenLightbox() || lightboxOpen) return
    lightboxHoverTimerRef.current = window.setTimeout(() => {
      setLightboxOpen(true)
      lightboxHoverTimerRef.current = null
    }, 220)
  }

  const handleGalleryMouseLeave = () => {
    if (lightboxHoverTimerRef.current) {
      window.clearTimeout(lightboxHoverTimerRef.current)
      lightboxHoverTimerRef.current = null
    }
  }

  useEffect(() => {
    const node = descriptionRef.current
    if (!node || descriptionExpanded) return undefined

    const measure = () => {
      setDescriptionOverflows(node.scrollHeight > node.clientHeight + 1)
    }

    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(node)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [descriptionExpanded, descriptionText])

  useEffect(() => {
    if (!lightboxOpen) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setLightboxOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [lightboxOpen])

  const handleAdd = async () => {
    if (!product || stock < 1 || adding || buying) return
    setAdding(true)
    try {
      await addItem(product, selectedVariant, quantity)
      toast.success('Added to your bag')
    } catch (cause) {
      toast.error(cause.message || 'Could not add this item.')
    } finally {
      setAdding(false)
    }
  }

  const handleBuyNow = async () => {
    if (!product || stock < 1 || adding || buying) return
    setBuying(true)
    try {
      await addItem(product, selectedVariant, quantity)
      navigate('/checkout')
    } catch (cause) {
      toast.error(cause.message || 'Could not start checkout.')
      setBuying(false)
    }
  }

  if (loading) {
    return <div className="detail-loading" aria-label="Loading product"><span /></div>
  }

  if (error) {
    return <div className="page-message notice--error" role="alert"><h2>We couldn’t find the collection.</h2><p>{error}</p></div>
  }

  if (!product) {
    return (
      <div className="page-message">
        <span className="eyebrow">A little detour</span>
        <h1>This piece has moved on.</h1>
        <p>Have a look at the rest of the collection — your next favorite might be there.</p>
        <Link className="button button--dark" to="/shop"><ArrowLeft size={16} /> Back to shop</Link>
      </div>
    )
  }

  return (
    <div className="detail-page">
      <Link className="back-link" to="/shop"><ArrowLeft size={16} /> Back to the collection</Link>
      <div className="detail-layout">
        <div className="detail-gallery">
          {displayImage ? (
            <button
              className="detail-gallery__main"
              type="button"
              onClick={openLightbox}
              onMouseEnter={handleGalleryMouseEnter}
              onMouseLeave={handleGalleryMouseLeave}
              aria-label={`View full size image of ${product.name}`}
            >
              <img src={displayImage} alt={product.name} />
              <span className="detail-gallery__caption">A {homepageContent.logoName} everyday piece</span>
            </button>
          ) : (
            <div className="detail-gallery__main">
              <div className="detail-gallery__placeholder"><span>{product.category}</span><strong>TL.</strong></div>
              <span className="detail-gallery__caption">A {homepageContent.logoName} everyday piece</span>
            </div>
          )}
          {images.length > 1 && (
            <div className="detail-gallery__thumbs" aria-label="Product images">
              {images.map((image, index) => (
                <button
                  type="button"
                  className={displayImage === image ? 'is-active' : ''}
                  onClick={() => setActiveImage(image)}
                  aria-label={`View product image ${index + 1}`}
                  key={image}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-info">
          <span className="eyebrow">{product.brand || product.category}</span>
          <h1>{product.name}</h1>
          <p className="detail-price">
            {(selectedVariant?.discount_amount ?? product.discount_amount) > 0 && (
              <del>{formatCurrency(selectedVariant?.base_price ?? product.base_price)}</del>
            )}{' '}
            {formatCurrency(selectedVariant?.price ?? product.price)}
          </p>
          <div className="detail-description">
            <div
              ref={descriptionRef}
              className={`detail-description__text${descriptionExpanded ? ' is-expanded' : ''}`}
            >
              {renderDescriptionContent(descriptionText)}
            </div>
            {(descriptionOverflows || descriptionExpanded) && (
              <button
                className="detail-description__toggle"
                type="button"
                aria-expanded={descriptionExpanded}
                onClick={() => setDescriptionExpanded((open) => !open)}
              >
                {descriptionExpanded ? 'Show less' : 'Show more'}
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="detail-divider" />
          {product.variants.length > 0 && (
            <div className="variant-picker">
              <div className="variant-picker__heading">
                <span>Choose your option</span>
                <span className="variant-picker__selected">{getVariantLabel(selectedVariant)}</span>
              </div>
              <div className="variant-picker__options">
                {product.variants.map((variant) => {
                  const available = Number(variant.stock_quantity || 0) > 0
                  const chosen = variant.id === selectedVariant?.id
                  return (
                    <button
                      className={`variant-option${chosen ? ' is-selected' : ''}`}
                      type="button"
                      key={variant.id}
                      disabled={!available}
                      onClick={() => {
                        setSelectedId(variant.id)
                        setActiveImage(variant.images[0] ?? '')
                        setQuantity(1)
                      }}
                    >
                      {getVariantLabel(variant)}
                      {chosen && <Check size={14} />}
                      {!available && <span className="sr-only">Out of stock</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          <div className="detail-buy-row">
            <div className="quantity-control" aria-label="Quantity">
              <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus size={14} /></button>
              <span>{quantity}</span>
              <button type="button" onClick={() => setQuantity((value) => Math.min(Math.max(stock, 1), value + 1))} aria-label="Increase quantity" disabled={quantity >= stock}><Plus size={14} /></button>
            </div>
            <button
              className="button button--outline detail-add"
              type="button"
              onClick={handleAdd}
              disabled={stock < 1 || adding || buying}
            >
              <span>{adding ? 'Adding…' : stock < 1 ? 'Unavailable' : 'Add to bag'}</span>
            </button>
            <button
              className="button button--dark detail-buy-now"
              type="button"
              onClick={handleBuyNow}
              disabled={stock < 1 || adding || buying}
            >
              <span>{buying ? 'Buying…' : stock < 1 ? 'Unavailable' : 'Buy now'}</span>
              {!buying && stock > 0 && <ArrowRight size={15} />}
            </button>
            <button className="icon-button detail-favorite" type="button" aria-label="Save this piece" onClick={() => toast('Your wish list is coming soon.')}>
              <Heart size={17} />
            </button>
          </div>
          <p className={`stock-note${stock < 1 ? ' is-unavailable' : ''}`} aria-live="polite">
            {stock > 0
              ? `${stock} ${stock === 1 ? 'unit' : 'units'} in stock and ready to find a home.`
              : 'Out of stock — this one is taking a little break.'}
          </p>
          <div className="detail-perks">
            <div><Truck size={17} /><span>Delivery fee based on your address</span></div>
            <div><ShieldCheck size={17} /><span>Easy exchanges within 7 days</span></div>
          </div>
        </div>
      </div>
      <ProductComments key={product.id} productId={product.id} />
      {products.filter((item) => item.id !== product.id).length > 0 && (
        <section className="section related-section">
          <div className="section-heading">
            <div><span className="eyebrow">A good match</span><h2>More to <em>love.</em></h2></div>
            <Link className="text-link" to="/shop">See everything <ArrowRight size={15} /></Link>
          </div>
          <ProductGrid products={products.filter((item) => item.id !== product.id).slice(0, 4)} />
        </section>
      )}

      {lightboxOpen && displayImage && (
        <div
          className="detail-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} full size image`}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            className="detail-lightbox__close"
            type="button"
            aria-label="Close full size image"
            onClick={() => setLightboxOpen(false)}
          >
            <X size={22} />
          </button>
          <img
            src={displayImage}
            alt={product.name}
            className="detail-lightbox__image"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}