'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatNaira, formatDateTime, orderStatusBadge, paymentStatusBadge, type OrderStatus, type PaymentStatus } from '@/lib/supabase'
import { showToast } from '@/components/Toast'

interface Order {
  id: string; user_id: string; status: OrderStatus; payment_status: PaymentStatus
  subtotal_cents: number; delivery_fee_cents: number; total_cents: number
  placed_at: string; updated_at: string
  payment_provider: string|null; payment_reference: string|null; patient_name?: string
}
interface OrderItem { id:string; product_name:string; qty:number; price_cents:number; total_cents:number; requires_rx:boolean }

const ALL_STATUSES: OrderStatus[] = ['pending','paid','processing','shipped','delivered','cancelled','refunded']

const MOCK_ORDERS: Order[] = [
  { id:'ord-001a',user_id:'u1',status:'processing', payment_status:'paid',     subtotal_cents:420000,delivery_fee_cents:30000,total_cents:450000, placed_at:new Date(Date.now()-12*60000).toISOString(),  updated_at:new Date().toISOString(),payment_provider:'paystack',    payment_reference:'ref_abc123',patient_name:'Amina Bello' },
  { id:'ord-002b',user_id:'u2',status:'pending',    payment_status:'pending',  subtotal_cents:190000,delivery_fee_cents:30000,total_cents:220000, placed_at:new Date(Date.now()-40*60000).toISOString(),  updated_at:new Date().toISOString(),payment_provider:null,          payment_reference:null,        patient_name:'Chukwuemeka Ike' },
  { id:'ord-003c',user_id:'u3',status:'delivered',  payment_status:'paid',     subtotal_cents:1070000,delivery_fee_cents:30000,total_cents:1100000,placed_at:new Date(Date.now()-90*60000).toISOString(), updated_at:new Date().toISOString(),payment_provider:'flutterwave', payment_reference:'ref_def456',patient_name:'Fatima Musa' },
  { id:'ord-004d',user_id:'u4',status:'shipped',    payment_status:'paid',     subtotal_cents:270000,delivery_fee_cents:30000,total_cents:300000, placed_at:new Date(Date.now()-3*3600000).toISOString(), updated_at:new Date().toISOString(),payment_provider:'paystack',    payment_reference:'ref_ghi789',patient_name:'David Okafor' },
  { id:'ord-005e',user_id:'u5',status:'cancelled',  payment_status:'refunded', subtotal_cents:55000, delivery_fee_cents:30000,total_cents:85000,  placed_at:new Date(Date.now()-5*3600000).toISOString(), updated_at:new Date().toISOString(),payment_provider:'paystack',    payment_reference:'ref_jkl012',patient_name:'Grace Adeyemi' },
  { id:'ord-006f',user_id:'u6',status:'paid',       payment_status:'paid',     subtotal_cents:180000,delivery_fee_cents:30000,total_cents:210000, placed_at:new Date(Date.now()-6*3600000).toISOString(), updated_at:new Date().toISOString(),payment_provider:'paystack',    payment_reference:'ref_mno345',patient_name:'Ibrahim Aliyu' },
]
const MOCK_ITEMS: OrderItem[] = [
  { id:'i1',product_name:'Amoxicillin 500mg',qty:2,price_cents:150000,total_cents:300000,requires_rx:true },
  { id:'i2',product_name:'Paracetamol 500mg',qty:4,price_cents:50000, total_cents:200000,requires_rx:false },
]

