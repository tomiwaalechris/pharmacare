'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatDateTime, prescriptionStatusBadge, type PrescriptionStatus } from '@/lib/supabase'
import { showToast } from '@/components/Toast'

interface Prescription {
  id: string; user_id: string; doctor_id: string|null; notes: string|null
  document_url: string|null; status: PrescriptionStatus; created_at: string; reviewed_at: string|null
  patient_name?: string; doctor_name?: string
}

const ALL_STATUSES: PrescriptionStatus[] = ['uploaded','reviewing','approved','rejected']

const MOCK: Prescription[] = [
  { id:'rx-001',user_id:'u1',doctor_id:'d1',notes:'Patient reports severe chest pain. Needs Lisinopril.',document_url:'https://example.com/rx/001.pdf',status:'uploaded',  created_at:new Date(Date.now()-20*60000).toISOString(), reviewed_at:null, patient_name:'Amina Bello',    doctor_name:'Dr. Taiwo Adeyemi' },
  { id:'rx-002',user_id:'u2',doctor_id:'d2',notes:'Diabetic patient needing Metformin continuation.',    document_url:'https://example.com/rx/002.pdf',status:'reviewing', created_at:new Date(Date.now()-55*60000).toISOString(), reviewed_at:null, patient_name:'Chukwuemeka Ike', doctor_name:'Dr. Ngozi Okafor' },
  { id:'rx-003',user_id:'u3',doctor_id:'d1',notes:'Post-surgery antibiotic course.',                     document_url:'https://example.com/rx/003.pdf',status:'approved',  created_at:new Date(Date.now()-2*3600000).toISOString(),reviewed_at:new Date(Date.now()-1*3600000).toISOString(), patient_name:'Fatima Musa',     doctor_name:'Dr. Taiwo Adeyemi' },
  { id:'rx-004',user_id:'u4',doctor_id:null,notes:'Unclear handwriting, missing dosage info.',           document_url:null,                            status:'rejected',  created_at:new Date(Date.now()-4*3600000).toISOString(),reviewed_at:new Date(Date.now()-3*3600000).toISOString(), patient_name:'David Okafor',    doctor_name:undefined },
  { id:'rx-005',user_id:'u5',doctor_id:'d3',notes:'Blood pressure medication renewal.',                  document_url:'https://example.com/rx/005.pdf',status:'uploaded',  created_at:new Date(Date.now()-6*3600000).toISOString(), reviewed_at:null, patient_name:'Grace Adeyemi',   doctor_name:'Dr. Emeka Obi' },
]

