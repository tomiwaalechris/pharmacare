'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { isConfigured, createClient, formatNaira, formatDate, type OrderStatus } from '@/lib/supabase'
import { StoreHeader } from '@/components/StoreHeader'
import { StoreFooter } from '@/components/StoreFooter'

type Tab = 'overview' | 'orders' | 'prescriptions' | 'settings'

interface Order { id: string; status: OrderStatus; total_cents: number; placed_at: string; item_count?: number }
interface Prescription { id: string; status: string; created_at: string; notes?: string; document_url?: string | null }

const DEMO_ORDERS: Order[] = [
  { id: 'ORD-2026-001', status: 'delivered', total_cents: 450000, placed_at: new Date(Date.now() - 5 * 86400000).toISOString(), item_count: 3 },
  { id: 'ORD-2026-002', status: 'shipped',   total_cents: 220000, placed_at: new Date(Date.now() - 2 * 86400000).toISOString(), item_count: 1 },
  { id: 'ORD-2026-003', status: 'processing',total_cents: 185000, placed_at: new Date(Date.now() - 86400000).toISOString(),    item_count: 2 },
]
const DEMO_RX: Prescription[] = [
  { id: 'RX-001', status: 'approved',  created_at: new Date(Date.now() - 7 * 86400000).toISOString(), notes: 'Metformin 500mg — 3 months supply', document_url: '#' },
  { id: 'RX-002', status: 'reviewing', created_at: new Date(Date.now() - 86400000).toISOString(),     notes: 'Uploaded for review', document_url: '#' },
]

const STATUS_BG: Record<string, string> = { pending:'#fef3c7',processing:'#dbeafe',paid:'#dbeafe',shipped:'#ede9fe',delivered:'#dcfce7',cancelled:'#fee2e2',approved:'#dcfce7',reviewing:'#fef3c7',rejected:'#fee2e2',uploaded:'#eff6ff' }
const STATUS_FG: Record<string, string> = { pending:'#92400e',processing:'#1e40af',paid:'#1e40af',shipped:'#5b21b6',delivered:'#166534',cancelled:'#991b1b',approved:'#166534',reviewing:'#92400e',rejected:'#991b1b',uploaded:'#1e40af' }

const NAV: [Tab, string, string][] = [
  ['overview',      'Overview',       'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'],
  ['orders',        'My Orders',      'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z'],
  ['prescriptions', 'Prescriptions',  'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'],
  ['settings',      'Settings',       'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z'],
]

