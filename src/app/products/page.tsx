'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatNaira, formatDate } from '@/lib/supabase'
import { showToast } from '@/components/Toast'

interface ImportRow {
  name: string; description: string; price: string; currency: string
  requires_rx: string; stock_qty: string; active: string; category_name: string
  image_urls_raw: string
  _error?: string
}

// Maps canonical field → accepted header aliases (all matched after normalization).
// Add new aliases here to support more spreadsheet formats.
const IMPORT_HEADER_ALIASES: Record<string, string[]> = {
  name: ['name', 'product name', 'item name'],
  description: ['description', 'product description', 'desc'],
  price: ['price', 'selling price', 'sale price', 'retail price', 'unit price'],
  currency: ['currency'],
  requires_rx: ['requires rx', 'requires_rx', 'rx', 'prescription', 'prescription required'],
  stock_qty: ['stock qty', 'stock_qty', 'stock', 'qty', 'quantity', 'opening stock'],
  active: ['active', 'enabled'],
  not_for_selling: ['not for selling'], // inverted → active
  category_name: ['category name', 'category_name', 'category'],
  image_urls: ['image', 'images', 'image url', 'image urls', 'image_url', 'image_urls'],
}

// Normalize header to lowercase, strip parenthetical hints, collapse non-alphanumeric to single space.
// "MANAGE STOCK (1=yes 0=No)" → "manage stock", "Stock Qty" → "stock qty", "PRODUCT DESCRIPTION" → "product description"
function normalizeHeader(s: string): string {
  return s.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

// For a given list of real headers, return { canonicalField → actualHeader } mapping.
function resolveImportHeaders(headers: string[]): Record<string, string | undefined> {
  const byNormalized = new Map<string, string>()
  for (const h of headers) byNormalized.set(normalizeHeader(h), h)
  const resolved: Record<string, string | undefined> = {}
  for (const [canon, aliases] of Object.entries(IMPORT_HEADER_ALIASES)) {
    for (const a of aliases) {
      const match = byNormalized.get(normalizeHeader(a))
      if (match) { resolved[canon] = match; break }
    }
  }
  return resolved
}

// Split multiple image URLs on common separators (| , space, newline).
function splitImageUrls(raw: string): string[] {
  return raw
    .split(/[|,\n\r]+/)
    .map(s => s.trim())
    .filter(s => /^https?:\/\//i.test(s))
}

function buildImportRow(obj: Record<string, string>, map: Record<string, string | undefined>): ImportRow {
  const get = (k: string) => (map[k] ? String(obj[map[k] as string] ?? '').trim() : '')
  // `active` defaults to true; if source only has `not_for_selling`, invert it.
  let active = get('active')
  const notForSelling = get('not_for_selling')
  if (!active && notForSelling) {
    active = /^(1|true|yes)$/i.test(notForSelling) ? 'false' : 'true'
  }
  return {
    name: get('name'),
    description: get('description'),
    price: get('price'),
    currency: get('currency') || 'NGN',
    requires_rx: get('requires_rx') || 'false',
    stock_qty: get('stock_qty') || '0',
    active: active || 'true',
    category_name: get('category_name'),
    image_urls_raw: get('image_urls'),
  }
}

interface Product {
  id: string; name: string; description: string | null; price_cents: number
  currency?: string | null
  requires_rx: boolean; stock_qty: number; active: boolean; category_id: string | null
  image_urls: string[]; created_at: string; categories?: { name: string } | null
}
interface Category { id: string; name: string }

const MOCK_PRODS: Product[] = [
  { id:'1', name:'Amoxicillin 500mg',  description:'Broad-spectrum antibiotic',   price_cents:150000, requires_rx:true,  stock_qty:240,  active:true,  category_id:'c1', image_urls:[], created_at:new Date().toISOString(), categories:{name:'Antibiotics'} },
  { id:'2', name:'Paracetamol 500mg',  description:'Pain and fever relief',        price_cents:50000,  requires_rx:false, stock_qty:1200, active:true,  category_id:'c2', image_urls:[], created_at:new Date().toISOString(), categories:{name:'Pain Relief'} },
  { id:'3', name:'Metformin 850mg',    description:'Type 2 diabetes management',   price_cents:220000, requires_rx:true,  stock_qty:85,   active:true,  category_id:'c3', image_urls:[], created_at:new Date().toISOString(), categories:{name:'Diabetes'} },
  { id:'4', name:'Vitamin C 1000mg',   description:'Immune support supplement',    price_cents:80000,  requires_rx:false, stock_qty:3,    active:true,  category_id:'c4', image_urls:[], created_at:new Date().toISOString(), categories:{name:'Vitamins'} },
  { id:'5', name:'Lisinopril 10mg',    description:'ACE inhibitor hypertension',   price_cents:180000, requires_rx:true,  stock_qty:0,    active:false, category_id:'c5', image_urls:[], created_at:new Date().toISOString(), categories:{name:'Cardiovascular'} },
  { id:'6', name:'Ibuprofen 400mg',    description:'Anti-inflammatory relief',     price_cents:60000,  requires_rx:false, stock_qty:456,  active:true,  category_id:'c2', image_urls:[], created_at:new Date().toISOString(), categories:{name:'Pain Relief'} },
]
const MOCK_CATS: Category[] = [
  {id:'c1',name:'Antibiotics'},{id:'c2',name:'Pain Relief'},{id:'c3',name:'Diabetes'},{id:'c4',name:'Vitamins'},{id:'c5',name:'Cardiovascular'},
]
const BLANK = { name:'', description:'', price:'', currency:'NGN', requires_rx:false, stock_qty:'', active:true, category_id:'', image_urls:'' }

export default function ProductsPage() {
  const [products,   setProducts]   = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterActive, setFilterActive] = useState('all')
  const [filterRx,     setFilterRx]     = useState('all')
  const [showModal,    setShowModal]    = useState(false)
  const [editProd,     setEditProd]     = useState<Product|null>(null)
  const [form,         setForm]         = useState(BLANK)
  const [saving,       setSaving]       = useState(false)
  const [uploading,    setUploading]    = useState(false)
  const [delConfirm,   setDelConfirm]   = useState<string|null>(null)
  const [showImport,   setShowImport]   = useState(false)
  const [importRows,   setImportRows]   = useState<ImportRow[]>([])
  const [importing,    setImporting]    = useState(false)
  const [importParsed, setImportParsed] = useState(false)
  const demo = !isConfigured()

  const load = useCallback(async () => {
    if (demo) { setProducts(MOCK_PRODS); setCategories(MOCK_CATS); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      const [{ data:prods }, { data:cats }] = await Promise.all([
        sb.from('products').select('*, categories(name)').order('created_at',{ascending:false}),
        sb.from('categories').select('id,name').order('name'),
      ])
      setProducts(prods||[]); setCategories(cats||[])
    } catch(e){ console.error(e) }
    setLoading(false)
  }, [demo])

  useEffect(()=>{ load() },[load])

  const openAdd = () => { setEditProd(null); setForm(BLANK); setShowModal(true) }
  const openEdit = (p: Product) => {
    setEditProd(p)
    setForm({
      name:p.name,
      description:p.description||'',
      price:(p.price_cents/100).toFixed(2),
      currency:p.currency || 'NGN',
      requires_rx:p.requires_rx,
      stock_qty:p.stock_qty.toString(),
      active:p.active,
      category_id:p.category_id||'',
      image_urls:p.image_urls.join(', '),
    })
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    const payload = {
      name: form.name, description: form.description||null,
      price_cents: Math.round(parseFloat(form.price as string)*100),
      currency: (form.currency as string) || 'NGN',
      requires_rx: form.requires_rx, stock_qty: parseInt(form.stock_qty as string,10),
      active: form.active, category_id: form.category_id||null,
      image_urls: (form.image_urls as string).split(',').map(s=>s.trim()).filter(Boolean),
    }
    if (demo) {
      await new Promise(r=>setTimeout(r,600))
      const cat = categories.find(c=>c.id===payload.category_id)||null
      if (editProd) { setProducts(prev=>prev.map(p=>p.id===editProd.id?{...p,...payload,categories:cat}:p)); showToast('Product updated','success') }
      else { setProducts(prev=>[{...payload,id:Date.now().toString(),created_at:new Date().toISOString(),categories:cat},...prev]); showToast('Product added','success') }
      setShowModal(false); setSaving(false); return
    }
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      if (editProd) { await sb.from('products').update(payload).eq('id',editProd.id); showToast('Updated','success') }
      else          { await sb.from('products').insert(payload); showToast('Added','success') }
      setShowModal(false); load()
    } catch { showToast('Save failed','error') }
    setSaving(false)
  }

  const uploadProductImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    if (demo) {
      showToast('Image upload needs Supabase configured', 'info')
      return
    }
    setUploading(true)
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      const folder = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
        ? crypto.randomUUID()
        : `${Date.now()}`

      const uploadedUrls: string[] = []
      for (const file of Array.from(files)) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `products/${folder}/${safeName}`
        const { error: upErr } = await sb.storage
          .from('product-images')
          .upload(path, file, { upsert: true, contentType: file.type || undefined })
        if (upErr) throw upErr

        const { data } = sb.storage.from('product-images').getPublicUrl(path)
        if (!data?.publicUrl) throw new Error('Could not get public URL for uploaded image')
        uploadedUrls.push(data.publicUrl)
      }

      setForm((f) => {
        const current = (f.image_urls as string).split(',').map(s => s.trim()).filter(Boolean)
        const next = [...current, ...uploadedUrls]
        return { ...f, image_urls: next.join(', ') }
      })
      showToast(`Uploaded ${uploadedUrls.length} image${uploadedUrls.length === 1 ? '' : 's'}`, 'success')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Upload failed'
      showToast(`Upload failed: ${msg}`, 'error')
    } finally {
      setUploading(false)
    }
  }

  const removeImageUrl = (url: string) => {
    setForm((f) => {
      const next = (f.image_urls as string)
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .filter(u => u !== url)
      return { ...f, image_urls: next.join(', ') }
    })
  }

  const doDelete = async (id: string) => {
    if (demo) { setProducts(p=>p.filter(x=>x.id!==id)); showToast('Deleted','info'); setDelConfirm(null); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      await (await createClient()).from('products').delete().eq('id',id)
      showToast('Deleted','info'); load()
    } catch { showToast('Delete failed','error') }
    setDelConfirm(null)
  }

  const parseTruthy = (v: string) => /^(true|yes|1)$/i.test(v.trim())

  const parseImportFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase()
    let rawRows: Record<string, string>[] = []
    let headers: string[] = []

    if (ext === 'csv') {
      const text = await file.text()
      const lines = text.split(/\r?\n/).filter(Boolean)
      if (lines.length < 2) { showToast('CSV has no data rows', 'error'); return }
      const parseCsvLine = (line: string) => line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
      headers = parseCsvLine(lines[0])
      for (let i = 1; i < lines.length; i++) {
        const vals = parseCsvLine(lines[i])
        const obj: Record<string, string> = {}
        headers.forEach((h, j) => { obj[h] = vals[j] ?? '' })
        rawRows.push(obj)
      }
    } else {
      const { read, utils } = await import('xlsx')
      const buf = await file.arrayBuffer()
      const wb = read(buf)
      const ws = wb.Sheets[wb.SheetNames[0]]
      rawRows = utils.sheet_to_json<Record<string, string>>(ws, { defval: '', raw: false })
      headers = rawRows.length > 0 ? Object.keys(rawRows[0]) : []
    }

    const headerMap = resolveImportHeaders(headers)
    if (!headerMap.name || !headerMap.price) {
      showToast(
        `Missing required column${!headerMap.name && !headerMap.price ? 's' : ''}: ` +
        [!headerMap.name && 'name', !headerMap.price && 'price'].filter(Boolean).join(', '),
        'error',
      )
      return
    }

    const rows = rawRows.map(r => buildImportRow(r, headerMap))
      // drop completely empty rows
      .filter(r => r.name || r.price || r.category_name)
      .map(r => {
        if (!r.name) return { ...r, _error: 'Name is required' }
        if (!r.price || isNaN(parseFloat(r.price))) return { ...r, _error: 'Invalid price' }
        if (isNaN(parseInt(r.stock_qty, 10))) return { ...r, _error: 'Invalid stock qty' }
        return r
      })
    setImportRows(rows)
    setImportParsed(true)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    setImportRows([]); setImportParsed(false)
    try { await parseImportFile(file) }
    catch { showToast('Failed to parse file', 'error') }
  }

  const confirmImport = async () => {
    const valid = importRows.filter(r => !r._error)
    if (!valid.length) { showToast('No valid rows to import', 'error'); return }
    setImporting(true)

    // 1. Collect categories from rows that don't exist yet, and prepare to auto-create them.
    const existingCatByName = new Map(categories.map(c => [c.name.toLowerCase(), c]))
    const newCatNames = Array.from(
      new Set(
        valid
          .map(r => r.category_name.trim())
          .filter(n => n && !existingCatByName.has(n.toLowerCase())),
      ),
    )

    // Category list we'll use to resolve category_id — extended with any we create below.
    let catList: Category[] = categories

    const buildPayload = (r: ImportRow, catLookup: Map<string, Category>) => {
      const cat = catLookup.get(r.category_name.trim().toLowerCase())
      return {
        name: r.name,
        description: r.description || null,
        price_cents: Math.round(parseFloat(r.price) * 100),
        currency: (r.currency || 'NGN').slice(0, 3).toUpperCase(),
        requires_rx: parseTruthy(r.requires_rx),
        stock_qty: parseInt(r.stock_qty, 10) || 0,
        active: parseTruthy(r.active),
        category_id: cat?.id || null,
        image_urls: splitImageUrls(r.image_urls_raw),
      }
    }

    if (demo) {
      // In demo mode just fabricate category ids locally.
      const created: Category[] = newCatNames.map(name => ({ id: `cat-${Date.now()}-${Math.random()}`, name }))
      catList = [...categories, ...created]
      const catLookup = new Map(catList.map(c => [c.name.toLowerCase(), c]))
      setCategories(catList)
      const payloads = valid.map(r => buildPayload(r, catLookup))
      await new Promise(r => setTimeout(r, 400))
      setProducts(prev => [
        ...payloads.map(p => ({
          ...p,
          id: `${Date.now()}-${Math.random()}`,
          created_at: new Date().toISOString(),
          categories: catList.find(c => c.id === p.category_id) || null,
        })),
        ...prev,
      ])
      showToast(
        `Imported ${payloads.length} product${payloads.length > 1 ? 's' : ''}` +
          (newCatNames.length ? ` · ${newCatNames.length} new categor${newCatNames.length === 1 ? 'y' : 'ies'}` : ''),
        'success',
      )
      setShowImport(false); setImportRows([]); setImportParsed(false); setImporting(false); return
    }

    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()

      // 2. Auto-create missing categories (ignore conflicts via upsert on name).
      if (newCatNames.length) {
        const { data: inserted, error: catErr } = await sb
          .from('categories')
          .upsert(newCatNames.map(name => ({ name })), { onConflict: 'name' })
          .select('id, name')
        if (catErr) throw catErr
        catList = [...categories, ...(inserted || [])]
      }
      const catLookup = new Map(catList.map(c => [c.name.toLowerCase(), c]))
      const payloads = valid.map(r => buildPayload(r, catLookup))

      // 3. Chunk product inserts to keep payloads modest on large sheets.
      const CHUNK = 300
      let inserted = 0
      for (let i = 0; i < payloads.length; i += CHUNK) {
        const slice = payloads.slice(i, i + CHUNK)
        const { error } = await sb.from('products').insert(slice)
        if (error) throw error
        inserted += slice.length
      }

      showToast(
        `Imported ${inserted} product${inserted > 1 ? 's' : ''}` +
          (newCatNames.length ? ` · ${newCatNames.length} new categor${newCatNames.length === 1 ? 'y' : 'ies'}` : ''),
        'success',
      )
      setShowImport(false); setImportRows([]); setImportParsed(false); load()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Import failed'
      showToast(`Import failed: ${msg}`, 'error')
    }
    setImporting(false)
  }

  const downloadTemplate = () => {
    const csv = 'name,description,price,currency,requires_rx,stock_qty,active,category_name\nAmoxicillin 500mg,Broad-spectrum antibiotic,1500.00,NGN,true,100,true,Antibiotics\n'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'products_import_template.csv'
    a.click()
  }

  const filtered = products.filter(p => {
    const q = search.toLowerCase()
    const ms = p.name.toLowerCase().includes(q)||(p.description||'').toLowerCase().includes(q)
    const ma = filterActive==='all'||(filterActive==='active'?p.active:!p.active)
    const mr = filterRx==='all'||(filterRx==='rx'?p.requires_rx:!p.requires_rx)
    return ms&&ma&&mr
  })

  const stockBadge = (qty:number) => qty===0?'badge-danger':qty<10?'badge-warning':'badge-success'

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <div className="filter-tabs">
            {(['all','active','inactive'] as const).map(v=>(
              <button key={v} className={`filter-tab ${filterActive===v?'active':''}`} onClick={()=>setFilterActive(v)}>
                {v.charAt(0).toUpperCase()+v.slice(1)}
              </button>
            ))}
          </div>
          <div className="filter-tabs">
            {([['all','All'],['rx','Rx Only'],['otc','OTC']] as const).map(([v,l])=>(
            <button key={v} className={`filter-tab ${filterRx===v?'active':''}`} onClick={()=>setFilterRx(v)}>{l}</button>
          ))}
          </div>
          <button className="btn btn-secondary" onClick={()=>setShowImport(true)} style={{ flexShrink:0 }}>
            <UploadIcon/> <span>Import</span>
          </button>
          <button className="btn btn-primary" onClick={openAdd} id="add-product-btn" style={{ flexShrink:0 }}>
            <PlusIcon/> <span>Add</span>
          </button>
        </div>

        {/* Summary strip */}
        <div className="summary-strip">
          <span className="badge badge-muted">{products.length} total</span>
          <span className="badge badge-success">{products.filter(p=>p.active).length} active</span>
          <span className="badge badge-accent">{products.filter(p=>p.requires_rx).length} Rx</span>
          <span className="badge badge-danger">{products.filter(p=>p.stock_qty===0).length} out of stock</span>
          <span className="badge badge-warning">{products.filter(p=>p.stock_qty>0&&p.stock_qty<10).length} low stock</span>
        </div>

        {loading ? (
          <div style={{ display:'flex', justifyContent:'center', padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length===0 ? (
          <div className="card"><div className="empty-state"><h3>No products found</h3><p>Adjust your search or filters</p></div></div>
        ) : (
          <>
            {/* ── Desktop Table ── */}
            <div className="desktop-table table-container">
              <table>
                <thead><tr>
                  <th>Product</th><th>Category</th><th>Price</th>
                  <th>Stock</th><th>Type</th><th>Status</th><th>Created</th><th>Actions</th>
                </tr></thead>
                <tbody>
                  {filtered.map(p=>(
                    <tr key={p.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                          <div style={{ width:36,height:36,borderRadius:8,background:'var(--bg-hover)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0 }}>
                            {p.image_urls[0]?<img src={p.image_urls[0]} alt="" style={{ width:36,height:36,borderRadius:8,objectFit:'cover' }}/>:'💊'}
                          </div>
                          <div>
                            <div style={{ fontWeight:600, fontSize:13 }}>{p.name}</div>
                            <div style={{ color:'var(--text-muted)', fontSize:11, maxWidth:180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.description||'—'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color:'var(--text-secondary)', fontSize:12 }}>{p.categories?.name||'—'}</td>
                      <td style={{ fontWeight:700 }}>{formatNaira(p.price_cents)}</td>
                      <td><span className={`badge ${stockBadge(p.stock_qty)}`}>{p.stock_qty}</span></td>
                      <td><span className={`badge ${p.requires_rx?'badge-accent':'badge-muted'}`}>{p.requires_rx?'Rx':'OTC'}</span></td>
                      <td><span className={`badge ${p.active?'badge-success':'badge-muted'}`}>{p.active?'Active':'Off'}</span></td>
                      <td style={{ color:'var(--text-muted)', fontSize:11 }}>{formatDate(p.created_at)}</td>
                      <td>
                        <div style={{ display:'flex', gap:6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={()=>openEdit(p)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={()=>setDelConfirm(p.id)}>Del</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ── Mobile Cards ── */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(p=>(
                <div key={p.id} className="mobile-row-card">
                  <div style={{ display:'flex', alignItems:'flex-start', gap:12 }}>
                    <div style={{ width:44,height:44,borderRadius:10,background:'var(--bg-hover)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0 }}>
                      {p.image_urls[0]?<img src={p.image_urls[0]} alt="" style={{ width:44,height:44,borderRadius:10,objectFit:'cover' }}/>:'💊'}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:14, marginBottom:4 }}>{p.name}</div>
                      <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:8, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.description||'—'}</div>
                      <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                        <span className={`badge ${stockBadge(p.stock_qty)}`}>Stock: {p.stock_qty}</span>
                        <span className={`badge ${p.requires_rx?'badge-accent':'badge-muted'}`}>{p.requires_rx?'Rx':'OTC'}</span>
                        <span className={`badge ${p.active?'badge-success':'badge-muted'}`}>{p.active?'Active':'Inactive'}</span>
                        {p.categories && <span className="badge badge-info">{p.categories.name}</span>}
                      </div>
                    </div>
                    <div style={{ fontWeight:800, fontSize:14, color:'var(--text-primary)', flexShrink:0 }}>{formatNaira(p.price_cents)}</div>
                  </div>
                  <div style={{ display:'flex', gap:8, marginTop:12, paddingTop:10, borderTop:'1px solid var(--border)' }}>
                    <button className="btn btn-secondary btn-sm" style={{ flex:1 }} onClick={()=>openEdit(p)}>Edit</button>
                    <button className="btn btn-danger btn-sm" style={{ flex:1 }} onClick={()=>setDelConfirm(p.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── Add/Edit Modal ── */}
        {showModal && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget) setShowModal(false)}}>
            <div className="modal modal-lg">
              <div className="modal-handle"/>
              <div style={{ padding:'18px 20px 14px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16, fontWeight:700 }}>{editProd?'Edit Product':'Add Product'}</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSave} style={{ padding:'18px 20px' }}>
                <div className="form-grid">
                  <div className="form-col-full">
                    <label className="input-label">Product Name *</label>
                    <input required className="input" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Amoxicillin 500mg"/>
                  </div>
                  <div className="form-col-full">
                    <label className="input-label">Description</label>
                    <textarea className="input" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Brief description"/>
                  </div>
                  <div>
                    <label className="input-label">Price (₦) *</label>
                    <input required type="number" min="0" step="0.01" className="input" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} placeholder="0.00"/>
                  </div>
                  <div>
                    <label className="input-label">Currency</label>
                    <select className="input" value={form.currency} onChange={e=>setForm(f=>({...f,currency:e.target.value}))}>
                      <option value="NGN">NGN</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                  <div>
                    <label className="input-label">Stock Qty *</label>
                    <input required type="number" min="0" className="input" value={form.stock_qty} onChange={e=>setForm(f=>({...f,stock_qty:e.target.value}))} placeholder="0"/>
                  </div>
                  <div>
                    <label className="input-label">Category</label>
                    <select className="input" value={form.category_id} onChange={e=>setForm(f=>({...f,category_id:e.target.value}))}>
                      <option value="">— None —</option>
                      {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:14, justifyContent:'flex-end', paddingBottom:4 }}>
                    <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer' }}>
                      <label className="toggle"><input type="checkbox" checked={form.requires_rx} onChange={e=>setForm(f=>({...f,requires_rx:e.target.checked}))}/><span className="toggle-slider"/></label>
                      <span style={{ fontSize:13, color:'var(--text-secondary)' }}>Requires Prescription</span>
                    </label>
                    <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer' }}>
                      <label className="toggle"><input type="checkbox" checked={form.active} onChange={e=>setForm(f=>({...f,active:e.target.checked}))}/><span className="toggle-slider"/></label>
                      <span style={{ fontSize:13, color:'var(--text-secondary)' }}>Active (visible to customers)</span>
                    </label>
                  </div>
                  <div className="form-col-full">
                    <label className="input-label">Product Images</label>
                    <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center', marginBottom:10 }}>
                      <label className={`btn btn-secondary btn-sm ${uploading ? 'disabled' : ''}`} style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => {
                            uploadProductImages(e.target.files)
                            e.currentTarget.value = ''
                          }}
                          disabled={uploading}
                          style={{ display:'none' }}
                        />
                        {uploading ? 'Uploading…' : 'Upload images'}
                      </label>
                      <span style={{ fontSize:12, color:'var(--text-muted)' }}>
                        Upload to Supabase Storage bucket <code>product-images</code>.
                      </span>
                    </div>

                    {((form.image_urls as string).split(',').map(s=>s.trim()).filter(Boolean)).length > 0 && (
                      <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:10 }}>
                        {(form.image_urls as string).split(',').map(s=>s.trim()).filter(Boolean).map((url) => (
                          <div key={url} className="card" style={{ padding:8, borderRadius:12, display:'flex', gap:8, alignItems:'center' }}>
                            <div style={{ width:44, height:44, borderRadius:10, overflow:'hidden', background:'var(--bg-hover)', border:'1px solid var(--border)' }}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                            </div>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => removeImageUrl(url)}>
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="input-label" style={{ marginTop: 6 }}>Image URLs (advanced)</label>
                    <input className="input" value={form.image_urls} onChange={e=>setForm(f=>({...f,image_urls:e.target.value}))} placeholder="https://… , https://…"/>
                  </div>
                </div>
                <div style={{ display:'flex', gap:10, marginTop:20, paddingTop:16, borderTop:'1px solid var(--border)' }}>
                  <button type="button" className="btn btn-secondary" style={{ flex:1 }} onClick={()=>setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ flex:1 }} disabled={saving}>
                    {saving?<><div className="spinner" style={{ width:14,height:14 }}/> Saving…</>:(editProd?'Update':'Add Product')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Import Modal ── */}
        {showImport && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget){setShowImport(false);setImportRows([]);setImportParsed(false)}}}>
            <div className="modal modal-lg">
              <div className="modal-handle"/>
              <div style={{ padding:'18px 20px 14px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16, fontWeight:700 }}>Import Products</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>{setShowImport(false);setImportRows([]);setImportParsed(false)}}>✕</button>
              </div>
              <div style={{ padding:'18px 20px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16, padding:12, borderRadius:10, background:'var(--bg-hover)', border:'1px solid var(--border)' }}>
                  <div style={{ fontSize:12, color:'var(--text-secondary)', flex:1 }}>
                    Upload a <strong>.csv</strong> or <strong>.xlsx / .xls</strong> file. Required: <code>name</code>, <code>price</code>. Optional: <code>description</code>, <code>currency</code>, <code>requires_rx</code>, <code>stock_qty</code>, <code>active</code>, <code>category_name</code>, <code>image</code>. Header casing and common aliases (<code>SELLING PRICE</code>, <code>OPENING STOCK</code>, <code>PRODUCT DESCRIPTION</code>, <code>NOT FOR SELLING</code>) are matched automatically. Missing categories are auto-created.
                  </div>
                  <button className="btn btn-secondary btn-sm" style={{ flexShrink:0 }} onClick={downloadTemplate}>
                    Template CSV
                  </button>
                </div>

                <label className="btn btn-primary" style={{ display:'inline-flex', gap:8, cursor:'pointer', marginBottom:16 }}>
                  <UploadIcon/>
                  <span>Choose File</span>
                  <input type="file" accept=".csv,.xlsx,.xls" onChange={handleImportFile} style={{ display:'none' }}/>
                </label>

                {importParsed && importRows.length > 0 && (
                  <>
                    <div style={{ display:'flex', gap:8, marginBottom:10 }}>
                      <span className="badge badge-success">{importRows.filter(r=>!r._error).length} valid</span>
                      {importRows.some(r=>r._error) && <span className="badge badge-danger">{importRows.filter(r=>r._error).length} errors</span>}
                    </div>
                    <div style={{ maxHeight:320, overflowY:'auto', border:'1px solid var(--border)', borderRadius:10 }}>
                      <table style={{ width:'100%', fontSize:12, borderCollapse:'collapse' }}>
                        <thead>
                          <tr style={{ background:'var(--bg-hover)', position:'sticky', top:0 }}>
                            {['Name','Price','Currency','Rx','Stock','Active','Category','Images','Status'].map(h=>(
                              <th key={h} style={{ padding:'8px 10px', textAlign:'left', fontWeight:600, color:'var(--text-secondary)', whiteSpace:'nowrap' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {importRows.map((r,i)=>(
                            <tr key={i} style={{ borderTop:'1px solid var(--border)', background:r._error?'rgba(239,68,68,0.06)':undefined }}>
                              <td style={{ padding:'7px 10px', fontWeight:600 }}>{r.name||<span style={{color:'var(--text-muted)'}}>—</span>}</td>
                              <td style={{ padding:'7px 10px' }}>{r.price}</td>
                              <td style={{ padding:'7px 10px' }}>{r.currency}</td>
                              <td style={{ padding:'7px 10px' }}>{/^(true|yes|1)$/i.test(r.requires_rx)?'Rx':'OTC'}</td>
                              <td style={{ padding:'7px 10px' }}>{r.stock_qty}</td>
                              <td style={{ padding:'7px 10px' }}>{/^(true|yes|1)$/i.test(r.active)?'Yes':'No'}</td>
                              <td style={{ padding:'7px 10px', color:'var(--text-muted)' }}>{r.category_name||'—'}</td>
                              <td style={{ padding:'7px 10px', color:'var(--text-muted)' }}>
                                {(() => {
                                  const n = splitImageUrls(r.image_urls_raw).length
                                  return n > 0 ? `${n}` : '—'
                                })()}
                              </td>
                              <td style={{ padding:'7px 10px' }}>
                                {r._error
                                  ? <span style={{ color:'var(--color-danger)', fontSize:11 }}>⚠ {r._error}</span>
                                  : <span style={{ color:'var(--color-success)', fontSize:11 }}>✓ OK</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                <div style={{ display:'flex', gap:10, marginTop:20, paddingTop:16, borderTop:'1px solid var(--border)' }}>
                  <button className="btn btn-secondary" style={{ flex:1 }} onClick={()=>{setShowImport(false);setImportRows([]);setImportParsed(false)}}>Cancel</button>
                  <button className="btn btn-primary" style={{ flex:1 }} disabled={!importParsed||importing||importRows.filter(r=>!r._error).length===0} onClick={confirmImport}>
                    {importing?<><div className="spinner" style={{ width:14,height:14 }}/> Importing…</>:`Import ${importRows.filter(r=>!r._error).length} Product${importRows.filter(r=>!r._error).length!==1?'s':''}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Delete Confirm ── */}
        {delConfirm && (
          <div className="modal-overlay">
            <div className="modal" style={{ maxWidth:380 }}>
              <div className="modal-handle"/>
              <div style={{ padding:28, textAlign:'center' }}>
                <div style={{ fontSize:44, marginBottom:12 }}>🗑️</div>
                <h3 style={{ fontSize:16, fontWeight:700, marginBottom:8 }}>Delete Product?</h3>
                <p style={{ color:'var(--text-muted)', fontSize:13, marginBottom:24 }}>This action cannot be undone.</p>
                <div style={{ display:'flex', gap:10 }}>
                  <button className="btn btn-secondary" style={{ flex:1 }} onClick={()=>setDelConfirm(null)}>Cancel</button>
                  <button className="btn btn-danger" style={{ flex:1 }} onClick={()=>doDelete(delConfirm)}>Delete</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

function SearchIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
}
function PlusIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
}
function UploadIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>
}