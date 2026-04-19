'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured } from '@/lib/supabase'
import { showToast } from '@/components/Toast'

interface Category { id:string; name:string; created_at:string; product_count?:number }

const MOCK: Category[] = [
  { id:'c1', name:'Antibiotics',    created_at:new Date().toISOString(), product_count:18 },
  { id:'c2', name:'Pain Relief',    created_at:new Date().toISOString(), product_count:24 },
  { id:'c3', name:'Diabetes',       created_at:new Date().toISOString(), product_count:9 },
  { id:'c4', name:'Vitamins',       created_at:new Date().toISOString(), product_count:31 },
  { id:'c5', name:'Cardiovascular', created_at:new Date().toISOString(), product_count:12 },
  { id:'c6', name:'Antivirals',     created_at:new Date().toISOString(), product_count:7 },
  { id:'c7', name:'Dermatology',    created_at:new Date().toISOString(), product_count:15 },
]

export default function CategoriesPage() {
  const [cats,        setCats]        = useState<Category[]>([])
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState('')
  const [showModal,   setShowModal]   = useState(false)
  const [editCat,     setEditCat]     = useState<Category|null>(null)
  const [name,        setName]        = useState('')
  const [saving,      setSaving]      = useState(false)
  const [delConfirm,  setDelConfirm]  = useState<string|null>(null)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setCats(MOCK); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      // Avoid relying on relational selects here; it breaks if the FK relationship
      // isn't configured (or if RLS blocks the nested products read).
      const { data, error } = await sb
        .from('categories')
        .select('id,name,created_at')
        .order('name')
      if (error) throw error
      setCats((data || []).map((c) => ({ ...c, product_count: 0 })))
    } catch (e: unknown) {
      console.error(e)
      const msg = e instanceof Error ? e.message : 'Unable to load categories'
      showToast(`Failed to load categories: ${msg}`, 'error')
      setCats([])
    }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const open = (c?: Category) => { setEditCat(c||null); setName(c?.name||''); setShowModal(true) }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    if(!name.trim()){ showToast('Name required','error'); setSaving(false); return }
    if(demo){
      await new Promise(r=>setTimeout(r,500))
      if(editCat) setCats(prev=>prev.map(c=>c.id===editCat.id?{...c,name}:c))
      else setCats(prev=>[...prev,{ id:Date.now().toString(),name,created_at:new Date().toISOString(),product_count:0 }])
      showToast(editCat?'Updated':'Category added','success')
      setShowModal(false); setSaving(false); return
    }
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      if(editCat) {
        const { data, error } = await sb
          .from('categories')
          .update({ name })
          .eq('id', editCat.id)
          .select('id,name,created_at')
          .single()
        if (error) throw error
        setCats(prev => prev.map(c => c.id === editCat.id ? { ...c, ...data } : c))
      } else {
        const { data, error } = await sb
          .from('categories')
          .insert({ name })
          .select('id,name,created_at')
          .single()
        if (error) throw error
        setCats(prev => [...prev, { ...data, product_count: 0 }].sort((a, b) => a.name.localeCompare(b.name)))
      }
      showToast(editCat?'Updated':'Added','success'); setShowModal(false)
    } catch(err:unknown) {
      const msg = err instanceof Error ? err.message : 'duplicate name'
      showToast(`Failed: ${msg}`,'error')
    }
    setSaving(false)
  }

  const doDelete = async (id:string) => {
    if(demo){ setCats(prev=>prev.filter(c=>c.id!==id)); showToast('Deleted','info'); setDelConfirm(null); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      // Ensure products in this category become uncategorised (prevents FK delete failures)
      const { error: prodErr } = await sb.from('products').update({ category_id: null }).eq('category_id', id)
      if (prodErr) throw prodErr
      const { error: catErr } = await sb.from('categories').delete().eq('id',id)
      if (catErr) throw catErr
      showToast('Deleted','info'); load()
    } catch { showToast('Delete failed — category may have products','error') }
    setDelConfirm(null)
  }

  const filtered = cats.filter(c=>c.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <DashboardLayout>
      <div className="page-content">
        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Search categories…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <button className="btn btn-primary" onClick={()=>open()} style={{ flexShrink:0 }}><PlusIcon/> <span>Add Category</span></button>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <h3>No categories to display</h3>
              <p>
                If you just created one but can’t see it, Supabase may be blocking reads (RLS).
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:12 }}>
            {filtered.map(c=>(
              <div key={c.id} className="card" style={{ padding:'18px 16px' }}>
                <div style={{ fontSize:28,marginBottom:10 }}>🏷️</div>
                <div style={{ fontWeight:700,fontSize:15,marginBottom:4,color:'var(--text-primary)' }}>{c.name}</div>
                <div style={{ fontSize:12,color:'var(--text-muted)',marginBottom:14 }}>{c.product_count??0} products</div>
                <div style={{ display:'flex',gap:8 }}>
                  <button className="btn btn-secondary btn-sm" style={{ flex:1 }} onClick={()=>open(c)}>Edit</button>
                  <button className="btn btn-danger btn-sm"    style={{ flex:1 }} onClick={()=>setDelConfirm(c.id)}>Del</button>
                </div>
              </div>
            ))}
            {/* Add new tile */}
            <div className="card" onClick={()=>open()} style={{ padding:'18px 16px',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8,minHeight:130,borderStyle:'dashed' }}>
              <div style={{ width:36,height:36,borderRadius:'50%',background:'var(--accent-glow)',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent-light)',fontSize:20 }}>+</div>
              <span style={{ fontSize:13,color:'var(--text-muted)' }}>New Category</span>
            </div>
          </div>
        )}

        {/* Modal */}
        {showModal&&(
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setShowModal(false)}}>
            <div className="modal" style={{ maxWidth:380 }}>
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16,fontWeight:700 }}>{editCat?'Edit Category':'New Category'}</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSave} style={{ padding:'18px 20px' }}>
                <label className="input-label">Category Name *</label>
                <input required autoFocus className="input" style={{ marginBottom:18 }} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Antibiotics"/>
                <div style={{ display:'flex',gap:10 }}>
                  <button type="button" className="btn btn-secondary" style={{ flex:1 }} onClick={()=>setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ flex:1 }} disabled={saving}>
                    {saving?<><div className="spinner" style={{ width:14,height:14 }}/> Saving…</>:(editCat?'Update':'Add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete confirm */}
        {delConfirm&&(
          <div className="modal-overlay">
            <div className="modal" style={{ maxWidth:360 }}>
              <div className="modal-handle"/>
              <div style={{ padding:28,textAlign:'center' }}>
                <div style={{ fontSize:44,marginBottom:12 }}>🗑️</div>
                <h3 style={{ fontSize:16,fontWeight:700,marginBottom:8 }}>Delete Category?</h3>
                <p style={{ color:'var(--text-muted)',fontSize:13,marginBottom:24 }}>Products in this category will become uncategorised.</p>
                <div style={{ display:'flex',gap:10 }}>
                  <button className="btn btn-secondary" style={{ flex:1 }} onClick={()=>setDelConfirm(null)}>Cancel</button>
                  <button className="btn btn-danger"    style={{ flex:1 }} onClick={()=>doDelete(delConfirm)}>Delete</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

function SearchIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg> }
function PlusIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> }