export default function AccountPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('overview')
  const [userId, setUserId] = useState('')
  const [userName, setUserName] = useState('Customer')
  const [userEmail, setUserEmail] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
  const [loading, setLoading] = useState(true)
  const [authChecked, setAuthChecked] = useState(false)

  // Upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadNotes, setUploadNotes] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Settings state
  const [settingsName, setSettingsName] = useState('')
  const [settingsPhone, setSettingsPhone] = useState('')
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsMsg, setSettingsMsg] = useState('')

  const demo = !isConfigured()

  const loadPrescriptions = useCallback(async (uid: string) => {
    if (demo) { setPrescriptions(DEMO_RX); return }
    const supabase = createClient()
    const { data } = await supabase
      .from('prescriptions')
      .select('id,status,created_at,notes,document_url')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(20)
    setPrescriptions((data as Prescription[]) || [])
  }, [demo])

  useEffect(() => {
    async function init() {
      if (demo) {
        setUserId('demo-user')
        setUserName('Amina Bello'); setUserEmail('amina@example.com')
        setSettingsName('Amina Bello'); setOrders(DEMO_ORDERS)
        await loadPrescriptions('demo-user')
        setAuthChecked(true); setLoading(false); return
      }
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { router.replace('/auth/login'); return }
        const name = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Customer'
        setUserId(user.id)
        setUserEmail(user.email || ''); setUserName(name); setSettingsName(name)
        setSettingsPhone(user.user_metadata?.phone || '')
        setAuthChecked(true)
        const { data: ords } = await supabase
          .from('orders').select('id,status,total_cents,placed_at')
          .eq('user_id', user.id).order('placed_at', { ascending: false }).limit(20)
        setOrders((ords as Order[]) || [])
        await loadPrescriptions(user.id)
      } catch { router.replace('/auth/login') }
      finally { setLoading(false) }
    }
    init()
  }, [router, demo, loadPrescriptions])

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!uploadFile) { setUploadError('Please select a file.'); return }
    setUploading(true); setUploadError('')

    if (demo) {
      await new Promise(r => setTimeout(r, 1200))
      const newRx: Prescription = {
        id: `RX-${String(Date.now()).slice(-4)}`,
        status: 'uploaded',
        created_at: new Date().toISOString(),
        notes: uploadNotes || uploadFile.name,
        document_url: '#',
      }
      setPrescriptions(prev => [newRx, ...prev])
      setUploadFile(null); setUploadNotes(''); setUploading(false)
      return
    }

    try {
      const supabase = createClient()
      const ext = uploadFile.name.split('.').pop()
      const path = `${userId}/${Date.now()}.${ext}`

      // Upload file to storage bucket "prescriptions"
      const { error: storageErr } = await supabase.storage
        .from('prescriptions')
        .upload(path, uploadFile, { upsert: false })
      if (storageErr) throw storageErr

      const { data: { publicUrl } } = supabase.storage
        .from('prescriptions')
        .getPublicUrl(path)

      // Insert DB record
      const { error: dbErr } = await supabase.from('prescriptions').insert({
        user_id: userId,
        document_url: publicUrl,
        notes: uploadNotes || uploadFile.name,
        status: 'uploaded',
      })
      if (dbErr) throw dbErr

      await loadPrescriptions(userId)
      setUploadFile(null); setUploadNotes('')
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault(); setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && isValidFile(file)) setUploadFile(file)
    else setUploadError('Only images (JPG, PNG) and PDF files are accepted.')
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (isValidFile(file)) { setUploadFile(file); setUploadError('') }
    else setUploadError('Only images (JPG, PNG) and PDF files are accepted.')
  }

  function isValidFile(file: File) {
    return ['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)
  }

  function formatBytes(bytes: number) {
    return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024*1024)).toFixed(1)} MB`
  }

  async function handleSignOut() {
    if (!demo) { const s = createClient(); await s.auth.signOut() }
    router.push('/')
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault(); setSettingsSaving(true); setSettingsMsg('')
    if (demo) {
      await new Promise(r => setTimeout(r, 600))
      setUserName(settingsName); setSettingsMsg('Profile updated.'); setSettingsSaving(false); return
    }
    try {
      const s = createClient()
      const { error } = await s.auth.updateUser({ data: { full_name: settingsName, phone: settingsPhone } })
      if (error) throw error
      setUserName(settingsName); setSettingsMsg('Profile updated successfully.')
    } catch { setSettingsMsg('Failed to save. Please try again.') }
    finally { setSettingsSaving(false) }
  }

  const totalSpend = orders.reduce((s, o) => s + o.total_cents, 0)
  const pendingCount = orders.filter(o => ['pending','processing','paid','shipped'].includes(o.status)).length
  const inp = (extra?: object) => ({ padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', width: '100%', boxSizing: 'border-box' as const, fontFamily: 'inherit', background: '#fff', ...extra })

  if (!authChecked || loading) return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', background:'#f8fafc', fontFamily:"'Inter', system-ui, sans-serif" }}>
      <StoreHeader />
      <main style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14, color:'#6b7280', fontSize:14 }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" style={{ animation:'spin .8s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
        Loading your account…
      </main>
      <StoreFooter />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', background:'#f8fafc', fontFamily:"'Inter', system-ui, sans-serif" }}>
      <StoreHeader />

      <main style={{ flex:1, padding:'36px 24px 64px' }}>
        <div style={{ maxWidth:1080, margin:'0 auto', display:'grid', gridTemplateColumns:'220px 1fr', gap:24, alignItems:'start' }} className="account-grid">

          {/* Sidebar */}
          <aside style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:16, padding:'24px 16px 20px', display:'flex', flexDirection:'column', alignItems:'center', position:'sticky', top:24 }}>
            <div style={{ width:60, height:60, borderRadius:'50%', background:'linear-gradient(135deg,#2563eb,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:800, color:'#fff', marginBottom:10 }}>
              {userName.charAt(0).toUpperCase()}
            </div>
            <div style={{ fontSize:14, fontWeight:700, color:'#111827', marginBottom:2, textAlign:'center' }}>{userName}</div>
            <div style={{ fontSize:11.5, color:'#9ca3af', marginBottom:20, textAlign:'center', wordBreak:'break-all' }}>{userEmail}</div>
            <nav style={{ width:'100%', display:'flex', flexDirection:'column', gap:2 }}>
              {NAV.map(([id, label, path]) => (
                <button key={id} onClick={() => setTab(id)}
                  style={{ width:'100%', display:'flex', alignItems:'center', gap:9, padding:'9px 12px', borderRadius:8, fontSize:13.5, fontWeight:tab===id?600:500, color:tab===id?'#2563eb':'#6b7280', background:tab===id?'#eff6ff':'none', border:'none', cursor:'pointer', textAlign:'left' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={path} strokeLinecap="round" strokeLinejoin="round"/></svg>
                  {label}
                  {id === 'prescriptions' && prescriptions.filter(r => r.status === 'reviewing').length > 0 && (
                    <span style={{ marginLeft:'auto', width:18, height:18, borderRadius:'50%', background:'#2563eb', color:'#fff', fontSize:10, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      {prescriptions.filter(r => r.status === 'reviewing').length}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <button onClick={handleSignOut} style={{ marginTop:18, width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'9px', border:'1.5px solid #fecaca', borderRadius:8, fontSize:13, fontWeight:500, color:'#ef4444', background:'none', cursor:'pointer' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
              Sign out
            </button>
          </aside>

          {/* Content */}
          <div style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:16, minHeight:480 }}>
            <div style={{ padding:'28px 32px' }} className="account-content-pad">

              {/* ── Overview ── */}
              {tab === 'overview' && <>
                <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 4px' }}>Hello, {userName.split(' ')[0]} 👋</h2>
                <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 24px' }}>Here&apos;s a summary of your account.</p>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:28 }} className="stats-grid">
                  {([
                    [orders.length,           'Total orders'],
                    [pendingCount,            'In progress'],
                    [prescriptions.length,    'Prescriptions'],
                    [formatNaira(totalSpend), 'Total spent'],
                  ] as [number|string, string][]).map(([val, label]) => (
                    <div key={label} style={{ background:'#f8fafc', border:'1px solid #e5e7eb', borderRadius:12, padding:16 }}>
                      <div style={{ fontSize:typeof val==='number'?24:17, fontWeight:800, color:'#111827', marginBottom:2 }}>{val}</div>
                      <div style={{ fontSize:12, color:'#6b7280' }}>{label}</div>
                    </div>
                  ))}
                </div>
                {orders.length > 0 ? <>
                  <div style={{ fontSize:12, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:12 }}>Recent orders</div>
                  <OrderList orders={orders.slice(0,3)} />
                  <button onClick={() => setTab('orders')} style={{ background:'none', border:'none', cursor:'pointer', color:'#2563eb', fontSize:13, fontWeight:600, padding:'12px 0 0' }}>View all orders →</button>
                </> : (
                  <EmptyState icon="cart" message="No orders yet.">
                    <Link href="/" style={{ padding:'9px 20px', background:'#2563eb', color:'#fff', borderRadius:8, fontSize:13, fontWeight:600, textDecoration:'none' }}>Browse medicines</Link>
                  </EmptyState>
                )}
              </>}

              {/* ── Orders ── */}
              {tab === 'orders' && <>
                <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 20px' }}>My Orders</h2>
                {orders.length === 0
                  ? <EmptyState icon="cart" message="No orders yet."><Link href="/" style={{ padding:'9px 20px', background:'#2563eb', color:'#fff', borderRadius:8, fontSize:13, fontWeight:600, textDecoration:'none' }}>Shop now</Link></EmptyState>
                  : <OrderList orders={orders} />
                }
              </>}

              {/* ── Prescriptions ── */}
              {tab === 'prescriptions' && <>
                <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 6px' }}>Prescriptions</h2>
                <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 24px' }}>Upload a photo or PDF of your doctor&apos;s prescription. Our pharmacists will review it within 2 hours.</p>

                {/* Upload form */}
                <form onSubmit={handleUpload} style={{ background:'#f8fafc', border:'1px solid #e5e7eb', borderRadius:14, padding:24, marginBottom:28 }}>
                  <div style={{ fontSize:13, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:16 }}>Upload new prescription</div>

                  {/* Drop zone */}
                  <div
                    onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleFileDrop}
                    onClick={() => !uploadFile && fileInputRef.current?.click()}
                    style={{ border:`2px dashed ${dragOver ? '#2563eb' : uploadFile ? '#10b981' : '#d1d5db'}`, borderRadius:12, padding:'28px 20px', textAlign:'center', cursor:uploadFile ? 'default' : 'pointer', background:dragOver ? '#eff6ff' : uploadFile ? '#f0fdf4' : '#fff', transition:'border-color .15s, background .15s', marginBottom:14 }}>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" style={{ display:'none' }} onChange={handleFileChange} />

                    {uploadFile ? (
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:12 }}>
                        <div style={{ width:40, height:40, background:'#dcfce7', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', color:'#16a34a', flexShrink:0 }}>
                          {uploadFile.type === 'application/pdf'
                            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                          }
                        </div>
                        <div style={{ textAlign:'left' }}>
                          <div style={{ fontSize:14, fontWeight:600, color:'#111827' }}>{uploadFile.name}</div>
                          <div style={{ fontSize:12, color:'#6b7280' }}>{formatBytes(uploadFile.size)}</div>
                        </div>
                        <button type="button" onClick={e => { e.stopPropagation(); setUploadFile(null); if (fileInputRef.current) fileInputRef.current.value = '' }}
                          style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'#9ca3af', padding:4, display:'flex' }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div style={{ width:48, height:48, background:'#eff6ff', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px', color:'#2563eb' }}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        </div>
                        <div style={{ fontSize:14, fontWeight:600, color:'#374151', marginBottom:4 }}>Drop your file here, or <span style={{ color:'#2563eb' }}>browse</span></div>
                        <div style={{ fontSize:12, color:'#9ca3af' }}>JPG, PNG, WebP or PDF · Max 10 MB</div>
                      </>
                    )}
                  </div>

                  {/* Notes */}
                  <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
                    <label style={{ fontSize:13, fontWeight:600, color:'#374151' }}>
                      Notes <span style={{ fontWeight:400, color:'#9ca3af' }}>(optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Metformin 500mg, 3-month supply — for Dr. Adeyemi's refill"
                      value={uploadNotes}
                      onChange={e => setUploadNotes(e.target.value)}
                      style={{ ...inp(), resize:'vertical', lineHeight:1.5 }}
                      onFocus={e => { e.target.style.borderColor='#2563eb'; e.target.style.boxShadow='0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor='#e5e7eb'; e.target.style.boxShadow='none' }}
                    />
                  </div>

                  {uploadError && (
                    <div style={{ display:'flex', alignItems:'center', gap:8, background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#b91c1c', marginBottom:14 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                      {uploadError}
                    </div>
                  )}

                  <button type="submit" disabled={uploading || !uploadFile}
                    style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'10px 22px', background: uploading || !uploadFile ? '#93c5fd' : '#2563eb', color:'#fff', fontSize:14, fontWeight:600, border:'none', borderRadius:8, cursor: uploading || !uploadFile ? 'not-allowed' : 'pointer', fontFamily:'inherit' }}>
                    {uploading ? <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation:'spin .7s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                      Uploading…
                    </> : <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      Submit Prescription
                    </>}
                  </button>
                </form>

                {/* Prescription history */}
                {prescriptions.length > 0 && <>
                  <div style={{ fontSize:12, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:12 }}>Submission history</div>
                  <div style={{ border:'1px solid #e5e7eb', borderRadius:12, overflow:'hidden' }}>
                    {prescriptions.map((rx, i) => (
                      <div key={rx.id} style={{ display:'flex', alignItems:'center', gap:14, padding:'14px 18px', borderBottom:i < prescriptions.length - 1 ? '1px solid #f3f4f6' : 'none', flexWrap:'wrap' as const }}>
                        {/* Icon */}
                        <div style={{ width:36, height:36, background:'#f1f5f9', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color:'#6b7280' }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                        </div>
                        <div style={{ flex:1, minWidth:80 }}>
                          <div style={{ fontSize:13.5, fontWeight:600, color:'#111827' }}>{rx.id}</div>
                          {rx.notes && <div style={{ fontSize:12, color:'#9ca3af', marginTop:2 }}>{rx.notes}</div>}
                        </div>
                        <div style={{ fontSize:12.5, color:'#9ca3af', whiteSpace:'nowrap' as const }}>{formatDate(rx.created_at)}</div>
                        <span style={{ fontSize:11, fontWeight:600, padding:'3px 10px', borderRadius:99, background:STATUS_BG[rx.status]||'#f3f4f6', color:STATUS_FG[rx.status]||'#374151', textTransform:'capitalize', whiteSpace:'nowrap' as const }}>
                          {rx.status}
                        </span>
                        {rx.document_url && rx.document_url !== '#' && (
                          <a href={rx.document_url} target="_blank" rel="noopener noreferrer"
                            style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#2563eb', textDecoration:'none', whiteSpace:'nowrap' as const }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                            View
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </>}

                {prescriptions.length === 0 && !uploading && (
                  <div style={{ textAlign:'center', padding:'24px 0', color:'#9ca3af', fontSize:13 }}>
                    No submissions yet. Upload your first prescription above.
                  </div>
                )}
              </>}

              {/* ── Settings ── */}
              {tab === 'settings' && <>
                <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 24px' }}>Account Settings</h2>
                <form onSubmit={handleSaveSettings} style={{ display:'flex', flexDirection:'column', gap:16, maxWidth:480, paddingBottom:28, borderBottom:'1px solid #f3f4f6' }}>
                  <div style={{ fontSize:12, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:4 }}>Profile</div>
                  <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                    <label style={{ fontSize:13, fontWeight:600, color:'#374151' }}>Full name</label>
                    <input type="text" required value={settingsName} onChange={e => setSettingsName(e.target.value)} style={inp()}
                      onFocus={e => { e.target.style.borderColor='#2563eb'; e.target.style.boxShadow='0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor='#e5e7eb'; e.target.style.boxShadow='none' }}
                    />
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                    <label style={{ fontSize:13, fontWeight:600, color:'#374151' }}>Email address</label>
                    <input type="email" value={userEmail} disabled style={inp({ background:'#f9fafb', color:'#9ca3af' })} />
                    <span style={{ fontSize:12, color:'#9ca3af' }}>Email cannot be changed here.</span>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                    <label style={{ fontSize:13, fontWeight:600, color:'#374151' }}>Phone number</label>
                    <input type="tel" placeholder="+234 800 000 0000" value={settingsPhone} onChange={e => setSettingsPhone(e.target.value)} style={inp()}
                      onFocus={e => { e.target.style.borderColor='#2563eb'; e.target.style.boxShadow='0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor='#e5e7eb'; e.target.style.boxShadow='none' }}
                    />
                  </div>
                  {settingsMsg && (
                    <div style={{ borderRadius:8, padding:'10px 14px', fontSize:13, background:settingsMsg.includes('updated')||settingsMsg.includes('success')?'#f0fdf4':'#fef2f2', border:`1px solid ${settingsMsg.includes('updated')||settingsMsg.includes('success')?'#bbf7d0':'#fecaca'}`, color:settingsMsg.includes('updated')||settingsMsg.includes('success')?'#166534':'#b91c1c' }}>
                      {settingsMsg}
                    </div>
                  )}
                  <button type="submit" disabled={settingsSaving} style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'10px 24px', background:settingsSaving?'#93c5fd':'#2563eb', color:'#fff', fontSize:14, fontWeight:600, border:'none', borderRadius:8, cursor:settingsSaving?'not-allowed':'pointer', fontFamily:'inherit', width:'fit-content' }}>
                    {settingsSaving ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation:'spin .7s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>Saving…</> : 'Save changes'}
                  </button>
                </form>
                <div style={{ paddingTop:24 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:8 }}>Sign out</div>
                  <p style={{ fontSize:13.5, color:'#6b7280', margin:'0 0 14px' }}>You&apos;ll need to sign in again to access your account.</p>
                  <button onClick={handleSignOut} style={{ padding:'9px 20px', border:'1.5px solid #fecaca', borderRadius:8, background:'none', fontSize:13.5, fontWeight:500, color:'#ef4444', cursor:'pointer' }}>
                    Sign out of account
                  </button>
                </div>
              </>}

            </div>
          </div>
        </div>
      </main>

      <StoreFooter />
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) { .account-grid { grid-template-columns: 1fr !important; } }
        @media (max-width: 560px) { .stats-grid { grid-template-columns: repeat(2,1fr) !important; } .account-content-pad { padding: 20px !important; } }
      `}</style>
    </div>
  )
}

