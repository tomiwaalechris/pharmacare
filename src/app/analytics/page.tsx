'use client'

import DashboardLayout from '@/components/DashboardLayout'
import { formatNaira } from '@/lib/supabase'

const MONTHLY = [
  { month:'Apr', revenue:2100000, orders:28 },{ month:'May', revenue:3250000, orders:41 },
  { month:'Jun', revenue:1900000, orders:22 },{ month:'Jul', revenue:4000000, orders:56 },
  { month:'Aug', revenue:2750000, orders:35 },{ month:'Sep', revenue:4650000, orders:68 },
  { month:'Oct', revenue:3500000, orders:48 },{ month:'Nov', revenue:4400000, orders:63 },
  { month:'Dec', revenue:3100000, orders:44 },{ month:'Jan', revenue:3750000, orders:52 },
  { month:'Feb', revenue:4550000, orders:66 },{ month:'Mar', revenue:3400000, orders:47 },
]

const TOP_PRODUCTS = [
  { name:'Paracetamol 500mg', units:1240, revenue:6200000, pct:92 },
  { name:'Amoxicillin 500mg', units:843,  revenue:12645000,pct:78 },
  { name:'Ibuprofen 400mg',   units:612,  revenue:3672000, pct:60 },
  { name:'Vitamin C 1000mg',  units:538,  revenue:4304000, pct:51 },
  { name:'Metformin 850mg',   units:392,  revenue:8624000, pct:43 },
]

const TOP_DOCS = [
  { name:'Dr. Taiwo Adeyemi', specialty:'General Practice', consults:124, rating:4.9 },
  { name:'Dr. Ngozi Okafor',  specialty:'Cardiology',       consults:98,  rating:4.8 },
  { name:'Dr. Emeka Obi',     specialty:'Endocrinology',    consults:76,  rating:4.7 },
]

