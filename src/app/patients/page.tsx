'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatDate } from '@/lib/supabase'

interface Patient {
  id:string; full_name:string|null; phone:string|null; avatar_url:string|null; created_at:string
  order_count?:number; prescription_count?:number
}

const MOCK: Patient[] = [
  { id:'u1', full_name:'Amina Bello',     phone:'+234 801 111 2222', avatar_url:null, created_at:new Date(Date.now()-60*86400000).toISOString(), order_count:5,  prescription_count:3 },
  { id:'u2', full_name:'Chukwuemeka Ike', phone:'+234 802 222 3333', avatar_url:null, created_at:new Date(Date.now()-30*86400000).toISOString(), order_count:3,  prescription_count:1 },
  { id:'u3', full_name:'Fatima Musa',     phone:'+234 803 333 4444', avatar_url:null, created_at:new Date(Date.now()-10*86400000).toISOString(), order_count:12, prescription_count:8 },
  { id:'u4', full_name:'David Okafor',    phone:'+234 804 444 5555', avatar_url:null, created_at:new Date(Date.now()-45*86400000).toISOString(), order_count:2,  prescription_count:0 },
  { id:'u5', full_name:'Grace Adeyemi',   phone:'+234 805 555 6666', avatar_url:null, created_at:new Date(Date.now()-5*86400000).toISOString(),  order_count:1,  prescription_count:1 },
  { id:'u6', full_name:'Ibrahim Aliyu',   phone:'+234 806 666 7777', avatar_url:null, created_at:new Date(Date.now()-90*86400000).toISOString(), order_count:7,  prescription_count:4 },
  { id:'u7', full_name:'Ngozi Obi',       phone:'+234 807 777 8888', avatar_url:null, created_at:new Date(Date.now()-2*86400000).toISOString(),  order_count:0,  prescription_count:2 },
]

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [viewPt,   setViewPt]   = useState<Patient|null>(null)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setPatients(MOCK); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('profiles').select('*').eq('role','patient').order('created_at',{ascending:false})
      setPatients(data||[])
    } catch(e){ console.error(e) }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const filtered = patients.filter(p=>{
    const q=search.toLowerCase()
    return (p.full_name||'').toLowerCase().includes(q)||(p.phone||'').includes(q)
  })

  const initials = (name:string|null) => (name||'??').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()
  const colorFor = (id:string) => {
    const colors=['#6c63ff','#22c55e','#f59e0b','#38bdf8','#ef4444','#a855f7','#ec4899']
    return colors[id.charCodeAt(0)%colors.length]
  }

  return (
    <DashboardLayout>
      <div className="page-content">
        <div className="toolbar">
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Search by name or phone…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <span style={{ fontSize:12,color:'var(--text-muted)',whiteSpace:'nowrap' }}>{filtered.length} patients</span>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length===0 ? (
          <div className="card"><div className="empty-state"><h3>No patients found</h3><p>Try a different search</p></div></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="desktop-table table-container">
              <table>
                <thead><tr><th>Patient</th><th>Phone</th><th>Orders</th><th>Prescriptions</th><th>Joined</th><th>Action</th></tr></thead>
                <tbody>
                  {filtered.map(p=>(
                    <tr key={p.id}>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                          <div className="avatar" style={{ width:32,height:32,fontSize:11,background:`linear-gradient(135deg,${colorFor(p.id)},${colorFor(p.id)}88)` }}>{initials(p.full_name)}</div>
                          <span style={{ fontWeight:600,fontSize:13 }}>{p.full_name||'—'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize:12,color:'var(--text-secondary)' }}>{p.phone||'—'}</td>
                      <td><span className="badge badge-info">{p.order_count??0}</span></td>
                      <td><span className="badge badge-accent">{p.prescription_count??0}</span></td>
                      <td style={{ fontSize:11,color:'var(--text-muted)' }}>{formatDate(p.created_at)}</td>
                      <td><button className="btn btn-secondary btn-sm" onClick={()=>setViewPt(p)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(p=>(
                <div key={p.id} className="mobile-row-card" onClick={()=>setViewPt(p)} style={{ cursor:'pointer' }}>
                  <div style={{ display:'flex',alignItems:'center',gap:12 }}>
                    <div className="avatar" style={{ width:46,height:46,fontSize:15,background:`linear-gradient(135deg,${colorFor(p.id)},${colorFor(p.id)}88)` }}>{initials(p.full_name)}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700,fontSize:14 }}>{p.full_name||'—'}</div>
                      <div style={{ fontSize:12,color:'var(--text-muted)',marginTop:1 }}>{p.phone||'No phone'}</div>
                      <div style={{ display:'flex',gap:6,marginTop:6 }}>
                        <span className="badge badge-info">{p.order_count??0} orders</span>
                        <span className="badge badge-accent">{p.prescription_count??0} Rx</span>
                      </div>
                    </div>
                    <div style={{ fontSize:11,color:'var(--text-muted)',textAlign:'right' }}>
                      <div>Joined</div>
                      <div style={{ fontWeight:600 }}>{formatDate(p.created_at)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* View modal */}
        {viewPt&&(
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setViewPt(null)}}>
            <div className="modal" style={{ maxWidth:400 }}>
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <h2 style={{ fontSize:16,fontWeight:700 }}>Patient Profile</h2>
                <button className="btn btn-secondary btn-icon" onClick={()=>setViewPt(null)}>✕</button>
              </div>
              <div style={{ padding:20 }}>
                <div style={{ display:'flex',alignItems:'center',gap:14,marginBottom:20 }}>
                  <div className="avatar" style={{ width:56,height:56,fontSize:20,background:`linear-gradient(135deg,${colorFor(viewPt.id)},${colorFor(viewPt.id)}88)` }}>{initials(viewPt.full_name)}</div>
                  <div>
                    <div style={{ fontWeight:800,fontSize:18 }}>{viewPt.full_name||'—'}</div>
                    <div style={{ fontSize:13,color:'var(--text-muted)',marginTop:2 }}>{viewPt.phone||'No phone'}</div>
                  </div>
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                  {[
                    { label:'Orders',        value:viewPt.order_count??0 },
                    { label:'Prescriptions', value:viewPt.prescription_count??0 },
                    { label:'Member Since',  value:formatDate(viewPt.created_at) },
                    { label:'User ID',       value:<span style={{ fontFamily:'monospace',fontSize:11 }}>{viewPt.id.slice(-8)}</span> },
                  ].map(r=>(
                    <div key={r.label} style={{ background:'var(--bg-secondary)',borderRadius:8,padding:'10px 12px' }}>
                      <p style={{ fontSize:10,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:3 }}>{r.label}</p>
                      <div style={{ fontSize:13,fontWeight:700 }}>{r.value}</div>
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

function SearchIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg> }
