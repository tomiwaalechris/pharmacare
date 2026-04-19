'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatDateTime, consultStatusBadge, type ConsultStatus } from '@/lib/supabase'

interface Consultation {
  id:string; user_id:string; doctor_id:string|null; status:ConsultStatus
  requested_at:string; started_at:string|null; ended_at:string|null; updated_at:string
  patient_name?:string; doctor_name?:string
}

const ALL_STATUSES: ConsultStatus[] = ['requested','accepted','ongoing','completed','cancelled']

const MOCK: Consultation[] = [
  { id:'c001',user_id:'u1',doctor_id:'d1',status:'ongoing',    requested_at:new Date(Date.now()-30*60000).toISOString(), started_at:new Date(Date.now()-20*60000).toISOString(),  ended_at:null,                                         updated_at:new Date().toISOString(),patient_name:'Amina Bello',    doctor_name:'Dr. Taiwo Adeyemi' },
  { id:'c002',user_id:'u2',doctor_id:'d2',status:'accepted',   requested_at:new Date(Date.now()-45*60000).toISOString(), started_at:null,                                          ended_at:null,                                         updated_at:new Date().toISOString(),patient_name:'Chukwuemeka Ike', doctor_name:'Dr. Ngozi Okafor' },
  { id:'c003',user_id:'u3',doctor_id:'d1',status:'completed',  requested_at:new Date(Date.now()-3*3600000).toISOString(),started_at:new Date(Date.now()-2.5*3600000).toISOString(),ended_at:new Date(Date.now()-2*3600000).toISOString(),updated_at:new Date().toISOString(),patient_name:'Fatima Musa',     doctor_name:'Dr. Taiwo Adeyemi' },
  { id:'c004',user_id:'u4',doctor_id:null,status:'requested',  requested_at:new Date(Date.now()-10*60000).toISOString(), started_at:null,                                          ended_at:null,                                         updated_at:new Date().toISOString(),patient_name:'David Okafor',    doctor_name:undefined },
  { id:'c005',user_id:'u5',doctor_id:'d3',status:'cancelled',  requested_at:new Date(Date.now()-5*3600000).toISOString(),started_at:null,                                          ended_at:null,                                         updated_at:new Date().toISOString(),patient_name:'Grace Adeyemi',   doctor_name:'Dr. Emeka Obi' },
  { id:'c006',user_id:'u6',doctor_id:'d2',status:'completed',  requested_at:new Date(Date.now()-6*3600000).toISOString(),started_at:new Date(Date.now()-5.5*3600000).toISOString(),ended_at:new Date(Date.now()-5*3600000).toISOString(),updated_at:new Date().toISOString(),patient_name:'Ibrahim Aliyu',   doctor_name:'Dr. Ngozi Okafor' },
]

function duration(started: string|null, ended: string|null) {
  if (!started) return '—'
  const end = ended ? new Date(ended) : new Date()
  const mins = Math.round((end.getTime() - new Date(started).getTime()) / 60000)
  return mins < 60 ? `${mins}m` : `${Math.floor(mins/60)}h ${mins%60}m`
}