export default function PrescriptionsPage() {
  const [rxs,         setRxs]         = useState<Prescription[]>([])
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState('')
  const [filterStatus,setFilterStatus]= useState<string>('all')
  const [viewRx,      setViewRx]      = useState<Prescription|null>(null)
  const [updating,    setUpdating]    = useState(false)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setRxs(MOCK); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('prescriptions')
        .select('*, profiles!prescriptions_user_id_fkey(full_name), doctor:profiles!prescriptions_doctor_id_fkey(full_name)')
        .order('created_at',{ascending:false})
      setRxs((data||[]).map(r=>({ ...r, patient_name: r.profiles?.full_name||r.user_id?.slice(-6), doctor_name: r.doctor?.full_name })))
    } catch(e){ console.error(e) }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const updateStatus = async (id: string, status: PrescriptionStatus) => {
    setUpdating(true)
    if(demo){
      await new Promise(r=>setTimeout(r,500))
      setRxs(prev=>prev.map(r=>r.id===id?{...r,status,reviewed_at:new Date().toISOString()}:r))
      setViewRx(prev=>prev?{...prev,status,reviewed_at:new Date().toISOString()}:null)
      showToast(`Prescription ${status}`,'success'); setUpdating(false); return
    }
    try {
      const { createClient } = await import('@/lib/supabase')
      await createClient().from('prescriptions').update({ status, reviewed_at: new Date().toISOString() }).eq('id',id)
      showToast(`Prescription ${status}`,'success'); load()
    } catch { showToast('Update failed','error') }
    setUpdating(false)
  }

  const filtered = rxs.filter(r=>{
    const q = search.toLowerCase()
    const ms=(r.patient_name||'').toLowerCase().includes(q)||(r.notes||'').toLowerCase().includes(q)
    const mf=filterStatus==='all'||r.status===filterStatus
    return ms&&mf
  })
  const counts = ALL_STATUSES.reduce((a,s)=>({...a,[s]:rxs.filter(r=>r.status===s).length}),{} as Record<string,number>)

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* Filter pills */}
        <div className="filter-tabs" style={{ marginBottom:14 }}>
          <button className={`filter-tab ${filterStatus==='all'?'active':''}`} onClick={()=>setFilterStatus('all')}>All ({rxs.length})</button>
          {ALL_STATUSES.map(s=>(
            <button key={s} className={`filter-tab ${filterStatus===s?'active':''}`} onClick={()=>setFilterStatus(s)}>
              {s.charAt(0).toUpperCase()+s.slice(1)} ({counts[s]||0})
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Search patient or notes…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length===0 ? (
          <div className="card"><div className="empty-state"><h3>No prescriptions found</h3><p>Try adjusting your search</p></div></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="desktop-table table-container">
              <table>
                <thead><tr><th>Patient</th><th>Doctor</th><th>Notes</th><th>Status</th><th>Submitted</th><th>Reviewed</th><th>Actions</th></tr></thead>
                <tbody>
                  {filtered.map(r=>(
                    <tr key={r.id}>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                          <div className="avatar" style={{ width:28,height:28,fontSize:10 }}>{(r.patient_name||'?').slice(0,2).toUpperCase()}</div>
                          <span style={{ fontSize:13,fontWeight:600 }}>{r.patient_name||'—'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize:12,color:'var(--text-secondary)' }}>{r.doctor_name||<span style={{ color:'var(--text-muted)' }}>Unassigned</span>}</td>
                      <td style={{ fontSize:12,color:'var(--text-muted)',maxWidth:200 }}><div style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{r.notes||'—'}</div></td>
                      <td><span className={`badge ${prescriptionStatusBadge(r.status)}`}>{r.status}</span></td>
                      <td style={{ fontSize:11,color:'var(--text-muted)' }}>{formatDateTime(r.created_at)}</td>
                      <td style={{ fontSize:11,color:'var(--text-muted)' }}>{r.reviewed_at?formatDateTime(r.reviewed_at):'—'}</td>
                      <td>
                        <div style={{ display:'flex',gap:6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={()=>setViewRx(r)}>View</button>
                          {r.status==='uploaded'&&<button className="btn btn-warning btn-sm" onClick={()=>updateStatus(r.id,'reviewing')}>Review</button>}
                          {(r.status==='reviewing'||r.status==='uploaded')&&(
                            <>
                              <button className="btn btn-success btn-sm" disabled={updating} onClick={()=>updateStatus(r.id,'approved')}>✓</button>
                              <button className="btn btn-danger btn-sm"  disabled={updating} onClick={()=>updateStatus(r.id,'rejected')}>✕</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(r=>(
                <div key={r.id} className="mobile-row-card">
                  <div style={{ display:'flex',alignItems:'flex-start',gap:10,marginBottom:10 }}>
                    <div className="avatar" style={{ width:40,height:40,fontSize:13 }}>{(r.patient_name||'?').slice(0,2).toUpperCase()}</div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ fontWeight:700,fontSize:14 }}>{r.patient_name||'—'}</div>
                      <div style={{ fontSize:11,color:'var(--text-muted)',marginTop:1 }}>{r.doctor_name||'No doctor assigned'}</div>
                      <div style={{ marginTop:6 }}><span className={`badge ${prescriptionStatusBadge(r.status)}`}>{r.status}</span></div>
                    </div>
                    {r.document_url&&(
                      <a href={r.document_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-icon" title="View document">
                        <DocIcon/>
                      </a>
                    )}
                  </div>
                  {r.notes&&<p style={{ fontSize:12,color:'var(--text-muted)',marginBottom:10,lineHeight:1.5 }}>{r.notes}</p>}
                  <div style={{ fontSize:11,color:'var(--text-muted)',marginBottom:10 }}>Submitted: {formatDateTime(r.created_at)}</div>
                  <div style={{ display:'flex',gap:8,paddingTop:10,borderTop:'1px solid var(--border)' }}>
                    <button className="btn btn-secondary btn-sm" style={{ flex:1 }} onClick={()=>setViewRx(r)}>Details</button>
                    {(r.status==='uploaded'||r.status==='reviewing')&&(
                      <>
                        <button className="btn btn-success btn-sm" style={{ flex:1 }} disabled={updating} onClick={()=>updateStatus(r.id,'approved')}>Approve</button>
                        <button className="btn btn-danger btn-sm"  style={{ flex:1 }} disabled={updating} onClick={()=>updateStatus(r.id,'rejected')}>Reject</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Detail modal */}
        {viewRx && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setViewRx(null)}}>
            <div className="modal">
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16,fontWeight:700 }}>Prescription Details</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setViewRx(null)}>✕</button>
              </div>
              <div style={{ padding:'16px 20px' }}>
                <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:18 }}>
                  <div className="avatar" style={{ width:48,height:48,fontSize:16 }}>{(viewRx.patient_name||'?').slice(0,2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight:700,fontSize:16 }}>{viewRx.patient_name||'—'}</div>
                    <div style={{ fontSize:13,color:'var(--text-muted)' }}>{viewRx.doctor_name||'No doctor assigned'}</div>
                    <div style={{ marginTop:4 }}><span className={`badge ${prescriptionStatusBadge(viewRx.status)}`}>{viewRx.status}</span></div>
                  </div>
                </div>

                {viewRx.notes&&(
                  <div style={{ background:'var(--bg-secondary)',borderRadius:10,padding:'12px 14px',marginBottom:14 }}>
                    <p style={{ fontSize:11,color:'var(--text-muted)',marginBottom:6,textTransform:'uppercase',fontWeight:700,letterSpacing:'.06em' }}>Notes</p>
                    <p style={{ fontSize:13,lineHeight:1.6,color:'var(--text-secondary)' }}>{viewRx.notes}</p>
                  </div>
                )}

                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:18 }}>
                  {[['Submitted',formatDateTime(viewRx.created_at)],['Reviewed',viewRx.reviewed_at?formatDateTime(viewRx.reviewed_at):'—']].map(([l,v])=>(
                    <div key={l} style={{ background:'var(--bg-secondary)',borderRadius:8,padding:'10px 12px' }}>
                      <p style={{ fontSize:10,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:3 }}>{l}</p>
                      <p style={{ fontSize:13,fontWeight:600 }}>{v}</p>
                    </div>
                  ))}
                </div>

                {viewRx.document_url&&(
                  <a href={viewRx.document_url} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ width:'100%',marginBottom:14 }}>
                    <DocIcon/> View Document
                  </a>
                )}

                {(viewRx.status==='uploaded'||viewRx.status==='reviewing')&&(
                  <div style={{ display:'flex',gap:10 }}>
                    {viewRx.status==='uploaded'&&<button className="btn btn-warning" style={{ flex:1 }} disabled={updating} onClick={()=>updateStatus(viewRx.id,'reviewing')}>Set Reviewing</button>}
                    <button className="btn btn-success" style={{ flex:1 }} disabled={updating} onClick={()=>updateStatus(viewRx.id,'approved')}>✓ Approve</button>
                    <button className="btn btn-danger"  style={{ flex:1 }} disabled={updating} onClick={()=>updateStatus(viewRx.id,'rejected')}>✕ Reject</button>
                  </div>
                )}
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
function DocIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
}