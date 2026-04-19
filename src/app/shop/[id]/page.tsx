'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient, formatNaira } from '@/lib/supabase'
import { StorefrontProductCard, type StorefrontProduct } from '@/components/StorefrontProductCard'
import { useCart } from '@/context/CartContext'

interface ProductDetail extends StorefrontProduct {
  currency: string
  category_id: string | null
  created_at: string
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { addToCart, itemCount, openCart } = useCart()

  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [related, setRelated] = useState<StorefrontProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [activeImg, setActiveImg] = useState(0)
  const [qty, setQty] = useState(1)
  const [prescription, setPrescription] = useState<File | null>(null)
  const [justAdded, setJustAdded] = useState(false)
  const [relAdded, setRelAdded] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    async function load() {
      setLoading(true)
      try {
        const sb = createClient()
        const { data: prod, error } = await sb
          .from('products')
          .select('*, categories(name)')
          .eq('id', id)
          .eq('active', true)
          .single()

        if (error || !prod) {
          setNotFound(true)
          setLoading(false)
          return
        }

        const p = prod as unknown as ProductDetail
        setProduct(p)
        setActiveImg(0)
        setQty(1)

        if (p.category_id) {
          const { data: rel } = await sb
            .from('products')
            .select('id, name, description, price_cents, requires_rx, stock_qty, image_urls, categories(name)')
            .eq('active', true)
            .eq('category_id', p.category_id)
            .neq('id', id)
            .limit(4)
          setRelated((rel as unknown as StorefrontProduct[]) || [])
        }
      } catch {
        setNotFound(true)
      }
      setLoading(false)
    }
    load()
  }, [id])

  function handleAddToCart() {
    if (!product || product.stock_qty === 0) return
    for (let i = 0; i < qty; i++) addToCart(product)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1600)
  }

  function handleRelatedBuy(p: StorefrontProduct) {
    addToCart(p)
    setRelAdded(p.id)
    setTimeout(() => setRelAdded(null), 1200)
  }

  function handleWhatsApp() {
    if (!product) return
    const lines = [
      'Hello PharmaCare! 👋',
      '',
      'I would like to order:',
      `💊 ${product.name} × ${qty} — ${formatNaira(product.price_cents * qty)}`,
      '',
      `*Total: ${formatNaira(product.price_cents * qty)}*`,
      '',
      ...(product.requires_rx
        ? ['⚠️ Prescription required — I will send it in this chat.', '']
        : []),
      'Please confirm availability and delivery. Thank you!',
    ]
    const url = `https://wa.me/2348100823124?text=${encodeURIComponent(lines.join('\n'))}`
    window.open(url, '_blank')
  }

  /* ─── Shared nav ─── */
  const Nav = (
    <header className="store-nav">
      <div className="store-nav-inner">
        <Link href="/" className="store-logo" style={{ textDecoration: 'none' }}>
          <div className="store-logo-icon">PC</div>
          <div>
            <div className="store-logo-name">PharmaCare</div>
            <div className="store-logo-sub">Trusted online pharmacy</div>
          </div>
        </Link>
        <nav className="store-nav-links">
          <Link href="/">Home</Link>
          <Link href="/shop">Shop</Link>
          <Link href="/#consult">Consult</Link>
        </nav>
        <div className="store-nav-actions">
          <Link href="/login" className="store-login-btn">Login</Link>
          <Link href="/admin" className="store-register-btn">Register</Link>
          <button className="store-cart-btn" onClick={openCart} aria-label="Open cart">
            🛒
            {itemCount > 0 && <span className="store-cart-badge">{itemCount}</span>}
          </button>
        </div>
      </div>
    </header>
  )

  /* ─── Loading ─── */
  if (loading) {
    return (
      <div className="store-root">
        {Nav}
        <div className="pdp-wrap">
          <div className="pdp-skeleton-row">
            <div className="pdp-skel-img" />
            <div className="pdp-skel-body">
              {[20, 55, 30, 40, 80, 80, 60].map((w, i) => (
                <div key={i} className="pdp-skel-line" style={{ width: `${w}%`, height: i === 1 ? 28 : i === 2 ? 22 : 14 }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ─── 404 ─── */
  if (notFound || !product) {
    return (
      <div className="store-root">
        {Nav}
        <div className="pdp-not-found">
          <span>💊</span>
          <h2>Product not found</h2>
          <p>This product may no longer be available.</p>
          <Link href="/shop" className="store-btn-primary">Browse all medicines</Link>
        </div>
      </div>
    )
  }

  const images = product.image_urls.length > 0 ? product.image_urls : null
  const outOfStock = product.stock_qty === 0

  return (
    <div className="store-root">
      {Nav}

      <div className="pdp-wrap">

        {/* ── Breadcrumb ── */}
        <nav className="pdp-breadcrumb">
          <Link href="/">Home</Link>
          <span className="pdp-bc-sep">/</span>
          <Link href="/shop">Shop</Link>
          <span className="pdp-bc-sep">/</span>
          <span>{product.name}</span>
        </nav>

        {/* ── Main grid ── */}
        <div className="pdp-grid">

          {/* Left — gallery */}
          <div className="pdp-gallery">
            <div className="pdp-main-image">
              {images ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={images[activeImg]} alt={product.name} />
              ) : (
                <span className="pdp-no-img">💊</span>
              )}
              {product.requires_rx && (
                <div className="pdp-rx-flag">Prescription Required</div>
              )}
            </div>

            {images && images.length > 1 && (
              <div className="pdp-thumbs">
                {images.map((src, i) => (
                  <button
                    key={i}
                    className={`pdp-thumb${activeImg === i ? ' active' : ''}`}
                    onClick={() => setActiveImg(i)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right — info */}
          <div className="pdp-info">

            {/* Tags */}
            <div className="pdp-tags">
              {product.categories?.name && (
                <span className="pdp-tag-cat">{product.categories.name}</span>
              )}
              <span className={`pdp-tag-type ${product.requires_rx ? 'rx' : 'otc'}`}>
                {product.requires_rx ? 'Prescription (Rx)' : 'OTC'}
              </span>
              <span className={`pdp-tag-stock ${outOfStock ? 'out' : 'in'}`}>
                {outOfStock ? 'Out of stock' : 'In stock'}
              </span>
            </div>

            <h1 className="pdp-title">{product.name}</h1>
            <div className="pdp-price">{formatNaira(product.price_cents)}</div>

            {product.description && (
              <p className="pdp-desc">{product.description}</p>
            )}

            <div className="pdp-divider" />

            {/* Rx prescription notice + upload */}
            {product.requires_rx && (
              <div className="pdp-rx-box">
                <div className="pdp-rx-box-header">
                  <span>📋</span>
                  <strong>Prescription required</strong>
                </div>
                <p>
                  Upload your prescription below, or send it to us via WhatsApp after placing your order.
                </p>
                <div className="pdp-rx-upload-row">
                  <label className="pdp-rx-upload-btn">
                    {prescription ? (
                      <><span>✅</span> {prescription.name}</>
                    ) : (
                      <><span>📄</span> Upload prescription</>
                    )}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      style={{ display: 'none' }}
                      onChange={(e) => setPrescription(e.target.files?.[0] || null)}
                    />
                  </label>
                  {prescription && (
                    <button
                      className="pdp-rx-remove-btn"
                      onClick={() => setPrescription(null)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Qty selector */}
            {!outOfStock && (
              <div className="pdp-qty-row">
                <span className="pdp-qty-label">Quantity</span>
                <div className="pdp-qty-ctrl">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                  >−</button>
                  <span>{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(product.stock_qty, q + 1))}
                    disabled={qty >= product.stock_qty}
                  >+</button>
                </div>
                <span className="pdp-qty-avail">{product.stock_qty} available</span>
              </div>
            )}

            {/* CTA buttons */}
            <div className="pdp-ctas">
              {outOfStock ? (
                <div className="pdp-oos-badge">Currently out of stock</div>
              ) : (
                <button
                  className={`pdp-add-btn${justAdded ? ' added' : ''}`}
                  onClick={handleAddToCart}
                >
                  {justAdded
                    ? '✓ Added to cart'
                    : `Add to cart — ${formatNaira(product.price_cents * qty)}`}
                </button>
              )}

              <button className="pdp-wa-btn" onClick={handleWhatsApp}>
                <WhatsAppIcon />
                {outOfStock ? 'Ask via WhatsApp' : 'Order via WhatsApp'}
              </button>
            </div>

            {/* Details table */}
            <div className="pdp-details-table">
              <div className="pdp-detail-row">
                <span>Category</span>
                <strong>{product.categories?.name || '—'}</strong>
              </div>
              <div className="pdp-detail-row">
                <span>Type</span>
                <strong>{product.requires_rx ? 'Prescription (Rx)' : 'Over the Counter (OTC)'}</strong>
              </div>
              <div className="pdp-detail-row">
                <span>Stock</span>
                <strong>{outOfStock ? 'Out of stock' : `${product.stock_qty} units`}</strong>
              </div>
              <div className="pdp-detail-row">
                <span>Currency</span>
                <strong>{product.currency || 'NGN'}</strong>
              </div>
            </div>

          </div>
        </div>

        {/* ── Related products ── */}
        {related.length > 0 && (
          <section className="pdp-related">
            <h2 className="pdp-related-title">
              More from {product.categories?.name || 'this category'}
            </h2>
            <div className="store-grid">
              {related.map((p) => (
                <StorefrontProductCard
                  key={p.id}
                  product={p}
                  onBuy={handleRelatedBuy}
                  justAdded={relAdded === p.id}
                />
              ))}
            </div>
          </section>
        )}

      </div>

      {/* WhatsApp float */}
      <a
        href="https://wa.me/2348100823124"
        target="_blank"
        rel="noopener noreferrer"
        className="wa-float"
      >
        <WhatsAppIcon />
        Talk to us
      </a>

      <footer className="store-footer">
        <div className="store-footer-inner">
          <span>© {new Date().getFullYear()} PharmaCare · Trusted online pharmacy</span>
          <div className="store-footer-links">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/login">Admin Login</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function WhatsAppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 32 32" fill="currentColor">
      <path d="M16 1C7.716 1 1 7.716 1 16c0 2.628.673 5.112 1.958 7.29L1 31l7.917-2.077A14.93 14.93 0 0016 31c8.284 0 15-6.716 15-15S24.284 1 16 1zm0 27.273a12.22 12.22 0 01-6.24-1.712l-.448-.266-4.641.972 1.155-4.52-.292-.465A12.22 12.22 0 013.727 16C3.727 9.748 8.748 4.727 16 4.727S28.273 9.748 28.273 16 23.252 28.273 16 28.273z" />
      <path d="M22.11 19.16c-.37-.185-2.19-1.08-2.53-1.203-.34-.124-.587-.185-.834.185-.247.37-.956 1.203-1.172 1.45-.216.247-.432.278-.802.093-.37-.185-1.563-.576-2.977-1.839-1.1-.981-1.843-2.193-2.06-2.563-.216-.37-.023-.57.162-.753.167-.166.37-.432.555-.648.185-.216.246-.37.37-.617.123-.247.061-.463-.031-.648-.093-.185-.834-2.01-1.143-2.75-.3-.72-.607-.622-.834-.633l-.71-.013c-.247 0-.648.093-.988.463s-1.296 1.266-1.296 3.088c0 1.822 1.327 3.583 1.512 3.83.185.247 2.607 3.982 6.317 5.585.883.38 1.571.608 2.108.779.886.282 1.692.242 2.33.146.71-.106 2.19-.895 2.499-1.76.308-.864.308-1.604.216-1.76-.093-.154-.34-.247-.71-.432z" />
    </svg>
  )
}
