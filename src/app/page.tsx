'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { StorefrontProductCard, type StorefrontProduct } from '@/components/StorefrontProductCard'
import { StoreHeader } from '@/components/StoreHeader'
import { useCart } from '@/context/CartContext'

interface Category {
  id: string
  name: string
}

export default function StorefrontPage() {
  const [products, setProducts] = useState<StorefrontProduct[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const { addToCart } = useCart()
  const [added, setAdded] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const sb = createClient()
        const [{ data: prods }, { data: cats }] = await Promise.all([
          sb
            .from('products')
            .select('id, name, description, price_cents, requires_rx, stock_qty, image_urls, categories(name)')
            .eq('active', true)
            .order('created_at', { ascending: false }),
          sb.from('categories').select('id, name').order('name'),
        ])
        setProducts((prods as unknown as StorefrontProduct[]) || [])
        setCategories(cats || [])
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [])

  const filtered = products.filter((p) => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.categories?.name || '').toLowerCase().includes(q)
    const matchCat = !activeCategory || p.categories?.name === activeCategory
    return matchSearch && matchCat
  })

  const featured = filtered.slice(0, 8)

  function handleBuy(product: StorefrontProduct) {
    addToCart(product)
    setAdded(product.id)
    setTimeout(() => setAdded(null), 1200)
  }

  return (
    <div className="store-root">
      <StoreHeader />

      {/* ── Hero H3 · Rx receipt ── */}
      <section className="store-hero-h3 H3">
        <div className="H3__inner">
          <div>
            <h1>
              <span className="scribble">Prescribed</span> at 2,<br />
              delivered by 3.<br />
              <span className="arrow-in">
                In under an hour.
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </h1>
            <p className="H3__lede">
              A licensed pharmacist reviews every order. A rider picks it up the moment
              it&apos;s packed. You track it like a sandwich, because medicine shouldn&apos;t
              feel different.
            </p>
            <div className="H3__cta">
              <a href="#shop" className="H3__primary">
                Shop medicines
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
              <a href="#upload" className="H3__secondary">Upload prescription</a>
              <span className="H3__hint">or — txt &ldquo;RX&rdquo; to 3429</span>
            </div>
          </div>
          <div className="H3__slip-wrap">
            <div className="H3__slip">
              <div className="logo">
                <div>
                  <b>Pharma<em>care.</em></b>
                  <div style={{ fontFamily: 'inherit', fontSize: 10, color: 'var(--pc-muted)', marginTop: 2 }}>— Rx receipt —</div>
                </div>
                <small>#RX-0042<br />19 / 04 / 26</small>
              </div>
              <div className="kv">
                <div>PATIENT</div>
                <div>PRESCRIBER</div>
                <b>A. Okafor</b>
                <b>Dr. Osagie</b>
                <div style={{ marginTop: 6 }}>PHARMACY</div>
                <div style={{ marginTop: 6 }}>PICK-UP</div>
                <b>Ikoyi · Lagos</b>
                <b>3:14 PM</b>
              </div>
              <div className="row">
                <div>
                  <b>Paracetamol 500mg</b>
                  <small>20 tabs · 1 tab × 3/day</small>
                </div>
                <div className="amt">₦ 1,200</div>
              </div>
              <div className="row">
                <div>
                  <b>Amoxicillin 250mg</b>
                  <small>21 caps · 1 cap × 3/day</small>
                </div>
                <div className="amt">₦ 3,800</div>
              </div>
              <div className="row">
                <div>
                  <b>Vitamin C 1000mg</b>
                  <small>30 tabs · 1 tab × 1/day</small>
                </div>
                <div className="amt">₦ 1,500</div>
              </div>
              <div className="total"><b>Total</b><b>₦ 6,500</b></div>
              <div className="barcode"></div>
              <div className="sig">Dr. Osagie</div>
            </div>
            <div className="H3__stamp">Verified<br />by<br />Pharmacist</div>
            <div className="H3__stub"><span className="dot"></span>Rider · Tunde · arriving 3:47</div>
          </div>
        </div>
      </section>

      {/* ── Available Medicines ── */}
      <section className="store-products" id="shop">
        <div className="store-products-inner">
          <div className="store-products-header">
            <h2 className="store-products-title">Available Medicines</h2>
            <Link href="/shop" className="store-view-all">
              View all medicines →
            </Link>
          </div>

          {/* Category pills */}
          {categories.length > 0 && (
            <div className="store-cat-pills">
              <button
                className={`store-cat-pill${!activeCategory ? ' active' : ''}`}
                onClick={() => setActiveCategory(null)}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  className={`store-cat-pill${activeCategory === c.name ? ' active' : ''}`}
                  onClick={() => setActiveCategory(c.name)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {/* Search */}
          <div className="store-search-wrap">
            <svg
              className="store-search-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="currentColor"
              viewBox="0 0 16 16"
            >
              <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.099zm-5.242 1.856a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z" />
            </svg>
            <input
              className="store-search"
              placeholder="Search by name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Grid */}
          {loading ? (
            <div className="store-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="store-skeleton-card" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="store-empty">
              No medicines found
              {search && (
                <>
                  {' '}for &ldquo;<strong>{search}</strong>&rdquo;
                </>
              )}
            </div>
          ) : (
            <div className="store-grid">
              {featured.map((product) => (
                <StorefrontProductCard
                  key={product.id}
                  product={product}
                  onBuy={handleBuy}
                  justAdded={added === product.id}
                />
              ))}
            </div>
          )}

          {!loading && filtered.length > 8 && (
            <div className="store-view-more">
              <Link href="/shop" className="store-btn-outline">
                View all {filtered.length} medicines →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── WhatsApp float ── */}
      <a
        href={`https://wa.me/2348100823124`}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-float"
        aria-label="Chat with us on WhatsApp"
      >
        <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor">
          <path d="M16 1C7.716 1 1 7.716 1 16c0 2.628.673 5.112 1.958 7.29L1 31l7.917-2.077A14.93 14.93 0 0016 31c8.284 0 15-6.716 15-15S24.284 1 16 1zm0 27.273a12.22 12.22 0 01-6.24-1.712l-.448-.266-4.641.972 1.155-4.52-.292-.465A12.22 12.22 0 013.727 16C3.727 9.748 8.748 4.727 16 4.727S28.273 9.748 28.273 16 23.252 28.273 16 28.273z"/>
          <path d="M22.11 19.16c-.37-.185-2.19-1.08-2.53-1.203-.34-.124-.587-.185-.834.185-.247.37-.956 1.203-1.172 1.45-.216.247-.432.278-.802.093-.37-.185-1.563-.576-2.977-1.839-1.1-.981-1.843-2.193-2.06-2.563-.216-.37-.023-.57.162-.753.167-.166.37-.432.555-.648.185-.216.246-.37.37-.617.123-.247.061-.463-.031-.648-.093-.185-.834-2.01-1.143-2.75-.3-.72-.607-.622-.834-.633l-.71-.013c-.247 0-.648.093-.988.463s-1.296 1.266-1.296 3.088c0 1.822 1.327 3.583 1.512 3.83.185.247 2.607 3.982 6.317 5.585.883.38 1.571.608 2.108.779.886.282 1.692.242 2.33.146.71-.106 2.19-.895 2.499-1.76.308-.864.308-1.604.216-1.76-.093-.154-.34-.247-.71-.432z"/>
        </svg>
        Talk to us
      </a>

      {/* ── Footer ── */}
      <footer className="store-footer">
        <div className="store-footer-inner">
          <span>© {new Date().getFullYear()} PharmaCare · Trusted online pharmacy</span>
          <div className="store-footer-links">
            <Link href="/login">Admin Login</Link>
            <Link href="/admin">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
