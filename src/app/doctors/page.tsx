'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatNaira } from '@/lib/supabase'
import { showToast } from '@/components/Toast'

interface Doctor {
  id:string; license_id:string|null; specialty:string|null; bio:string|null; fee_cents:number; active:boolean
  profile?:{ full_name:string|null; phone:string|null; avatar_url:string|null }
}

const MOCK: Doctor[] = [
  { id:'d1', license_id:'NMC-20341', specialty:'General Practice',  bio:'10 years experience in family medicine.',         fee_cents:500000, active:true,  profile:{ full_name:'Dr. Taiwo Adeyemi', phone:'+234 801 234 5678', avatar_url:null } },
  { id:'d2', license_id:'NMC-18823', specialty:'Cardiology',        bio:'Specialist in cardiac disorders and hypertension.',fee_cents:1500000,active:true,  profile:{ full_name:'Dr. Ngozi Okafor',  phone:'+234 802 345 6789', avatar_url:null } },
  { id:'d3', license_id:'NMC-21556', specialty:'Endocrinology',     bio:'Manages diabetes and hormonal disorders.',         fee_cents:1200000,active:true,  profile:{ full_name:'Dr. Emeka Obi',     phone:'+234 803 456 7890', avatar_url:null } },
  { id:'d4', license_id:null,        specialty:'Dermatology',       bio:'Pending license verification.',                   fee_cents:800000, active:false, profile:{ full_name:'Dr. Aisha Musa',    phone:'+234 804 567 8901', avatar_url:null } },
  { id:'d5', license_id:'NMC-19002', specialty:'Paediatrics',       bio:'Specialised in child and adolescent healthcare.',  fee_cents:900000, active:true,  profile:{ full_name:'Dr. Kola Bello',    phone:'+234 805 678 9012', avatar_url:null } },
]

const SPECIALTIES = ['General Practice','Cardiology','Endocrinology','Dermatology','Paediatrics','Neurology','Oncology','Psychiatry','Gynaecology','Orthopaedics']
const BLANK = { full_name:'', phone:'', specialty:'', license_id:'', fee:'', bio:'', active:true }