export default function ConsultationsPage() {
  const [items,        setItems]        = useState<Consultation[]>([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [viewItem,     setViewItem]     = useState<Consultation|null>(null)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setItems(MOCK); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('consultations')
        .select('*, patient:profiles!consultations_user_id_fkey(full_name), doctor:profiles!consultations_doctor_id_fkey(full_name)')
        .order('requested_at',{ascending:false})
      setItems((data||[]).map(c=>({ ...c, patient_name:c.patient?.full_name||c.user_id?.slice(-6), doctor_name:c.doctor?.full_name })))
    } catch(e){ console.error(e) }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const filtered = items.filter(c=>{
    const q=search.toLowerCase()
    const ms=(c.patient_name||'').toLowerCase().includes(q)||(c.doctor_name||'').toLowerCase().includes(q)
    return ms&&(filterStatus==='all'||c.status===filterStatus)
  })
  const counts = ALL_STATUSES.reduce((a,s)=>({...a,[s]:items.filter(c=>c.status===s).length}),{} as Record<string,number>)

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* Filter */}
        <div className="filter-tabs" style={{ marginBottom:14 }}>
          <button className={`filter-tab ${filterStatus==='all'?'active':''}`} onClick={()=>setFilterStatus('all')}>All ({items.length})</button>
          {ALL_STATUSES.map(s=>(
            <button key={s} className={`filter-tab ${filterStatus===s?'active':''}`} onClick={()=>setFilterStatus(s)}>
              {s.charAt(0).toUpperCase()+s.slice(1)} ({counts[s]||0})
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Search patient or doctor…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
        </div>

        {/* Summary strip */}
        <div className="summary-strip">
          <span className="badge badge-accent">{items.filter(c=>c.status==='ongoing').length} live</span>
          <span className="badge badge-warning">{items.filter(c=>c.status==='requested').length} waiting</span>
          <span className="badge badge-success">{items.filter(c=>c.status==='completed').length} completed</span>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length===0 ? (
          <div className="card"><div className="empty-state"><h3>No consultations found</h3><p>Try adjusting your search</p></div></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="desktop-table table-container">
              <table>
                <thead><tr><th>Patient</th><th>Doctor</th><th>Status</th><th>Requested</th><th>Started</th><th>Duration</th><th>Action</th></tr></thead>
                <tbody>
                  {filtered.map(c=>(
                    <tr key={c.id}>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                          <div className="avatar" style={{ width:28,height:28,fontSize:10 }}>{(c.patient_name||'?').slice(0,2).toUpperCase()}</div>
                          <span style={{ fontWeight:600,fontSize:13 }}>{c.patient_name||'—'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize:12,color:'var(--text-secondary)' }}>{c.doctor_name||<span style={{ color:'var(--text-muted)' }}>Unassigned</span>}</td>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:6 }}>
                          {c.status==='ongoing'&&<div className="pulse-dot"/>}
                          <span className={`badge ${consultStatusBadge(c.status)}`}>{c.status}</span>
                        </div>
                      </td>
                      <td style={{ fontSize:11,color:'var(--text-muted)' }}>{formatDateTime(c.requested_at)}</td>
                      <td style={{ fontSize:11,color:'var(--text-muted)' }}>{c.started_at?formatDateTime(c.started_at):'—'}</td>
                      <td style={{ fontSize:12 }}>{duration(c.started_at,c.ended_at)}</td>
                      <td><button className="btn btn-secondary btn-sm" onClick={()=>setViewItem(c)}>Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(c=>(
                <div key={c.id} className="mobile-row-card" onClick={()=>setViewItem(c)} style={{ cursor:'pointer' }}>
                  <div style={{ display:'flex',alignItems:'flex-start',gap:10 }}>
                    <div className="avatar" style={{ width:40,height:40,fontSize:13 }}>{(c.patient_name||'?').slice(0,2).toUpperCase()}</div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ fontWeight:700,fontSize:14 }}>{c.patient_name||'—'}</div>
                      <div style={{ fontSize:12,color:'var(--text-secondary)',marginTop:1 }}>{c.doctor_name||'Unassigned'}</div>
                      <div style={{ display:'flex',alignItems:'center',gap:6,marginTop:8 }}>
                        {c.status==='ongoing'&&<div className="pulse-dot"/>}
                        <span className={`badge ${consultStatusBadge(c.status)}`}>{c.status}</span>
                        <span className="badge badge-muted">{duration(c.started_at,c.ended_at)}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop:10,paddingTop:8,borderTop:'1px solid var(--border)',fontSize:11,color:'var(--text-muted)' }}>
                    {formatDateTime(c.requested_at)} · Tap for details →
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Detail modal */}
        {viewItem && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setViewItem(null)}}>
            <div className="modal">
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16,fontWeight:700 }}>Consultation Details</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setViewItem(null)}>✕</button>
              </div>
              <div style={{ padding:'16px 20px' }}>
                <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:18 }}>
                  <div className="avatar" style={{ width:50,height:50,fontSize:17 }}>{(viewItem.patient_name||'?').slice(0,2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight:700,fontSize:16 }}>{viewItem.patient_name||'—'}</div>
                    <div style={{ fontSize:13,color:'var(--text-muted)' }}>with {viewItem.doctor_name||'No doctor assigned'}</div>
                    <div style={{ display:'flex',gap:6,marginTop:5 }}>
                      {viewItem.status==='ongoing'&&<div className="pulse-dot"/>}
                      <span className={`badge ${consultStatusBadge(viewItem.status)}`}>{viewItem.status}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                  {[
                    { label:'Requested',value:formatDateTime(viewItem.requested_at) },
                    { label:'Started',  value:viewItem.started_at?formatDateTime(viewItem.started_at):'Not started' },
                    { label:'Ended',    value:viewItem.ended_at?formatDateTime(viewItem.ended_at):'Ongoing' },
                    { label:'Duration', value:duration(viewItem.started_at,viewItem.ended_at) },
                  ].map(r=>(
                    <div key={r.label} style={{ background:'var(--bg-secondary)',borderRadius:8,padding:'10px 12px' }}>
                      <p style={{ fontSize:10,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:3 }}>{r.label}</p>
                      <p style={{ fontSize:13,fontWeight:600 }}>{r.value}</p>
                    </div>
                  ))}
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