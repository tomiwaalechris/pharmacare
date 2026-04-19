'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { StorefrontProductCard, type StorefrontProduct } from '@/components/StorefrontProductCard'
import { StoreHeader } from '@/components/StoreHeader'
import { useCart } from '@/context/CartContext'

interface Category {
  id: string
  name: string
}

type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'name_asc'

const PAGE_SIZE = 12

export default function ShopPage() {
  const [products, setProducts] = useState<StorefrontProduct[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [selectedCats, setSelectedCats] = useState<string[]>([])
  const [rxFilter, setRxFilter] = useState<'all' | 'otc' | 'rx'>('all')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('newest')

  // Pagination
  const [page, setPage] = useState(1)

  // Cart
  const { addToCart } = useCart()
  const [added, setAdded] = useState<string | null>(null)

  // Mobile sidebar toggle
  const [showSidebar, setShowSidebar] = useState(false)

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

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const min = minPrice ? parseFloat(minPrice) * 100 : null
    const max = maxPrice ? parseFloat(maxPrice) * 100 : null

    return products
      .filter((p) => {
        if (q && !p.name.toLowerCase().includes(q) && !(p.description || '').toLowerCase().includes(q) && !(p.categories?.name || '').toLowerCase().includes(q)) return false
        if (selectedCats.length > 0 && !selectedCats.includes(p.categories?.name || '')) return false
        if (rxFilter === 'rx' && !p.requires_rx) return false
        if (rxFilter === 'otc' && p.requires_rx) return false
        if (inStockOnly && p.stock_qty === 0) return false
        if (min !== null && p.price_cents < min) return false
        if (max !== null && p.price_cents > max) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price_cents - b.price_cents
        if (sortBy === 'price_desc') return b.price_cents - a.price_cents
        if (sortBy === 'name_asc') return a.name.localeCompare(b.name)
        return 0 // newest — already from Supabase order
      })
  }, [products, search, selectedCats, rxFilter, inStockOnly, minPrice, maxPrice, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function toggleCat(name: string) {
    setPage(1)
    setSelectedCats((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name],
    )
  }

  function clearFilters() {
    setPage(1)
    setSearch('')
    setSelectedCats([])
    setRxFilter('all')
    setInStockOnly(false)
    setMinPrice('')
    setMaxPrice('')
    setSortBy('newest')
  }

  function clearCategories() {
    setPage(1)
    setSelectedCats([])
  }

  function updateRxFilter(value: 'all' | 'otc' | 'rx') {
    setPage(1)
    setRxFilter(value)
  }

  function updateInStockOnly(value: boolean) {
    setPage(1)
    setInStockOnly(value)
  }

  function clearPriceRange() {
    setPage(1)
    setMinPrice('')
    setMaxPrice('')
  }

  function updateSearch(value: string) {
    setPage(1)
    setSearch(value)
  }

  function updateMinPrice(value: string) {
    setPage(1)
    setMinPrice(value)
  }

  function updateMaxPrice(value: string) {
    setPage(1)
    setMaxPrice(value)
  }

  function updateSortBy(value: SortKey) {
    setPage(1)
    setSortBy(value)
  }

  function handleBuy(product: StorefrontProduct) {
    addToCart(product)
    setAdded(product.id)
    setTimeout(() => setAdded(null), 1200)
  }

  const hasActiveFilters =
    search || selectedCats.length > 0 || rxFilter !== 'all' || inStockOnly || minPrice || maxPrice

  const Sidebar = (
    <aside className="shop-sidebar">
      <div className="shop-sidebar-title">Filters</div>

      {/* Category */}
      <div className="shop-filter-group">
        <div className="shop-filter-title">Category</div>
        <div className="shop-filter-options">
          {categories.map((c) => (
            <label key={c.id} className="shop-filter-option">
              <input
                type="checkbox"
                checked={selectedCats.includes(c.name)}
                onChange={() => toggleCat(c.name)}
              />
              {c.name}
            </label>
          ))}
        </div>
        {selectedCats.length > 0 && (
          <button className="shop-filter-clear" onClick={clearCategories}>
            Clear
          </button>
        )}
      </div>

      {/* Type */}
      <div className="shop-filter-group">
        <div className="shop-filter-title">Type</div>
        <div className="shop-filter-options">
          {([['all', 'All medicines'], ['otc', 'OTC only'], ['rx', 'Prescription (Rx)']] as const).map(
            ([val, label]) => (
              <label key={val} className="shop-filter-option">
                <input
                  type="radio"
                  name="rxFilter"
                  checked={rxFilter === val}
                  onChange={() => updateRxFilter(val)}
                />
                {label}
              </label>
            ),
          )}
        </div>
      </div>

      {/* Availability */}
      <div className="shop-filter-group">
        <div className="shop-filter-title">Availability</div>
        <label className="shop-filter-option">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateInStockOnly(e.target.checked)}
          />
          In stock only
        </label>
      </div>

      {/* Price range */}
      <div className="shop-filter-group">
        <div className="shop-filter-title">Price (₦)</div>
        <div className="shop-price-range">
          <input
            className="shop-price-input"
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateMinPrice(e.target.value)}
          />
          <input
            className="shop-price-input"
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateMaxPrice(e.target.value)}
          />
        </div>
      </div>

      {hasActiveFilters && (
        <button className="shop-clear-all" onClick={clearFilters}>
          Clear all filters
        </button>
      )}
    </aside>
  )

  return (
    <div className="store-root">
      <StoreHeader />

      <div className="shop-page-inner">
        {/* ── Mobile filter toggle ── */}
        <div className="shop-mobile-bar">
          <button
            className="shop-mobile-filter-btn"
            onClick={() => setShowSidebar((v) => !v)}
          >
            ⚙ Filters
            {hasActiveFilters && (
              <span className="shop-filter-badge">
                {[
                  selectedCats.length > 0 ? selectedCats.length : 0,
                  rxFilter !== 'all' ? 1 : 0,
                  inStockOnly ? 1 : 0,
                  minPrice || maxPrice ? 1 : 0,
                ].reduce((a, b) => a + b, 0)}
              </span>
            )}
          </button>
          <span className="shop-count">{filtered.length} medicines</span>
          <select
            className="shop-sort"
            value={sortBy}
            onChange={(e) => updateSortBy(e.target.value as SortKey)}
          >
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: low → high</option>
            <option value="price_desc">Price: high → low</option>
            <option value="name_asc">Name A–Z</option>
          </select>
        </div>

        {/* Mobile sidebar overlay */}
        {showSidebar && (
          <div
            className="shop-sidebar-overlay"
            onClick={() => setShowSidebar(false)}
          >
            <div
              className="shop-sidebar-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shop-drawer-header">
                <span>Filters</span>
                <button onClick={() => setShowSidebar(false)}>✕</button>
              </div>
              {Sidebar}
            </div>
          </div>
        )}

        <div className="shop-layout">
          {/* Desktop sidebar */}
          <div className="shop-sidebar-col">{Sidebar}</div>

          {/* Main content */}
          <main className="shop-main">
            {/* Desktop top bar */}
            <div className="shop-main-header">
              <div>
                <h1 className="shop-main-title">All Medicines</h1>
                <p className="shop-count">
                  {loading ? 'Loading…' : `${filtered.length} medicines found`}
                </p>
              </div>
              <div className="shop-main-controls">
                {/* Search */}
                <div className="store-search-wrap shop-search-wrap">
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
                    placeholder="Search medicines..."
                    value={search}
                    onChange={(e) => updateSearch(e.target.value)}
                  />
                </div>
                <select
                  className="shop-sort"
                  value={sortBy}
                  onChange={(e) => updateSortBy(e.target.value as SortKey)}
                >
                  <option value="newest">Newest first</option>
                  <option value="price_asc">Price: low → high</option>
                  <option value="price_desc">Price: high → low</option>
                  <option value="name_asc">Name A–Z</option>
                </select>
              </div>
            </div>

            {/* Active filter chips */}
            {hasActiveFilters && (
              <div className="shop-active-filters">
                {selectedCats.map((c) => (
                  <span key={c} className="shop-active-chip">
                    {c}
                    <button onClick={() => toggleCat(c)}>✕</button>
                  </span>
                ))}
                {rxFilter !== 'all' && (
                  <span className="shop-active-chip">
                    {rxFilter === 'rx' ? 'Rx only' : 'OTC only'}
                    <button onClick={() => updateRxFilter('all')}>✕</button>
                  </span>
                )}
                {inStockOnly && (
                  <span className="shop-active-chip">
                    In stock
                    <button onClick={() => updateInStockOnly(false)}>✕</button>
                  </span>
                )}
                {(minPrice || maxPrice) && (
                  <span className="shop-active-chip">
                    ₦{minPrice || '0'} – ₦{maxPrice || '∞'}
                    <button onClick={clearPriceRange}>✕</button>
                  </span>
                )}
                <button className="shop-filter-clear" onClick={clearFilters}>
                  Clear all
                </button>
              </div>
            )}

            {/* Product grid */}
            {loading ? (
              <div className="store-grid">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="store-skeleton-card" />
                ))}
              </div>
            ) : paginated.length === 0 ? (
              <div className="store-empty shop-empty">
                <span style={{ fontSize: 40 }}>💊</span>
                <p>No medicines match your filters.</p>
                <button className="store-btn-outline" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="store-grid">
                {paginated.map((product) => (
                  <StorefrontProductCard
                    key={product.id}
                    product={product}
                    onBuy={handleBuy}
                    justAdded={added === product.id}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {!loading && totalPages > 1 && (
              <div className="store-pagination">
                <button
                  className="store-page-btn"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .reduce<(number | '…')[]>((acc, p, i, arr) => {
                    if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('…')
                    acc.push(p)
                    return acc
                  }, [])
                  .map((p, i) =>
                    p === '…' ? (
                      <span key={`ellipsis-${i}`} className="store-page-ellipsis">…</span>
                    ) : (
                      <button
                        key={p}
                        className={`store-page-btn${page === p ? ' active' : ''}`}
                        onClick={() => setPage(p as number)}
                      >
                        {p}
                      </button>
                    ),
                  )}
                <button
                  className="store-page-btn"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  ›
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ── WhatsApp float ── */}
      <a
        href="https://wa.me/2348100823124"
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
            <Link href="/">Home</Link>
            <Link href="/login">Admin Login</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
