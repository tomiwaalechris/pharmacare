'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatNaira } from '@/lib/supabase'
import { showToast } from '@/components/Toast'

interface InventoryItem {
  id:string; name:string; stock_qty:number; price_cents:number; requires_rx:boolean; active:boolean; category_name:string
}

interface InventoryRow {
  id: string
  name: string
  stock_qty: number
  price_cents: number
  requires_rx: boolean
  active: boolean
  categories?: {
    name?: string | null
  } | null
}

const MOCK: InventoryItem[] = [
  { id:'1',name:'Amoxicillin 500mg',  stock_qty:240,  price_cents:150000, requires_rx:true,  active:true,  category_name:'Antibiotics' },
  { id:'2',name:'Paracetamol 500mg',  stock_qty:1200, price_cents:50000,  requires_rx:false, active:true,  category_name:'Pain Relief' },
  { id:'3',name:'Metformin 850mg',    stock_qty:85,   price_cents:220000, requires_rx:true,  active:true,  category_name:'Diabetes' },
  { id:'4',name:'Vitamin C 1000mg',   stock_qty:3,    price_cents:80000,  requires_rx:false, active:true,  category_name:'Vitamins' },
  { id:'5',name:'Lisinopril 10mg',    stock_qty:0,    price_cents:180000, requires_rx:true,  active:false, category_name:'Cardiovascular' },
  { id:'6',name:'Ibuprofen 400mg',    stock_qty:456,  price_cents:60000,  requires_rx:false, active:true,  category_name:'Pain Relief' },
  { id:'7',name:'Metronidazole 400mg',stock_qty:7,    price_cents:95000,  requires_rx:true,  active:true,  category_name:'Antibiotics' },
  { id:'8',name:'Omeprazole 20mg',    stock_qty:190,  price_cents:120000, requires_rx:false, active:true,  category_name:'Gastro' },
]

type StockFilter = 'all'|'out'|'low'|'ok'

type BulkOp = 'set' | 'add'