function OrderList({ orders }: { orders: { id: string; status: string; total_cents: number; placed_at: string; item_count?: number }[] }) {
  const STATUS_BG: Record<string,string> = { pending:'#fef3c7',processing:'#dbeafe',paid:'#dbeafe',shipped:'#ede9fe',delivered:'#dcfce7',cancelled:'#fee2e2' }
  const STATUS_FG: Record<string,string> = { pending:'#92400e',processing:'#1e40af',paid:'#1e40af',shipped:'#5b21b6',delivered:'#166534',cancelled:'#991b1b' }
  return (
    <div style={{ border:'1px solid #e5e7eb', borderRadius:12, overflow:'hidden' }}>
      {orders.map((order, i) => (
        <div key={order.id} style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 18px', borderBottom: i < orders.length - 1 ? '1px solid #f3f4f6' : 'none', flexWrap:'wrap' as const }}>
          <div style={{ flex:1, minWidth:90 }}>
            <div style={{ fontSize:13.5, fontWeight:600, color:'#111827' }}>{order.id}</div>
            {order.item_count && <div style={{ fontSize:11.5, color:'#9ca3af', marginTop:2 }}>{order.item_count} item{order.item_count !== 1 ? 's' : ''}</div>}
          </div>
          <div style={{ fontSize:13, color:'#9ca3af', whiteSpace:'nowrap' as const }}>{formatDate(order.placed_at)}</div>
          <div style={{ fontSize:13.5, fontWeight:600, color:'#111827', whiteSpace:'nowrap' as const }}>{formatNaira(order.total_cents)}</div>
          <span style={{ fontSize:11, fontWeight:600, padding:'3px 10px', borderRadius:99, background:STATUS_BG[order.status]||'#f3f4f6', color:STATUS_FG[order.status]||'#374151', textTransform:'capitalize', whiteSpace:'nowrap' as const }}>{order.status}</span>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ icon, message, children }: { icon: 'cart' | 'doc'; message: string; children?: React.ReactNode }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10, padding:'40px 24px', color:'#9ca3af', fontSize:14, textAlign:'center' }}>
      {icon === 'cart'
        ? <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5"><path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" strokeLinecap="round" strokeLinejoin="round"/></svg>
        : <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round"/></svg>
      }
      <p style={{ margin:0 }}>{message}</p>
      {children}
    </div>
  )
}