export default function OrdersPage() {
  const [orders,       setOrders]       = useState<Order[]>([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [viewOrder,    setViewOrder]    = useState<Order|null>(null)
  const [items,        setItems]        = useState<OrderItem[]>([])
  const [loadingItems, setLoadingItems] = useState(false)
  const [updating,     setUpdating]     = useState(false)
  const demo = !isConfigured()

  const load = useCallback(async()=>{
    if(demo){ setOrders(MOCK_ORDERS); setLoading(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('orders').select('*, profiles(full_name)').order('placed_at',{ascending:false})
      setOrders((data||[]).map(o=>({...o,patient_name:o.profiles?.full_name||o.user_id?.slice(-8)})))
    } catch(e){ console.error(e) }
    setLoading(false)
  },[demo])

  useEffect(()=>{ load() },[load])

  const openOrder = async (o: Order) => {
    setViewOrder(o); setItems([]); setLoadingItems(true)
    if(demo){ await new Promise(r=>setTimeout(r,400)); setItems(MOCK_ITEMS); setLoadingItems(false); return }
    try {
      const { createClient } = await import('@/lib/supabase')
      const { data } = await createClient().from('order_items').select('*').eq('order_id',o.id)
      setItems(data||[])
    } catch{/**/}
    setLoadingItems(false)
  }

  const updateStatus = async (id: string, s: OrderStatus) => {
    setUpdating(true)
    if(demo){
      await new Promise(r=>setTimeout(r,500))
      setOrders(prev=>prev.map(o=>o.id===id?{...o,status:s}:o))
      setViewOrder(prev=>prev?{...prev,status:s}:null)
      showToast(`Status → ${s}`,'success'); setUpdating(false); return
    }
    try {
      const { createClient } = await import('@/lib/supabase')
      await createClient().from('orders').update({status:s}).eq('id',id)
      showToast(`Status → ${s}`,'success'); load()
    } catch { showToast('Update failed','error') }
    setUpdating(false)
  }

  const filtered = orders.filter(o=>{
    const q = search.toLowerCase()
    return (o.id.toLowerCase().includes(q)||(o.patient_name||'').toLowerCase().includes(q))
        && (filterStatus==='all'||o.status===filterStatus)
  })

  const counts = ALL_STATUSES.reduce((a,s)=>({...a,[s]:orders.filter(o=>o.status===s).length}),{} as Record<string,number>)

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* Status filter strip */}
        <div className="filter-tabs" style={{ marginBottom:14 }}>
          <button className={`filter-tab ${filterStatus==='all'?'active':''}`} onClick={()=>setFilterStatus('all')}>All ({orders.length})</button>
          {ALL_STATUSES.map(s=>(
            <button key={s} className={`filter-tab ${filterStatus===s?'active':''}`} onClick={()=>setFilterStatus(s)}>
              {s.charAt(0).toUpperCase()+s.slice(1)} ({counts[s]||0})
            </button>
          ))}
        </div>

        {/* Search + count */}
        <div className="toolbar" style={{ marginBottom:14 }}>
          <div className="search-bar" style={{ flex:'1 1 220px' }}>
            <SearchIcon/><input placeholder="Order ID or patient name…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <span style={{ fontSize:12, color:'var(--text-muted)', whiteSpace:'nowrap' }}>{filtered.length} orders</span>
        </div>

        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" style={{ width:32,height:32 }}/></div>
        ) : filtered.length===0 ? (
          <div className="card"><div className="empty-state"><h3>No orders found</h3><p>Try a different filter or search</p></div></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="desktop-table table-container">
              <table>
                <thead><tr>
                  <th>Order</th><th>Patient</th><th>Date</th>
                  <th>Status</th><th>Payment</th><th>Total</th><th>Action</th>
                </tr></thead>
                <tbody>
                  {filtered.map(o=>(
                    <tr key={o.id}>
                      <td style={{ fontFamily:'monospace',fontSize:12,color:'var(--text-muted)' }}>#{o.id.slice(-8).toUpperCase()}</td>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                          <div className="avatar" style={{ width:28,height:28,fontSize:10 }}>{(o.patient_name||'??').slice(0,2).toUpperCase()}</div>
                          <span style={{ fontSize:13,fontWeight:500 }}>{o.patient_name||'—'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize:11,color:'var(--text-muted)' }}>{formatDateTime(o.placed_at)}</td>
                      <td><span className={`badge ${orderStatusBadge(o.status)}`}>{o.status}</span></td>
                      <td><span className={`badge ${paymentStatusBadge(o.payment_status)}`}>{o.payment_status}</span></td>
                      <td style={{ fontWeight:700 }}>{formatNaira(o.total_cents)}</td>
                      <td><button className="btn btn-secondary btn-sm" onClick={()=>openOrder(o)}>Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards mobile-card-list">
              {filtered.map(o=>(
                <div key={o.id} className="mobile-row-card" onClick={()=>openOrder(o)} style={{ cursor:'pointer' }}>
                  <div style={{ display:'flex',alignItems:'flex-start',gap:10 }}>
                    <div className="avatar" style={{ width:38,height:38,fontSize:12 }}>{(o.patient_name||'??').slice(0,2).toUpperCase()}</div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ fontWeight:700,fontSize:14 }}>{o.patient_name||'—'}</div>
                      <div style={{ fontSize:11,color:'var(--text-muted)',marginTop:1 }}>#{o.id.slice(-8).toUpperCase()} · {formatDateTime(o.placed_at)}</div>
                      <div style={{ display:'flex',gap:6,marginTop:8,flexWrap:'wrap' }}>
                        <span className={`badge ${orderStatusBadge(o.status)}`}>{o.status}</span>
                        <span className={`badge ${paymentStatusBadge(o.payment_status)}`}>{o.payment_status}</span>
                      </div>
                    </div>
                    <div style={{ fontWeight:800,fontSize:14,flexShrink:0 }}>{formatNaira(o.total_cents)}</div>
                  </div>
                  <div style={{ marginTop:10,paddingTop:8,borderTop:'1px solid var(--border)',fontSize:12,color:'var(--text-muted)',textAlign:'right' }}>
                    Tap to view details →
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Order Detail Modal */}
        {viewOrder && (
          <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setViewOrder(null)}}>
            <div className="modal modal-lg">
              <div className="modal-handle"/>
              <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <div>
                  <h2 style={{ fontSize:16,fontWeight:700 }}>Order #{viewOrder.id.slice(-8).toUpperCase()}</h2>
                  <p style={{ fontSize:11,color:'var(--text-muted)',marginTop:2 }}>{formatDateTime(viewOrder.placed_at)}</p>
                </div>
                <button className="btn btn-secondary btn-icon" onClick={()=>setViewOrder(null)}>✕</button>
              </div>
              <div style={{ padding:'16px 20px' }}>

                {/* Status update */}
                <p style={{ fontSize:11,color:'var(--text-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:8 }}>Update Status</p>
                <div className="filter-tabs" style={{ marginBottom:16 }}>
                  {ALL_STATUSES.map(s=>(
                    <button key={s}
                      className={`filter-tab ${viewOrder.status===s?'active':''}`}
                      disabled={updating||viewOrder.status===s}
                      onClick={()=>updateStatus(viewOrder.id,s)}
                      style={{ opacity:updating&&viewOrder.status!==s?.5:1 }}
                    >{s}</button>
                  ))}
                </div>

                {/* Info grid */}
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:16 }}>
                  {[
                    {label:'Patient',     value:viewOrder.patient_name||'—'},
                    {label:'Order Status',value:<span className={`badge ${orderStatusBadge(viewOrder.status)}`}>{viewOrder.status}</span>},
                    {label:'Payment',     value:<span className={`badge ${paymentStatusBadge(viewOrder.payment_status)}`}>{viewOrder.payment_status}</span>},
                    {label:'Provider',    value:viewOrder.payment_provider||'—'},
                    {label:'Reference',   value:<span style={{ fontFamily:'monospace',fontSize:11 }}>{viewOrder.payment_reference||'—'}</span>},
                    {label:'Updated',     value:formatDateTime(viewOrder.updated_at)},
                  ].map(r=>(
                    <div key={r.label} style={{ background:'var(--bg-secondary)',borderRadius:8,padding:'10px 12px' }}>
                      <p style={{ fontSize:10,color:'var(--text-muted)',marginBottom:4,textTransform:'uppercase',letterSpacing:'.04em' }}>{r.label}</p>
                      <div style={{ fontSize:13,fontWeight:600 }}>{r.value}</div>
                    </div>
                  ))}
                </div>

                {/* Items */}
                <p style={{ fontSize:11,color:'var(--text-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:8 }}>Items</p>
                <div style={{ border:'1px solid var(--border)',borderRadius:10,overflow:'hidden',marginBottom:14 }}>
                  {loadingItems
                    ? <div style={{ display:'flex',justifyContent:'center',padding:20 }}><div className="spinner"/></div>
                    : items.map((it,i)=>(
                      <div key={it.id} style={{ display:'flex',alignItems:'center',gap:10,padding:'12px 14px',borderBottom:i<items.length-1?'1px solid var(--border)':'none' }}>
                        <span style={{ fontSize:22 }}>💊</span>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13,fontWeight:600 }}>{it.product_name}</div>
                          <div style={{ fontSize:11,color:'var(--text-muted)' }}>{it.qty} × {formatNaira(it.price_cents)}{it.requires_rx&&<span className="badge badge-accent" style={{ marginLeft:6,fontSize:9 }}>Rx</span>}</div>
                        </div>
                        <div style={{ fontWeight:700,fontSize:14 }}>{formatNaira(it.total_cents)}</div>
                      </div>
                    ))
                  }
                </div>

                {/* Totals */}
                <div style={{ background:'var(--bg-secondary)',borderRadius:10,padding:'14px 16px' }}>
                  {[['Subtotal',formatNaira(viewOrder.subtotal_cents)],['Delivery',formatNaira(viewOrder.delivery_fee_cents)]].map(([l,v])=>(
                    <div key={l} style={{ display:'flex',justifyContent:'space-between',fontSize:13,color:'var(--text-secondary)',marginBottom:6 }}>
                      <span>{l}</span><span>{v}</span>
                    </div>
                  ))}
                  <div className="divider" style={{ margin:'10px 0' }}/>
                  <div style={{ display:'flex',justifyContent:'space-between',fontSize:16,fontWeight:800 }}>
                    <span>Total</span><span>{formatNaira(viewOrder.total_cents)}</span>
                  </div>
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