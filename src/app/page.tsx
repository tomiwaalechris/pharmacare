'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { createClient, isConfigured } from '@/lib/supabase'
import { StorefrontProductCard, type StorefrontProduct } from '@/components/StorefrontProductCard'
import { StoreHeader } from '@/components/StoreHeader'
import { StoreFooter } from '@/components/StoreFooter'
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

  // Prescription upload modal
  type UploadStep = 'upload' | 'submitting' | 'register-prompt' | 'done'
  const [rxModal, setRxModal] = useState(false)
  const [rxStep, setRxStep] = useState<UploadStep>('upload')
  const [rxFile, setRxFile] = useState<File | null>(null)
  const [rxNotes, setRxNotes] = useState('')
  const [rxDrag, setRxDrag] = useState(false)
  const [rxError, setRxError] = useState('')
  const rxFileRef = useRef<HTMLInputElement>(null)

  function openRxModal(e: React.MouseEvent) {
    e.preventDefault()
    setRxModal(true); setRxStep('upload')
    setRxFile(null); setRxNotes(''); setRxError('')
  }
  function closeRxModal() {
    setRxModal(false)
    setTimeout(() => { setRxStep('upload'); setRxFile(null); setRxNotes(''); setRxError('') }, 300)
  }

  function validFile(f: File) {
    return ['image/jpeg','image/png','image/webp','application/pdf'].includes(f.type) && f.size <= 10 * 1024 * 1024
  }
  function handleRxDrop(e: React.DragEvent) {
    e.preventDefault(); setRxDrag(false)
    const f = e.dataTransfer.files[0]
    if (f && validFile(f)) { setRxFile(f); setRxError('') }
    else setRxError('Please upload a JPG, PNG or PDF under 10 MB.')
  }
  function handleRxFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (validFile(f)) { setRxFile(f); setRxError('') }
    else setRxError('Please upload a JPG, PNG or PDF under 10 MB.')
  }

  async function handleRxSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!rxFile) { setRxError('Please select a file.'); return }
    setRxStep('submitting')

    // Check if user is already logged in
    let isLoggedIn = false
    if (isConfigured()) {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          isLoggedIn = true
          const ext = rxFile.name.split('.').pop()
          const path = `${user.id}/${Date.now()}.${ext}`
          const { error: storageErr } = await supabase.storage.from('prescriptions').upload(path, rxFile, { upsert: false })
          if (storageErr) throw storageErr
          const { data: { publicUrl } } = supabase.storage.from('prescriptions').getPublicUrl(path)
          await supabase.from('prescriptions').insert({
            user_id: user.id, document_url: publicUrl,
            notes: rxNotes || rxFile.name, status: 'uploaded',
          })
          setRxStep('done')
          return
        }
      } catch { /* fall through to register prompt */ }
    }

    // Not logged in — brief pause then show register prompt
    if (!isLoggedIn) {
      await new Promise(r => setTimeout(r, 800))
      setRxStep('register-prompt')
    }
  }

  function formatBytes(b: number) {
    return b < 1024*1024 ? `${(b/1024).toFixed(0)} KB` : `${(b/(1024*1024)).toFixed(1)} MB`
  }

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
              <a href="#upload" className="H3__secondary" onClick={openRxModal}>Upload prescription</a>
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

      <StoreFooter />

      {/* ── Prescription upload modal ── */}
      {rxModal && (
        <div
          onClick={e => { if (e.target === e.currentTarget) closeRxModal() }}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', backdropFilter:'blur(3px)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
        >
          <div style={{ width:'100%', maxWidth:480, background:'#fff', borderRadius:20, boxShadow:'0 24px 64px rgba(0,0,0,0.2)', overflow:'hidden', fontFamily:"'Inter',system-ui,sans-serif" }}>

            {/* ── Step: upload ── */}
            {(rxStep === 'upload' || rxStep === 'submitting') && (
              <>
                {/* Header */}
                <div style={{ padding:'22px 24px 0', display:'flex', alignItems:'flex-start', justifyContent:'space-between' }}>
                  <div>
                    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
                      <div style={{ width:32, height:32, background:'#2563eb', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:12, color:'#fff' }}>Rx</div>
                      <h2 style={{ margin:0, fontSize:18, fontWeight:800, color:'#111827' }}>Upload Prescription</h2>
                    </div>
                    <p style={{ margin:0, fontSize:13, color:'#6b7280' }}>A licensed pharmacist will review within 2 hours.</p>
                  </div>
                  <button onClick={closeRxModal} style={{ background:'none', border:'none', cursor:'pointer', color:'#9ca3af', padding:4, display:'flex', marginLeft:8 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>

                <form onSubmit={handleRxSubmit} style={{ padding:24, display:'flex', flexDirection:'column', gap:16 }}>
                  {/* Drop zone */}
                  <div
                    onDragOver={e => { e.preventDefault(); setRxDrag(true) }}
                    onDragLeave={() => setRxDrag(false)}
                    onDrop={handleRxDrop}
                    onClick={() => !rxFile && rxFileRef.current?.click()}
                    style={{ border:`2px dashed ${rxDrag ? '#2563eb' : rxFile ? '#10b981' : '#d1d5db'}`, borderRadius:12, padding:'24px 16px', textAlign:'center', cursor: rxFile ? 'default' : 'pointer', background: rxDrag ? '#eff6ff' : rxFile ? '#f0fdf4' : '#fafafa', transition:'border-color .15s,background .15s' }}
                  >
                    <input ref={rxFileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" style={{ display:'none' }} onChange={handleRxFileChange} />
                    {rxFile ? (
                      <div style={{ display:'flex', alignItems:'center', gap:12, justifyContent:'center' }}>
                        <div style={{ width:40, height:40, background:'#dcfce7', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', color:'#16a34a', flexShrink:0 }}>
                          {rxFile.type === 'application/pdf'
                            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                          }
                        </div>
                        <div style={{ textAlign:'left' }}>
                          <div style={{ fontSize:14, fontWeight:600, color:'#111827' }}>{rxFile.name}</div>
                          <div style={{ fontSize:12, color:'#6b7280' }}>{formatBytes(rxFile.size)}</div>
                        </div>
                        <button type="button" onClick={e => { e.stopPropagation(); setRxFile(null); if (rxFileRef.current) rxFileRef.current.value='' }}
                          style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'#9ca3af', padding:4, display:'flex' }}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div style={{ width:44, height:44, background:'#eff6ff', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 10px', color:'#2563eb' }}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        </div>
                        <div style={{ fontSize:14, fontWeight:600, color:'#374151', marginBottom:4 }}>
                          Drop your file here, or <span style={{ color:'#2563eb' }}>browse</span>
                        </div>
                        <div style={{ fontSize:12, color:'#9ca3af' }}>JPG, PNG, WebP or PDF · Max 10 MB</div>
                      </>
                    )}
                  </div>

                  {/* Notes */}
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    <label style={{ fontSize:13, fontWeight:600, color:'#374151' }}>
                      Notes <span style={{ fontWeight:400, color:'#9ca3af' }}>(optional)</span>
                    </label>
                    <textarea rows={2} placeholder="e.g. Amoxicillin 500mg refill — from Dr. Osagie" value={rxNotes} onChange={e => setRxNotes(e.target.value)}
                      style={{ padding:'10px 14px', border:'1.5px solid #e5e7eb', borderRadius:8, fontSize:14, color:'#111827', outline:'none', width:'100%', boxSizing:'border-box', fontFamily:'inherit', resize:'vertical', lineHeight:1.5 }}
                      onFocus={e => { e.target.style.borderColor='#2563eb'; e.target.style.boxShadow='0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor='#e5e7eb'; e.target.style.boxShadow='none' }}
                    />
                  </div>

                  {rxError && (
                    <div style={{ display:'flex', alignItems:'center', gap:8, background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#b91c1c' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                      {rxError}
                    </div>
                  )}

                  <button type="submit" disabled={rxStep === 'submitting' || !rxFile}
                    style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'12px', background: rxStep==='submitting' || !rxFile ? '#93c5fd' : '#2563eb', color:'#fff', fontSize:15, fontWeight:700, border:'none', borderRadius:8, cursor: rxStep==='submitting' || !rxFile ? 'not-allowed' : 'pointer', fontFamily:'inherit' }}>
                    {rxStep === 'submitting' ? <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation:'rxspin .7s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                      Sending prescription…
                    </> : <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      Submit Prescription
                    </>}
                  </button>

                  <p style={{ margin:0, fontSize:12, color:'#9ca3af', textAlign:'center', lineHeight:1.6 }}>
                    Already have an account?{' '}
                    <Link href="/auth/login" onClick={closeRxModal} style={{ color:'#2563eb', textDecoration:'none', fontWeight:600 }}>Sign in</Link>
                    {' '}to track your prescription status.
                  </p>
                </form>
              </>
            )}

            {/* ── Step: register prompt ── */}
            {rxStep === 'register-prompt' && (
              <div style={{ padding:32, textAlign:'center' }}>
                {/* Success tick */}
                <div style={{ width:68, height:68, background:'#dcfce7', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px', color:'#16a34a' }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 8px' }}>Prescription received!</h2>
                <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 6px', lineHeight:1.65 }}>
                  <strong>{rxFile?.name}</strong> has been captured. A licensed pharmacist will review it shortly.
                </p>
                <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 24px', lineHeight:1.65 }}>
                  Create a free account to <strong>track your prescription status</strong>, get notified when it&apos;s approved, and manage future refills in one place.
                </p>

                {/* CTA */}
                <Link href={`/auth/register`} onClick={closeRxModal}
                  style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'13px', background:'#2563eb', color:'#fff', fontSize:15, fontWeight:700, borderRadius:10, textDecoration:'none', marginBottom:10 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                  Create free account
                </Link>

                <a
                  href={`https://wa.me/2348100823124?text=${encodeURIComponent(`Hello PharmaCare! I just uploaded a prescription: ${rxFile?.name}${rxNotes ? ` — ${rxNotes}` : ''}. Please review and confirm.`)}`}
                  target="_blank" rel="noopener noreferrer" onClick={closeRxModal}
                  style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'12px', background:'#f0fdf4', border:'1.5px solid #bbf7d0', color:'#166534', fontSize:14, fontWeight:600, borderRadius:10, textDecoration:'none', marginBottom:16 }}>
                  <svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor"><path d="M16 1C7.716 1 1 7.716 1 16c0 2.628.673 5.112 1.958 7.29L1 31l7.917-2.077A14.93 14.93 0 0016 31c8.284 0 15-6.716 15-15S24.284 1 16 1zm0 27.273a12.22 12.22 0 01-6.24-1.712l-.448-.266-4.641.972 1.155-4.52-.292-.465A12.22 12.22 0 013.727 16C3.727 9.748 8.748 4.727 16 4.727S28.273 9.748 28.273 16 23.252 28.273 16 28.273z"/><path d="M22.11 19.16c-.37-.185-2.19-1.08-2.53-1.203-.34-.124-.587-.185-.834.185-.247.37-.956 1.203-1.172 1.45-.216.247-.432.278-.802.093-.37-.185-1.563-.576-2.977-1.839-1.1-.981-1.843-2.193-2.06-2.563-.216-.37-.023-.57.162-.753.167-.166.37-.432.555-.648.185-.216.246-.37.37-.617.123-.247.061-.463-.031-.648-.093-.185-.834-2.01-1.143-2.75-.3-.72-.607-.622-.834-.633l-.71-.013c-.247 0-.648.093-.988.463s-1.296 1.266-1.296 3.088c0 1.822 1.327 3.583 1.512 3.83.185.247 2.607 3.982 6.317 5.585.883.38 1.571.608 2.108.779.886.282 1.692.242 2.33.146.71-.106 2.19-.895 2.499-1.76.308-.864.308-1.604.216-1.76-.093-.154-.34-.247-.71-.432z"/></svg>
                  Continue via WhatsApp instead
                </a>

                <button onClick={closeRxModal} style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, color:'#9ca3af' }}>
                  Maybe later
                </button>
              </div>
            )}

            {/* ── Step: done (logged-in user) ── */}
            {rxStep === 'done' && (
              <div style={{ padding:32, textAlign:'center' }}>
                <div style={{ width:68, height:68, background:'#dcfce7', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px', color:'#16a34a' }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 8px' }}>Prescription submitted!</h2>
                <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 24px', lineHeight:1.65 }}>
                  Your pharmacist will review it within 2 hours. You can track the status in your account.
                </p>
                <Link href="/account" onClick={closeRxModal}
                  style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', padding:'12px 28px', background:'#2563eb', color:'#fff', fontSize:14, fontWeight:700, borderRadius:9, textDecoration:'none', marginBottom:10 }}>
                  View in my account →
                </Link>
                <br />
                <button onClick={closeRxModal} style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, color:'#9ca3af', marginTop:8 }}>Close</button>
              </div>
            )}

          </div>
        </div>
      )}

      <style>{`@keyframes rxspin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