export default function InventoryPage() {
  const [items,      setItems]      = useState<InventoryItem[]>([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filter,     setFilter]     = useState<StockFilter>('all')
  const [editing,    setEditing]    = useState<string|null>(null)
  const [newQty,     setNewQty]     = useState<number>(0)
  const [saving,     setSaving]     = useState(false)
  const [selected,   setSelected]   = useState<Set<string>>(new Set())
  const [bulkOp,     setBulkOp]     = useState<BulkOp>('set')
  const [bulkVal,    setBulkVal]    = useState<number>(100)
  const [bulkSaving, setBulkSaving] = useState(false)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setItems(MOCK); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('products').select('id,name,stock_qty,price_cents,requires_rx,active,categories(name)').order('stock_qty',{ascending:true})
      setItems(((data as InventoryRow[] | null) || []).map((p) => ({ ...p, category_name: p.categories?.name || '—' })))
    } catch(e){ console.error(e) }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const startEdit = (id:string, qty:number) => { setEditing(id); setNewQty(qty) }

  const saveQty = async (id:string) => {
    setSaving(true)
    if(demo){
      await new Promise(r=>setTimeout(r,400))
      setItems(prev=>prev.map(p=>p.id===id?{...p,stock_qty:newQty}:p))
      showToast('Stock updated','success'); setEditing(null); setSaving(false); return
    }
    try {
      const { createClient } = await import('@/lib/supabase')
      await createClient().from('products').update({ stock_qty:newQty }).eq('id',id)
      showToast('Stock updated','success'); setEditing(null); load()
    } catch { showToast('Update failed','error') }
    setSaving(false)
  }

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  const clearSelection = () => setSelected(new Set())

  const applyBulk = async () => {
    if (selected.size === 0) return
    if (!Number.isFinite(bulkVal) || bulkVal < 0) {
      showToast('Enter a non-negative number', 'error'); return
    }
    setBulkSaving(true)

    // Compute each selected row's target qty.
    const targets = new Map<string, number>()
    for (const id of selected) {
      const item = items.find(p => p.id === id)
      if (!item) continue
      const target = bulkOp === 'set' ? bulkVal : item.stock_qty + bulkVal
      targets.set(id, Math.max(0, target))
    }

    if (demo) {
      await new Promise(r => setTimeout(r, 400))
      setItems(prev => prev.map(p => targets.has(p.id) ? { ...p, stock_qty: targets.get(p.id)! } : p))
      showToast(`Updated ${targets.size} product${targets.size>1?'s':''}`, 'success')
      clearSelection(); setBulkSaving(false); return
    }

    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()

      // Group ids by the final stock_qty so we can issue one UPDATE per distinct value.
      // 'set' collapses to a single group; 'add' groups rows that happen to land on the same total.
      const groups = new Map<number, string[]>()
      for (const [id, qty] of targets) {
        if (!groups.has(qty)) groups.set(qty, [])
        groups.get(qty)!.push(id)
      }

      for (const [qty, ids] of groups) {
        // Chunk .in() lists to keep URL size sane on large selections.
        const CHUNK = 200
        for (let i = 0; i < ids.length; i += CHUNK) {
          const slice = ids.slice(i, i + CHUNK)
          const { error } = await sb.from('products').update({ stock_qty: qty }).in('id', slice)
          if (error) throw error
        }
      }

      showToast(`Updated ${targets.size} product${targets.size>1?'s':''}`, 'success')
      clearSelection(); load()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Bulk update failed'
      showToast(`Bulk update failed: ${msg}`, 'error')
    }
    setBulkSaving(false)
  }

  const stockLevel = (qty:number): StockFilter => qty===0?'out':qty<10?'low':'ok'
  const badgeClass = (level:StockFilter) => level==='out'?'badge-danger':level==='low'?'badge-warning':'badge-success'
  const barColor   = (level:StockFilter) => level==='out'?'#ef4444':level==='low'?'#f59e0b':'#22c55e'
  const barPct     = (qty:number) => Math.min(100, (qty/200)*100)

  const filtered = items.filter(p=>{
    const q=search.toLowerCase()
    const ms=p.name.toLowerCase().includes(q)||p.category_name.toLowerCase().includes(q)
    const mf=filter==='all'||stockLevel(p.stock_qty)===filter
    return ms&&mf
  })

  const outCount  = items.filter(p=>p.stock_qty===0).length
  const lowCount  = items.filter(p=>p.stock_qty>0&&p.stock_qty<10).length
  const okCount   = items.filter(p=>p.stock_qty>=10).length

  const filteredIds = filtered.map(p => p.id)
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => selected.has(id))
  const someFilteredSelected = filteredIds.some(id => selected.has(id))
  const toggleAllFiltered = () => {
    setSelected(prev => {
      const next = new Set(prev)
      if (allFilteredSelected) filteredIds.forEach(id => next.delete(id))
      else filteredIds.forEach(id => next.add(id))
      return next
    })
  }

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* Alert banner */}
        {(outCount>0||lowCount>0)&&(
          <div style={{ background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.25)',borderRadius:10,padding:'12px 16px',marginBottom:16,display:'flex',alignItems:'center',gap:10,fontSize:13 }}>
            <span style={{ fontSize:20 }}>⚠️</span>
            <span style={{ color:'var(--text-secondary)' }}>
              <strong style={{ color:'#f87171' }}>{outCount} out of stock</strong>
              {lowCount>0&&<>, <strong style={{ color:'#fcd34d' }}>{lowCount} low stock</strong></>} — immediate attention needed.
            </span>
          </div>
        )}

        {/* Stats */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:16 }}>
          {[
            { label:'Out of Stock',  count:outCount,  cls:'danger'  },
            { label:'Low Stock',     count:lowCount,  cls:'warning' },
            { label:'Well Stocked',  count:okCount,   cls:'success' },
          ].map(s=>(
            <div key={s.label} className={`stat-card ${s.cls}`} style={{ cursor:'pointer' }} onClick={()=>setFilter(s.label.includes('Out')?'out':s.label.includes('Low')?'low':'ok')}>
              <div className="stat-value">{s.count}</div>
              <div className="stat-label" style={{ fontSize:11 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Bulk action bar — shown only when something is selected */}
        {selected.size > 0 && (
          <div
            style={{
              background: 'var(--accent-glow)',
              border: '1px solid var(--border-active)',
              borderRadius: 10,
              padding: '10px 14px',
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              fontSize: 13,
            }}
          >
            <strong style={{ color: 'var(--accent)' }}>{selected.size} selected</strong>
            <div style={{ display: 'flex', gap: 0, background: 'var(--bg-hover)', borderRadius: 8, padding: 2 }}>
              <button
                className={`filter-tab ${bulkOp === 'set' ? 'active' : ''}`}
                style={{ fontSize: 12 }}
                onClick={() => setBulkOp('set')}
              >
                Set to
              </button>
              <button
                className={`filter-tab ${bulkOp === 'add' ? 'active' : ''}`}
                style={{ fontSize: 12 }}
                onClick={() => setBulkOp('add')}
              >
                Add
              </button>
            </div>
            <input
              type="number"
              min="0"
              className="input"
              style={{ width: 100, padding: '6px 10px', minHeight: 34 }}
              value={bulkVal}
              onChange={e => setBulkVal(parseInt(e.target.value, 10) || 0)}
            />
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              {bulkOp === 'set'
                ? `stock_qty → ${bulkVal}`
                : `stock_qty += ${bulkVal}`}
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" onClick={clearSelection} disabled={bulkSaving}>
                Clear
              </button>
              <button className="btn btn-primary btn-sm" onClick={applyBulk} disabled={bulkSaving}>
                {bulkSaving ? <><div className="spinner" style={{ width: 12, height: 12 }} /> Applying…</> : `Apply to ${selected.size}`}
              </button>
            </div>
          </div>
        )}

        {/* Filter + search */}
        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Search product or category…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <div className="filter-tabs">
            {([['all','All'],['out','Out'],['low','Low'],['ok','OK']] as [StockFilter,string][]).map(([v,l])=>(
              <button key={v} className={`filter-tab ${filter===v?'active':''}`} onClick={()=>setFilter(v)}>{l}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>
                      <input
                        type="checkbox"
                        aria-label="Select all filtered"
                        checked={allFilteredSelected}
                        ref={el => { if (el) el.indeterminate = !allFilteredSelected && someFilteredSelected }}
                        onChange={toggleAllFiltered}
                      />
                    </th>
                    <th>Product</th><th>Category</th><th>Price</th><th>Stock Level</th><th>Stock Qty</th><th>Update Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p=>{
                    const level=stockLevel(p.stock_qty)
                    return (
                      <tr key={p.id} style={selected.has(p.id) ? { background: 'var(--accent-glow)' } : undefined}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${p.name}`}
                            checked={selected.has(p.id)}
                            onChange={() => toggleSelect(p.id)}
                          />
                        </td>
                        <td style={{ fontWeight:600,fontSize:13 }}>{p.name}</td>
                        <td style={{ fontSize:12,color:'var(--text-secondary)' }}>{p.category_name}</td>
                        <td style={{ fontWeight:700 }}>{formatNaira(p.price_cents)}</td>
                        <td>
                          <div style={{ display:'flex',alignItems:'center',gap:10,minWidth:120 }}>
                            <div className="progress-bar" style={{ flex:1 }}>
                              <div className="progress-fill" style={{ width:`${barPct(p.stock_qty)}%`,background:barColor(level) }}/>
                            </div>
                            <span className={`badge ${badgeClass(level)}`}>{level}</span>
                          </div>
                        </td>
                        <td style={{ fontWeight:700 }}>{p.stock_qty}</td>
                        <td>
                          {editing===p.id ? (
                            <div style={{ display:'flex',gap:6,alignItems:'center' }}>
                              <input type="number" min="0" className="input" style={{ width:80,padding:'5px 8px',minHeight:32 }} value={newQty} onChange={e=>setNewQty(parseInt(e.target.value,10)||0)}/>
                              <button className="btn btn-success btn-sm" disabled={saving} onClick={()=>saveQty(p.id)}>✓</button>
                              <button className="btn btn-secondary btn-sm" onClick={()=>setEditing(null)}>✕</button>
                            </div>
                          ) : (
                            <button className="btn btn-secondary btn-sm" onClick={()=>startEdit(p.id,p.stock_qty)}>Edit</button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile select-all */}
            <div className="mobile-cards" style={{ padding: '4px 4px 10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  ref={el => { if (el) el.indeterminate = !allFilteredSelected && someFilteredSelected }}
                  onChange={toggleAllFiltered}
                />
                Select all {filtered.length} shown
              </label>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(p=>{
                const level=stockLevel(p.stock_qty)
                return (
                  <div key={p.id} className="mobile-row-card" style={selected.has(p.id) ? { outline: '1px solid var(--border-active)' } : undefined}>
                    <div style={{ display:'flex',alignItems:'flex-start',gap:10,marginBottom:10 }}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.name}`}
                        checked={selected.has(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        style={{ marginTop: 8 }}
                      />
                      <div style={{ fontSize:28 }}>💊</div>
                      <div style={{ flex:1,minWidth:0 }}>
                        <div style={{ fontWeight:700,fontSize:14 }}>{p.name}</div>
                        <div style={{ fontSize:11,color:'var(--text-muted)' }}>{p.category_name} · {formatNaira(p.price_cents)}</div>
                        <div style={{ display:'flex',alignItems:'center',gap:8,marginTop:8 }}>
                          <div className="progress-bar" style={{ flex:1 }}>
                            <div className="progress-fill" style={{ width:`${barPct(p.stock_qty)}%`,background:barColor(level) }}/>
                          </div>
                          <span className={`badge ${badgeClass(level)}`}>{p.stock_qty} units</span>
                        </div>
                      </div>
                    </div>
                    {editing===p.id ? (
                      <div style={{ display:'flex',gap:8,paddingTop:10,borderTop:'1px solid var(--border)' }}>
                        <input type="number" min="0" className="input" style={{ flex:1 }} value={newQty} onChange={e=>setNewQty(parseInt(e.target.value,10)||0)}/>
                        <button className="btn btn-success" style={{ flex:1 }} disabled={saving} onClick={()=>saveQty(p.id)}>Save</button>
                        <button className="btn btn-secondary" onClick={()=>setEditing(null)}>✕</button>
                      </div>
                    ) : (
                      <div style={{ paddingTop:10,borderTop:'1px solid var(--border)' }}>
                        <button className="btn btn-secondary btn-sm" style={{ width:'100%' }} onClick={()=>startEdit(p.id,p.stock_qty)}>Update Stock Quantity</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}

function SearchIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg> }