export default function AnalyticsPage() {
  const revenueMax = Math.max(...MONTHLY.map(m=>m.revenue))
  const ordersMax  = Math.max(...MONTHLY.map(m=>m.orders))

  const totalRevenue = MONTHLY.reduce((s,m)=>s+m.revenue,0)
  const totalOrders  = MONTHLY.reduce((s,m)=>s+m.orders,0)
  const avgOrder     = Math.round(totalRevenue/totalOrders)

  return (
    <DashboardLayout>
      <div className="page-content">

        {/* KPI row */}
        <div className="grid-stats" style={{ marginBottom:20 }}>
          {[
            { label:'Annual Revenue', value:formatNaira(totalRevenue), sub:'Paid orders',       cls:'accent',  icon:'💰' },
            { label:'Total Orders',   value:totalOrders.toString(),    sub:'Across 12 months',  cls:'info',    icon:'📦' },
            { label:'Avg Order Value',value:formatNaira(avgOrder),     sub:'Per order',          cls:'success', icon:'📊' },
            { label:'Top Month',      value:'September',               sub:'₦4.65M revenue',    cls:'warning', icon:'🏆' },
          ].map(s=>(
            <div key={s.label} className={`stat-card ${s.cls}`}>
              <span className="stat-icon">{s.icon}</span>
              <div className="stat-value" style={{ fontSize:18 }}>{s.value}</div>
              <div className="stat-label" style={{ fontSize:11 }}>{s.label}</div>
              <div className="stat-sub">{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid-2col" style={{ marginBottom:20 }}>
          {/* Revenue chart */}
          <div className="card" style={{ padding:20 }}>
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:18 }}>
              <h3 style={{ fontSize:15,fontWeight:700 }}>Monthly Revenue</h3>
              <span className="badge badge-success">+18.4% YoY</span>
            </div>
            <div style={{ display:'flex',alignItems:'flex-end',gap:3,height:120,marginBottom:8 }}>
              {MONTHLY.map((m,i)=>(
                <div key={i} style={{ flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:3,height:'100%',justifyContent:'flex-end' }}>
                  <div style={{
                    width:'100%',
                    height:`${(m.revenue/revenueMax)*100}%`,
                    borderRadius:'3px 3px 0 0',
                    background: i===MONTHLY.length-1 ? 'linear-gradient(to top,var(--accent),var(--accent-light))' : 'var(--accent-glow)',
                    minHeight:4, cursor:'pointer', transition:'background .2s',
                  }} title={`${m.month}: ${formatNaira(m.revenue)}`}/>
                </div>
              ))}
            </div>
            <div style={{ display:'flex',justifyContent:'space-between' }}>
              {MONTHLY.map((m,i)=><span key={i} style={{ fontSize:8,color:'var(--text-muted)',flex:1,textAlign:'center' }}>{m.month}</span>)}
            </div>
          </div>

          {/* Orders chart */}
          <div className="card" style={{ padding:20 }}>
            <h3 style={{ fontSize:15,fontWeight:700,marginBottom:18 }}>Monthly Orders</h3>
            <div style={{ display:'flex',alignItems:'flex-end',gap:3,height:120,marginBottom:8 }}>
              {MONTHLY.map((m,i)=>(
                <div key={i} style={{ flex:1,height:'100%',display:'flex',alignItems:'flex-end' }}>
                  <div style={{
                    width:'100%',height:`${(m.orders/ordersMax)*100}%`,
                    borderRadius:'3px 3px 0 0',
                    background: i===MONTHLY.length-1 ? 'linear-gradient(to top,#22c55e,#4ade80)' : 'rgba(34,197,94,.12)',
                    minHeight:4,cursor:'pointer',
                  }} title={`${m.month}: ${m.orders} orders`}/>
                </div>
              ))}
            </div>
            <div style={{ display:'flex',justifyContent:'space-between' }}>
              {MONTHLY.map((m,i)=><span key={i} style={{ fontSize:8,color:'var(--text-muted)',flex:1,textAlign:'center' }}>{m.month}</span>)}
            </div>
          </div>
        </div>

        <div className="grid-2col">
          {/* Top products */}
          <div className="card" style={{ padding:20 }}>
            <h3 style={{ fontSize:15,fontWeight:700,marginBottom:18 }}>Top Products</h3>
            {TOP_PRODUCTS.map((p,i)=>(
              <div key={p.name} style={{ marginBottom:16 }}>
                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6 }}>
                  <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                    <span style={{ fontSize:12,fontWeight:800,color:'var(--text-muted)',width:16,textAlign:'center' }}>#{i+1}</span>
                    <span style={{ fontSize:13,fontWeight:600,color:'var(--text-primary)' }}>{p.name}</span>
                  </div>
                  <div style={{ textAlign:'right',flexShrink:0 }}>
                    <div style={{ fontSize:12,fontWeight:700 }}>{formatNaira(p.revenue)}</div>
                    <div style={{ fontSize:10,color:'var(--text-muted)' }}>{p.units} units</div>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width:`${p.pct}%` }}/>
                </div>
              </div>
            ))}
          </div>

          {/* Top doctors + funnel */}
          <div style={{ display:'flex',flexDirection:'column',gap:16 }}>
            <div className="card" style={{ padding:20 }}>
              <h3 style={{ fontSize:15,fontWeight:700,marginBottom:16 }}>Top Doctors</h3>
              {TOP_DOCS.map(d=>(
                <div key={d.name} style={{ display:'flex',alignItems:'center',gap:10,marginBottom:14 }}>
                  <div className="avatar" style={{ width:36,height:36,fontSize:11 }}>{d.name.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13,fontWeight:600 }}>{d.name}</div>
                    <div style={{ fontSize:11,color:'var(--text-muted)' }}>{d.specialty}</div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:13,fontWeight:700 }}>{d.consults}</div>
                    <div style={{ fontSize:10,color:'var(--warning)' }}>★ {d.rating}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Consultation funnel */}
            <div className="card" style={{ padding:20 }}>
              <h3 style={{ fontSize:15,fontWeight:700,marginBottom:16 }}>Consultation Funnel</h3>
              {[
                { label:'Requested',  count:312, color:'var(--warning)' },
                { label:'Accepted',   count:248, color:'var(--info)' },
                { label:'Completed',  count:201, color:'var(--success)' },
                { label:'Cancelled',  count:64,  color:'var(--danger)' },
              ].map(s=>(
                <div key={s.label} style={{ display:'flex',alignItems:'center',gap:12,marginBottom:12 }}>
                  <div style={{ width:10,height:10,borderRadius:2,background:s.color,flexShrink:0 }}/>
                  <span style={{ flex:1,fontSize:13,color:'var(--text-secondary)' }}>{s.label}</span>
                  <span style={{ fontWeight:700,fontSize:13 }}>{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