export default function DoctorsPage() {
  const [doctors,    setDoctors]    = useState<Doctor[]>([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterAct,  setFilterAct]  = useState('all')
  const [showModal,  setShowModal]  = useState(false)
  const [editDoc,    setEditDoc]    = useState<Doctor|null>(null)
  const [form,       setForm]       = useState(BLANK)
  const [saving,     setSaving]     = useState(false)
  const [viewDoc,    setViewDoc]    = useState<Doctor|null>(null)
  const [toggling,   setToggling]   = useState<string|null>(null)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setDoctors(MOCK); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('doctor_profiles').select('*, profile:profiles(full_name,phone,avatar_url)')
      setDoctors(data||[])
    } catch(e){ console.error(e) }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const openEdit = (d: Doctor) => {
    setEditDoc(d)
    setForm({ full_name:d.profile?.full_name||'', phone:d.profile?.phone||'', specialty:d.specialty||'', license_id:d.license_id||'', fee:(d.fee_cents/100).toFixed(2), bio:d.bio||'', active:d.active })
    setShowModal(true)
  }
  const openAdd = () => { setEditDoc(null); setForm(BLANK); setShowModal(true) }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    if(demo){
      await new Promise(r=>setTimeout(r,600))
      const doc: Doctor = { id:editDoc?.id||Date.now().toString(), license_id:form.license_id||null, specialty:form.specialty||null, bio:form.bio||null, fee_cents:Math.round(parseFloat(form.fee as string)*100), active:form.active, profile:{ full_name:form.full_name as string, phone:form.phone as string, avatar_url:null } }
      if(editDoc) setDoctors(prev=>prev.map(d=>d.id===editDoc.id?doc:d))
      else setDoctors(prev=>[doc,...prev])
      showToast(editDoc?'Doctor updated':'Doctor added','success')
      setShowModal(false); setSaving(false); return
    }
    showToast('Please update profiles via Supabase dashboard for now','info')
    setShowModal(false); setSaving(false)
  }

  const toggleActive = async (d: Doctor) => {
    setToggling(d.id)
    const newActive = !d.active
    if(demo){
      await new Promise(r=>setTimeout(r,400))
      setDoctors(prev=>prev.map(x=>x.id===d.id?{...x,active:newActive}:x))
      showToast(`Doctor ${newActive?'activated':'deactivated'}`,'success')
      setToggling(null); return
    }
    try {
      const { createClient } = await import('@/lib/supabase')
      await createClient().from('doctor_profiles').update({ active:newActive }).eq('id',d.id)
      showToast(`Doctor ${newActive?'activated':'deactivated'}`,'success'); load()
    } catch { showToast('Failed','error') }
    setToggling(null)
  }

  const filtered = doctors.filter(d=>{
    const q=search.toLowerCase()
    const ms=(d.profile?.full_name||'').toLowerCase().includes(q)||(d.specialty||'').toLowerCase().includes(q)||(d.license_id||'').toLowerCase().includes(q)
    const ma=filterAct==='all'||(filterAct==='active'?d.active:!d.active)
    return ms&&ma
  })

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Name, specialty, license…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <div className="filter-tabs">
            {[['all','All'],['active','Active'],['inactive','Inactive']].map(([v,l])=>(
              <button key={v} className={`filter-tab ${filterAct===v?'active':''}`} onClick={()=>setFilterAct(v)}>{l}</button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={openAdd} style={{ flexShrink:0 }}><PlusIcon/> <span>Add Doctor</span></button>
        </div>

        <div className="summary-strip">
          <span className="badge badge-muted">{doctors.length} total</span>
          <span className="badge badge-success">{doctors.filter(d=>d.active).length} active</span>
          <span className="badge badge-warning">{doctors.filter(d=>!d.license_id).length} unverified</span>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length===0 ? (
          <div className="card"><div className="empty-state"><h3>No doctors found</h3><p>Try a different search</p></div></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="desktop-table table-container">
              <table>
                <thead><tr><th>Doctor</th><th>Specialty</th><th>License</th><th>Fee</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {filtered.map(d=>(
                    <tr key={d.id}>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                          <div className="avatar" style={{ width:34,height:34,fontSize:11 }}>{(d.profile?.full_name||'?').split(' ').map((w:string)=>w[0]).join('').slice(0,2).toUpperCase()}</div>
                          <div>
                            <div style={{ fontWeight:600,fontSize:13 }}>{d.profile?.full_name||`Doctor #${d.id.slice(-4)}`}</div>
                            <div style={{ fontSize:11,color:'var(--text-muted)' }}>{d.profile?.phone||'—'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize:12 }}>{d.specialty||'—'}</td>
                      <td>
                        {d.license_id
                          ? <span className="badge badge-success">{d.license_id}</span>
                          : <span className="badge badge-warning">Unverified</span>}
                      </td>
                      <td style={{ fontWeight:700 }}>{formatNaira(d.fee_cents)}</td>
                      <td>
                        <label className="toggle" title={d.active?'Deactivate':'Activate'}>
                          <input type="checkbox" checked={d.active} disabled={toggling===d.id} onChange={()=>toggleActive(d)}/>
                          <span className="toggle-slider"/>
                        </label>
                      </td>
                      <td>
                        <div style={{ display:'flex',gap:6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={()=>setViewDoc(d)}>View</button>
                          <button className="btn btn-secondary btn-sm" onClick={()=>openEdit(d)}>Edit</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(d=>(
                <div key={d.id} className="mobile-row-card">
                  <div style={{ display:'flex',alignItems:'flex-start',gap:12,marginBottom:10 }}>
                    <div className="avatar" style={{ width:46,height:46,fontSize:14 }}>{(d.profile?.full_name||'?').split(' ').map((w:string)=>w[0]).join('').slice(0,2).toUpperCase()}</div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ fontWeight:700,fontSize:15 }}>{d.profile?.full_name||`Doctor #${d.id.slice(-4)}`}</div>
                      <div style={{ fontSize:12,color:'var(--text-secondary)',marginTop:1 }}>{d.specialty||'—'}</div>
                      <div style={{ fontSize:11,color:'var(--text-muted)' }}>{d.profile?.phone||'—'}</div>
                      <div style={{ display:'flex',gap:6,marginTop:8,flexWrap:'wrap' }}>
                        {d.license_id
                          ? <span className="badge badge-success">{d.license_id}</span>
                          : <span className="badge badge-warning">⚠ Unverified</span>}
                        <span className={`badge ${d.active?'badge-success':'badge-muted'}`}>{d.active?'Active':'Inactive'}</span>
                      </div>
                    </div>
                    <div style={{ fontWeight:800,fontSize:14,flexShrink:0 }}>{formatNaira(d.fee_cents)}</div>
                  </div>
                  <div style={{ display:'flex',gap:8,paddingTop:10,borderTop:'1px solid var(--border)' }}>
                    <button className="btn btn-secondary btn-sm" style={{ flex:1 }} onClick={()=>setViewDoc(d)}>View</button>
                    <button className="btn btn-secondary btn-sm" style={{ flex:1 }} onClick={()=>openEdit(d)}>Edit</button>
                    <button className={`btn btn-sm ${d.active?'btn-danger':'btn-success'}`} style={{ flex:1 }} disabled={toggling===d.id} onClick={()=>toggleActive(d)}>
                      {d.active?'Deactivate':'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* View Modal */}
        {viewDoc && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setViewDoc(null)}}>
            <div className="modal">
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16,fontWeight:700 }}>Doctor Profile</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setViewDoc(null)}>✕</button>
              </div>
              <div style={{ padding:'20px' }}>
                <div style={{ display:'flex',alignItems:'center',gap:14,marginBottom:20 }}>
                  <div className="avatar" style={{ width:58,height:58,fontSize:20 }}>{(viewDoc.profile?.full_name||'?').split(' ').map((w:string)=>w[0]).join('').slice(0,2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight:800,fontSize:18 }}>{viewDoc.profile?.full_name||'—'}</div>
                    <div style={{ fontSize:13,color:'var(--text-secondary)' }}>{viewDoc.specialty||'—'}</div>
                    <div style={{ display:'flex',gap:6,marginTop:6 }}>
                      {viewDoc.license_id?<span className="badge badge-success">{viewDoc.license_id}</span>:<span className="badge badge-warning">Unverified</span>}
                      <span className={`badge ${viewDoc.active?'badge-success':'badge-muted'}`}>{viewDoc.active?'Active':'Inactive'}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14 }}>
                  {[['Phone',viewDoc.profile?.phone||'—'],['Consult Fee',formatNaira(viewDoc.fee_cents)]].map(([l,v])=>(
                    <div key={l} style={{ background:'var(--bg-secondary)',borderRadius:8,padding:'10px 12px' }}>
                      <p style={{ fontSize:10,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:3 }}>{l}</p>
                      <p style={{ fontSize:13,fontWeight:600 }}>{v}</p>
                    </div>
                  ))}
                </div>
                {viewDoc.bio&&(
                  <div style={{ background:'var(--bg-secondary)',borderRadius:10,padding:'12px 14px' }}>
                    <p style={{ fontSize:10,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6 }}>Bio</p>
                    <p style={{ fontSize:13,lineHeight:1.6,color:'var(--text-secondary)' }}>{viewDoc.bio}</p>
                  </div>
                )}
                <div style={{ display:'flex',gap:10,marginTop:18 }}>
                  <button className="btn btn-secondary" style={{ flex:1 }} onClick={()=>setViewDoc(null)}>Close</button>
                  <button className="btn btn-primary"   style={{ flex:1 }} onClick={()=>{setViewDoc(null);openEdit(viewDoc)}}>Edit Profile</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setShowModal(false)}}>
            <div className="modal modal-lg">
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16,fontWeight:700 }}>{editDoc?'Edit Doctor':'Add Doctor'}</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSave} style={{ padding:'16px 20px' }}>
                <div className="form-grid">
                  <div>
                    <label className="input-label">Full Name *</label>
                    <input required className="input" value={form.full_name} onChange={e=>setForm(f=>({...f,full_name:e.target.value}))} placeholder="Dr. Jane Smith"/>
                  </div>
                  <div>
                    <label className="input-label">Phone</label>
                    <input className="input" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="+234…"/>
                  </div>
                  <div>
                    <label className="input-label">Specialty</label>
                    <select className="input" value={form.specialty} onChange={e=>setForm(f=>({...f,specialty:e.target.value}))}>
                      <option value="">— Select —</option>
                      {SPECIALTIES.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="input-label">License ID</label>
                    <input className="input" value={form.license_id} onChange={e=>setForm(f=>({...f,license_id:e.target.value}))} placeholder="NMC-XXXXX"/>
                  </div>
                  <div>
                    <label className="input-label">Consultation Fee (₦) *</label>
                    <input required type="number" min="0" step="0.01" className="input" value={form.fee} onChange={e=>setForm(f=>({...f,fee:e.target.value}))} placeholder="0.00"/>
                  </div>
                  <div style={{ display:'flex',alignItems:'center',gap:10,paddingTop:22 }}>
                    <label className="toggle"><input type="checkbox" checked={form.active} onChange={e=>setForm(f=>({...f,active:e.target.checked}))}/><span className="toggle-slider"/></label>
                    <span style={{ fontSize:13,color:'var(--text-secondary)' }}>Account Active</span>
                  </div>
                  <div className="form-col-full">
                    <label className="input-label">Bio</label>
                    <textarea className="input" value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} placeholder="Brief professional bio…"/>
                  </div>
                </div>
                <div style={{ display:'flex',gap:10,marginTop:18,paddingTop:14,borderTop:'1px solid var(--border)' }}>
                  <button type="button" className="btn btn-secondary" style={{ flex:1 }} onClick={()=>setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ flex:1 }} disabled={saving}>
                    {saving?<><div className="spinner" style={{ width:14,height:14 }}/> Saving…</>:(editDoc?'Update':'Add Doctor')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

function SearchIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg> }
function PlusIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> }